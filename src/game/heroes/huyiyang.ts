import { battleRandom } from '../features/duelRandom';
import { Container, Graphics, Text } from 'pixi.js';
import { Vec2 } from '../types';
import { projectileHitsFighter } from '../features/hurtboxes';

export const HUYIYANG_Q_VISION = 1.45;

export interface HuyiyangEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isDummy: boolean;
  state: string;
}

export interface HuyiyangUpdateContext {
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  handPos: Vec2;
  mouseWorld: Vec2;
  enemies: HuyiyangEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  clock: number;
  qReady?: boolean;
  hideAimPreview?: boolean;
  dealFirecrackerDamage: (
    enemyId: number,
    rawDmg: number,
    kbX: number,
    kbY: number,
    stunSec: number,
    heavy: boolean,
    guardBreak: boolean,
    tag?: string
  ) => void;
  applyBurnDot: (enemyId: number, durationSec: number, dps: number) => void;
  reduceSkillECooldown: (sec: number) => void;
  addEnergy: (amount: number) => void;
  addShake: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playCrackerPop: (big: boolean) => void;
  playFireworkLaunch: () => void;
  playFireworkBurst: () => void;
}

interface ThrownCracker {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  damage: number;
  radius: number;
  isTriplePiece: boolean;
  life: number;
  trail: Vec2[];
}

interface RollingString {
  x: number;
  y: number;
  vx: number;
  popsLeft: number;
  popAcc: number;
  active: boolean;
}

interface DragonRocket {
  mode: 'sky' | 'direct';
  x: number;
  y: number;
  vx: number;
  vy: number;
  power: number;
  gravity: number;
  targetSkyY: number;
  life: number;
  trail: Vec2[];
}

interface FireworkBurst {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
  spokes: number;
}

interface FallingSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  damage: number;
  burnDps: number;
  burnDuration: number;
  life: number;
}

interface SkyRainSequence {
  active: boolean;
  mode: 'sky' | 'direct';
  centerX: number;
  centerY: number;
  power: number;
  burstsLeft: number;
  burstAcc: number;
}

interface PendingThrowRelease {
  timer: number;
  power: number;
  aimAngle: number;
  mode: 'sky' | 'direct';
}

const FIREWORK_COLORS = [0xef4444, 0xfacc15, 0x10b981, 0xf43f5e, 0xfb923c, 0xa855f7];
const CHARGE_FULL_DURATION = 1.05; // Seconds holding LMB to reach 100% power

export class HuyiyangController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();
  private readonly aimLabel: Text;

  public throwCount = 0; // 0..2 -> on 2 (3rd throw), fires Tam Liên Pháo!
  private powderStacks = new Map<number, { stacks: number; timer: number }>();

  // --- Q Free-Throw Charge Stance State (ZERO Lock-On / Homing!) ---
  public chargeStanceActive = false;
  public isHoldingCharge = false;
  public chargePower = 0; // 0..1
  public chargeAimAngle = -0.35; // Free-aim world angle (radians)
  private pendingRelease: PendingThrowRelease | null = null;

  private crackers: ThrownCracker[] = [];
  private strings: RollingString[] = [];
  private rockets: DragonRocket[] = [];
  private bursts: FireworkBurst[] = [];
  private sparks: FallingSpark[] = [];
  private rainSeq: SkyRainSequence = {
    active: false,
    mode: 'sky',
    centerX: 0,
    centerY: 0,
    power: 1,
    burstsLeft: 0,
    burstAcc: 0,
  };

  constructor() {
    this.gfx.blendMode = 'add';
    this.container.addChild(this.gfx);
    this.aimLabel = new Text({
      text: '',
      style: {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: 13,
        fontWeight: '700',
        fill: '#fef08a',
        stroke: { color: '#09090b', width: 3.5 },
        letterSpacing: 0.7,
      },
    });
    this.aimLabel.anchor.set(0.5, 1);
    this.aimLabel.visible = false;
    this.container.addChild(this.aimLabel);
  }

  public reset(): void {
    this.throwCount = 0;
    this.powderStacks.clear();
    this.chargeStanceActive = false;
    this.isHoldingCharge = false;
    this.chargePower = 0;
    this.pendingRelease = null;
    this.crackers = [];
    this.strings = [];
    this.rockets = [];
    this.bursts = [];
    this.sparks = [];
    this.rainSeq.active = false;
    this.aimLabel.visible = false;
    this.gfx.clear();
  }

  /** Slower movement (~55%) while aiming & charging Q so player can reposition freely! */
  public getMoveSpeedMult(): number {
    return this.chargeStanceActive ? 0.55 : 1.0;
  }

  public getChargeMode(): 'sky' | 'direct' {
    // Aiming clearly upward (sin < -0.44 => > ~26 deg above horizontal) throws Sky Fireworks!
    return Math.sin(this.chargeAimAngle) < -0.44 ? 'sky' : 'direct';
  }

  public isPendingThrowRelease(): boolean {
    return this.pendingRelease !== null;
  }

  public enterChargeStance(playerX: number, playerY: number, mouseWorld: Vec2): void {
    this.chargeStanceActive = true;
    this.isHoldingCharge = false;
    this.chargePower = 0;
    this.chargeAimAngle = Math.atan2(mouseWorld.y - (playerY - 54), mouseWorld.x - playerX);
  }

  public beginChargeHold(): void {
    if (!this.chargeStanceActive) return;
    this.isHoldingCharge = true;
  }

  public cancelChargeStance(): void {
    this.chargeStanceActive = false;
    this.isHoldingCharge = false;
    this.chargePower = 0;
    this.aimLabel.visible = false;
  }

  /**
   * Commits the charged free-aim throw: schedules rocket release right at the whip-throw frame (~0.17s)
   * so it syncs cleanly with Huyiyang's dramatic throwing rig animation + GSAP camera zoom!
   */
  public commitChargedThrow(): { power: number; mode: 'sky' | 'direct'; aimAngle: number } {
    const power = Math.max(0.22, Math.min(1, this.chargePower));
    const aimAngle = this.chargeAimAngle;
    const mode = this.getChargeMode();

    this.chargeStanceActive = false;
    this.isHoldingCharge = false;
    this.chargePower = 0;
    this.aimLabel.visible = false;

    this.pendingRelease = {
      timer: 0.17,
      power,
      aimAngle,
      mode,
    };

    return { power, mode, aimAngle };
  }

  public getPowderTargetsCount(): number {
    return this.powderStacks.size;
  }

  public isUltActive(): boolean {
    return this.rockets.length > 0 || this.rainSeq.active || this.pendingRelease !== null;
  }

  public getPvpFxState(): {
    crackers: Array<{ x: number; y: number }>;
    bursts: Array<{ x: number; y: number; radius: number }>;
  } {
    return {
      crackers: [
        ...this.crackers.map((c) => ({ x: c.x, y: c.y })),
        ...this.rockets.map((r) => ({ x: r.x, y: r.y })),
      ],
      bursts: this.bursts.map((b) => ({ x: b.x, y: b.y, radius: b.radius })),
    };
  }

  public getUltMode(): 'none' | 'sky' | 'direct' {
    if (this.pendingRelease) return this.pendingRelease.mode;
    if (this.rockets.length > 0) return this.rockets[0].mode;
    if (this.rainSeq.active) return this.rainSeq.mode;
    return 'none';
  }

  /** Basic Attack: Pure free-throw Chinese Red Firecracker(s) toward cursor; every 3rd throw is Tam Liên Pháo! */
  public throwBasicFirecracker(ctx: HuyiyangUpdateContext, isAerial: boolean): void {
    const ox = ctx.handPos.x;
    const oy = ctx.handPos.y;
    const dx = ctx.mouseWorld.x - ox;
    const dy = ctx.mouseWorld.y - oy;
    const dist = Math.max(138, Math.min(835, Math.hypot(dx, dy)));
    const baseAngle = Math.atan2(dy - (isAerial ? -22 : Math.min(138, dist * 0.22)), dx);
    const baseSpeed = Math.max(760, Math.min(1130, (560 + dist * 0.65) * 1.15));

    const isTriple = this.throwCount >= 2;
    this.throwCount = isTriple ? 0 : this.throwCount + 1;

    const offsets = isTriple ? [-0.14, 0, 0.14] : [0];
    for (const off of offsets) {
      const ang = baseAngle + off;
      this.crackers.push({
        x: ox,
        y: oy,
        vx: Math.cos(ang) * baseSpeed,
        vy: Math.sin(ang) * baseSpeed,
        rot: battleRandom() * Math.PI * 2,
        damage: Math.round((isTriple ? 16 : 23) * ctx.damageMult),
        radius: isTriple ? 88 : 104,
        isTriplePiece: isTriple,
        life: 1.72,
        trail: [{ x: ox, y: oy }],
      });
    }
    ctx.playCrackerPop(false);
    if (isTriple) {
      ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 115, 'TAM LIÊN PHÁO!', 0xfacc15, 16);
    }
  }

  /** E: Tràng Pháo Bát Quái — Rolls a red firecracker string exploding 6 times rapidly (Finale = Stun + Guard Break!) */
  public launchFirecrackerStringE(ctx: HuyiyangUpdateContext): void {
    const dir: 1 | -1 = ctx.mouseWorld.x >= ctx.playerX ? 1 : -1;
    this.strings.push({
      x: ctx.playerX + dir * 48,
      y: ctx.groundY - 10,
      vx: dir * 645,
      popsLeft: 6,
      popAcc: 0.04,
      active: true,
    });
    ctx.playCrackerPop(false);
    ctx.pushEvent('E: TRÀNG PHÁO BÁT QUÁI — 6 TIẾNG NỔ LIÊN HOÀN!');
  }

  /**
   * Q: LONG PHÁO KHAI XUÂN — 100% Free-Aim (NO Lock-On / NO Homing)!
   * - Throw UP into the sky (`sin(aimAngle) < -0.44`): Soars to peak altitude scaled by charge power -> Sky Fireworks Rain + Free-Falling Burning Sparks!
   * - Throw HORIZONTAL / DIAGONAL: Hurls a high-speed Dragon Firework along the exact aimed trajectory -> Detonates 6 concentrated mega bursts at impact point!
   */
  public launchDragonFireworkQ(
    ctx: HuyiyangUpdateContext,
    power = 0.85,
    explicitAngle?: number
  ): void {
    const p = Math.max(0.22, Math.min(1, power));
    const ox = ctx.handPos.x;
    const oy = ctx.handPos.y;
    const aimAngle =
      explicitAngle !== undefined
        ? explicitAngle
        : Math.atan2(ctx.mouseWorld.y - oy, ctx.mouseWorld.x - ox);
    const mode: 'sky' | 'direct' = Math.sin(aimAngle) < -0.44 ? 'sky' : 'direct';

    if (mode === 'sky') {
      const speed = 980 + p * 540;
      const targetSkyY = Math.max(85, ctx.groundY - (280 + p * 140));
      this.rockets.push({
        mode: 'sky',
        x: ox,
        y: oy,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        power: p,
        gravity: 220,
        targetSkyY,
        life: 0.42 + p * 0.34,
        trail: [{ x: ox, y: oy }],
      });
      ctx.playFireworkLaunch();
      ctx.addShake(11 + p * 8);
      ctx.spawnAuraRing(ox, oy, 0xfacc15, 76 + p * 44);
      ctx.spawnFloatingText(
        ctx.playerX,
        ctx.playerY - 135,
        p >= 0.85 ? 'LONG PHÁO TUNG TRỜI (MAX LỰC)!' : 'LONG PHÁO BẮN TRỜI!',
        0xfef08a,
        21
      );
      ctx.pushEvent('Q: PHÁO HOA CỬU THIÊN — NÉM TỰ DO MƯA PHÁO HOA & TIA ĐỐT!');
    } else {
      // Pure free-aim horizontal / diagonal power hurl — zero target lock or homing!
      const speed = 1040 + p * 640;
      this.rockets.push({
        mode: 'direct',
        x: ox,
        y: oy,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        power: p,
        gravity: 480 * (1.12 - p * 0.65), // Higher charge flies flatter and farther!
        targetSkyY: 0,
        life: 0.52 + p * 0.55,
        trail: [{ x: ox, y: oy }],
      });
      ctx.playFireworkLaunch();
      ctx.addShake(12 + p * 9);
      ctx.spawnAuraRing(ox, oy, 0xff5252, 82 + p * 46);
      ctx.spawnFloatingText(
        ctx.playerX,
        ctx.playerY - 135,
        p >= 0.85 ? 'LONG PHÁO CÔNG PHÁ (MAX LỰC)!' : 'LONG PHÁO CÔNG PHÁ!',
        0xff5252,
        21
      );
      ctx.pushEvent('Q: LONG PHÁO CÔNG PHÁ — QUĂNG TỰ DO DỒN NỔ LIÊN HOÀN!');
    }
  }

  private addPowderStack(enemy: HuyiyangEnemyTarget, ctx: HuyiyangUpdateContext): void {
    const prev = this.powderStacks.get(enemy.id);
    const nextStacks = (prev?.stacks ?? 0) + 1;
    if (nextStacks >= 4) {
      this.powderStacks.delete(enemy.id);
      const chainDmg = Math.round((enemy.isBoss ? 24 : 34) * ctx.damageMult);
      this.bursts.push({
        x: enemy.x,
        y: enemy.y - 50,
        life: 0.36,
        maxLife: 0.36,
        radius: 135,
        color: 0xfacc15,
        spokes: 12,
      });
      ctx.reduceSkillECooldown(0.8);
      ctx.playCrackerPop(true);
      ctx.addShake(11);
      ctx.spawnFloatingText(enemy.x, enemy.y - 118, 'NỔ DÂY CHUYỀN! (-0.8s E)', 0xfde047, 18);
      for (const other of ctx.enemies) {
        if (other.state === 'death') continue;
        if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= 135) {
          ctx.dealFirecrackerDamage(other.id, chainDmg, 0, -90, 0, true, false, 'DÂY CHUYỀN');
        }
      }
    } else {
      this.powderStacks.set(enemy.id, { stacks: nextStacks, timer: 5.0 });
    }
  }

  private spawnFallingSparks(
    x: number,
    y: number,
    count: number,
    color: number,
    tightSpread: boolean,
    damageMult: number
  ): void {
    for (let i = 0; i < count; i++) {
      const spreadX = tightSpread ? (battleRandom() - 0.5) * 180 : (battleRandom() - 0.5) * 360;
      this.sparks.push({
        x: x + (battleRandom() - 0.5) * 26,
        y: y + (battleRandom() - 0.5) * 20,
        vx: spreadX,
        vy: tightSpread ? -90 - battleRandom() * 140 : -140 - battleRandom() * 160,
        color,
        damage: Math.round((tightSpread ? 10 : 9) * damageMult),
        burnDps: Math.round((tightSpread ? 19 : 13) * damageMult),
        burnDuration: tightSpread ? 8.0 : 6.5,
        life: 1.5,
      });
    }
  }

  public update(dt: number, ctx: HuyiyangUpdateContext): void {
    // 0. Update Q free-aim charge stance & delayed throw-whip release
    if (this.chargeStanceActive) {
      this.chargeAimAngle = Math.atan2(
        ctx.mouseWorld.y - (ctx.playerY - 54),
        ctx.mouseWorld.x - ctx.playerX
      );
      if (this.isHoldingCharge) {
        this.chargePower = Math.min(1, this.chargePower + dt / CHARGE_FULL_DURATION);
      }
    }

    if (this.pendingRelease) {
      this.pendingRelease.timer -= dt;
      if (this.pendingRelease.timer <= 0) {
        const rel = this.pendingRelease;
        this.pendingRelease = null;
        this.launchDragonFireworkQ(ctx, rel.power, rel.aimAngle);
      }
    }

    // 1. Decay powder stacks
    for (const [id, st] of this.powderStacks) {
      st.timer -= dt;
      if (st.timer <= 0) this.powderStacks.delete(id);
    }

    // 2. Update thrown basic firecrackers
    for (let i = this.crackers.length - 1; i >= 0; i--) {
      const c = this.crackers[i];
      c.life -= dt;
      c.vy += 1260 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += 12 * dt;
      c.trail.push({ x: c.x, y: c.y });
      if (c.trail.length > 7) c.trail.shift();

      let hit = c.life <= 0 || c.y >= ctx.groundY - 6 || c.x < ctx.arenaLeft || c.x > ctx.arenaRight;
      if (!hit) {
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (Math.abs(e.x - c.x) <= 36 && Math.abs(e.y - 46 - c.y) <= 56) {
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        const blastR = c.radius * Math.max(1, ctx.vfxScale * 0.9);
        this.bursts.push({
          x: c.x,
          y: Math.min(ctx.groundY - 12, c.y),
          life: 0.28,
          maxLife: 0.28,
          radius: blastR,
          color: c.isTriplePiece ? 0xfacc15 : 0xef4444,
          spokes: 8,
        });
        ctx.playCrackerPop(false);
        ctx.addShake(c.isTriplePiece ? 5 : 6.5);
        let hitEnemy = false;
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (Math.hypot(e.x - c.x, e.y - 46 - c.y) <= blastR) {
            hitEnemy = true;
            const kbDir = e.x >= c.x ? 1 : -1;
            ctx.dealFirecrackerDamage(e.id, c.damage, kbDir * 120, -65, 0, c.isTriplePiece, false);
            this.addPowderStack(e, ctx);
          }
        }
        if (hitEnemy) ctx.addEnergy(c.isTriplePiece ? 4 : 8);
        this.crackers.splice(i, 1);
      }
    }

    // 3. Update E — Rolling Firecracker Strings (6 rapid explosions!)
    for (let i = this.strings.length - 1; i >= 0; i--) {
      const s = this.strings[i];
      s.x = Math.max(ctx.arenaLeft + 40, Math.min(ctx.arenaRight - 40, s.x + s.vx * dt));
      s.vx *= Math.pow(0.84, dt * 6);
      s.popAcc -= dt;
      if (s.popAcc <= 0 && s.popsLeft > 0) {
        const isFinale = s.popsLeft === 1;
        s.popsLeft--;
        s.popAcc = 0.13;
        const rad = (isFinale ? 138 : 92) * Math.max(1, ctx.vfxScale * 0.92);
        const dmg = Math.round((isFinale ? 36 : 15) * ctx.damageMult);
        this.bursts.push({
          x: s.x,
          y: ctx.groundY - 18,
          life: isFinale ? 0.4 : 0.24,
          maxLife: isFinale ? 0.4 : 0.24,
          radius: rad,
          color: isFinale ? 0xfacc15 : 0xef4444,
          spokes: isFinale ? 14 : 7,
        });
        ctx.playCrackerPop(isFinale);
        ctx.addShake(isFinale ? 15 : 6);
        const pushDir = s.vx >= 0 ? 1 : -1;
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (Math.abs(e.x - s.x) <= rad && Math.abs(e.y - ctx.groundY) <= 105) {
            ctx.dealFirecrackerDamage(
              e.id,
              dmg,
              pushDir * (isFinale ? 310 : 120),
              isFinale ? -155 : -55,
              isFinale && !e.isBoss ? 0.75 : 0,
              isFinale,
              isFinale,
              isFinale ? 'ĐẠI BẠO PHÁO!' : 'TÁCH!'
            );
            this.addPowderStack(e, ctx);
          }
        }
        if (s.popsLeft <= 0) {
          this.strings.splice(i, 1);
        }
      }
    }

    // 4. Update Q — Free-Flying Dragon Rockets (ZERO Homing / ZERO Auto-Lock!)
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life -= dt;
      const prev = { x: r.x, y: r.y };
      r.vy += r.gravity * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 16) r.trail.shift();

      let trigger = r.life <= 0;
      let hitEnemyObj: HuyiyangEnemyTarget | null = null;
      if (r.mode === 'sky') {
        if (r.y <= r.targetSkyY || r.x <= ctx.arenaLeft + 48 || r.x >= ctx.arenaRight - 48) {
          trigger = true;
        }
      } else {
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (projectileHitsFighter(prev, r, { x: e.x, y: e.y }, 1, 50, undefined, 12)) {
            trigger = true;
            hitEnemyObj = e;
            break;
          }
        }
        if (r.y >= ctx.groundY - 8 || r.x <= ctx.arenaLeft + 24 || r.x >= ctx.arenaRight - 24) {
          trigger = true;
        }
      }

      if (trigger) {
        if (r.mode === 'sky') {
          this.rainSeq = {
            active: true,
            mode: 'sky',
            centerX: Math.max(ctx.arenaLeft + 110, Math.min(ctx.arenaRight - 110, r.x)),
            centerY: Math.min(ctx.groundY - 240, Math.max(90, r.y)),
            power: r.power,
            burstsLeft: Math.round(6 + r.power * 3), // 6..9 bursts scaled by throw power!
            burstAcc: 0,
          };
        } else {
          // Direct Free-Throw Mode: Detonates all concentrated bursts right at the impact location!
          this.rainSeq = {
            active: true,
            mode: 'direct',
            centerX: hitEnemyObj ? hitEnemyObj.x : Math.max(ctx.arenaLeft + 50, Math.min(ctx.arenaRight - 50, r.x)),
            centerY: hitEnemyObj ? hitEnemyObj.y - 52 : Math.min(ctx.groundY - 42, r.y),
            power: r.power,
            burstsLeft: Math.round(5 + r.power * 2), // 5..7 bursts scaled by throw power!
            burstAcc: 0,
          };
        }
        ctx.playFireworkBurst();
        ctx.addShake(16 + r.power * 8);
        this.rockets.splice(i, 1);
      }
    }

    // 5. Update Q Fireworks Sequence (Sky Rain OR Direct Impact Detonation — pure spatial AoE!)
    if (this.rainSeq.active) {
      this.rainSeq.burstAcc -= dt;
      if (this.rainSeq.burstAcc <= 0 && this.rainSeq.burstsLeft > 0) {
        this.rainSeq.burstsLeft--;
        const color = FIREWORK_COLORS[this.rainSeq.burstsLeft % FIREWORK_COLORS.length];
        const powerMult = 0.82 + this.rainSeq.power * 0.36; // Full charge = +18% bonus punch!

        if (this.rainSeq.mode === 'sky') {
          this.rainSeq.burstAcc = 0.23;
          const spread = 460 + this.rainSeq.power * 180;
          const bx = Math.max(
            ctx.arenaLeft + 90,
            Math.min(ctx.arenaRight - 90, this.rainSeq.centerX + (battleRandom() - 0.5) * spread)
          );
          const by = Math.max(90, this.rainSeq.centerY + (battleRandom() - 0.5) * 120);
          const blastRadius = Math.round(145 + this.rainSeq.power * 25);
          this.bursts.push({ x: bx, y: by, life: 0.52, maxLife: 0.52, radius: blastRadius, color, spokes: 14 });
          this.bursts.push({ x: bx, y: ctx.groundY - 26, life: 0.36, maxLife: 0.36, radius: blastRadius * 0.84, color, spokes: 10 });
          this.spawnFallingSparks(bx, by, 5, color, false, ctx.damageMult * powerMult);
          ctx.playFireworkBurst();
          ctx.addShake(11);
          const skyDmg = Math.round(24 * ctx.damageMult * powerMult);
          for (const e of ctx.enemies) {
            if (e.state === 'death') continue;
            if (Math.abs(e.x - bx) <= blastRadius) {
              ctx.dealFirecrackerDamage(e.id, skyDmg, 0, -95, e.isBoss ? 0 : 2.0, true, false, 'PHÁO HOA STUN 2s!');
              ctx.applyBurnDot(e.id, 6.5, Math.round(13 * ctx.damageMult * powerMult));
            }
          }
        } else {
          this.rainSeq.burstAcc = 0.14;
          const bx = this.rainSeq.centerX + (battleRandom() - 0.5) * 44;
          const by = this.rainSeq.centerY + (battleRandom() - 0.5) * 44;
          const blastRadius = Math.round(132 + this.rainSeq.power * 28);
          this.bursts.push({ x: bx, y: by, life: 0.42, maxLife: 0.42, radius: blastRadius, color, spokes: 14 });
          this.spawnFallingSparks(bx, by - 45, 4, color, true, ctx.damageMult * powerMult);
          ctx.playFireworkBurst();
          ctx.addShake(13);

          const focusDmg = Math.round(23 * ctx.damageMult * powerMult);
          for (const e of ctx.enemies) {
            if (e.state === 'death') continue;
            if (Math.hypot(e.x - bx, e.y - 46 - by) <= blastRadius) {
              ctx.dealFirecrackerDamage(e.id, focusDmg, 0, -75, e.isBoss ? 0 : 2.0, true, true, 'LONG PHÁO STUN 2s!');
              ctx.applyBurnDot(e.id, 8.0, Math.round(19 * ctx.damageMult * powerMult));
              this.addPowderStack(e, ctx);
            }
          }
        }

        if (this.rainSeq.burstsLeft <= 0) {
          this.rainSeq.active = false;
        }
      }
    }

    // 6. Update Falling Firework Sparks (Pure ballistic physics — zero homing!)
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.vy += 640 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;

      let landed = sp.life <= 0 || sp.y >= ctx.groundY - 4;
      for (const e of ctx.enemies) {
        if (e.state === 'death') continue;
        if (Math.abs(e.x - sp.x) <= 40 && Math.abs(e.y - 46 - sp.y) <= 58) {
          ctx.dealFirecrackerDamage(e.id, sp.damage, 0, -25, 0, false, false, 'ĐỐT');
          ctx.applyBurnDot(e.id, sp.burnDuration, sp.burnDps);
          landed = true;
          break;
        }
      }
      if (landed) {
        this.sparks.splice(i, 1);
      }
    }

    // 7. Decay firework bursts
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].life -= dt;
      if (this.bursts[i].life <= 0) this.bursts.splice(i, 1);
    }

    this.render(ctx);
  }

  private render(ctx: HuyiyangUpdateContext): void {
    const g = this.gfx;
    g.clear();

    // 1. Thrown Red Firecrackers + Lit Golden Fuses
    for (const c of this.crackers) {
      if (c.trail.length >= 2) {
        for (let t = 1; t < c.trail.length; t++) {
          const f = t / c.trail.length;
          g.moveTo(c.trail[t - 1].x, c.trail[t - 1].y)
            .lineTo(c.trail[t].x, c.trail[t].y)
            .stroke({ width: 5 * f, color: 0xfacc15, alpha: 0.65 * f, cap: 'round' });
        }
      }
      const dx = Math.cos(c.rot) * 10;
      const dy = Math.sin(c.rot) * 10;
      g.moveTo(c.x - dx, c.y - dy)
        .lineTo(c.x + dx, c.y + dy)
        .stroke({ width: 8, color: 0xef4444, alpha: 0.98, cap: 'round' });
      g.moveTo(c.x - dx * 0.4, c.y - dy * 0.4)
        .lineTo(c.x + dx * 0.4, c.y + dy * 0.4)
        .stroke({ width: 8.5, color: 0xfacc15, alpha: 0.9 });
      g.circle(c.x + dx * 1.2, c.y + dy * 1.2, 4.5).fill({ color: 0xfef9c3, alpha: 0.95 });
    }

    // 2. Rolling Firecracker Strings (E)
    for (const s of this.strings) {
      for (let k = 0; k < s.popsLeft; k++) {
        const px = s.x - Math.sign(s.vx || 1) * k * 14;
        const py = ctx.groundY - 10 - (k % 2) * 5;
        g.circle(px, py, 6).fill({ color: 0xef4444, alpha: 0.95 });
        g.circle(px, py, 2.5).fill({ color: 0xfacc15, alpha: 0.95 });
      }
    }

    // 3. Flying Dragon Rockets (Q)
    for (const r of this.rockets) {
      if (r.trail.length >= 2) {
        for (let t = 1; t < r.trail.length; t++) {
          const f = t / r.trail.length;
          g.moveTo(r.trail[t - 1].x, r.trail[t - 1].y)
            .lineTo(r.trail[t].x, r.trail[t].y)
            .stroke({ width: 13 * f, color: t % 2 === 0 ? 0xfacc15 : 0xef4444, alpha: 0.85 * f, cap: 'round' });
        }
      }
      g.circle(r.x, r.y, 13 + r.power * 3).fill({ color: 0xfef08a, alpha: 0.96 });
      g.circle(r.x, r.y, 20 + r.power * 5).stroke({ width: 3.5, color: 0xef4444, alpha: 0.88 });
    }

    // 4. Chinese Firework Starbursts
    for (const b of this.bursts) {
      const p = 1 - b.life / b.maxLife;
      const a = 1 - p;
      const rad = b.radius * (0.22 + 0.78 * p);
      g.circle(b.x, b.y, rad).stroke({ width: 6 * a, color: b.color, alpha: 0.7 * a });
      for (let k = 0; k < b.spokes; k++) {
        const ang = (k / b.spokes) * Math.PI * 2 + p * 0.3;
        const r1 = rad * 0.35;
        const r2 = rad;
        g.moveTo(b.x + Math.cos(ang) * r1, b.y + Math.sin(ang) * r1)
          .lineTo(b.x + Math.cos(ang) * r2, b.y + Math.sin(ang) * r2)
          .stroke({ width: 4 * a, color: k % 2 === 0 ? b.color : 0xfef9c3, alpha: 0.92 * a, cap: 'round' });
        g.circle(b.x + Math.cos(ang) * r2, b.y + Math.sin(ang) * r2, 3.5 * a).fill({ color: 0xfef9c3, alpha: 0.95 * a });
      }
    }

    // 5. Falling Burning Firework Sparks
    for (const sp of this.sparks) {
      g.moveTo(sp.x, sp.y)
        .lineTo(sp.x - sp.vx * 0.035, sp.y - sp.vy * 0.035)
        .stroke({ width: 4, color: sp.color, alpha: 0.92, cap: 'round' });
      g.circle(sp.x, sp.y, 4.2).fill({ color: 0xfef9c3, alpha: 0.98 });
    }

    // 6. Q Free-Aim Power Charge Arc & Ballistic Trajectory Preview (ONLY while in Q Charge Stance — ZERO lock-on!)
    if (this.chargeStanceActive && !ctx.hideAimPreview) {
      const mode = this.getChargeMode();
      const pwr = Math.max(0.22, this.chargePower);
      const pct = Math.round(this.chargePower * 100);
      const pulse = 0.78 + Math.sin(ctx.clock * (12 + this.chargePower * 14)) * 0.22;
      const cx = ctx.playerX;
      const cy = ctx.playerY - 54;
      const arcR = 62;
      const accent = mode === 'sky' ? 0xfacc15 : 0xff5252;
      const fullGlow = this.chargePower >= 0.88;

      // Subtle charge aura ring around Huyiyang
      g.circle(cx, cy, arcR).stroke({ width: 2.2, color: accent, alpha: 0.26 });
      if (this.isHoldingCharge && this.chargePower > 0.01) {
        const startA = -Math.PI * 0.5;
        const endA = startA + Math.PI * 2 * this.chargePower;
        g.moveTo(cx + Math.cos(startA) * arcR, cy + Math.sin(startA) * arcR)
          .arc(cx, cy, arcR, startA, endA)
          .stroke({
            width: fullGlow ? 6.5 : 4.6,
            color: fullGlow ? 0xfef08a : accent,
            alpha: 0.95 * pulse,
            cap: 'round',
          });
        if (fullGlow) {
          g.circle(cx, cy, arcR + 10 + Math.sin(ctx.clock * 24) * 4).stroke({
            width: 2.6,
            color: 0xff5252,
            alpha: 0.65,
          });
        }
      }

      // Free-aim ballistic preview dots based strictly on aimAngle + current power
      const ox = ctx.handPos.x;
      const oy = ctx.handPos.y;
      const speed = mode === 'sky' ? 980 + pwr * 540 : 1040 + pwr * 640;
      const grav = mode === 'sky' ? 220 : 480 * (1.12 - pwr * 0.65);
      const maxTime = mode === 'sky' ? 0.42 + pwr * 0.34 : 0.48 + pwr * 0.42;
      const targetSkyY = Math.max(85, ctx.groundY - (280 + pwr * 140));
      const vx = Math.cos(this.chargeAimAngle) * speed;
      const vy = Math.sin(this.chargeAimAngle) * speed;

      let endX = ox;
      let endY = oy;
      const steps = 14;
      for (let s = 1; s <= steps; s++) {
        const t = (s / steps) * maxTime;
        const px = ox + vx * t;
        const py = oy + vy * t + 0.5 * grav * t * t;
        if (px < ctx.arenaLeft + 30 || px > ctx.arenaRight - 30) break;
        if (mode === 'sky' && py <= targetSkyY) {
          endX = px;
          endY = targetSkyY;
          break;
        }
        if (py >= ctx.groundY - 8) {
          endX = px;
          endY = ctx.groundY - 8;
          break;
        }
        endX = px;
        endY = py;
        const dotAlpha = (1 - s / (steps + 2)) * (0.42 + this.chargePower * 0.45);
        g.circle(px, py, s % 2 === 0 ? 4.2 : 2.8).fill({
          color: fullGlow ? 0xfef08a : accent,
          alpha: dotAlpha,
        });
      }

      // Clean open impact / sky-burst preview ring (no enemy lock!)
      const previewR = mode === 'sky' ? 32 + pwr * 18 : 22 + pwr * 14;
      g.circle(endX, endY, previewR).stroke({
        width: 2.2,
        color: fullGlow ? 0xfef08a : accent,
        alpha: 0.72 * pulse,
      });
      if (mode === 'sky') {
        const rainW = 140 + pwr * 95;
        g.ellipse(endX, ctx.groundY - 6, rainW, 18).stroke({
          width: 2,
          color: 0xfacc15,
          alpha: 0.42 * pulse,
        });
      }

      // Floating prompt above Huyiyang
      this.aimLabel.text = this.isHoldingCharge
        ? fullGlow
          ? `MAX LỰC ${pct}% (${mode === 'sky' ? 'BẮN TRỜI' : 'NÉM NGANG'}) • THẢ ĐỂ QUĂNG!`
          : `CĂN LỰC ${pct}% (${mode === 'sky' ? 'BẮN TRỜI' : 'NÉM NGANG'}) • RMB HỦY`
        : `[Q] GIỮ CHUỘT TRÁI TỤ LỰC • CHUỘT PHẢI HỦY`;
      this.aimLabel.style.fill = fullGlow ? '#fef08a' : mode === 'sky' ? '#fde047' : '#fca5a5';
      this.aimLabel.position.set(cx, Math.max(46, cy - 76));
      this.aimLabel.visible = true;
    } else {
      this.aimLabel.visible = false;
    }
  }
}
