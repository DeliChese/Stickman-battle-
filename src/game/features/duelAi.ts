import { Container, Graphics } from 'pixi.js';
import { CHARACTER_DEFINITIONS } from '../classes';
import { CharacterId, FighterState } from '../types';
import { DuelAiNewHeroesExtension } from './duelAiNewHeroes';
import { DuelAiWave2HeroesExtension } from './duelAiWave2Heroes';
import { JURAEN_E_ATTACK_SPEED_MULT, JURAEN_E_ATTACK_SPEED_SECONDS, JURAEN_E_STUN_SEC } from '../heroes/juraen';
import { KENSEI_DOMAIN_RUN_SPEED, KENSEI_GROUND_BASICS } from '../heroes/kensei';
import { DUEL_BOT_BALANCE, safeEvadeDirection } from './pveBalance';
import { KAZETSU_CC } from '../heroes/kazetsu';
import { KENSEI_Q } from '../heroes/kenseiQ';
import { TAKAYO_ROBOT_E_CD, TAKAYO_ROBOT_MOVE_MULT } from '../heroes/takayo';
import { DENRAI_E } from '../heroes/denrai';

export interface DuelActorView {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  scale: number;
  state: FighterState;
  stateTime: number;
  stateDuration: number;
  invincibleTimer: number;
  stunTimer: number;
  onGround: boolean;
}

export interface DuelUpdateContext {
  dt: number;
  attackSpeedMultiplier?: number;
  clock: number;
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  player: DuelActorView;
  playerHeroId: CharacterId;
  playerHidden?: boolean;
  playerCastingUlt: boolean;
  playerAttackingHeavy: boolean;
  ai: DuelActorView;
  setAiPosition: (x: number, y: number, vx: number, vy: number, facing: 1 | -1) => void;
  setAiState: (state: FighterState, duration: number, invincSec?: number) => void;
  triggerAiMelee: (heavy: boolean, kenseiBasic?: (typeof KENSEI_GROUND_BASICS)[number]) => void;
  /**
   * Thi triển chiêu bằng KIT DÙNG CHUNG (cùng hàm với người chơi). Trả về null nếu tướng
   * chưa chuyển sang kit dùng chung (khi đó duelAi tự xử lý bằng bản cũ).
   */
  castSharedSkill: (slot: 'E' | 'Q', dir: 1 | -1) => { label: string; duration: number } | null;
  canCastQ?: () => boolean;
  triggerAiDodge: (dir: 1 | -1) => void;
  damagePlayer: (
    rawDmg: number,
    knockbackX: number,
    knockbackY: number,
    heavy: boolean,
    stunSec?: number,
    tag?: string
  ) => void;
  triggerPlayerPerfectDodge: () => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  addShake: (amount: number) => void;
  pushEvent: (label: string) => void;
  playSlash: (comboStep: number) => void;
  playShoot: (heavy: boolean) => void;
  playDash: () => void;
  playBurst: () => void;
}

interface DuelProjectile {
  kind: 'bullet' | 'sword' | 'dagger' | 'spear' | 'pouch' | 'cyclone';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  radius: number;
  damage: number;
  color: number;
  coreColor: number;
  life: number;
  heavy: boolean;
  stunSec: number;
  tag?: string;
  isHeadshotSpear?: boolean;
  gravity?: number;
  trail: Array<{ x: number; y: number }>;
}

interface RoninQSeq {
  active: boolean;
  phase: 'rise' | 'hover' | 'slam';
  timer: number;
  swordsSummoned: number;
  swordLaunchAcc: number;
  hoverSwords: Array<{ offsetX: number; offsetY: number; angle: number; launched: boolean }>;
}

interface KazetsuQSeq {
  active: boolean;
  cx: number;
  timer: number;
  duration: number;
  slashesLeft: number;
  slashAcc: number;
  hitCd: number;
}

interface AetherBeamSeq {
  active: boolean;
  angle: number;
  dir: 1 | -1;
  timer: number;
  duration: number;
  hitCd: number;
}

interface LightningStrikeVfx {
  x: number;
  delay: number;
  maxDelay: number;
  activeTime: number;
  damage: number;
  hitDone: boolean;
  seed: number;
}

interface DenraiCoinSeq {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  timer: number;
  shot: boolean;
  ricochetBeam: { x1: number; y1: number; cx: number; cy: number; x2: number; y2: number; life: number } | null;
}

interface AlkoneDaggerGround {
  x: number;
  y: number;
  angle: number;
  life: number;
}

interface ChindQSeq {
  active: boolean;
  petals: Array<{ x: number; y: number; vx: number; vy: number; rot: number }>;
  blinksLeft: number;
  blinkTimer: number;
}

interface ChindRadarE {
  active: boolean;
  timer: number;
  angle: number;
  facing: 1 | -1;
  firedChain: { x1: number; y1: number; x2: number; y2: number; life: number } | null;
}

interface GNyxPuppetAction {
  mode: 'orbit' | 'throw' | 'pull';
  targetX: number;
  timer: number;
  duration: number;
  hitDone: boolean;
}

interface JuraenHookSeq {
  active: boolean;
  phase: 'extend' | 'pull';
  tipX: number;
  tipY: number;
  startX: number;
  timer: number;
  duration: number;
}

interface JuraenQWindup {
  active: boolean;
  timer: number;
  facing: 1 | -1;
  radarAngle: number;
}

interface MujinkafuQSeq {
  active: boolean;
  phase: 'carve' | 'replay';
  timer: number;
  strokes: Array<{ x1: number; y1: number; x2: number; y2: number; replayed: boolean; hitDone: boolean }>;
  intersections: Array<{ x: number; y: number }>;
  replayIdx: number;
  replayAcc: number;
}

interface TransientSlashVfx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
  width: number;
  life: number;
  maxLife: number;
}

interface AiLeapState {
  active: boolean;
  startX: number;
  startY: number;
  targetX: number;
  peakHeight: number;
  timer: number;
  duration: number;
}

function pointToSegDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const abx = x2 - x1;
  const aby = y2 - y1;
  const lenSq = abx * abx + aby * aby || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * abx + (py - y1) * aby) / lenSq));
  return Math.hypot(px - (x1 + abx * t), py - (y1 + aby * t));
}

export class DuelAiController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();
  public readonly newHeroes = new DuelAiNewHeroesExtension();
  public readonly wave2Heroes = new DuelAiWave2HeroesExtension();

  // Best-of-3 match state
  public opponentId: CharacterId = 'denrai';
  public playerRounds = 0;
  public aiRounds = 0;
  public roundNumber = 1;
  public roundBanner: string | null = null;
  public roundBannerTimer = 0;
  public roundTransitionTimer = 0;
  public matchWinner: 'player' | 'ai' | null = null;

  // Opponent Hero Combat State
  public energy = 45;
  public readonly maxEnergy = 100;
  public skillECd = 2.0;
  public skillQCd = 4.5;
  public dodgeCd = 0.8;
  public jumpCd = 1.2;
  public attackCd = 0.55;
  private kenseiBasicStep = 0;
  private kenseiChainUntil = 0;
  public statusLabel: string | null = null;
  private statusLabelTimer = 0;

  // Exposed visual flags for FighterRenderer
  public juraenForm: 'lance' | 'cannon' = 'lance';
  public juraenHasLance = true;
  private juraenAttackSpeedTimer = 0;
  public chindSwordMode = false;
  public denraiStealthTimer = 0;

  // Hero-specific buff & choreographed skill sequences
  private formSwitchTimer = 4.2;
  private juraenDisarmTimer = 0;
  private alkoneRageTimer = 0;
  private aetherShieldTimer = 0;
  private kazetsuWindTimer = 0;
  private gnyxStageTimer = 0;
  private roninResistTimer = 0;
  /** > 0 khi AI đang chạy một chiêu từ SHARED_SKILL_KITS (khóa quyết định mới). */
  private sharedSkillLockTimer = 0;
  private denraiGlintTimer = 0;

  private roninQ: RoninQSeq = {
    active: false,
    phase: 'rise',
    timer: 0,
    swordsSummoned: 0,
    swordLaunchAcc: 0,
    hoverSwords: [],
  };
  private kazetsuQ: KazetsuQSeq = {
    active: false,
    cx: 0,
    timer: 0,
    duration: 1.55,
    slashesLeft: 0,
    slashAcc: 0,
    hitCd: 0,
  };
  private aetherBeam: AetherBeamSeq = {
    active: false,
    angle: 0,
    dir: 1,
    timer: 0,
    duration: 1.35,
    hitCd: 0,
  };
  private lightningStrikes: LightningStrikeVfx[] = [];
  private denraiCoin: DenraiCoinSeq = {
    active: false,
    x: 0,
    y: 0,
    vy: 0,
    timer: 0,
    shot: false,
    ricochetBeam: null,
  };
  private alkoneDaggers: AlkoneDaggerGround[] = [];
  private alkonePendingBlinkTimer = 0;
  private chindQ: ChindQSeq = { active: false, petals: [], blinksLeft: 0, blinkTimer: 0 };
  private chindE: ChindRadarE = { active: false, timer: 0, angle: 0, facing: -1, firedChain: null };
  private gnyxPuppetX = 0;
  private gnyxPuppetY = 0;
  private gnyxPuppetAttackCd = 1.8;
  private gnyxAction: GNyxPuppetAction = { mode: 'orbit', targetX: 0, timer: 0, duration: 0.4, hitDone: false };
  private juraenHook: JuraenHookSeq = { active: false, phase: 'extend', tipX: 0, tipY: 0, startX: 0, timer: 0, duration: 0.14 };
  private juraenQWindup: JuraenQWindup = { active: false, timer: 0, facing: -1, radarAngle: -0.25 };
  private mujinkafuAfterimage: { x: number; y: number; timer: number } | null = null;
  private mujinkafuQ: MujinkafuQSeq = {
    active: false,
    phase: 'carve',
    timer: 0,
    strokes: [],
    intersections: [],
    replayIdx: 0,
    replayAcc: 0,
  };
  private aiLeap: AiLeapState = {
    active: false,
    startX: 0,
    startY: 0,
    targetX: 0,
    peakHeight: 220,
    timer: 0,
    duration: 0.65,
  };

  // Anti-stunlock diminishing returns (PvP fairness!)
  private aiRecentStuns = 0;
  private aiStunDecayTimer = 0;
  private playerRecentStuns = 0;
  private playerStunDecayTimer = 0;
  private clashCooldown = 0;

  // Active projectiles & crisp slash trails
  private projectiles: DuelProjectile[] = [];
  private slashes: TransientSlashVfx[] = [];

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
  }

  public startNewMatch(opponentId: CharacterId): void {
    this.opponentId = opponentId;
    this.playerRounds = 0;
    this.aiRounds = 0;
    this.roundNumber = 1;
    this.matchWinner = null;
    this.resetRoundState(`ROUND 1 — VS ${CHARACTER_DEFINITIONS[opponentId].name}!`);
  }

  public resetRoundState(banner: string): void {
    this.energy = 45;
    this.skillECd = 1.8;
    this.skillQCd = 4.0;
    this.dodgeCd = 0.8;
    this.jumpCd = 1.0;
    this.attackCd = 0.7;
    this.kenseiBasicStep = 0;
    this.kenseiChainUntil = 0;
    this.statusLabel = null;
    this.statusLabelTimer = 0;
    this.juraenForm = 'lance';
    this.juraenHasLance = true;
    this.juraenAttackSpeedTimer = 0;
    this.juraenDisarmTimer = 0;
    this.chindSwordMode = false;
    this.denraiStealthTimer = 0;
    this.formSwitchTimer = 3.8;
    this.alkoneRageTimer = 0;
    this.aetherShieldTimer = 0;
    this.kazetsuWindTimer = 0;
    this.gnyxStageTimer = 0;
    this.roninResistTimer = 0;
    this.sharedSkillLockTimer = 0;
    this.roninQ.hoverSwords = [];
    this.kazetsuQ.active = false;
    this.aetherBeam.active = false;
    this.lightningStrikes = [];
    this.denraiCoin.active = false;
    this.denraiCoin.ricochetBeam = null;
    this.alkoneDaggers = [];
    this.alkonePendingBlinkTimer = 0;
    this.chindQ.active = false;
    this.chindQ.petals = [];
    this.chindE.active = false;
    this.chindE.firedChain = null;
    this.gnyxPuppetX = 0;
    this.gnyxPuppetY = 0;
    this.gnyxPuppetAttackCd = 1.6;
    this.gnyxAction.mode = 'orbit';
    this.juraenHook.active = false;
    this.juraenQWindup.active = false;
    this.mujinkafuAfterimage = null;
    this.mujinkafuQ.active = false;
    this.mujinkafuQ.strokes = [];
    this.mujinkafuQ.intersections = [];
    this.newHeroes.reset();
    this.wave2Heroes.reset();
    this.aiLeap.active = false;
    this.aiRecentStuns = 0;
    this.aiStunDecayTimer = 0;
    this.playerRecentStuns = 0;
    this.playerStunDecayTimer = 0;
    this.clashCooldown = 0;
    this.projectiles = [];
    this.slashes = [];
    this.roundBanner = banner;
    this.roundBannerTimer = 1.9;
    this.roundTransitionTimer = 0;
    this.gfx.clear();
  }

  public clearAll(): void {
    this.projectiles = [];
    this.slashes = [];
    this.lightningStrikes = [];
    this.alkoneDaggers = [];
    this.chindQ.petals = [];
    this.roundBanner = null;
    this.roundTransitionTimer = 0;
    this.roninQ.active = false;
    this.kazetsuQ.active = false;
    this.aetherBeam.active = false;
    this.denraiCoin.active = false;
    this.chindQ.active = false;
    this.chindE.active = false;
    this.juraenHook.active = false;
    this.juraenQWindup.active = false;
    this.mujinkafuQ.active = false;
    this.aiLeap.active = false;
    this.mujinkafuAfterimage = null;
    this.gfx.clear();
  }

  /** Tells engine.ts to pause gravity while AI is performing an aerial choreographed ultimate! */
  public isAiGravitySuspended(): boolean {
    return (
      (this.roninQ.active && (this.roninQ.phase === 'rise' || this.roninQ.phase === 'hover')) ||
      this.kazetsuQ.active ||
      this.aiLeap.active ||
      (this.mujinkafuQ.active && this.mujinkafuQ.phase === 'carve')
    );
  }

  public isBuffActive(hero: CharacterId): boolean {
    switch (hero) {
      case 'alkone':
        return this.alkoneRageTimer > 0;
      case 'aether':
        return this.aetherShieldTimer > 0;
      case 'kazetsu':
        return this.kazetsuWindTimer > 0;
      case 'gnyx':
        return this.gnyxStageTimer > 0;
      case 'ronin':
        return this.roninResistTimer > 0;
      case 'denrai':
        return this.denraiGlintTimer > 0;
      case 'takayo':
        return this.newHeroes.isTakayoRobot();
      case 'oceanor':
        return this.newHeroes.isOceanorShark();
      case 'kensei':
        return this.wave2Heroes.isKenseiDomain();
      case 'chronos':
        return this.wave2Heroes.isChronosTimeStop();
      default:
        return false;
    }
  }

  public computeDiminishedAiStun(requestedSec: number): { duration: number; brokeOut: boolean } {
    const scales = [1.0, 0.6, 0.25, 0];
    const scale = scales[Math.min(scales.length - 1, this.aiRecentStuns)];
    this.aiRecentStuns++;
    this.aiStunDecayTimer = 5.0;
    if (scale <= 0) return { duration: 0, brokeOut: true };
    return { duration: requestedSec * scale, brokeOut: false };
  }

  public computeDiminishedPlayerStun(requestedSec: number): number {
    if (requestedSec <= 0) return 0;
    const scales = [1.0, 0.6, 0.25, 0];
    const scale = scales[Math.min(scales.length - 1, this.playerRecentStuns)];
    this.playerRecentStuns++;
    this.playerStunDecayTimer = 5.0;
    return requestedSec * scale;
  }

  public getJuraenAttackSpeed(): number {
    return this.juraenAttackSpeedTimer > 0 ? JURAEN_E_ATTACK_SPEED_MULT : 1;
  }

  public onAiDamaged(amount: number): void {
    this.energy = Math.min(this.maxEnergy, this.energy + Math.max(3, amount * 0.24));
  }

  public setStatus(label: string, sec = 1.6): void {
    this.statusLabel = label;
    this.statusLabelTimer = sec;
  }

  public update(ctx: DuelUpdateContext): void {
    const { dt, clock, player, ai } = ctx;
    const hero = CHARACTER_DEFINITIONS[this.opponentId];
    const accent = hero.palette.outline;

    if (this.roundBannerTimer > 0) {
      this.roundBannerTimer = Math.max(0, this.roundBannerTimer - dt);
      if (this.roundBannerTimer <= 0 && this.roundTransitionTimer <= 0) this.roundBanner = null;
    }
    if (this.statusLabelTimer > 0) {
      this.statusLabelTimer = Math.max(0, this.statusLabelTimer - dt);
      if (this.statusLabelTimer <= 0) this.statusLabel = null;
    }
    if (this.clashCooldown > 0) this.clashCooldown = Math.max(0, this.clashCooldown - dt);
    if (this.aiStunDecayTimer > 0) {
      this.aiStunDecayTimer -= dt;
      if (this.aiStunDecayTimer <= 0) this.aiRecentStuns = 0;
    }
    if (this.playerStunDecayTimer > 0) {
      this.playerStunDecayTimer -= dt;
      if (this.playerStunDecayTimer <= 0) this.playerRecentStuns = 0;
    }

    // Always update projectiles, lightning, slashes, coins, petals even during hit reactions!
    this.updateProjectilesAndVfx(ctx);

    if (this.roundTransitionTimer > 0 || ai.state === 'death' || player.state === 'death') {
      this.render(ctx);
      return;
    }

    // Cooldowns & buffs
    this.skillECd = Math.max(0, this.skillECd - dt * DUEL_BOT_BALANCE.cooldownRate);
    this.skillQCd = Math.max(0, this.skillQCd - dt);
    this.dodgeCd = Math.max(0, this.dodgeCd - dt * DUEL_BOT_BALANCE.cooldownRate);
    this.jumpCd = Math.max(0, this.jumpCd - dt);
    this.attackCd = Math.max(0, this.attackCd - dt * (ctx.attackSpeedMultiplier ?? 1) *
      (this.opponentId === 'kensei' ? 1 : DUEL_BOT_BALANCE.cooldownRate));
    this.juraenAttackSpeedTimer = Math.max(0, this.juraenAttackSpeedTimer - dt);
    if (this.alkoneRageTimer > 0) this.alkoneRageTimer = Math.max(0, this.alkoneRageTimer - dt);
    if (this.aetherShieldTimer > 0) this.aetherShieldTimer = Math.max(0, this.aetherShieldTimer - dt);
    if (this.kazetsuWindTimer > 0) this.kazetsuWindTimer = Math.max(0, this.kazetsuWindTimer - dt);
    if (this.gnyxStageTimer > 0) this.gnyxStageTimer = Math.max(0, this.gnyxStageTimer - dt);
    if (this.roninResistTimer > 0) this.roninResistTimer = Math.max(0, this.roninResistTimer - dt);
    if (this.denraiGlintTimer > 0) this.denraiGlintTimer = Math.max(0, this.denraiGlintTimer - dt);
    if (this.denraiStealthTimer > 0) this.denraiStealthTimer = Math.max(0, this.denraiStealthTimer - dt);
    if (this.juraenDisarmTimer > 0) {
      this.juraenDisarmTimer = Math.max(0, this.juraenDisarmTimer - dt);
      if (this.juraenDisarmTimer <= 0) this.juraenHasLance = true;
    }
    this.energy = Math.min(this.maxEnergy, this.energy + dt * 9.5 * hero.stats.energyGainMult);
    this.newHeroes.update(ctx);
    this.wave2Heroes.update(ctx);

    // Update active hero choreographed sequences (return early if controlling AI body!)
    if (this.updateActiveHeroSequences(ctx)) {
      this.render(ctx);
      return;
    }

    // Skip decision-making if hit / stunned / dodging
    const busyStates: FighterState[] = ['hit', 'knockback', 'getup', 'stunned', 'impaled', 'grabbed', 'thrown', 'dodge'];
    if (busyStates.includes(ai.state)) {
      this.sharedSkillLockTimer = 0;
      this.render(ctx);
      return;
    }

    // Đang thi triển chiêu dùng chung: engine tự lo lướt/hitbox/VFX, AI chỉ đứng ngoài chờ xong.
    if (this.sharedSkillLockTimer > 0) {
      if (ai.state === 'idle' || ai.state === 'run' || ai.state === 'fall') {
        this.sharedSkillLockTimer = 0;
      } else {
        this.sharedSkillLockTimer = Math.max(0, this.sharedSkillLockTimer - dt);
        this.render(ctx);
        return;
      }
    }

    if (this.opponentId === 'kensei' && ai.state.startsWith('kenseiAttack')) {
      this.render(ctx);
      return;
    }

    if (ctx.playerHidden) {
      ctx.setAiPosition(ai.x, ai.y, 0, ai.vy, ai.facing);
      this.render(ctx);
      return;
    }

    const dx = player.x - ai.x;
    const dist = Math.abs(dx);
    const dirToPlayer: 1 | -1 = dx >= 0 ? 1 : -1;

    // 0. CLASH DETECTION
    if (
      this.clashCooldown <= 0 &&
      ctx.playerAttackingHeavy &&
      dist < 105 &&
      ai.stateTime < 0.25 &&
      ai.state !== 'idle' &&
      ai.state !== 'run'
    ) {
      this.clashCooldown = 1.6;
      const midX = (player.x + ai.x) * 0.5;
      ctx.spawnAuraRing(midX, ctx.groundY - 52, 0xfef08a, 130);
      ctx.spawnFloatingText(midX, ctx.groundY - 125, '⚡ VA CHIÊU (CLASH)!', 0xfef08a, 24);
      ctx.addShake(18);
      ctx.playBurst();
      ctx.pushEvent('⚡ VA CHIÊU — CLASH!');
      ctx.setAiPosition(ai.x - dirToPlayer * 55, ai.y, -dirToPlayer * 380, -120, dirToPlayer);
      this.render(ctx);
      return;
    }

    // 1. REACTIVE PVP COUNTERPLAY when player casts Q or heavy attack!
    if ((ctx.playerCastingUlt || (ctx.playerAttackingHeavy && dist < 175)) && this.dodgeCd <= 0) {
      if (this.opponentId === 'denrai' && ctx.playerCastingUlt && this.energy >= 70 && this.skillQCd <= 0) {
        this.castSignatureQ(ctx, dirToPlayer, dist);
        this.render(ctx);
        return;
      }
      const evadeDir = safeEvadeDirection(ai.x, player.x, ctx.arenaLeft, ctx.arenaRight, () => true);
      if (!evadeDir) { this.render(ctx); return; }
      this.dodgeCd = this.opponentId === 'mujinkafu' || this.opponentId === 'kazetsu' ? 1.7 : 2.35;
      ctx.triggerAiDodge(evadeDir);
      this.energy = Math.min(this.maxEnergy, this.energy + 12);
      this.setStatus('NÉ CHIÊU!', 0.9);
      this.render(ctx);
      return;
    }

    // Juraen AI form switching
    if (this.opponentId === 'juraen') {
      this.formSwitchTimer -= dt;
      if (this.formSwitchTimer <= 0) {
        this.formSwitchTimer = 4.2 + Math.random() * 2.2;
        this.juraenForm = dist > 260 ? 'cannon' : 'lance';
        ctx.setAiState('juraenTransform', 0.24);
        ctx.spawnAuraRing(ai.x, ai.y - 48, this.juraenForm === 'cannon' ? 0xfacc15 : 0x14b8a6, 68);
      }
    }

    // 2. SIGNATURE ULTIMATE [Q]
    const kenseiFreeQ = this.opponentId === 'kensei';
    if ((kenseiFreeQ || this.energy >= this.maxEnergy) && this.skillQCd <= 0 &&
      (!kenseiFreeQ || (this.wave2Heroes.kenseiDomainTimer <= 0 && this.attackCd <= 0)) &&
      dist < (this.opponentId === 'boeshoko' ? 190 : this.opponentId === 'centone' ? 830 : 780) && (ctx.canCastQ?.() ?? true)) {
      this.castSignatureQ(ctx, dirToPlayer, dist);
      this.render(ctx);
      return;
    }

    // 3. SIGNATURE SKILL [E]
    const eRange = this.opponentId === 'boeshoko' ? 230 : this.opponentId === 'centone' ? 300 : 660;
    if (this.skillECd <= 0 && dist < eRange && Math.random() < dt * 2.5) {
      this.castSignatureE(ctx, dirToPlayer, dist);
      this.render(ctx);
      return;
    }

    // 4. SPACING, RANGED HARASS & MELEE COMBOS
    const isRangedHero =
      this.opponentId === 'centone' ||
      this.opponentId === 'denrai' ||
      this.opponentId === 'aether' ||
      this.opponentId === 'huyiyang' ||
      this.opponentId === 'chronos' ||
      (this.opponentId === 'juraen' && this.juraenForm === 'cannon');

    const desiredRange = isRangedHero ? 360 : this.opponentId === 'gnyx' ? 220 : 94;
    const moveSpd = hero.stats.moveSpeed * DUEL_BOT_BALANCE.moveSpeed * (this.alkoneRageTimer > 0 ? 1.18 : 0.94) *
      (this.newHeroes.isTakayoRobot() ? TAKAYO_ROBOT_MOVE_MULT : 1) *
      (this.wave2Heroes.isKenseiDomain() ? KENSEI_DOMAIN_RUN_SPEED : 1) *
      (this.denraiStealthTimer > 0 ? DENRAI_E.moveMultiplier : 1);

    if (isRangedHero) {
      if (dist < 190) {
        ctx.setAiPosition(ai.x, ai.y, -dirToPlayer * moveSpd * 0.95, ai.vy, dirToPlayer);
        if (ai.onGround && this.jumpCd <= 0 && Math.random() < dt * 2.2) {
          this.jumpCd = 2.0;
          ctx.setAiPosition(ai.x, ai.y, -dirToPlayer * moveSpd, -520, dirToPlayer);
        }
      } else if (dist > (this.opponentId === 'centone' ? 385 : 480)) {
        ctx.setAiPosition(ai.x, ai.y, dirToPlayer * moveSpd * 0.9, ai.vy, dirToPlayer);
      } else {
        ctx.setAiPosition(ai.x, ai.y, ai.vx * 0.82, ai.vy, dirToPlayer);
      }

      if (this.opponentId === 'centone') {
        if (this.attackCd <= 0 && dist < 540 && Math.abs(ai.y - player.y) < 48) {
          ctx.triggerAiMelee(Math.random() < 0.33);
          this.attackCd = 0.72;
          this.energy = Math.min(this.maxEnergy, this.energy + 7);
        }
      } else if (this.attackCd <= 0 && dist < 680) {
        this.attackCd = this.opponentId === 'denrai' ? 0.62 : 0.78;
        const speed = this.opponentId === 'denrai' ? 1080 : this.opponentId === 'juraen' ? 1200 : 720;
        const dy = player.y - 48 - (ai.y - 50);
        const len = Math.hypot(dx, dy) || 1;
        if (this.opponentId === 'denrai') {
          ctx.setAiState(ai.onGround ? 'denraiShoot' : 'denraiAirShoot', 0.34);
        } else if (this.opponentId === 'aether') {
          ctx.setAiState(ai.onGround ? 'aetherThrow' : 'aetherAirThrow', 0.38);
        } else if (this.opponentId === 'juraen') {
          ctx.setAiState(ai.onGround ? 'juraenCannonShot' : 'juraenAirCannon', 0.34);
        } else if (this.opponentId === 'chronos') {
          ctx.setAiState(ai.onGround ? 'chronosCast' : 'chronosAirCast', 0.36);
        }
        this.projectiles.push({
          kind: this.opponentId === 'aether' ? 'pouch' : 'bullet',
          x: ai.x + dirToPlayer * 26,
          y: ai.y - 50,
          vx: (dx / len) * speed,
          vy: this.opponentId === 'aether' ? (dy / len) * speed - 120 : (dy / len) * speed,
          angle: Math.atan2(dy, dx),
          spin: this.opponentId === 'aether' ? 10 : 0,
          radius: this.opponentId === 'aether' ? 16 : 11,
          damage: this.opponentId === 'aether' ? 17 : 15,
          color: accent,
          coreColor: hero.palette.slashCore,
          life: 1.35,
          heavy: false,
          stunSec: 0,
          gravity: this.opponentId === 'aether' ? 420 : 0,
          trail: [],
        });
        ctx.playShoot(false);
        this.energy = Math.min(this.maxEnergy, this.energy + 7);
      }
    } else {
      if (dist > desiredRange + 25) {
        ctx.setAiPosition(ai.x, ai.y, dirToPlayer * moveSpd, ai.vy, dirToPlayer);
        if (ai.onGround && dist > 180 && dist < 340 && this.jumpCd <= 0 && Math.random() < dt * 1.1) {
          this.jumpCd = 2.6;
          ctx.setAiPosition(ai.x, ai.y, dirToPlayer * (moveSpd * 1.15), -560, dirToPlayer);
        }
      } else if (this.attackCd <= 0) {
        if (this.opponentId === 'kensei') {
          if (ctx.clock > this.kenseiChainUntil) this.kenseiBasicStep = 0;
          const basic = KENSEI_GROUND_BASICS[this.kenseiBasicStep];
          this.kenseiBasicStep = (this.kenseiBasicStep + 1) % KENSEI_GROUND_BASICS.length;
          this.kenseiChainUntil = ctx.clock + 1;
          ctx.triggerAiMelee(basic === 'kenseiAttack3', basic);
          this.render(ctx);
          return;
        }
        const heavy = Math.random() < 0.35;
        this.attackCd = (heavy ? 0.85 : 0.48 / hero.stats.attackSpeedMult) / this.getJuraenAttackSpeed();
        ctx.triggerAiMelee(heavy);
        // Kazetsu Wind Cyclone proc on heavy strikes!
        if (this.opponentId === 'kazetsu' && heavy) {
          this.projectiles.push({
            kind: 'cyclone',
            x: ai.x + dirToPlayer * 35,
            y: ctx.groundY - 48,
            vx: dirToPlayer * 620,
            vy: 0,
            angle: 0,
            spin: 12,
            radius: 34,
            damage: 16,
            color: 0xbef264,
            coreColor: 0xffffff,
            life: 0.75,
            heavy: false,
            stunSec: 0,
            tag: 'LỐC XOÁY!',
            trail: [],
          });
        }
        this.energy = Math.min(this.maxEnergy, this.energy + 9);
      }
    }

    this.render(ctx);
  }

  /** Updates active choreographed hero skills (returns true if AI body is locked in an active sequence). */
  private updateActiveHeroSequences(ctx: DuelUpdateContext): boolean {
    const { dt, clock, ai, player } = ctx;
    const dir: 1 | -1 = player.x >= ai.x ? 1 : -1;

    // 1. RONIN Q — Authentic Aerial Jump + Hover + 10 Flaming Curved Swords + Ground Slam!
    if (this.roninQ.active) {
      const rq = this.roninQ;
      rq.timer += dt;
      if (rq.phase === 'rise') {
        const t = Math.min(1, rq.timer / 0.28);
        const curY = ctx.groundY - 225 * Math.sin(t * Math.PI * 0.5);
        ctx.setAiPosition(ai.x, curY, 0, 0, dir);
        if (t >= 1) {
          rq.phase = 'hover';
          rq.timer = 0;
          rq.swordLaunchAcc = 0;
          // Summon 15 curved flaming swords fanned overhead!
          rq.hoverSwords = [];
          for (let i = 0; i < 15; i++) {
            const frac = (i / 14) * 2 - 1; // -1..1
            rq.hoverSwords.push({
              offsetX: frac * 145,
              offsetY: -92 - (1 - Math.abs(frac)) * 52,
              angle: Math.atan2(player.y - 45 - (curY - 88), player.x - (ai.x + frac * 145)),
              launched: false,
            });
          }
          ctx.spawnAuraRing(ai.x, curY - 45, 0xf97316, 150);
          ctx.playBurst();
        }
      } else if (rq.phase === 'hover') {
        const hoverY = ctx.groundY - 225 + Math.sin(clock * 8) * 6;
        ctx.setAiPosition(ai.x, hoverY, 0, 0, dir);
        rq.swordLaunchAcc += dt;
        if (rq.swordLaunchAcc >= 0.085) {
          rq.swordLaunchAcc = 0;
          const nextSw = rq.hoverSwords.find((s) => !s.launched);
          if (nextSw) {
            nextSw.launched = true;
            const sx = ai.x + nextSw.offsetX;
            const sy = hoverY + nextSw.offsetY;
            const aimX = player.x + (Math.random() - 0.5) * 95;
            const aimY = ctx.groundY - 20;
            const ang = Math.atan2(aimY - sy, aimX - sx);
            this.projectiles.push({
              kind: 'sword',
              x: sx,
              y: sy,
              vx: Math.cos(ang) * 1080,
              vy: Math.sin(ang) * 1080,
              angle: ang,
              spin: 0,
              radius: 18,
              damage: 11,
              color: 0xf97316,
              coreColor: 0xfef08a,
              life: 1.1,
              heavy: false,
              stunSec: 0,
              tag: 'VẠN KIẾM!',
              trail: [],
            });
            ctx.playSlash(2);
          } else if (rq.timer > 1.05) {
            rq.phase = 'slam';
            rq.timer = 0;
            ctx.setAiState('airAttack2', 0.42);
          }
        }
      } else if (rq.phase === 'slam') {
        const nextY = Math.min(ctx.groundY, ai.y + 1350 * dt);
        ctx.setAiPosition(ai.x, nextY, 0, 0, dir);
        if (nextY >= ctx.groundY - 1) {
          rq.active = false;
          rq.hoverSwords = [];
          this.roninResistTimer = 3.0;
          ctx.spawnAuraRing(ai.x, ctx.groundY - 12, 0xfef08a, 240);
          ctx.addShake(22);
          ctx.playBurst();
          if (Math.abs(player.x - ai.x) <= 230 && Math.abs(player.y - ctx.groundY) <= 120) {
            if (player.invincibleTimer > 0) {
              ctx.triggerPlayerPerfectDodge();
            } else {
              const stun = this.computeDiminishedPlayerStun(0.85);
              ctx.damagePlayer(28, Math.sign(player.x - ai.x || 1) * 420, -240, true, stun, 'HỎA TRẬN CHẤN ĐỊA!');
            }
          }
        }
      }
      return true;
    }

    // 2. KAZETSU Q — Authentic Spinning Funnel Tornado + Kazetsu Dashing Crisscross Through the Storm!
    if (this.kazetsuQ.active) {
      const kq = this.kazetsuQ;
      kq.timer += dt;
      kq.hitCd = Math.max(0, kq.hitCd - dt);
      kq.slashAcc += dt;
      if (kq.slashesLeft > 0 && kq.slashAcc >= 0.2) {
        kq.slashAcc = 0;
        kq.slashesLeft--;
        const side: 1 | -1 = kq.slashesLeft % 2 === 0 ? 1 : -1;
        const nx = kq.cx + side * (75 + Math.random() * 55);
        const ny = ctx.groundY - 65 - Math.random() * 95;
        this.slashes.push({
          x1: ai.x,
          y1: ai.y - 45,
          x2: nx,
          y2: ny - 45,
          color: 0xbef264,
          width: 12,
          life: 0.24,
          maxLife: 0.24,
        });
        ctx.setAiState('kazetsuStormSlash', 0.22, 0.22);
        ctx.setAiPosition(nx, ny, 0, 0, (-side) as 1 | -1);
        ctx.playSlash(3);
        if (Math.abs(player.x - kq.cx) <= 165 && kq.hitCd <= 0) {
          kq.hitCd = 0.24;
          if (player.invincibleTimer > 0) {
            ctx.triggerPlayerPerfectDodge();
          } else {
            const isFinal = kq.slashesLeft === 0;
            const stun = isFinal ? this.computeDiminishedPlayerStun(KAZETSU_CC.finalStun) : 0;
            ctx.damagePlayer(isFinal ? 20 : 10, dir * (isFinal ? 360 : 80), isFinal ? -240 : -110, isFinal, stun, 'CUỒNG PHONG!');
          }
        }
      }
      if (kq.timer >= kq.duration) {
        kq.active = false;
        ctx.setAiPosition(kq.cx - dir * 65, ctx.groundY, 0, 0, dir);
        this.kazetsuWindTimer = 4.0;
      }
      return true;
    }

    // 3. AETHER E — Sweeping 180° Jagged Lightning Beam!
    if (this.aetherBeam.active) {
      const ab = this.aetherBeam;
      ab.timer += dt;
      ab.hitCd = Math.max(0, ab.hitCd - dt);
      const t = Math.min(1, ab.timer / ab.duration);
      // Sweeps gracefully from ground-level front up across the sky!
      ab.angle = ab.dir === 1 ? -0.05 - t * 1.65 : Math.PI + 0.05 + t * 1.65;
      if (ab.hitCd <= 0 && ab.timer > 0.22) {
        const ox = ai.x + ab.dir * 24;
        const oy = ai.y - 54;
        const ex = ox + Math.cos(ab.angle) * 460;
        const ey = oy + Math.sin(ab.angle) * 460;
        if (pointToSegDist(player.x, player.y - 48, ox, oy, ex, ey) <= 44) {
          ab.hitCd = 0.28;
          if (player.invincibleTimer > 0) {
            ctx.triggerPlayerPerfectDodge();
          } else {
            ctx.damagePlayer(14, ab.dir * 180, -80, false, 0, 'LÔI QUANG!');
          }
        }
      }
      if (ab.timer >= ab.duration) ab.active = false;
      return true;
    }

    // 4. DENRAI E — Coin Toss + Stealth + Ricochet Shot! & Q Low Back-Hop 6-Shot Barrage!
    if (this.denraiCoin.active) {
      const dc = this.denraiCoin;
      dc.timer += dt;
      dc.vy += DENRAI_E.coinGravity * dt;
      dc.y += dc.vy * dt;
      if (!dc.shot && dc.timer >= 0.42) {
        dc.shot = true;
        ctx.setAiState('denraiShoot', 0.3);
        ctx.playShoot(true);
        const gx = ai.x + dir * 24;
        const gy = ai.y - 52;
        dc.ricochetBeam = { x1: gx, y1: gy, cx: dc.x, cy: dc.y, x2: player.x, y2: player.y - 48, life: 0.34 };
        ctx.spawnAuraRing(dc.x, dc.y, 0xfef08a, 78);
        // Fire high-speed Venom Ricochet bullet from coin to player!
        const rdx = player.x - dc.x;
        const rdy = player.y - 48 - dc.y;
        const rlen = Math.hypot(rdx, rdy) || 1;
        this.projectiles.push({
          kind: 'bullet',
          x: dc.x,
          y: dc.y,
          vx: (rdx / rlen) * 1400,
          vy: (rdy / rlen) * 1400,
          angle: Math.atan2(rdy, rdx),
          spin: 0,
          radius: 15,
          damage: 24,
          color: 0x22c55e,
          coreColor: 0xfef08a,
          life: 1.0,
          heavy: true,
          stunSec: 0,
          tag: 'ĐẠN ĐỘC PHẢN XẠ!',
          trail: [],
        });
        dc.active = false;
      } else if (dc.timer >= DENRAI_E.coinLifetime || dc.y >= ctx.groundY) {
        dc.active = false;
      }
    }


    // 5. ALKONE E — Follow-up Blink Strike onto thrown daggers!
    if (this.alkonePendingBlinkTimer > 0) {
      this.alkonePendingBlinkTimer -= dt;
      if (this.alkonePendingBlinkTimer <= 0 && this.alkoneDaggers.length > 0) {
        const best = this.alkoneDaggers.reduce((a, b) =>
          Math.abs(a.x - player.x) < Math.abs(b.x - player.x) ? a : b
        );
        this.slashes.push({
          x1: ai.x,
          y1: ai.y - 46,
          x2: best.x,
          y2: ctx.groundY - 46,
          color: 0xf43f5e,
          width: 14,
          life: 0.28,
          maxLife: 0.28,
        });
        ctx.setAiState('alkoneBlinkStrike', 0.34, 0.18);
        ctx.setAiPosition(best.x, ctx.groundY, 0, 0, player.x >= best.x ? 1 : -1);
        ctx.spawnAuraRing(best.x, ctx.groundY - 46, 0xf43f5e, 95);
        ctx.playDash();
        if (Math.abs(player.x - best.x) <= 105 && Math.abs(player.y - ctx.groundY) <= 100) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(20, dir * 240, -110, true, this.computeDiminishedPlayerStun(0.55), 'PHI ĐAO ÁM SÁT!');
        }
      }
    }

    // 6. CHIND E — Radar Windup -> Wavy Interlocking Fire Chain-Spear! & Q Sakura Petal Blinks!
    if (this.chindE.active) {
      this.chindE.timer -= dt;
      this.chindE.angle = Math.atan2(player.y - 50 - (ai.y - 52), player.x - ai.x);
      if (this.chindE.timer <= 0) {
        this.chindE.active = false;
        const ox = ai.x + this.chindE.facing * 18;
        const oy = ai.y - 52;
        const ex = Math.max(ctx.arenaLeft + 40, Math.min(ctx.arenaRight - 40, ox + Math.cos(this.chindE.angle) * 500));
        const ey = Math.min(ctx.groundY - 8, oy + Math.sin(this.chindE.angle) * 500);
        this.chindE.firedChain = { x1: ox, y1: oy, x2: ex, y2: ey, life: 0.42 };
        ctx.setAiState('chindFireE', 0.42);
        ctx.playShoot(true);
        ctx.addShake(14);
        if (pointToSegDist(player.x, player.y - 48, ox, oy, ex, ey) <= 46) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(28, this.chindE.facing * 360, -150, true, this.computeDiminishedPlayerStun(0.55), 'XÍCH THƯƠNG HỎA!');
        }
      }
      return true;
    }

    if (this.chindQ.active) {
      this.chindQ.blinkTimer -= dt;
      if (this.chindQ.blinkTimer <= 0) {
        if (this.chindQ.blinksLeft > 0) {
          this.chindQ.blinksLeft--;
          this.chindQ.blinkTimer = 0.28;
          const destX = Math.max(
            ctx.arenaLeft + 80,
            Math.min(ctx.arenaRight - 80, player.x + (this.chindQ.blinksLeft % 2 === 0 ? 95 : -95))
          );
          this.slashes.push({
            x1: ai.x,
            y1: ai.y - 48,
            x2: destX,
            y2: ctx.groundY - 48,
            color: 0xf472b6,
            width: 14,
            life: 0.3,
            maxLife: 0.3,
          });
          ctx.setAiState('chindPetalSlash', 0.26, 0.2);
          ctx.setAiPosition(destX, ctx.groundY, 0, 0, player.x >= destX ? 1 : -1);
          ctx.playSlash(4);
          if (Math.abs(player.x - destX) <= 135) {
            if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
            else ctx.damagePlayer(18, dir * 200, -120, true, 0, 'ANH ĐÀO TRẢM!');
          }
        } else {
          this.chindQ.active = false;
        }
      }
      return true;
    }

    // 7. G-NYX Marionette Puppet Throw & Chain-Snap Pull!
    if (this.opponentId === 'gnyx') {
      if (this.gnyxPuppetX === 0) {
        this.gnyxPuppetX = ai.x + ai.facing * 95;
        this.gnyxPuppetY = ctx.groundY - 56;
      }
      if (this.gnyxAction.mode === 'throw') {
        this.gnyxAction.timer += dt;
        const t = Math.min(1, this.gnyxAction.timer / this.gnyxAction.duration);
        this.gnyxPuppetX += (this.gnyxAction.targetX - this.gnyxPuppetX) * Math.min(1, dt * 11);
        this.gnyxPuppetY = ctx.groundY - 56 - Math.sin(t * Math.PI) * 55;
        if (t >= 1) {
          this.gnyxAction.mode = 'pull';
          this.gnyxAction.timer = 0;
          this.gnyxAction.duration = 0.28;
          this.gnyxAction.hitDone = false;
          ctx.spawnAuraRing(this.gnyxPuppetX, this.gnyxPuppetY, 0xd946ef, 95);
          ctx.playSlash(3);
        }
      } else if (this.gnyxAction.mode === 'pull') {
        this.gnyxAction.timer += dt;
        const t = Math.min(1, this.gnyxAction.timer / this.gnyxAction.duration);
        this.gnyxPuppetX += (ai.x + ai.facing * 65 - this.gnyxPuppetX) * Math.min(1, dt * 14);
        this.gnyxPuppetY = ctx.groundY - 54;
        if (!this.gnyxAction.hitDone && pointToSegDist(player.x, player.y - 48, ai.x, ai.y - 48, this.gnyxPuppetX, this.gnyxPuppetY) <= 44) {
          this.gnyxAction.hitDone = true;
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(24, -dir * 260, -110, true, this.computeDiminishedPlayerStun(0.55), 'KẸP CHỈ!');
        }
        if (t >= 1) this.gnyxAction.mode = 'orbit';
      } else {
        const desiredX = player.x + (ai.x < player.x ? 95 : -95);
        this.gnyxPuppetX += (desiredX - this.gnyxPuppetX) * Math.min(1, dt * 3.2);
        this.gnyxPuppetY = ctx.groundY - 54 + Math.sin(clock * 4.5) * 14;
        this.gnyxPuppetAttackCd -= dt;
        if (this.gnyxPuppetAttackCd <= 0 && Math.abs(this.gnyxPuppetX - player.x) < 115) {
          this.gnyxPuppetAttackCd = 2.2;
          this.slashes.push({
            x1: this.gnyxPuppetX - 42,
            y1: this.gnyxPuppetY - 22,
            x2: this.gnyxPuppetX + 42,
            y2: this.gnyxPuppetY + 22,
            color: 0xd946ef,
            width: 8,
            life: 0.22,
            maxLife: 0.22,
          });
          if (Math.abs(player.x - this.gnyxPuppetX) <= 82) {
            if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
            else ctx.damagePlayer(14, Math.sign(player.x - this.gnyxPuppetX || 1) * 160, -70, false, 0, 'RỐI CẮT!');
          }
        }
      }
    }

    // 8. JURAEN E Parabolic Leap Dive, Cannon Hook Chain, & Q Radar Windup -> Spear Throw!
    if (this.aiLeap.active) {
      this.aiLeap.timer += dt;
      const t = Math.min(1, this.aiLeap.timer / this.aiLeap.duration);
      const cx = this.aiLeap.startX + (this.aiLeap.targetX - this.aiLeap.startX) * t;
      const cy =
        this.aiLeap.startY + (ctx.groundY - this.aiLeap.startY) * t - 4 * this.aiLeap.peakHeight * t * (1 - t);
      const face: 1 | -1 = this.aiLeap.targetX >= this.aiLeap.startX ? 1 : -1;
      ctx.setAiPosition(cx, cy, 0, 0, face);
      if (t >= 1) {
        this.aiLeap.active = false;
        ctx.setAiPosition(this.aiLeap.targetX, ctx.groundY, 0, 0, face);
        ctx.setAiState('juraenLeapLand', 0.24);
        this.sharedSkillLockTimer = 0.24;
        this.juraenAttackSpeedTimer = JURAEN_E_ATTACK_SPEED_SECONDS;
        ctx.spawnAuraRing(this.aiLeap.targetX, ctx.groundY - 18, 0x2dd4bf, 165);
        ctx.addShake(22);
        ctx.playBurst();
        if (Math.abs(player.x - this.aiLeap.targetX) <= 155 && Math.abs(player.y - ctx.groundY) <= 110) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else {
            const pdir: 1 | -1 = player.x >= this.aiLeap.targetX ? 1 : -1;
            ctx.damagePlayer(42, pdir * 540, -250, true, this.computeDiminishedPlayerStun(JURAEN_E_STUN_SEC), 'THƯƠNG CHẤN!');
          }
        }
      }
      return true;
    }

    if (this.juraenHook.active) {
      const hk = this.juraenHook;
      hk.timer += dt;
      if (hk.phase === 'extend') {
        if (hk.timer >= hk.duration) {
          hk.phase = 'pull';
          hk.timer = 0;
          hk.duration = 0.24;
          hk.startX = ai.x;
        }
      } else {
        const t = Math.min(1, hk.timer / hk.duration);
        const destX = player.x - dir * 58;
        const curX = hk.startX + (destX - hk.startX) * t;
        hk.tipX = player.x;
        hk.tipY = player.y - 48;
        ctx.setAiPosition(curX, ctx.groundY, 0, 0, dir);
        if (t >= 1) {
          hk.active = false;
          this.juraenForm = 'lance';
          ctx.spawnAuraRing(player.x, player.y - 48, 0x2dd4bf, 100);
          ctx.playSlash(4);
          if (Math.abs(player.x - curX) <= 95) {
            if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
            else ctx.damagePlayer(26, dir * 240, -130, true, 0, 'MÓC XÍCH XUYÊN GIÁP!');
          }
        }
      }
      return true;
    }

    if (this.juraenQWindup.active) {
      const jw = this.juraenQWindup;
      jw.timer -= dt;
      jw.radarAngle = Math.atan2(player.y - 78 - (ai.y - 54), player.x - ai.x);
      if (jw.timer <= 0) {
        jw.active = false;
        this.juraenHasLance = false;
        this.juraenDisarmTimer = 4.2; // Fights with Dagger / Cannon briefly until retrieving spear!
        ctx.setAiState('juraenThrowQ', 0.42);
        this.projectiles.push({
          kind: 'spear',
          x: ai.x + jw.facing * 28,
          y: ai.y - 54,
          vx: Math.cos(jw.radarAngle) * 1800,
          vy: Math.sin(jw.radarAngle) * 1800,
          angle: jw.radarAngle,
          spin: 0,
          radius: 16,
          damage: 34,
          color: 0x14b8a6,
          coreColor: 0xfef08a,
          life: 1.0,
          heavy: true,
          stunSec: 0.35,
          tag: 'PHI GIÁO!',
          isHeadshotSpear: true,
          gravity: 160,
          trail: [],
        });
        ctx.playShoot(true);
      }
      return true;
    }

    // 9. MUJINKAFU E Afterimage Return & Q Vô Hình Trảm (Blinks carving strokes -> Sheathe -> Directional Slash Replay!)
    if (this.mujinkafuAfterimage) {
      this.mujinkafuAfterimage.timer -= dt;
      if (this.mujinkafuAfterimage.timer <= 0) {
        const img = this.mujinkafuAfterimage;
        this.mujinkafuAfterimage = null;
        this.slashes.push({
          x1: ai.x,
          y1: ai.y - 48,
          x2: img.x,
          y2: img.y - 48,
          color: 0xf8fafc,
          width: 14,
          life: 0.28,
          maxLife: 0.28,
        });
        ctx.setAiState('mujinkafuVoidReturn', 0.28, 0.16);
        ctx.setAiPosition(img.x, ctx.groundY, 0, 0, player.x >= img.x ? 1 : -1);
        ctx.playSlash(4);
        if (pointToSegDist(player.x, player.y - 48, ai.x, ai.y - 48, img.x, img.y - 48) <= 44) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(22, dir * 240, -110, true, 0, 'ẢNH KIẾM CẮT!');
        }
      }
    }

    if (this.mujinkafuQ.active) {
      const mq = this.mujinkafuQ;
      mq.timer += dt;
      if (mq.phase === 'carve') {
        // Blink silhouette around player while carving invisible intersecting cuts!
        if (mq.timer >= 0.72) {
          mq.phase = 'replay';
          mq.timer = 0;
          mq.replayIdx = 0;
          mq.replayAcc = 0;
          ctx.setAiState('mujinkafuUltSheathe', 0.65, 0.25);
          ctx.setAiPosition(
            Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x - dir * 130)),
            ctx.groundY,
            0,
            0,
            dir
          );
          ctx.spawnFloatingText(ai.x, ai.y - 115, 'TÁCH — VÔ HÌNH TRẢM!', 0xffffff, 20);
          ctx.playBurst();
        }
      } else {
        mq.replayAcc += dt;
        if (mq.replayAcc >= 0.11) {
          mq.replayAcc = 0;
          if (mq.replayIdx < mq.strokes.length) {
            const st = mq.strokes[mq.replayIdx++];
            st.replayed = true;
            this.slashes.push({
              x1: st.x1,
              y1: st.y1,
              x2: st.x2,
              y2: st.y2,
              color: 0xffffff,
              width: 14,
              life: 0.26,
              maxLife: 0.26,
            });
            ctx.playSlash(4);
            if (!st.hitDone && pointToSegDist(player.x, player.y - 48, st.x1, st.y1, st.x2, st.y2) <= 38) {
              st.hitDone = true;
              if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
              else ctx.damagePlayer(18, dir * 180, -90, true, 0, 'VÔ HÌNH TRẢM!');
            }
          } else if (mq.timer > 0.65) {
            mq.active = false;
            mq.strokes = [];
            mq.intersections = [];
          }
        }
      }
      return true;
    }

    return false;
  }

  /** Authentic Hero Signature Skill [E] */
  private castSignatureE(ctx: DuelUpdateContext, dir: 1 | -1, dist: number): void {
    const { ai, player } = ctx;
    const def = CHARACTER_DEFINITIONS[this.opponentId];
    this.skillECd = (this.opponentId === 'takayo' && this.newHeroes.isTakayoRobot()
      ? TAKAYO_ROBOT_E_CD : def.stats.baseCdE) * def.stats.cooldownMult * 1.12;
    this.energy = Math.min(this.maxEnergy, this.energy + 12);

    // Ưu tiên KIT DÙNG CHUNG (cùng code với người chơi) — hoạt ảnh & chiêu thức giữ nguyên 100%.
    const shared = ctx.castSharedSkill('E', dir);
    if (shared) {
      this.setStatus(shared.label, 1.2);
      this.sharedSkillLockTimer = shared.duration;
      return;
    }

    switch (this.opponentId) {
      // 'ronin' E đã chuyển sang SHARED_SKILL_KITS (heroes/sharedSkills.ts) — không cài lại ở đây.
      case 'alkone': {
        this.setStatus('E: TAM PHI ĐAO!', 1.3);
        ctx.setAiState('alkoneThrowE', 0.36);
        const fan = [-0.28, -0.05, 0.18];
        for (const off of fan) {
          const baseA = Math.atan2(player.y - 48 - (ai.y - 52), player.x - ai.x) + off;
          this.projectiles.push({
            kind: 'dagger',
            x: ai.x + dir * 20,
            y: ai.y - 52,
            vx: Math.cos(baseA) * 980,
            vy: Math.sin(baseA) * 980,
            angle: baseA,
            spin: 18,
            radius: 13,
            damage: 14,
            color: 0xf43f5e,
            coreColor: 0xfef08a,
            life: 0.9,
            heavy: false,
            stunSec: 0,
            tag: 'PHI ĐAO!',
            gravity: 340,
            trail: [],
          });
        }
        this.alkonePendingBlinkTimer = 0.52;
        ctx.playSlash(2);
        break;
      }
      case 'denrai': {
        this.setStatus('E: TUNG XU & TÀNG HÌNH!', 1.4);
        this.denraiStealthTimer = DENRAI_E.stealthSeconds;
        this.denraiGlintTimer = 0.9;
        ctx.setAiState('denraiTossCoin', 0.38);
        ctx.setAiPosition(ai.x, ai.y, -dir * 320, -150, dir);
        this.denraiCoin = {
          active: true,
          x: ai.x + dir * 95,
          y: ai.y - 72,
          vy: -DENRAI_E.coinLaunchSpeed,
          timer: 0,
          shot: false,
          ricochetBeam: null,
        };
        ctx.playDash();
        break;
      }
      case 'chind': {
        this.setStatus('E: NGẮM XÍCH THƯƠNG 10M!', 1.3);
        ctx.setAiState('chindAimE', 0.5);
        this.chindE = {
          active: true,
          timer: 0.46,
          angle: Math.atan2(player.y - 50 - (ai.y - 52), player.x - ai.x),
          facing: dir,
          firedChain: null,
        };
        break;
      }
      case 'aether': {
        this.setStatus('E: TIA SÉT QUÉT 180°!', 1.5);
        ctx.setAiState('aetherBeamE', 1.35);
        this.aetherBeam = { active: true, angle: dir === 1 ? -0.05 : Math.PI + 0.05, dir, timer: 0, duration: 1.35, hitCd: 0 };
        ctx.playBurst();
        break;
      }
      case 'kazetsu': {
        this.setStatus('E: NGỰ PHONG BỘ!', 1.1);
        this.kazetsuWindTimer = 2.6;
        const startX = ai.x;
        const dashDest = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, ai.x + dir * 260));
        ctx.setAiState('kazetsuSkillE', 0.38, 0.18);
        ctx.setAiPosition(dashDest, ai.y - 16, dir * 180, -130, dir);
        this.slashes.push({ x1: startX, y1: ai.y - 46, x2: dashDest, y2: ai.y - 56, color: 0xbef264, width: 16, life: 0.3, maxLife: 0.3 });
        ctx.spawnAuraRing(dashDest, ctx.groundY - 40, 0xbef264, 110);
        ctx.playDash();
        if (Math.abs(player.x - dashDest) <= 115) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(20, dir * 320, -160, true, 0, 'PHONG BA!');
        }
        break;
      }
      case 'gnyx': {
        this.setStatus('E: NÉM & GIẬT RỐI!', 1.3);
        ctx.setAiState('gnyxSkillE', 0.5);
        this.gnyxAction = {
          mode: 'throw',
          targetX: Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x + dir * 40)),
          timer: 0,
          duration: 0.32,
          hitDone: false,
        };
        ctx.playDash();
        break;
      }
      case 'juraen': {
        if (this.juraenForm === 'cannon' || !this.juraenHasLance) {
          // Cannon Form E: Chain Hook Pull!
          this.setStatus('E: MÓC XÍCH KÉO!', 1.2);
          ctx.setAiState('juraenSkillEHook', 0.42, 0.22);
          this.juraenHook = { active: true, phase: 'extend', tipX: player.x, tipY: player.y - 48, startX: ai.x, timer: 0, duration: 0.12 };
          ctx.playDash();
        } else {
          // Lance Form E: Parabolic Targeted Leap Slam!
          this.setStatus('E: BỔ NHÀO VÒNG CUNG!', 1.3);
          const targetX = Math.max(ctx.arenaLeft + 90, Math.min(ctx.arenaRight - 90, player.x));
          const dur = Math.max(0.55, Math.min(0.85, 0.5 + dist / 1400));
          ctx.setAiState('juraenLeapDive', dur + 0.08, dur);
          this.aiLeap = {
            active: true,
            startX: ai.x,
            startY: ai.y,
            targetX,
            peakHeight: Math.min(340, 170 + dist * 0.24),
            timer: 0,
            duration: dur,
          };
          ctx.playDash();
        }
        break;
      }
      case 'mujinkafu': {
        this.setStatus('E: HƯ KHÔNG BỘ!', 1.2);
        this.mujinkafuAfterimage = { x: ai.x, y: ai.y, timer: 0.72 };
        const destX = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, ai.x + dir * 280));
        ctx.setAiState('mujinkafuVoidStep', 0.32, 0.2);
        ctx.setAiPosition(destX, ai.y, 0, 0, (-dir) as 1 | -1);
        ctx.spawnAuraRing(ai.x, ai.y - 48, 0xf8fafc, 84);
        ctx.playDash();
        break;
      }
      case 'takayo':
      case 'oceanor':
      case 'huyiyang': {
        this.newHeroes.castSkillE(
          this.opponentId,
          ctx,
          dir,
          (l, d) => this.setStatus(l, d),
          (b) => this.computeDiminishedPlayerStun(b)
        );
        break;
      }
      case 'kensei':
      case 'chronos':
      case 'nagozae':
      case 'zhiming':
      case 'tfuneon':
      case 'takiiro': {
        this.wave2Heroes.castSkillE(
          this.opponentId,
          ctx,
          dir,
          (l, d) => this.setStatus(l, d),
          (b) => this.computeDiminishedPlayerStun(b)
        );
        break;
      }
    }
  }

  /** Authentic Hero Signature Ultimate [Q] */
  private castSignatureQ(ctx: DuelUpdateContext, dir: 1 | -1, _dist: number): void {
    const { ai, player } = ctx;
    const def = CHARACTER_DEFINITIONS[this.opponentId];
    if (this.opponentId !== 'kensei') this.energy = 0;
    this.skillQCd = def.stats.baseCdQ * def.stats.cooldownMult * 1.15;
    ctx.spawnAuraRing(ai.x, ai.y - 52, def.palette.slashCore, 155);
    ctx.pushEvent(`${def.name} TUNG TUYỆT CHIÊU [Q]!`);
    ctx.playBurst();
    const shared = ctx.castSharedSkill('Q', dir);
    if (shared) {
      this.setStatus(shared.label, 1.2);
      this.sharedSkillLockTimer = shared.duration;
      return;
    }

    switch (this.opponentId) {
      case 'ronin': {
        // Real Ronin Q: Jump high -> summon 15 curved flaming swords -> rain down -> ground stun slam!
        this.setStatus('Q: VẠN KIẾM HỎA TRẬN (15 KIẾM)!', 2.4);
        ctx.setAiState('skillQ', 2.1, 0.4);
        this.roninQ = { active: true, phase: 'rise', timer: 0, swordsSummoned: 15, swordLaunchAcc: 0, hoverSwords: [] };
        break;
      }
      case 'mujinkafu': {
        this.setStatus('Q: VÔ HÌNH TRẢM!', 2.2);
        ctx.setAiState('mujinkafuUltDraw', 0.85, 0.72);
        const cx = player.x;
        const cy = player.y - 48;
        const s1 = { x1: cx - 185, y1: cy - 110, x2: cx + 185, y2: cy + 95, replayed: false, hitDone: false };
        const s2 = { x1: cx + 185, y1: cy - 110, x2: cx - 185, y2: cy + 95, replayed: false, hitDone: false };
        const s3 = { x1: cx - 210, y1: cy + 12, x2: cx + 210, y2: cy - 18, replayed: false, hitDone: false };
        const s4 = { x1: cx - 45, y1: cy - 150, x2: cx + 55, y2: cy + 110, replayed: false, hitDone: false };
        this.mujinkafuQ = {
          active: true,
          phase: 'carve',
          timer: 0,
          strokes: [s1, s2, s3, s4],
          intersections: [
            { x: cx, y: cy - 6 },
            { x: cx + 12, y: cy + 2 },
          ],
          replayIdx: 0,
          replayAcc: 0,
        };
        break;
      }
      case 'kazetsu': {
        this.setStatus('Q: CUỒNG PHONG CỬU THIÊN!', 2.0);
        this.kazetsuWindTimer = 3.5;
        ctx.setAiState('kazetsuStormSlash', 1.55, 0.35);
        this.kazetsuQ = { active: true, cx: player.x, timer: 0, duration: 1.5, slashesLeft: 5, slashAcc: 0.15, hitCd: 0 };
        break;
      }
      case 'juraen': {
        this.setStatus('Q: RADAR PHI GIÁO!', 1.5);
        this.juraenForm = 'lance';
        this.juraenHasLance = true;
        ctx.setAiState('juraenAimQ', 0.55);
        this.juraenQWindup = {
          active: true,
          timer: 0.48,
          facing: dir,
          radarAngle: Math.atan2(player.y - 78 - (ai.y - 54), player.x - ai.x),
        };
        break;
      }
      case 'aether': {
        this.setStatus('Q: VÒM BÃO THIÊN LÔI!', 2.5);
        this.aetherShieldTimer = 3.8;
        ctx.setAiState('aetherStormQ', 0.85);
        for (let k = -1; k <= 2; k++) {
          this.lightningStrikes.push({
            x: Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x + k * 115)),
            delay: 0.5 + (k + 1) * 0.22,
            maxDelay: 0.5 + (k + 1) * 0.22,
            activeTime: 0.24,
            damage: 26,
            hitDone: false,
            seed: Math.random() * 100,
          });
        }
        break;
      }
      case 'alkone': {
        this.setStatus('Q: HUYẾT NỘ BÙNG NỔ!', 2.5);
        this.alkoneRageTimer = 4.5;
        const startX = ai.x;
        const dashX = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x + dir * 75));
        ctx.setAiState('alkoneUltDash', 0.46, 0.28);
        ctx.setAiPosition(dashX, ctx.groundY, dir * 180, 0, (-dir) as 1 | -1);
        this.slashes.push({ x1: startX, y1: ai.y - 46, x2: dashX, y2: ctx.groundY - 46, color: 0xf43f5e, width: 20, life: 0.38, maxLife: 0.38 });
        this.slashes.push({ x1: player.x - 55, y1: player.y - 95, x2: player.x + 55, y2: player.y - 5, color: 0xfef08a, width: 10, life: 0.35, maxLife: 0.35 });
        this.slashes.push({ x1: player.x + 55, y1: player.y - 95, x2: player.x - 55, y2: player.y - 5, color: 0xf43f5e, width: 10, life: 0.35, maxLife: 0.35 });
        if (pointToSegDist(player.x, player.y - 48, startX, ai.y - 48, dashX, ctx.groundY - 48) <= 68) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(32, dir * 340, -170, true, this.computeDiminishedPlayerStun(0.4), 'HUYẾT NỘ!');
        }
        break;
      }
      case 'chind': {
        this.setStatus('Q: ANH ĐÀO ĐOẠT HỒN!', 2.0);
        this.chindSwordMode = true;
        const petals: Array<{ x: number; y: number; vx: number; vy: number; rot: number }> = [];
        for (let i = 0; i < 14; i++) {
          petals.push({
            x: ai.x + (Math.random() - 0.5) * 420,
            y: ctx.groundY - 70 - Math.random() * 190,
            vx: (Math.random() - 0.5) * 45,
            vy: 28 + Math.random() * 32,
            rot: Math.random() * Math.PI * 2,
          });
        }
        this.chindQ = { active: true, petals, blinksLeft: 3, blinkTimer: 0.14 };
        break;
      }
      case 'gnyx': {
        this.setStatus('Q: SÂN KHẤU RỐI MA!', 2.4);
        this.gnyxStageTimer = 3.6;
        ctx.setAiState('gnyxSkillQ', 0.72);
        this.gnyxPuppetX = player.x + dir * 70;
        this.gnyxPuppetY = ctx.groundY - 58;
        ctx.spawnAuraRing(player.x, ctx.groundY - 46, 0xd946ef, 165);
        if (Math.abs(player.x - ai.x) <= 520) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(30, -dir * 220, -160, true, this.computeDiminishedPlayerStun(0.65), 'SÂN KHẤU RỐI!');
        }
        break;
      }
      case 'takayo':
      case 'oceanor':
      case 'huyiyang': {
        this.newHeroes.castSkillQ(this.opponentId, ctx, dir, (l, d) => this.setStatus(l, d));
        break;
      }
      case 'kensei': {
        this.wave2Heroes.castSkillQ('kensei', ctx, dir, (l, d) => this.setStatus(l, d));
        this.attackCd = 0;
        this.sharedSkillLockTimer = KENSEI_Q.castDuration;
        break;
      }
      case 'chronos':
      case 'nagozae':
      case 'zhiming':
      case 'tfuneon':
      case 'takiiro': {
        this.wave2Heroes.castSkillQ(this.opponentId, ctx, dir, (l, d) => this.setStatus(l, d));
        break;
      }
    }
  }

  private updateProjectilesAndVfx(ctx: DuelUpdateContext): void {
    const { dt, player } = ctx;

    // 1. Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.spin !== 0) p.angle += p.spin * dt;
      else p.angle = Math.atan2(p.vy, p.vx);
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 8) p.trail.shift();

      const hitGround = p.y >= ctx.groundY - 2;
      if (hitGround && p.kind === 'dagger') {
        this.alkoneDaggers.push({ x: p.x, y: ctx.groundY, angle: Math.atan2(p.vy, p.vx), life: 4.5 });
        this.projectiles.splice(i, 1);
        continue;
      }
      if (hitGround && p.kind === 'sword') {
        ctx.spawnAuraRing(p.x, ctx.groundY - 6, 0xf97316, 56);
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.life <= 0 || hitGround || p.x < ctx.arenaLeft || p.x > ctx.arenaRight) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (player.state !== 'death' && !ctx.playerHidden) {
        const hitBody = Math.abs(p.x - player.x) <= p.radius + 22 && Math.abs(p.y - (player.y - 46)) <= p.radius + 44;
        if (hitBody) {
          if (player.invincibleTimer > 0) {
            ctx.triggerPlayerPerfectDodge();
          } else {
            const isHeadshot = p.isHeadshotSpear && Math.abs(p.y - (player.y - 80)) <= 22;
            const dmg = isHeadshot ? Math.round(p.damage * 1.85) : p.damage;
            const stun = this.computeDiminishedPlayerStun(p.stunSec);
            ctx.damagePlayer(
              dmg,
              Math.sign(p.vx || 1) * (p.heavy ? 300 : 150),
              p.heavy ? -145 : -55,
              p.heavy || Boolean(isHeadshot),
              stun,
              isHeadshot ? 'HEADSHOT CRIT!' : p.tag
            );
          }
          this.projectiles.splice(i, 1);
        }
      }
    }

    // 2. Aether Storm Branching Lightning Bolts
    for (let i = this.lightningStrikes.length - 1; i >= 0; i--) {
      const ls = this.lightningStrikes[i];
      if (ls.delay > 0) {
        ls.delay -= dt;
        continue;
      }
      ls.activeTime -= dt;
      if (!ls.hitDone && player.state !== 'death') {
        ls.hitDone = true;
        ctx.spawnAuraRing(ls.x, ctx.groundY - 6, 0x38bdf8, 95);
        ctx.addShake(11);
        if (Math.abs(player.x - ls.x) <= 64 && player.y >= ctx.groundY - 220) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(ls.damage, Math.sign(player.x - ls.x || 1) * 220, -200, true, this.computeDiminishedPlayerStun(0.4), 'THIÊN LÔI!');
        }
      }
      if (ls.activeTime <= 0) this.lightningStrikes.splice(i, 1);
    }

    // 3. Transient slashes, coins, chains, daggers, petals
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    if (this.denraiCoin.ricochetBeam) {
      this.denraiCoin.ricochetBeam.life -= dt;
      if (this.denraiCoin.ricochetBeam.life <= 0) this.denraiCoin.ricochetBeam = null;
    }
    if (this.chindE.firedChain) {
      this.chindE.firedChain.life -= dt;
      if (this.chindE.firedChain.life <= 0) this.chindE.firedChain = null;
    }
    for (let i = this.alkoneDaggers.length - 1; i >= 0; i--) {
      this.alkoneDaggers[i].life -= dt;
      if (this.alkoneDaggers[i].life <= 0) this.alkoneDaggers.splice(i, 1);
    }
    for (let i = this.chindQ.petals.length - 1; i >= 0; i--) {
      const pt = this.chindQ.petals[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += 3.2 * dt;
      if (pt.y >= ctx.groundY) this.chindQ.petals.splice(i, 1);
    }
  }

  private drawCurvedBladeShape(g: Graphics, x: number, y: number, angle: number, len: number, outer: number, core: number): void {
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const nx = -uy;
    const ny = ux;
    const hiltX = x - ux * (len * 0.35);
    const hiltY = y - uy * (len * 0.35);
    const tipX = x + ux * (len * 0.65);
    const tipY = y + uy * (len * 0.65);
    const midX = x + ux * (len * 0.18) + nx * 6;
    const midY = y + uy * (len * 0.18) + ny * 6;
    g.moveTo(hiltX, hiltY).quadraticCurveTo(midX, midY, tipX, tipY).stroke({ width: 9, color: outer, alpha: 0.42, cap: 'round' });
    g.moveTo(hiltX, hiltY).quadraticCurveTo(midX, midY, tipX, tipY).stroke({ width: 3.2, color: core, alpha: 0.96, cap: 'round' });
    // Handguard (Tsuba)
    const gx = x - ux * (len * 0.12);
    const gy = y - uy * (len * 0.12);
    g.moveTo(gx - nx * 7, gy - ny * 7).lineTo(gx + nx * 7, gy + ny * 7).stroke({ width: 2.8, color: 0xfef08a, alpha: 0.95 });
  }

  private render(ctx: DuelUpdateContext): void {
    const g = this.gfx;
    g.clear();
    const clock = ctx.clock;
    const { ai, player } = ctx;

    // 1. RONIN Q: 10 Curved Flaming Hovering Swords fanned overhead!
    if (this.roninQ.active && this.roninQ.hoverSwords.length > 0) {
      for (const sw of this.roninQ.hoverSwords) {
        if (sw.launched) continue;
        const sx = ai.x + sw.offsetX;
        const sy = ai.y + sw.offsetY;
        const ang = Math.atan2(player.y - 45 - sy, player.x - sx);
        this.drawCurvedBladeShape(g, sx, sy, ang, 54, 0xf97316, 0xfef08a);
      }
    }

    // 2. KAZETSU Q: Multi-Ring Spinning Funnel Tornado!
    if (this.kazetsuQ.active) {
      const cx = this.kazetsuQ.cx;
      const gy = ctx.groundY;
      for (let r = 0; r < 8; r++) {
        const frac = r / 7;
        const ry = gy - 16 - frac * 220;
        const rx = 55 + frac * 115 + Math.sin(clock * 20 + r * 1.1) * 14;
        const sway = Math.cos(clock * 14 + r) * 18 * frac;
        g.ellipse(cx + sway, ry, rx, 13 + frac * 10).stroke({
          width: 3.4 - frac * 1.2,
          color: r % 2 === 0 ? 0xbef264 : 0xecfccb,
          alpha: 0.78 - frac * 0.25,
        });
      }
    }

    // 3. AETHER E: Sweeping Jagged Lightning Beam + Q Storm Clouds & Branching Thunderbolts!
    if (this.aetherBeam.active) {
      const ox = ai.x + this.aetherBeam.dir * 24;
      const oy = ai.y - 54;
      const ux = Math.cos(this.aetherBeam.angle);
      const uy = Math.sin(this.aetherBeam.angle);
      const nx = -uy;
      const ny = ux;
      const segs = 12;
      let px = ox;
      let py = oy;
      for (let s = 1; s <= segs; s++) {
        const f = s / segs;
        const jitter = s === segs ? 0 : Math.sin(clock * 45 + s * 2.7) * 14;
        const nxPt = ox + ux * (460 * f) + nx * jitter;
        const nyPt = oy + uy * (460 * f) + ny * jitter;
        g.moveTo(px, py).lineTo(nxPt, nyPt).stroke({ width: 16, color: 0x38bdf8, alpha: 0.35, cap: 'round' });
        g.moveTo(px, py).lineTo(nxPt, nyPt).stroke({ width: 4.2, color: 0xffffff, alpha: 0.96, cap: 'round' });
        px = nxPt;
        py = nyPt;
      }
    }

    for (const ls of this.lightningStrikes) {
      if (ls.delay > 0) {
        const prog = 1 - ls.delay / Math.max(0.05, ls.maxDelay);
        g.ellipse(ls.x, ctx.groundY - 4, 64 * (0.6 + 0.4 * prog), 12).stroke({ width: 2.8, color: 0x38bdf8, alpha: 0.85 });
        g.ellipse(ls.x, ctx.groundY - 380, 68, 22).fill({ color: 0x1e3a8a, alpha: 0.55 });
      } else {
        // Jagged branching lightning bolt from storm cloud to floor!
        let bx = ls.x;
        let by = ctx.groundY - 390;
        for (let s = 1; s <= 10; s++) {
          const ny = ctx.groundY - 390 + (390 * s) / 10;
          const nx = ls.x + (s === 10 ? 0 : Math.sin(ls.seed + s * 3.1) * 26);
          g.moveTo(bx, by).lineTo(nx, ny).stroke({ width: 16, color: 0x38bdf8, alpha: 0.42, cap: 'round' });
          g.moveTo(bx, by).lineTo(nx, ny).stroke({ width: 4.5, color: 0xffffff, alpha: 0.98, cap: 'round' });
          bx = nx;
          by = ny;
        }
      }
    }

    // 4. DENRAI Coin & Ricochet Laser Bounce!
    if (this.denraiCoin.active) {
      const spinW = Math.max(2.5, Math.abs(Math.cos(clock * 22)) * 9);
      g.ellipse(this.denraiCoin.x, this.denraiCoin.y, spinW, 9).fill({ color: 0xfacc15, alpha: 0.98 });
      g.circle(this.denraiCoin.x, this.denraiCoin.y, 16).stroke({ width: 1.8, color: 0x4ade80, alpha: 0.72 });
    }
    if (this.denraiCoin.ricochetBeam) {
      const rb = this.denraiCoin.ricochetBeam;
      const a = Math.max(0, rb.life / 0.34);
      g.moveTo(rb.x1, rb.y1).lineTo(rb.cx, rb.cy).stroke({ width: 4 * a, color: 0xfef08a, alpha: 0.95 * a });
      g.moveTo(rb.cx, rb.cy).lineTo(rb.x2, rb.y2).stroke({ width: 8 * a, color: 0x22c55e, alpha: 0.75 * a });
    }

    // 5. ALKONE Ground Stuck Daggers
    for (const dg of this.alkoneDaggers) {
      const ux = Math.cos(dg.angle);
      const uy = Math.sin(dg.angle);
      g.moveTo(dg.x - ux * 24, dg.y - uy * 24 - 16).lineTo(dg.x, dg.y - 2).stroke({ width: 3.5, color: 0xf43f5e, alpha: 0.95 });
      g.circle(dg.x, dg.y - 6, 12).stroke({ width: 1.5, color: 0xfef08a, alpha: 0.6 });
    }

    // 6. CHIND E Conical Radar + Wavy Interlocking Fire Chain-Spear & Q Sakura Petals!
    if (this.chindE.active) {
      const ox = ai.x + this.chindE.facing * 18;
      const oy = ai.y - 52;
      const ex = ox + Math.cos(this.chindE.angle) * 500;
      const ey = oy + Math.sin(this.chindE.angle) * 500;
      g.moveTo(ox, oy).lineTo(ex, ey).stroke({ width: 6, color: 0xc084fc, alpha: 0.35 });
      g.moveTo(ox, oy).lineTo(ex, ey).stroke({ width: 2, color: 0xfef08a, alpha: 0.92 });
    }
    if (this.chindE.firedChain) {
      const ch = this.chindE.firedChain;
      const a = Math.max(0, ch.life / 0.42);
      const segs = 14;
      let px = ch.x1;
      let py = ch.y1;
      for (let s = 1; s <= segs; s++) {
        const f = s / segs;
        const nx = ch.x1 + (ch.x2 - ch.x1) * f;
        const ny = ch.y1 + (ch.y2 - ch.y1) * f + Math.sin(clock * 35 + s * 1.4) * 11 * a * (1 - f * 0.5);
        g.moveTo(px, py).lineTo(nx, ny).stroke({ width: 8 * a, color: 0xf97316, alpha: 0.55 * a });
        g.moveTo(px, py).lineTo(nx, ny).stroke({ width: 2.8 * a, color: 0xfef08a, alpha: 0.96 * a });
        px = nx;
        py = ny;
      }
      g.circle(ch.x2, ch.y2, 10 * a).fill({ color: 0xfef08a, alpha: 0.95 * a });
    }
    for (const pt of this.chindQ.petals) {
      g.ellipse(pt.x, pt.y, 7, 3.6).fill({ color: 0xf472b6, alpha: 0.88 });
    }

    // 7. G-NYX Full Marionette Puppet + Taut Puppeteer Threads + Stage Q Tethers!
    if (this.opponentId === 'gnyx' && ai.state !== 'death' && this.gnyxPuppetX > 0) {
      const px = this.gnyxPuppetX;
      const py = this.gnyxPuppetY;
      const ox = ai.x;
      const oy = ai.y - 52;
      for (let t = -1.5; t <= 1.5; t += 1) {
        g.moveTo(ox, oy + t * 5)
          .quadraticCurveTo((ox + px) * 0.5, (oy + py) * 0.5 + 14 + t * 4, px + t * 5, py - 6 + t * 4)
          .stroke({ width: 1.6, color: 0xf0abfc, alpha: 0.65 });
      }
      if (this.gnyxStageTimer > 0) {
        g.moveTo(ox, oy).lineTo(player.x, player.y - 48).stroke({ width: 2.5, color: 0xd946ef, alpha: 0.8 });
        g.moveTo(px, py).lineTo(player.x, player.y - 48).stroke({ width: 2.5, color: 0xfef08a, alpha: 0.8 });
      }
      g.poly([px - 10, py - 4, px + 10, py - 4, px + 17, py + 26, px - 17, py + 26]).fill({ color: 0x1e0726, alpha: 0.94 });
      g.poly([px - 10, py - 4, px + 10, py - 4, px + 17, py + 26, px - 17, py + 26]).stroke({ width: 2.2, color: 0xd946ef, alpha: 0.95 });
      g.circle(px, py - 15, 10.5).fill({ color: 0x1e0726, alpha: 0.96 });
      g.circle(px, py - 15, 10.5).stroke({ width: 2.2, color: 0xf0abfc, alpha: 0.95 });
      g.circle(px - 3.5, py - 16, 2.2).fill({ color: 0xfef08a, alpha: 0.96 });
      g.circle(px + 3.5, py - 16, 2.2).fill({ color: 0xfef08a, alpha: 0.96 });
    }

    // 8. JURAEN Leap Parabolic Preview, Cannon Hook Chain, & Q Radar Laser!
    if (this.aiLeap.active) {
      const pulse = 0.72 + Math.sin(clock * 22) * 0.28;
      g.ellipse(this.aiLeap.targetX, ctx.groundY - 4, 155, 20).fill({ color: 0xef4444, alpha: 0.16 * pulse });
      g.ellipse(this.aiLeap.targetX, ctx.groundY - 4, 155, 20).stroke({ width: 3, color: 0xfacc15, alpha: 0.92 * pulse });
    }
    if (this.juraenHook.active) {
      g.moveTo(ai.x + ai.facing * 18, ai.y - 48).lineTo(this.juraenHook.tipX, this.juraenHook.tipY).stroke({ width: 4, color: 0x2dd4bf, alpha: 0.92 });
      g.circle(this.juraenHook.tipX, this.juraenHook.tipY, 8).stroke({ width: 2.5, color: 0xfef08a, alpha: 0.95 });
    }
    if (this.juraenQWindup.active) {
      const ox = ai.x + this.juraenQWindup.facing * 24;
      const oy = ai.y - 54;
      const ex = ox + Math.cos(this.juraenQWindup.radarAngle) * 1050;
      const ey = oy + Math.sin(this.juraenQWindup.radarAngle) * 1050;
      g.moveTo(ox, oy).lineTo(ex, ey).stroke({ width: 5, color: 0xef4444, alpha: 0.42 });
      g.moveTo(ox, oy).lineTo(ex, ey).stroke({ width: 1.8, color: 0xfef08a, alpha: 0.95 });
    }

    // 9. MUJINKAFU Afterimage & Q Monochrome Intersecting Strokes!
    if (this.mujinkafuAfterimage) {
      const img = this.mujinkafuAfterimage;
      g.circle(img.x, img.y - 72, 11).stroke({ width: 2.2, color: 0xf8fafc, alpha: 0.82 });
      g.moveTo(img.x, img.y - 60).lineTo(img.x, img.y - 16).stroke({ width: 3.5, color: 0xffffff, alpha: 0.65 });
    }
    if (this.mujinkafuQ.active) {
      for (const st of this.mujinkafuQ.strokes) {
        g.moveTo(st.x1, st.y1).lineTo(st.x2, st.y2).stroke({
          width: st.replayed ? 8 : 2.2,
          color: st.replayed ? 0xffffff : 0xe2e8f0,
          alpha: st.replayed ? 0.95 : 0.72,
        });
      }
      for (const pt of this.mujinkafuQ.intersections) {
        g.circle(pt.x, pt.y, 12).stroke({ width: 2.4, color: 0xf43f5e, alpha: 0.95 });
      }
    }

    // 10. Crisp Transient Slash Trails
    for (const sl of this.slashes) {
      const a = Math.max(0, sl.life / sl.maxLife);
      g.moveTo(sl.x1, sl.y1).lineTo(sl.x2, sl.y2).stroke({ width: sl.width * a, color: sl.color, alpha: 0.42 * a, cap: 'round' });
      g.moveTo(sl.x1, sl.y1).lineTo(sl.x2, sl.y2).stroke({ width: Math.max(2, sl.width * 0.34 * a), color: 0xffffff, alpha: 0.96 * a, cap: 'round' });
    }

    // 11. Projectiles (Real Curved Swords, Daggers, Javelin Spear, Wind Cyclones, Pouches, Bullets!)
    for (const p of this.projectiles) {
      if (p.trail.length >= 2) {
        const tail = p.trail[0];
        g.moveTo(tail.x, tail.y).lineTo(p.x, p.y).stroke({ width: p.radius * 0.95, color: p.color, alpha: 0.36, cap: 'round' });
      }
      if (p.kind === 'sword') {
        this.drawCurvedBladeShape(g, p.x, p.y, p.angle, 56, p.color, p.coreColor);
      } else if (p.kind === 'spear') {
        const ux = Math.cos(p.angle);
        const uy = Math.sin(p.angle);
        const nx = -uy;
        const ny = ux;
        g.moveTo(p.x - ux * 58, p.y - uy * 58).lineTo(p.x + ux * 36, p.y + uy * 36).stroke({ width: 4.5, color: 0xffffff, alpha: 0.98, cap: 'round' });
        g.poly([p.x + ux * 48, p.y + uy * 48, p.x + ux * 14 + nx * 10, p.y + uy * 14 + ny * 10, p.x + ux * 14 - nx * 10, p.y + uy * 14 - ny * 10]).fill({ color: 0xfef08a, alpha: 0.96 });
      } else if (p.kind === 'dagger') {
        const ux = Math.cos(p.angle);
        const uy = Math.sin(p.angle);
        g.moveTo(p.x - ux * 18, p.y - uy * 18).lineTo(p.x + ux * 18, p.y + uy * 18).stroke({ width: 4, color: p.coreColor, alpha: 0.96, cap: 'round' });
      } else if (p.kind === 'cyclone') {
        for (let c = 0; c < 4; c++) {
          g.ellipse(p.x, p.y - 35 + c * 22, 14 + c * 8, 6).stroke({ width: 2.5, color: 0xbef264, alpha: 0.88 });
        }
      } else {
        g.circle(p.x, p.y, p.radius * 0.72).fill({ color: p.coreColor, alpha: 0.96 });
        g.circle(p.x, p.y, p.radius).stroke({ width: 2, color: p.color, alpha: 0.85 });
      }
    }
    this.newHeroes.render(g);
    this.wave2Heroes.render(g, ctx.ai.x, ctx.ai.y, ctx.clock);
  }
}
