import { Fighter } from '../engineTypes';
import { CharacterId, FighterState } from '../types';
import {
  PvpActionPacket,
  PvpCombatPacket,
  PvpHeroVisualMeta,
  PvpHitPacket,
  PvpLiveFxItem,
  PvpMatchStartPayload,
  PvpSlot,
  PvpStatePacket,
  PvpVfxPacket,
} from './localPvpTypes';

const STATE_SEND_INTERVAL_SEC = 1 / 30; // 30 Hz crisp LAN state stream (zero Wi-Fi queue buildup!)
const BLINK_SNAP_DIST_PX = 210; // Instant snap for blinks / teleports (Alkone R, ChinD Q, Chronos E, Mujinkafu E)
const INTERP_RATE = 22; // Silky exponential smoothing for sub-frame 60-120fps interpolation

export interface RemoteFighterSnapshot {
  seq: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  scale: number;
  state: FighterState;
  stateTime: number;
  stateDuration: number;
  dodgeDir?: PvpStatePacket['dodgeDir'];
  dodgeStyle?: PvpStatePacket['dodgeStyle'];
  deathStyle?: PvpStatePacket['deathStyle'];
  hp: number;
  maxHp: number;
  shield: number;
  energy: number;
  invincible: boolean;
  stunTimer: number;
  slowTimer: number;
  attackSlowTimer?: number;
  flashTimer: number;
  meta: PvpHeroVisualMeta;
  receivedAt: number;
}

export interface LocalPvpCallbacks {
  sendPacket: (packet: PvpCombatPacket) => void;
  onRemoteAction: (action: PvpActionPacket) => void;
  onIncomingHit: (hit: PvpHitPacket) => void;
  onRemoteVfx: (vfx: PvpVfxPacket) => void;
  onRemoteEvade: (x: number, y: number, perfect: boolean) => void;
  onRemoteParry: (x: number, y: number, counterDmg: number) => void;
  onRemoteReflect: (dmg: number, x: number, y: number) => void;
  onRoundEndSynced: (
    p1Rounds: number,
    p2Rounds: number,
    roundNumber: number,
    banner: string,
    winnerSlot: PvpSlot | null
  ) => void;
  onNextRoundSynced: (roundNumber: number) => void;
}

/**
 * Manages ultra-smooth 60fps Realtime Local PvP state synchronization,
 * velocity-predicted interpolation, delta-hit extraction, and BO1/BO3/BO5 round authority.
 */
export class LocalPvpSyncController {
  public replica = false;
  public active = false;
  public roomId = '';
  public mySlot: PvpSlot = 'p1';
  public bestOf: 1 | 3 | 5 = 3;
  public teamMode: '1v1' | '2v2' = '1v1';
  public myName = 'Player 1';
  public opponentName = 'Player 2';
  public opponentHeroId: CharacterId = 'denrai';
  public myPartnerHeroId: CharacterId | null = null;
  public opponentPartnerHeroId: CharacterId | null = null;

  public p1Rounds = 0;
  public p2Rounds = 0;
  public roundNumber = 1;
  public roundBanner: string | null = null;
  public roundBannerTimer = 0;
  public roundCountdownTimer = 0;
  public roundTransitionTimer = 0;
  public matchWinnerSlot: PvpSlot | null = null;
  public disconnected = false;

  public opponentEnergy = 50;
  public opponentShield = 0;
  public opponentStatusTag: string | null = null;
  public opponentMeta: PvpHeroVisualMeta = {};
  public remoteLiveFx: PvpLiveFxItem[] = [];
  public remoteDomainSlow = 1;
  public remoteDomainColor = 0xf97316;

  // Anti-stunlock diminishing returns for fair PvP
  public recentStunCount = 0;
  public recentStunDecayTimer = 0;

  private seq = 0;
  private sendAcc = 0;
  private lastSentState: FighterState = 'idle';
  private lastRemoteSeq = -1;
  private lastAppliedHpSeq = -1;
  private remoteAnimLockTimer = 0;
  private remoteTarget: RemoteFighterSnapshot | null = null;
  private roundKoSent = false;
  private hostPendingNextRound = false;
  private callbacks: LocalPvpCallbacks | null = null;

  public bindCallbacks(cb: LocalPvpCallbacks): void {
    this.callbacks = cb;
  }

  public startMatch(payload: PvpMatchStartPayload): void {
    this.active = true;
    this.roomId = payload.roomId;
    this.mySlot = payload.mySlot;
    this.bestOf = payload.bestOf;
    this.teamMode = payload.teamMode === '2v2' ? '2v2' : '1v1';
    const me = payload.mySlot === 'p1' ? payload.p1 : payload.p2;
    const opp = payload.mySlot === 'p1' ? payload.p2 : payload.p1;
    this.myName = me.name;
    this.opponentName = opp.name;
    this.opponentHeroId = opp.heroId;
    this.myPartnerHeroId = this.teamMode === '2v2' ? me.partnerHeroId ?? null : null;
    this.opponentPartnerHeroId = this.teamMode === '2v2' ? opp.partnerHeroId ?? null : null;

    this.p1Rounds = 0;
    this.p2Rounds = 0;
    this.roundNumber = 1;
    this.matchWinnerSlot = null;
    this.disconnected = false;
    this.resetRound(1, `HIỆP 1 — ${this.myName} VS ${this.opponentName}`);
  }

  public resetRound(roundNumber: number, banner: string): void {
    this.roundNumber = roundNumber;
    this.roundBanner = banner;
    this.roundBannerTimer = 2.1;
    this.roundCountdownTimer = 1.6;
    this.roundTransitionTimer = 0;
    this.roundKoSent = false;
    this.hostPendingNextRound = false;
    this.remoteTarget = null;
    this.sendAcc = 0;
    this.lastSentState = 'idle';
    this.lastRemoteSeq = -1;
    this.lastAppliedHpSeq = -1;
    this.remoteAnimLockTimer = 0;
    this.opponentEnergy = 50;
    this.opponentShield = 0;
    this.opponentStatusTag = null;
    this.opponentMeta = {};
    this.remoteLiveFx = [];
    this.remoteDomainSlow = 1;
    this.recentStunCount = 0;
    this.recentStunDecayTimer = 0;
  }

  public stop(): void {
    this.active = false;
    this.roomId = '';
    this.teamMode = '1v1';
    this.myPartnerHeroId = null;
    this.opponentPartnerHeroId = null;
    this.remoteTarget = null;
    this.roundBanner = null;
    this.matchWinnerSlot = null;
    this.disconnected = false;
  }

  public getMyRounds(): number {
    return this.mySlot === 'p1' ? this.p1Rounds : this.p2Rounds;
  }

  public getOpponentRounds(): number {
    return this.mySlot === 'p1' ? this.p2Rounds : this.p1Rounds;
  }

  public getWinsNeeded(): number {
    return Math.ceil(this.bestOf / 2);
  }

  public isInputLocked(): boolean {
    return this.roundCountdownTimer > 0 || this.roundTransitionTimer > 0 || this.matchWinnerSlot !== null;
  }

  public scalePvpStun(rawStun: number): number {
    if (rawStun <= 0) return 0;
    const mult = this.recentStunCount === 0 ? 1 : this.recentStunCount === 1 ? 0.65 : 0.35;
    this.recentStunCount = Math.min(3, this.recentStunCount + 1);
    this.recentStunDecayTimer = 4.2;
    return Math.min(1.5, rawStun * mult);
  }

  public tickTimers(rawDt: number): void {
    if (!this.active) return;

    if (this.roundCountdownTimer > 0) {
      this.roundCountdownTimer = Math.max(0, this.roundCountdownTimer - rawDt);
    }
    if (this.roundBannerTimer > 0) {
      this.roundBannerTimer = Math.max(0, this.roundBannerTimer - rawDt);
      if (this.roundBannerTimer <= 0 && !this.matchWinnerSlot) {
        this.roundBanner = null;
      }
    }
    if (this.recentStunDecayTimer > 0) {
      this.recentStunDecayTimer -= rawDt;
      if (this.recentStunDecayTimer <= 0) {
        this.recentStunCount = 0;
      }
    }

    if (this.roundTransitionTimer > 0) {
      this.roundTransitionTimer = Math.max(0, this.roundTransitionTimer - rawDt);
      if (this.roundTransitionTimer <= 0 && this.hostPendingNextRound && this.mySlot === 'p1' && !this.matchWinnerSlot) {
        this.hostPendingNextRound = false;
        const nextRound = this.roundNumber + 1;
        this.callbacks?.sendPacket({
          type: 'pvp_round_sync',
          action: 'next_round',
          p1Rounds: this.p1Rounds,
          p2Rounds: this.p2Rounds,
          roundNumber: nextRound,
          banner: `HIỆP ${nextRound}`,
        });
        this.callbacks?.onNextRoundSynced(nextRound);
      }
    }
  }

  // Coalesce catch-up ticks before building the expensive visual payload.
  // Discrete action, hit and VFX events still leave immediately.
  public shouldSendLocalState(dt: number, state: FighterState, draw: boolean): boolean {
    if (!this.active || !this.callbacks) return false;
    this.sendAcc += dt;
    return draw && (state !== this.lastSentState || this.sendAcc >= STATE_SEND_INTERVAL_SEC);
  }

  public sendLocalState(
    player: Fighter,
    shield: number,
    energy: number,
    meta: PvpHeroVisualMeta,
    fx?: PvpLiveFxItem[],
    domainSlow?: number,
    domainColor?: number
  ): void {
    if (!this.active || !this.callbacks) return;
    this.sendAcc = 0;
    this.lastSentState = player.state;
    this.seq++;

    const packet: PvpStatePacket = {
      type: 'pvp_state',
      seq: this.seq,
      x: Math.round(player.x * 10) / 10,
      y: Math.round(player.y * 10) / 10,
      vx: Math.round(player.vx),
      vy: Math.round(player.vy),
      facing: player.facing,
      scale: Math.round(player.scale * 100) / 100,
      state: player.state,
      stateTime: Math.round(player.stateTime * 1000) / 1000,
      stateDuration: Math.round(player.stateDuration * 1000) / 1000,
      dodgeDir: player.dodgeDir,
      dodgeStyle: player.dodgeStyle,
      deathStyle: player.deathStyle,
      hp: Math.max(0, Math.round(player.hp)),
      maxHp: Math.max(1, Math.round(player.maxHp)),
      shield: Math.max(0, Math.round(shield)),
      energy: Math.round(energy),
      invincible: player.invincibleTimer > 0 && (player.state === 'dodge' || player.invincibleTimer > 0.2),
      stunTimer: Math.round(player.stunTimer * 100) / 100,
      slowTimer: Math.round(player.slowTimer * 100) / 100,
      attackSlowTimer: Math.round((player.attackSlowTimer ?? 0) * 100) / 100,
      flashTimer: Math.round(player.flashTimer * 100) / 100,
      meta,
      fx: fx && fx.length > 0 ? fx : undefined,
      domainSlow: domainSlow && domainSlow < 0.99 ? domainSlow : undefined,
      domainColor: domainSlow && domainSlow < 0.99 ? domainColor : undefined,
    };
    this.callbacks.sendPacket(packet);
  }

  public sendAction(action: Omit<PvpActionPacket, 'type'>): void {
    if (!this.active || this.isInputLocked() || !this.callbacks) return;
    this.callbacks.sendPacket({ type: 'pvp_action', ...action });
  }

  public sendHit(hit: Omit<PvpHitPacket, 'type'>): void {
    if (!this.active || this.isInputLocked() || !this.callbacks) return;
    this.callbacks.sendPacket({ type: 'pvp_hit', ...hit });
  }

  public sendVfx(vfx: Omit<PvpVfxPacket, 'type'>): void {
    if (!this.active || !this.callbacks) return;
    this.callbacks.sendPacket({ type: 'pvp_vfx', ...vfx });
  }

  public sendEvade(x: number, y: number, perfect: boolean): void {
    if (!this.active || !this.callbacks) return;
    this.callbacks.sendPacket({ type: 'pvp_evade', x, y, perfect });
  }

  public sendParry(x: number, y: number, counterDmg: number): void {
    if (!this.active || !this.callbacks) return;
    this.callbacks.sendPacket({ type: 'pvp_parry', x, y, counterDmg });
  }

  public sendReflect(dmg: number, x: number, y: number): void {
    if (!this.active || !this.callbacks) return;
    this.callbacks.sendPacket({ type: 'pvp_reflect', dmg, x, y });
  }

  public notifyLocalPlayerKo(): void {
    if (this.replica || !this.active || this.roundKoSent || this.matchWinnerSlot) return;
    this.roundKoSent = true;
    if (this.mySlot === 'p1') {
      // Host resolves round immediately and syncs to p2
      this.hostResolveRoundKo('p1');
    } else {
      this.callbacks?.sendPacket({
        type: 'pvp_ko',
        loserSlot: 'p2',
        roundNumber: this.roundNumber,
      });
    }
  }

  public handlePacket(packet: PvpCombatPacket): void {
    if (!this.active) return;

    switch (packet.type) {
      case 'pvp_state': {
        if (packet.seq <= this.lastRemoteSeq && this.lastRemoteSeq - packet.seq < 200) {
          return;
        }
        this.lastRemoteSeq = packet.seq;
        this.remoteTarget = {
          ...packet,
          meta: packet.meta ?? {},
          receivedAt: performance.now(),
        };
        this.opponentEnergy = packet.energy;
        this.opponentShield = packet.shield;
        this.opponentMeta = packet.meta ?? {};
        this.opponentStatusTag = packet.meta?.statusTag ?? null;
        this.remoteLiveFx = packet.fx ?? [];
        this.remoteDomainSlow = packet.domainSlow ?? 1;
        this.remoteDomainColor = packet.domainColor ?? 0xf97316;
        return;
      }

      case 'pvp_action': {
        this.remoteAnimLockTimer = Math.min(0.65, Math.max(0.18, packet.duration * 0.85));
        this.callbacks?.onRemoteAction(packet);
        return;
      }

      case 'pvp_hit': {
        if (!this.isInputLocked()) {
          this.callbacks?.onIncomingHit(packet);
        }
        return;
      }

      case 'pvp_vfx': {
        this.callbacks?.onRemoteVfx(packet);
        return;
      }

      case 'pvp_evade': {
        this.callbacks?.onRemoteEvade(packet.x, packet.y, packet.perfect);
        return;
      }

      case 'pvp_parry': {
        this.callbacks?.onRemoteParry(packet.x, packet.y, packet.counterDmg);
        return;
      }

      case 'pvp_reflect': {
        this.callbacks?.onRemoteReflect(packet.dmg, packet.x, packet.y);
        return;
      }

      case 'pvp_ko': {
        if (this.mySlot === 'p1' && packet.roundNumber === this.roundNumber) {
          this.hostResolveRoundKo(packet.loserSlot);
        }
        return;
      }

      case 'pvp_round_sync': {
        this.p1Rounds = packet.p1Rounds;
        this.p2Rounds = packet.p2Rounds;
        if (packet.action === 'next_round') {
          this.callbacks?.onNextRoundSynced(packet.roundNumber);
        } else {
          const winnerSlot = packet.action === 'match_end' ? packet.winnerSlot ?? null : null;
          this.matchWinnerSlot = winnerSlot;
          this.roundBanner = packet.banner;
          this.roundBannerTimer = 2.4;
          this.roundTransitionTimer = winnerSlot ? 1.95 : 2.05;
          this.callbacks?.onRoundEndSynced(
            packet.p1Rounds,
            packet.p2Rounds,
            packet.roundNumber,
            packet.banner,
            winnerSlot
          );
        }
        return;
      }
    }
  }

  private hostResolveRoundKo(loserSlot: PvpSlot): void {
    if (this.roundTransitionTimer > 0 || this.matchWinnerSlot) return;
    const winnerSlot: PvpSlot = loserSlot === 'p1' ? 'p2' : 'p1';
    if (winnerSlot === 'p1') this.p1Rounds++;
    else this.p2Rounds++;

    const winsNeeded = this.getWinsNeeded();
    const isMatchEnd = this.p1Rounds >= winsNeeded || this.p2Rounds >= winsNeeded;
    const p1Name = this.mySlot === 'p1' ? this.myName : this.opponentName;
    const p2Name = this.mySlot === 'p2' ? this.myName : this.opponentName;
    const winName = winnerSlot === 'p1' ? p1Name : p2Name;

    const banner = isMatchEnd
      ? `${winName} CHIẾN THẮNG! (${this.p1Rounds} - ${this.p2Rounds})`
      : `K.O.! ${winName} THẮNG HIỆP (${this.p1Rounds} - ${this.p2Rounds})`;

    this.matchWinnerSlot = isMatchEnd ? winnerSlot : null;
    this.roundBanner = banner;
    this.roundBannerTimer = 2.5;
    this.roundTransitionTimer = isMatchEnd ? 1.95 : 2.05;
    this.hostPendingNextRound = !isMatchEnd;

    this.callbacks?.sendPacket({
      type: 'pvp_round_sync',
      action: isMatchEnd ? 'match_end' : 'round_end',
      p1Rounds: this.p1Rounds,
      p2Rounds: this.p2Rounds,
      roundNumber: this.roundNumber,
      winnerSlot: isMatchEnd ? winnerSlot : undefined,
      banner,
    });

    this.callbacks?.onRoundEndSynced(
      this.p1Rounds,
      this.p2Rounds,
      this.roundNumber,
      banner,
      isMatchEnd ? winnerSlot : null
    );
  }

  /**
   * Applies silky velocity-predicted interpolation to the remote opponent Fighter every frame!
   */
  public applyRemoteToFighter(remote: Fighter, dt: number, groundY: number, arenaLeft: number, arenaRight: number): void {
    const t = this.remoteTarget;
    if (!t) return;

    // Velocity-predicted target position (clamped to ~55ms ahead to avoid overshoot)
    const elapsedSec = Math.min(0.055, Math.max(0, (performance.now() - t.receivedAt) / 1000));
    const predX = Math.max(arenaLeft + 48, Math.min(arenaRight - 48, t.x + t.vx * elapsedSec));
    const predY = Math.min(groundY, t.y + t.vy * elapsedSec);

    const dx = predX - remote.x;
    const dy = predY - remote.y;
    const dist = Math.hypot(dx, dy);

    if (dist > BLINK_SNAP_DIST_PX) {
      // Teleport / Blink / Dash snap (Alkone R, ChinD petal blink, Chronos rewind, etc.)
      remote.x = predX;
      remote.y = predY;
    } else {
      const alpha = 1 - Math.exp(-INTERP_RATE * dt);
      remote.x += dx * alpha;
      remote.y += dy * alpha;
    }

    remote.vx = t.vx;
    remote.vy = t.vy;
    remote.facing = t.facing;
    remote.dodgeDir = t.dodgeDir ?? 1;
    remote.dodgeStyle = t.dodgeStyle;
    remote.deathStyle = t.deathStyle;
    remote.scale = t.scale;
    // Only sync authoritative remote HP when a NEW packet arrives, so local hit delta is never corrupted!
    if (t.seq !== this.lastAppliedHpSeq) {
      this.lastAppliedHpSeq = t.seq;
      remote.hp = t.hp;
      remote.maxHp = t.maxHp;
    }
    remote.invincibleTimer = t.invincible ? 0.12 : 0;
    remote.stunTimer = t.stunTimer;
    remote.slowTimer = t.slowTimer;
    remote.attackSlowTimer = t.attackSlowTimer ?? 0;
    if (t.flashTimer > remote.flashTimer) {
      remote.flashTimer = t.flashTimer;
    }

    if (this.remoteAnimLockTimer > 0) {
      this.remoteAnimLockTimer = Math.max(0, this.remoteAnimLockTimer - dt);
    }

    const passiveRemoteState =
      t.state === 'idle' || t.state === 'walk' || t.state === 'run' || t.state === 'jump' || t.state === 'fall';

    // Don't let an early 'idle'/'run' state packet cut off an active pvp_action attack/skill animation!
    if (this.remoteAnimLockTimer > 0 && passiveRemoteState) {
      remote.stateTime += dt;
    } else if (remote.state !== t.state) {
      remote.state = t.state;
      remote.stateTime = t.stateTime;
      remote.stateDuration = Math.max(0.05, t.stateDuration);
    } else {
      remote.stateDuration = Math.max(0.05, t.stateDuration);
      remote.stateTime += dt;
      const err = t.stateTime - remote.stateTime;
      if (Math.abs(err) > 0.08) {
        remote.stateTime = t.stateTime;
      } else {
        remote.stateTime += err * Math.min(1, dt * 10);
      }
    }
  }
}
