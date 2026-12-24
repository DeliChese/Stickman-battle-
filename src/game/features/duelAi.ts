import { daiRnd_drawCurvedBladeShape, daiRnd_render } from './duelAiRenderer';
import { daiCast_castSignatureE, daiCast_castSignatureQ } from './duelAiSignatureCasts';
import { daiSeq_updateActiveHeroSequences } from './duelAiHeroSequences';
import { Container, Graphics } from 'pixi.js';
import { CHARACTER_DEFINITIONS } from '../classes';
import { CharacterId, FighterState } from '../types';
import { DuelAiNewHeroesExtension } from './duelAiNewHeroes';
import { DuelAiWave2HeroesExtension } from './duelAiWave2Heroes';
import { JURAEN_E_ATTACK_SPEED_MULT } from '../heroes/juraen';
import { KENSEI_DOMAIN_RUN_SPEED, KENSEI_GROUND_BASICS } from '../heroes/kensei';
import { DUEL_BOT_BALANCE, safeEvadeDirection } from './pveBalance';
import { TAKAYO_ROBOT_MOVE_MULT } from '../heroes/takayo';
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
  triggerAiMelee: (
    heavy: boolean,
    kenseiBasic?: (typeof KENSEI_GROUND_BASICS)[number] | 'attack1' | 'attack2' | 'attack3',
    comboStep?: number
  ) => void;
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

export function pointToSegDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const abx = x2 - x1;
  const aby = y2 - y1;
  const lenSq = abx * abx + aby * aby || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * abx + (py - y1) * aby) / lenSq));
  return Math.hypot(px - (x1 + abx * t), py - (y1 + aby * t));
}

export class DuelAiController {
  public readonly container = new Container();
  /** @internal */ readonly gfx = new Graphics();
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
  private ruanguangComboStep = 0;
  private ruanguangComboResetTimer = 0;
  public onuAmmo = 15;
  public onuReloadTimer = 0;
  public statusLabel: string | null = null;
  private statusLabelTimer = 0;

  // Exposed visual flags for FighterRenderer
  public juraenForm: 'lance' | 'cannon' = 'lance';
  public juraenHasLance = true;
  /** @internal */ juraenAttackSpeedTimer = 0;
  public chindSwordMode = false;
  public denraiStealthTimer = 0;
  public shurunjiStealthTimer = 0;

  // Hero-specific buff & choreographed skill sequences
  private formSwitchTimer = 4.2;
  /** @internal */ juraenDisarmTimer = 0;
  /** @internal */ alkoneRageTimer = 0;
  /** @internal */ aetherShieldTimer = 0;
  /** @internal */ kazetsuWindTimer = 0;
  /** @internal */ gnyxStageTimer = 0;
  /** @internal */ roninResistTimer = 0;
  /** > 0 khi AI đang chạy một chiêu từ SHARED_SKILL_KITS (khóa quyết định mới). */
  /** @internal */ sharedSkillLockTimer = 0;
  /** @internal */ denraiGlintTimer = 0;

  /** @internal */ roninQ: RoninQSeq = {
    active: false,
    phase: 'rise',
    timer: 0,
    swordsSummoned: 0,
    swordLaunchAcc: 0,
    hoverSwords: [],
  };
  /** @internal */ kazetsuQ: KazetsuQSeq = {
    active: false,
    cx: 0,
    timer: 0,
    duration: 1.55,
    slashesLeft: 0,
    slashAcc: 0,
    hitCd: 0,
  };
  /** @internal */ aetherBeam: AetherBeamSeq = {
    active: false,
    angle: 0,
    dir: 1,
    timer: 0,
    duration: 1.35,
    hitCd: 0,
  };
  /** @internal */ lightningStrikes: LightningStrikeVfx[] = [];
  /** @internal */ denraiCoin: DenraiCoinSeq = {
    active: false,
    x: 0,
    y: 0,
    vy: 0,
    timer: 0,
    shot: false,
    ricochetBeam: null,
  };
  /** @internal */ alkoneDaggers: AlkoneDaggerGround[] = [];
  /** @internal */ alkonePendingBlinkTimer = 0;
  /** @internal */ chindQ: ChindQSeq = { active: false, petals: [], blinksLeft: 0, blinkTimer: 0 };
  /** @internal */ chindE: ChindRadarE = { active: false, timer: 0, angle: 0, facing: -1, firedChain: null };
  /** @internal */ gnyxPuppetX = 0;
  /** @internal */ gnyxPuppetY = 0;
  /** @internal */ gnyxPuppetAttackCd = 1.8;
  /** @internal */ gnyxAction: GNyxPuppetAction = { mode: 'orbit', targetX: 0, timer: 0, duration: 0.4, hitDone: false };
  /** @internal */ juraenHook: JuraenHookSeq = { active: false, phase: 'extend', tipX: 0, tipY: 0, startX: 0, timer: 0, duration: 0.14 };
  /** @internal */ juraenQWindup: JuraenQWindup = { active: false, timer: 0, facing: -1, radarAngle: -0.25 };
  /** @internal */ mujinkafuAfterimage: { x: number; y: number; timer: number } | null = null;
  /** @internal */ mujinkafuQ: MujinkafuQSeq = {
    active: false,
    phase: 'carve',
    timer: 0,
    strokes: [],
    intersections: [],
    replayIdx: 0,
    replayAcc: 0,
  };
  /** @internal */ aiLeap: AiLeapState = {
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
  /** @internal */ projectiles: DuelProjectile[] = [];
  /** @internal */ slashes: TransientSlashVfx[] = [];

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
    this.ruanguangComboStep = 0;
    this.ruanguangComboResetTimer = 0;
    this.onuAmmo = 15;
    this.onuReloadTimer = 0;
    this.statusLabel = null;
    this.statusLabelTimer = 0;
    this.juraenForm = 'lance';
    this.juraenHasLance = true;
    this.juraenAttackSpeedTimer = 0;
    this.juraenDisarmTimer = 0;
    this.chindSwordMode = false;
    this.denraiStealthTimer = 0;
    this.shurunjiStealthTimer = 0;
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
    const { dt, player, ai } = ctx;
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
    if (this.shurunjiStealthTimer > 0) this.shurunjiStealthTimer = Math.max(0, this.shurunjiStealthTimer - dt);
    if (this.ruanguangComboResetTimer > 0) {
      this.ruanguangComboResetTimer = Math.max(0, this.ruanguangComboResetTimer - dt);
      if (this.ruanguangComboResetTimer <= 0) this.ruanguangComboStep = 0;
    }
    if (this.onuReloadTimer > 0) {
      this.onuReloadTimer = Math.max(0, this.onuReloadTimer - dt);
      if (this.onuReloadTimer <= 0) this.onuAmmo = 15;
    }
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
      this.opponentId === 'onukatome' ||
      this.opponentId === 'mogolle' ||
      (this.opponentId === 'juraen' && this.juraenForm === 'cannon');

    const desiredRange = isRangedHero ? 360 : this.opponentId === 'gnyx' ? 220 : this.opponentId === 'ruanguang' ? 132 : 94;
    const moveSpd = hero.stats.moveSpeed * DUEL_BOT_BALANCE.moveSpeed * (this.alkoneRageTimer > 0 ? 1.18 : 0.94) *
      (this.newHeroes.isTakayoRobot() ? TAKAYO_ROBOT_MOVE_MULT : 1) *
      (this.wave2Heroes.isKenseiDomain() ? KENSEI_DOMAIN_RUN_SPEED : 1) *
      (this.denraiStealthTimer > 0 ? DENRAI_E.moveMultiplier : 1) *
      (this.shurunjiStealthTimer > 0 ? 1.22 : 1);

    if (isRangedHero) {
      const chaseThreshold =
        this.opponentId === 'onukatome'
          ? 640
          : this.opponentId === 'mogolle'
          ? 560
          : this.opponentId === 'centone'
          ? 385
          : 480;
      if (dist < 190) {
        ctx.setAiPosition(ai.x, ai.y, -dirToPlayer * moveSpd * 0.95, ai.vy, dirToPlayer);
        if (ai.onGround && this.jumpCd <= 0 && Math.random() < dt * 2.2) {
          this.jumpCd = 2.0;
          ctx.setAiPosition(ai.x, ai.y, -dirToPlayer * moveSpd, -520, dirToPlayer);
        }
      } else if (dist > chaseThreshold) {
        ctx.setAiPosition(ai.x, ai.y, dirToPlayer * moveSpd * 0.9, ai.vy, dirToPlayer);
      } else {
        ctx.setAiPosition(ai.x, ai.y, ai.vx * 0.82, ai.vy, dirToPlayer);
      }

      const maxShotDist =
        this.opponentId === 'onukatome'
          ? 980
          : this.opponentId === 'mogolle'
          ? 900
          : 680;
      if (this.opponentId === 'centone') {
        if (this.attackCd <= 0 && dist < 540 && Math.abs(ai.y - player.y) < 48) {
          ctx.triggerAiMelee(Math.random() < 0.33);
          this.attackCd = 0.72;
          this.energy = Math.min(this.maxEnergy, this.energy + 7);
        }
      } else if (this.opponentId === 'onukatome' && this.onuReloadTimer > 0) {
        // Re-nocking quiver after 15 consecutive arrows (3.0s reload)
      } else if (this.attackCd <= 0 && dist < maxShotDist) {
        if (this.opponentId === 'onukatome') {
          this.onuAmmo = Math.max(0, this.onuAmmo - 1);
          if (this.onuAmmo <= 0) {
            this.onuReloadTimer = 3.0;
            this.attackCd = 3.0;
            this.setStatus('NẠP TIỄN 3s!', 1.2);
          } else {
            this.attackCd = 0.78;
          }
        } else {
          this.attackCd =
            this.opponentId === 'denrai'
              ? 0.62
              : this.opponentId === 'mogolle'
              ? 0.64
              : 0.78;
        }
        const speed =
          this.opponentId === 'onukatome'
            ? 1320
            : this.opponentId === 'mogolle'
            ? 1060
            : this.opponentId === 'denrai'
            ? 1080
            : this.opponentId === 'juraen'
            ? 1200
            : 720;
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
        } else if (this.opponentId === 'onukatome' || this.opponentId === 'mogolle') {
          ctx.setAiState(ai.onGround ? 'attack1' : 'airAttack1', 0.34);
        }
        const isLegendRanged = this.opponentId === 'onukatome' || this.opponentId === 'mogolle';
        const projColor =
          this.opponentId === 'onukatome'
            ? 0x38bdf8
            : this.opponentId === 'mogolle'
            ? 0xf97316
            : accent;
        const projCore =
          this.opponentId === 'onukatome'
            ? 0xf0f9ff
            : this.opponentId === 'mogolle'
            ? 0xfef08a
            : hero.palette.slashCore;
        if (this.opponentId === 'mogolle') {
          ctx.spawnAuraRing(ai.x + dirToPlayer * 32, ai.y - 58, 0xf97316, 48);
        }
        this.projectiles.push({
          kind: this.opponentId === 'aether' ? 'pouch' : 'bullet',
          x: ai.x + dirToPlayer * (isLegendRanged ? 34 : 26),
          y: ai.y - (this.opponentId === 'onukatome' ? 62 : 54),
          vx: (dx / len) * speed,
          vy: this.opponentId === 'aether' ? (dy / len) * speed - 120 : (dy / len) * speed,
          angle: Math.atan2(dy, dx),
          spin: this.opponentId === 'aether' ? 10 : this.opponentId === 'mogolle' ? 8 : 0,
          radius: this.opponentId === 'aether' || this.opponentId === 'mogolle' ? 16 : 11,
          damage: this.opponentId === 'onukatome' || this.opponentId === 'mogolle' ? 19 : this.opponentId === 'aether' ? 17 : 15,
          color: projColor,
          coreColor: projCore,
          life: isLegendRanged ? 1.45 : 1.35,
          heavy: false,
          stunSec: 0,
          tag:
            this.opponentId === 'onukatome'
              ? 'TINH TIỄN!'
              : this.opponentId === 'mogolle'
              ? 'THIÊN HỎA!'
              : undefined,
          gravity: this.opponentId === 'aether' ? 420 : 0,
          trail: [],
        });
        ctx.playShoot(false);
        this.energy = Math.min(this.maxEnergy, this.energy + 8);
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
        if (this.opponentId === 'ruanguang') {
          const step = this.ruanguangComboResetTimer > 0 ? (this.ruanguangComboStep + 1) % 5 : 0;
          this.ruanguangComboStep = step;
          const isFifth = step === 4;
          this.ruanguangComboResetTimer = isFifth ? 0 : 1.6;
          this.attackCd = isFifth ? 0.7 : 0.34;
          ctx.triggerAiMelee(isFifth, isFifth ? 'attack3' : step % 2 === 0 ? 'attack1' : 'attack2', step);
          if (isFifth) {
            if (ai.onGround) {
              ctx.setAiPosition(ai.x, ai.y, dirToPlayer * 220, -320, dirToPlayer);
            }
            if (dist <= 185) {
              ctx.spawnAuraRing(ai.x + dirToPlayer * 84, ctx.groundY - 24, 0xfef08a, 108);
              this.setStatus('BỔ THIÊN DƯƠNG +15% PHÁ GIÁP!', 0.9);
            }
          }
          this.energy = Math.min(this.maxEnergy, this.energy + (isFifth ? 11 : 7));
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
  /** @internal */ updateActiveHeroSequences(ctx: DuelUpdateContext) : boolean { return daiSeq_updateActiveHeroSequences(this, ctx); }

  /** Authentic Hero Signature Skill [E] */
  /** @internal */ castSignatureE(ctx: DuelUpdateContext, dir: 1 | -1, dist: number) : void { daiCast_castSignatureE(this, ctx, dir, dist); }

  /** Authentic Hero Signature Ultimate [Q] */
  /** @internal */ castSignatureQ(ctx: DuelUpdateContext, dir: 1 | -1, _dist: number) : void { daiCast_castSignatureQ(this, ctx, dir, _dist); }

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

  /** @internal */ drawCurvedBladeShape(g: Graphics, x: number, y: number, angle: number, len: number, outer: number, core: number) : void { daiRnd_drawCurvedBladeShape(this, g, x, y, angle, len, outer, core); }

  /** @internal */ render(ctx: DuelUpdateContext) : void { daiRnd_render(this, ctx); }
}
