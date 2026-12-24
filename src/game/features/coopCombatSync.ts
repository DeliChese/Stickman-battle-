import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type {
  CoopActorNetState,
  CoopEnemyNetState,
  CoopGuestStatePacket,
  CoopHitReport,
  CoopHostSnapshotPacket,
  CoopHudSnapshot,
  CoopLaunchPayload,
  CoopPartyMember,
} from './coopLanTypes';

export const COOP_COMBAT_CONFIG = Object.freeze({
  enemyHpMult: 1.65,
  bossHpMult: 1.85,
  enemyDmgMult: 1.12,
  soulsBonusMult: 1.2,
  mobEmeraldDropChance: 0.08,
  bossEmeraldDropChance: 0.35,
  stageClearEmeraldChance: 0.45,
  aggroCommitMinSec: 1.8,
  aggroCommitMaxSec: 2.6,
  aggroSwitchDistanceLeadPx: 180,
  bleedoutSec: 18,
  reviveHoldSec: 2.2,
  reviveKeySpeedMult: 1.4, // Holding [F] speeds up rescue by 40%
  reviveRadiusPx: 95,
  reviveHpRatio: 0.45,
  reviveInvulnSec: 1.6,
  hostSnapshotHz: 25,
  guestStateHz: 30,
  interpRate: 22,
  disconnectTimeoutSec: 8.0,
});

/**
 * Rolls bonus Emerald drop for 2-player Co-op LAN kills / stage clears.
 */
export function rollCoopEmeraldDrop(params: {
  isBoss: boolean;
  isStageClear?: boolean;
  rng?: () => number;
}): { emeralds: number; notice: string | null } {
  const r = Math.min(0.999999999, Math.max(0, (params.rng ?? Math.random)()));
  if (params.isStageClear) {
    if (r >= COOP_COMBAT_CONFIG.stageClearEmeraldChance) return { emeralds: 0, notice: null };
    const emeralds = 2 + Math.floor((r / COOP_COMBAT_CONFIG.stageClearEmeraldChance) * 3); // 2..4
    return { emeralds, notice: `◆ RƠI THÊM +${emeralds} NGỌC LỤC BẢO (CO-OP)!` };
  }
  if (params.isBoss) {
    if (r >= COOP_COMBAT_CONFIG.bossEmeraldDropChance) return { emeralds: 0, notice: null };
    const emeralds = r < COOP_COMBAT_CONFIG.bossEmeraldDropChance * 0.5 ? 2 : 3;
    return { emeralds, notice: `◆ RƠI THÊM +${emeralds} NGỌC LỤC BẢO (BOSS CO-OP)!` };
  }
  if (r >= COOP_COMBAT_CONFIG.mobEmeraldDropChance) return { emeralds: 0, notice: null };
  return { emeralds: 1, notice: '◆ RƠI THÊM +1 NGỌC LỤC BẢO (CO-OP)!' };
}

/**
 * Scales enemy HP for 2-player Co-op LAN combat.
 */
export function scaleCoopEnemyStats(baseHp: number, isBoss: boolean): number {
  const mult = isBoss ? COOP_COMBAT_CONFIG.bossHpMult : COOP_COMBAT_CONFIG.enemyHpMult;
  return Math.max(1, Math.round(baseHp * mult));
}

/**
 * Scales enemy attack damage for 2-player Co-op LAN combat.
 */
export function scaleCoopEnemyDamage(baseDmg: number): number {
  return Math.max(1, Math.round(baseDmg * COOP_COMBAT_CONFIG.enemyDmgMult));
}

/**
 * Selects the nearest living, non-downed player for Host-side AI aggro.
 */
export function pickCoopAggroTarget<T extends { x: number; y: number; hp: number; downed?: boolean }>(
  enemyX: number,
  host: T,
  guest: T | null
): T {
  const hostAlive = host.hp > 0 && !host.downed;
  const guestAlive = Boolean(guest && guest.hp > 0 && !guest.downed);
  if (hostAlive && guestAlive && guest) {
    return Math.abs(guest.x - enemyX) < Math.abs(host.x - enemyX) ? guest : host;
  }
  if (guestAlive && guest) return guest;
  return host;
}

export interface CoopInterpolatableActor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  state: string;
  stateTime: number;
  hp: number;
  maxHp: number;
  flashTimer: number;
}

/**
 * Host-Authoritative 2-player Co-op LAN combat controller.
 * Encapsulates session lifecycle, scaling, hit queues, interpolation,
 * Downed/Bleedout/Revive state machine, and Pixi nameplate / rescue ring overlay.
 */
export class CoopCombatController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();
  private readonly nameLabel: Text;
  private readonly reviveLabel: Text;

  public active = false;
  public role: 'host' | 'guest' = 'host';
  public sessionId = '';
  public payload: CoopLaunchPayload | null = null;
  public partner: CoopPartyMember | null = null;

  public selfDowned = false;
  public selfBleedoutLeft = 0;
  public partnerDowned = false;
  public partnerBleedoutLeft = 0;
  public reviveProgress = 0;
  public revivingPartner = false;
  public beingRevived = false;
  public disconnected = false;
  public guestPendingFlash = false;
  public guestPendingKnockVx = 0;
  public guestPendingKnockVy = 0;

  private pendingGuestHits: CoopHitReport[] = [];
  private latestGuestState: CoopGuestStatePacket | null = null;
  private latestHostSnapshot: CoopHostSnapshotPacket | null = null;
  private enemyAggro = new Map<
    number,
    { slot: 'host' | 'guest'; lockLeft: number; retaliateSlot?: 'host' | 'guest' }
  >();
  private hostSendAcc = 0;
  private guestSendAcc = 0;
  private lastPacketAge = 0;
  private hostSeq = 0;
  private guestSeq = 0;
  private lastHostSeqReceived = 0;
  private lastGuestSeqReceived = 0;
  private receivedGuestHits: CoopHitReport[] = [];
  private lastKnownGuestState: CoopGuestStatePacket | null = null;
  private clock = 0;

  constructor() {
    this.container.eventMode = 'none';
    this.nameLabel = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'system-ui, sans-serif',
        fontSize: 12,
        fontWeight: '700',
        fill: 0xecfdf5,
        stroke: { color: 0x022c22, width: 3 },
      }),
    });
    this.nameLabel.anchor.set(0.5, 1);

    this.reviveLabel = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'system-ui, sans-serif',
        fontSize: 13,
        fontWeight: '800',
        fill: 0xfde047,
        stroke: { color: 0x09090b, width: 3.5 },
      }),
    });
    this.reviveLabel.anchor.set(0.5, 0.5);

    this.container.addChild(this.gfx);
    this.container.addChild(this.nameLabel);
    this.container.addChild(this.reviveLabel);
    this.nameLabel.visible = false;
    this.reviveLabel.visible = false;
  }

  public startSession(payload: CoopLaunchPayload, myClientId: string): void {
    this.stopSession();
    this.active = true;
    this.payload = payload;
    this.sessionId = payload.sessionId;
    const isHost = myClientId && payload.host.clientId === myClientId;
    this.role = isHost ? 'host' : 'guest';
    this.partner = this.role === 'host' ? payload.guest : payload.host;
    this.nameLabel.text = `[ĐỒNG ĐỘI · ${this.partner.name}]`;
    this.nameLabel.visible = true;
  }

  public stopSession(): void {
    this.active = false;
    this.payload = null;
    this.partner = null;
    this.sessionId = '';
    this.selfDowned = false;
    this.selfBleedoutLeft = 0;
    this.partnerDowned = false;
    this.partnerBleedoutLeft = 0;
    this.reviveProgress = 0;
    this.revivingPartner = false;
    this.beingRevived = false;
    this.disconnected = false;
    this.guestPendingFlash = false;
    this.guestPendingKnockVx = 0;
    this.guestPendingKnockVy = 0;
    this.pendingGuestHits = [];
    this.latestGuestState = null;
    this.latestHostSnapshot = null;
    this.enemyAggro.clear();
    this.hostSendAcc = 0;
    this.guestSendAcc = 0;
    this.lastPacketAge = 0;
    this.hostSeq = 0;
    this.guestSeq = 0;
    this.lastHostSeqReceived = 0;
    this.lastGuestSeqReceived = 0;
    this.receivedGuestHits = [];
    this.lastKnownGuestState = null;
    this.gfx.clear();
    this.nameLabel.visible = false;
    this.reviveLabel.visible = false;
  }

  public isHostActive(): boolean {
    return this.active && this.role === 'host';
  }

  public isGuestActive(): boolean {
    return this.active && this.role === 'guest';
  }

  public markEnemyHitBySlot(enemyId: number, slot: 'host' | 'guest', heavy: boolean): void {
    if (!this.isHostActive()) return;
    const entry = this.enemyAggro.get(enemyId);
    if (!entry) return;
    if (entry.slot !== slot) {
      entry.retaliateSlot = slot;
      if (heavy) entry.lockLeft = Math.min(entry.lockLeft, 0.25);
    }
  }

  public pruneEnemyAggro(aliveIds: ReadonlySet<number>): void {
    for (const id of this.enemyAggro.keys()) {
      if (!aliveIds.has(id)) this.enemyAggro.delete(id);
    }
  }

  /**
   * Zero-stutter dynamic multi-target Co-op aggro selector.
   * Balances enemies across both Host & Guest so squads don't dogpile P1,
   * commits to a chosen target for 1.8–2.6s to prevent oscillation/stutter,
   * and switches cleanly on heavy retaliation, proximity lead, or downed state.
   */
  public resolveCoopTargetSlot(
    enemyId: number,
    enemyX: number,
    dt: number,
    host: { x: number; hp: number; downed: boolean },
    guest: { x: number; hp: number; downed: boolean }
  ): 'host' | 'guest' {
    const hostAlive = host.hp > 0 && !host.downed;
    const guestAlive = guest.hp > 0 && !guest.downed;
    if (hostAlive && !guestAlive) {
      this.enemyAggro.set(enemyId, { slot: 'host', lockLeft: COOP_COMBAT_CONFIG.aggroCommitMinSec });
      return 'host';
    }
    if (guestAlive && !hostAlive) {
      this.enemyAggro.set(enemyId, { slot: 'guest', lockLeft: COOP_COMBAT_CONFIG.aggroCommitMinSec });
      return 'guest';
    }

    const distHost = Math.abs(host.x - enemyX);
    const distGuest = Math.abs(guest.x - enemyX);
    const commitDuration =
      COOP_COMBAT_CONFIG.aggroCommitMinSec +
      ((Math.abs(enemyId) % 5) / 4) *
        (COOP_COMBAT_CONFIG.aggroCommitMaxSec - COOP_COMBAT_CONFIG.aggroCommitMinSec);

    const countBySlot = (excludeId: number) => {
      let h = 0;
      let g = 0;
      for (const [id, st] of this.enemyAggro) {
        if (id === excludeId) continue;
        if (st.slot === 'host') h++;
        else g++;
      }
      return { hostCount: h, guestCount: g };
    };

    const existing = this.enemyAggro.get(enemyId);
    if (!existing) {
      const { hostCount, guestCount } = countBySlot(enemyId);
      let chosen: 'host' | 'guest';
      if (Math.abs(distHost - distGuest) < 220 && hostCount !== guestCount) {
        chosen = guestCount < hostCount ? 'guest' : 'host';
      } else {
        chosen = distGuest < distHost ? 'guest' : 'host';
      }
      this.enemyAggro.set(enemyId, { slot: chosen, lockLeft: commitDuration });
      return chosen;
    }

    existing.lockLeft = Math.max(0, existing.lockLeft - dt);
    const other: 'host' | 'guest' = existing.slot === 'host' ? 'guest' : 'host';
    const distCur = existing.slot === 'host' ? distHost : distGuest;
    const distOther = other === 'host' ? distHost : distGuest;

    // Early break ONLY on close heavy retaliation so targets never dither
    if (existing.lockLeft > 0) {
      if (existing.retaliateSlot === other && distOther <= 240 && existing.lockLeft <= 0.3) {
        existing.slot = other;
        existing.retaliateSlot = undefined;
        existing.lockLeft = commitDuration;
      }
      return existing.slot;
    }

    // Re-evaluate decisively once commit timer expires
    const { hostCount, guestCount } = countBySlot(enemyId);
    const curLoad = existing.slot === 'host' ? hostCount : guestCount;
    const otherLoad = other === 'host' ? hostCount : guestCount;
    const shouldSwitch =
      distOther + COOP_COMBAT_CONFIG.aggroSwitchDistanceLeadPx <= distCur ||
      existing.retaliateSlot === other ||
      curLoad - otherLoad >= 2;

    if (shouldSwitch) {
      existing.slot = other;
    }
    existing.retaliateSlot = undefined;
    existing.lockLeft = commitDuration;
    return existing.slot;
  }

  public nextHostSeq(): number {
    return ++this.hostSeq;
  }

  public nextGuestSeq(): number {
    return ++this.guestSeq;
  }

  public queueGuestHit(hit: CoopHitReport): void {
    if (!this.isGuestActive()) return;
    this.pendingGuestHits.push(hit);
  }

  public flushGuestHits(): CoopHitReport[] {
    if (!this.pendingGuestHits.length) return [];
    const out = this.pendingGuestHits;
    this.pendingGuestHits = [];
    return out;
  }

  public onReceiveGuestState(pkt: CoopGuestStatePacket): void {
    if (!this.isHostActive() || pkt.sessionId !== this.sessionId) return;
    if (Array.isArray(pkt.hits) && pkt.hits.length > 0) {
      this.receivedGuestHits.push(...pkt.hits);
    }
    if (this.lastGuestSeqReceived === 0 || pkt.seq > this.lastGuestSeqReceived) {
      this.lastGuestSeqReceived = pkt.seq;
      this.latestGuestState = pkt;
      this.lastKnownGuestState = pkt;
    }
    this.lastPacketAge = 0;
    this.disconnected = false;
  }

  public consumeGuestState(): CoopGuestStatePacket | null {
    const drainedHits = this.receivedGuestHits.length > 0 ? this.receivedGuestHits : [];
    if (drainedHits.length > 0) this.receivedGuestHits = [];

    if (this.latestGuestState) {
      const pkt = this.latestGuestState;
      this.latestGuestState = null;
      return drainedHits.length > 0 ? { ...pkt, hits: drainedHits } : { ...pkt, hits: [] };
    }
    if (drainedHits.length > 0 && this.lastKnownGuestState) {
      return { ...this.lastKnownGuestState, hits: drainedHits };
    }
    return null;
  }

  public onReceiveHostSnapshot(pkt: CoopHostSnapshotPacket): void {
    if (!this.isGuestActive() || pkt.sessionId !== this.sessionId) return;
    if (this.lastHostSeqReceived > 0 && pkt.seq <= this.lastHostSeqReceived) return;
    this.lastHostSeqReceived = pkt.seq;
    this.latestHostSnapshot = pkt;
    this.lastPacketAge = 0;
    this.disconnected = false;
  }

  public consumeHostSnapshot(): CoopHostSnapshotPacket | null {
    const pkt = this.latestHostSnapshot;
    this.latestHostSnapshot = null;
    return pkt;
  }

  public shouldSendHostSnapshot(dt: number): boolean {
    if (!this.isHostActive()) return false;
    this.hostSendAcc += dt;
    const interval = 1 / COOP_COMBAT_CONFIG.hostSnapshotHz;
    if (this.hostSendAcc >= interval) {
      this.hostSendAcc -= interval;
      return true;
    }
    return false;
  }

  public shouldSendGuestState(dt: number): boolean {
    if (!this.isGuestActive()) return false;
    this.guestSendAcc += dt;
    const interval = 1 / COOP_COMBAT_CONFIG.guestStateHz;
    if (this.guestSendAcc >= interval) {
      this.guestSendAcc -= interval;
      return true;
    }
    return false;
  }

  public tickConnectionWatchdog(dt: number): void {
    if (!this.active) return;
    this.clock += dt;
    this.lastPacketAge += dt;
    this.disconnected = this.lastPacketAge > COOP_COMBAT_CONFIG.disconnectTimeoutSec;
  }

  /**
   * Attempts to place one player into the Downed rescue state instead of instant Game Over.
   * Returns 'both_dead' when the partner is already downed or gone.
   */
  public tryEnterDownedState(which: 'self' | 'partner'): 'downed' | 'both_dead' {
    if (!this.active) return 'both_dead';
    if (which === 'self') {
      if (this.selfDowned) return 'downed';
      if (this.partnerDowned || this.disconnected) return 'both_dead';
      this.selfDowned = true;
      this.selfBleedoutLeft = COOP_COMBAT_CONFIG.bleedoutSec;
      this.reviveProgress = 0;
      return 'downed';
    } else {
      if (this.partnerDowned) return 'downed';
      if (this.selfDowned) return 'both_dead';
      this.partnerDowned = true;
      this.partnerBleedoutLeft = COOP_COMBAT_CONFIG.bleedoutSec;
      this.reviveProgress = 0;
      return 'downed';
    }
  }

  /**
   * Authoritative Host tick for Downed bleedout & proximity / [F]-boosted revive.
   */
  public stepReviveAndBleedout(
    dt: number,
    selfPos: { x: number; y: number },
    partnerPos: { x: number; y: number },
    holdingReviveKey: boolean,
    partnerHoldingReviveKey = false
  ): { selfRevived: boolean; partnerRevived: boolean; bothDead: boolean } {
    this.revivingPartner = false;
    this.beingRevived = false;
    let selfRevived = false;
    let partnerRevived = false;

    if (!this.active) return { selfRevived, partnerRevived, bothDead: false };

    if (this.selfDowned && this.partnerDowned) {
      return { selfRevived, partnerRevived, bothDead: true };
    }

    const dist = Math.hypot(selfPos.x - partnerPos.x, selfPos.y - partnerPos.y);
    const inRange = dist <= COOP_COMBAT_CONFIG.reviveRadiusPx;

    if (this.partnerDowned) {
      this.partnerBleedoutLeft = Math.max(0, this.partnerBleedoutLeft - dt);
      if (inRange && !this.selfDowned) {
        this.revivingPartner = true;
        const speed = holdingReviveKey ? COOP_COMBAT_CONFIG.reviveKeySpeedMult : 1;
        this.reviveProgress = Math.min(
          1,
          this.reviveProgress + (dt / COOP_COMBAT_CONFIG.reviveHoldSec) * speed
        );
        if (this.reviveProgress >= 1) {
          this.partnerDowned = false;
          this.partnerBleedoutLeft = 0;
          this.reviveProgress = 0;
          this.revivingPartner = false;
          partnerRevived = true;
        }
      } else {
        this.reviveProgress = Math.max(0, this.reviveProgress - dt * 0.45);
      }
      if (this.partnerDowned && this.partnerBleedoutLeft <= 0) {
        return { selfRevived, partnerRevived, bothDead: true };
      }
    } else if (this.selfDowned) {
      this.selfBleedoutLeft = Math.max(0, this.selfBleedoutLeft - dt);
      if (inRange && !this.partnerDowned) {
        this.beingRevived = true;
        const speed = partnerHoldingReviveKey ? COOP_COMBAT_CONFIG.reviveKeySpeedMult : 1;
        this.reviveProgress = Math.min(
          1,
          this.reviveProgress + (dt / COOP_COMBAT_CONFIG.reviveHoldSec) * speed
        );
        if (this.reviveProgress >= 1) {
          this.selfDowned = false;
          this.selfBleedoutLeft = 0;
          this.reviveProgress = 0;
          this.beingRevived = false;
          selfRevived = true;
        }
      } else {
        this.reviveProgress = Math.max(0, this.reviveProgress - dt * 0.45);
      }
      if (this.selfDowned && this.selfBleedoutLeft <= 0) {
        return { selfRevived, partnerRevived, bothDead: true };
      }
    } else {
      this.reviveProgress = 0;
    }

    return { selfRevived, partnerRevived, bothDead: false };
  }

  public interpolateActor(
    target: CoopInterpolatableActor,
    net: CoopActorNetState | CoopEnemyNetState,
    dt: number,
    syncHp = true
  ): void {
    const alpha = 1 - Math.exp(-COOP_COMBAT_CONFIG.interpRate * Math.min(dt, 0.05));
    const snapDist = Math.abs(net.x - target.x) > 420 || Math.abs(net.y - target.y) > 280;
    if (snapDist) {
      target.x = net.x;
      target.y = net.y;
    } else {
      target.x += (net.x - target.x) * alpha;
      target.y += (net.y - target.y) * alpha;
    }
    target.vx = net.vx;
    target.vy = net.vy;
    target.facing = net.facing;
    target.state = net.state;
    target.stateTime = net.stateTime;
    if (syncHp) {
      target.hp = net.hp;
      target.maxHp = Math.max(1, net.maxHp);
    } else if (net.maxHp > 0 && target.maxHp !== net.maxHp) {
      const ratio = Math.max(0, Math.min(1, target.hp / Math.max(1, target.maxHp)));
      target.maxHp = Math.max(1, net.maxHp);
      target.hp = Math.max(1, Math.round(target.maxHp * ratio));
    }
    if (net.flash) target.flashTimer = Math.max(target.flashTimer, 0.1);
  }

  public renderOverlay(
    selfPos: { x: number; y: number },
    partner: { x: number; y: number; hp: number; maxHp: number }
  ): void {
    const g = this.gfx;
    g.clear();
    if (!this.active || !this.partner) {
      this.nameLabel.visible = false;
      this.reviveLabel.visible = false;
      return;
    }

    // Floating teammate nameplate & compact HP bar
    const labelY = partner.y - 122;
    this.nameLabel.visible = true;
    this.nameLabel.position.set(partner.x, labelY - 8);
    const barW = 68;
    const barH = 6;
    const hpRatio = Math.max(0, Math.min(1, partner.hp / Math.max(1, partner.maxHp)));
    g.rect(partner.x - barW / 2, labelY - 5, barW, barH).fill({ color: 0x022c22, alpha: 0.85 });
    g.rect(partner.x - barW / 2 + 1, labelY - 4, (barW - 2) * hpRatio, barH - 2).fill({
      color: this.partnerDowned ? 0xf59e0b : 0x34d399,
      alpha: 0.95,
    });

    // Rescue ring when either player is downed
    const downedPos = this.partnerDowned ? partner : this.selfDowned ? selfPos : null;
    if (downedPos) {
      const pulse = 0.55 + 0.35 * Math.sin(this.clock * 8);
      const r = COOP_COMBAT_CONFIG.reviveRadiusPx;
      g.ellipse(downedPos.x, downedPos.y - 10, r, 26).fill({ color: 0x10b981, alpha: 0.12 * pulse });
      g.ellipse(downedPos.x, downedPos.y - 10, r, 26).stroke({
        color: this.reviveProgress > 0 ? 0xfde047 : 0x34d399,
        width: 3,
        alpha: 0.88 * pulse,
      });

      if (this.reviveProgress > 0) {
        const arcW = 86;
        g.rect(downedPos.x - arcW / 2, downedPos.y - 150, arcW, 8).fill({ color: 0x09090b, alpha: 0.9 });
        g.rect(downedPos.x - arcW / 2 + 1, downedPos.y - 149, (arcW - 2) * this.reviveProgress, 6).fill({
          color: 0xfde047,
          alpha: 0.98,
        });
      }

      this.reviveLabel.visible = true;
      this.reviveLabel.text = this.partnerDowned
        ? `HỒI SINH (${Math.ceil(this.partnerBleedoutLeft)}s) · [F]`
        : `CHỜ CỨU (${Math.ceil(this.selfBleedoutLeft)}s)`;
      this.reviveLabel.position.set(downedPos.x, downedPos.y - 166);
    } else {
      this.reviveLabel.visible = false;
    }
  }

  public buildHudSnapshot(partnerHp: number, partnerMaxHp: number): CoopHudSnapshot | null {
    if (!this.active || !this.partner) return null;
    return {
      active: true,
      role: this.role,
      sessionId: this.sessionId,
      partnerName: this.partner.name,
      partnerHeroId: this.partner.heroId,
      partnerHp: Math.max(0, Math.round(partnerHp)),
      partnerMaxHp: Math.max(1, Math.round(partnerMaxHp)),
      partnerDowned: this.partnerDowned,
      partnerBleedoutLeft: Math.ceil(this.partnerBleedoutLeft),
      selfDowned: this.selfDowned,
      selfBleedoutLeft: Math.ceil(this.selfBleedoutLeft),
      reviveProgress: Number(this.reviveProgress.toFixed(2)),
      revivingPartner: this.revivingPartner,
      beingRevived: this.beingRevived,
      scaleLabel: `Quái ×${COOP_COMBAT_CONFIG.enemyHpMult} · Boss ×${COOP_COMBAT_CONFIG.bossHpMult}`,
      disconnected: this.disconnected,
    };
  }
}
