import { Container, Graphics, Text } from 'pixi.js';
import { Vec2 } from '../types';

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
  targetEnemyId: number | null;
  targetX: number;
  targetY: number;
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
  lockedEnemyId: number | null; // In direct Q mode, sparks rain tightly onto the locked target!
  life: number;
}

interface SkyRainSequence {
  active: boolean;
  mode: 'sky' | 'direct';
  centerX: number;
  centerY: number;
  targetEnemyId: number | null;
  burstsLeft: number;
  burstAcc: number;
}

const FIREWORK_COLORS = [0xef4444, 0xfacc15, 0x10b981, 0xf43f5e, 0xfb923c, 0xa855f7];

export class HuyiyangController {
  public readonly container = new Container();
  private readonly gfx = new Graphics();
  private readonly aimLabel: Text;

  public throwCount = 0; // 0..2 -> on 2 (3rd throw), fires Tam Liên Pháo!
  private powderStacks = new Map<number, { stacks: number; timer: number }>();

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
    targetEnemyId: null,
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
        letterSpacing: 0.8,
      },
    });
    this.aimLabel.anchor.set(0.5, 1);
    this.aimLabel.visible = false;
    this.container.addChild(this.aimLabel);
  }

  public reset(): void {
    this.throwCount = 0;
    this.powderStacks.clear();
    this.crackers = [];
    this.strings = [];
    this.rockets = [];
    this.bursts = [];
    this.sparks = [];
    this.rainSeq.active = false;
    this.aimLabel.visible = false;
    this.gfx.clear();
  }

  public getPowderTargetsCount(): number {
    return this.powderStacks.size;
  }

  public isUltActive(): boolean {
    return this.rockets.length > 0 || this.rainSeq.active;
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
    if (this.rockets.length > 0) return this.rockets[0].mode;
    if (this.rainSeq.active) return this.rainSeq.mode;
    return 'none';
  }

  /** Basic Attack: Toss Chinese Red Firecracker(s) toward cursor (+15% range!); every 3rd throw is Tam Liên Pháo! */
  public throwBasicFirecracker(ctx: HuyiyangUpdateContext, isAerial: boolean): void {
    const ox = ctx.handPos.x;
    const oy = ctx.handPos.y;
    const dx = ctx.mouseWorld.x - ox;
    const dy = ctx.mouseWorld.y - oy;
    const dist = Math.max(138, Math.min(835, Math.hypot(dx, dy))); // +15% throw reach!
    const baseAngle = Math.atan2(dy - (isAerial ? -22 : Math.min(138, dist * 0.22)), dx);
    const baseSpeed = Math.max(760, Math.min(1130, (560 + dist * 0.65) * 1.15)); // +15% speed/range!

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
        rot: Math.random() * Math.PI * 2,
        damage: Math.round((isTriple ? 16 : 23) * ctx.damageMult),
        radius: isTriple ? 88 : 104, // +15% AoE splash radius!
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
      vx: dir * 645, // +15% range!
      popsLeft: 6,
      popAcc: 0.04,
      active: true,
    });
    ctx.playCrackerPop(false);
    ctx.pushEvent('E: TRÀNG PHÁO BÁT QUÁI — 6 TIẾNG NỔ LIÊN HOÀN!');
  }

  /**
   * Q: LONG PHÁO KHAI XUÂN — Dual Mode!
   * - Aim UP into sky (`mouseWorld.y < playerY - 165`): Launches Dragon Skyrocket into the sky -> wide Fireworks Rain + Falling Burning Sparks!
   * - Aim STRAIGHT AT enemy (`mouseWorld.y >= playerY - 165`): Launches Direct Dragon Rocket straight into the target -> 100% concentrated bursts + burning sparks on that enemy (không tách lẻ)!
   */
  public launchDragonFireworkQ(ctx: HuyiyangUpdateContext): void {
    const aimSky = ctx.mouseWorld.y < ctx.playerY - 165;
    const ox = ctx.handPos.x;
    const oy = ctx.handPos.y;

    if (aimSky) {
      const targetX = Math.max(ctx.arenaLeft + 160, Math.min(ctx.arenaRight - 160, ctx.mouseWorld.x));
      const targetY = Math.max(95, ctx.groundY - 355);
      const ang = Math.atan2(targetY - oy, targetX - ox);
      const speed = 1150;
      this.rockets.push({
        mode: 'sky',
        x: ox,
        y: oy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        targetEnemyId: null,
        targetX,
        targetY,
        life: 0.65,
        trail: [{ x: ox, y: oy }],
      });
      ctx.playFireworkLaunch();
      ctx.addShake(12);
      ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 135, 'LONG PHÁO BẮN TRỜI!', 0xfef08a, 21);
      ctx.pushEvent('Q: PHÁO HOA CỬU THIÊN — MƯA PHÁO HOA & TIA ĐỐT DIỆN RỘNG!');
    } else {
      // Find best target along cursor / facing direction for concentrated single-target barrage!
      const dir = ctx.mouseWorld.x >= ctx.playerX ? 1 : -1;
      let locked: HuyiyangEnemyTarget | null = null;
      let bestScore = Infinity;
      for (const e of ctx.enemies) {
        if (e.state === 'death') continue;
        const distCursor = Math.hypot(e.x - ctx.mouseWorld.x, e.y - 48 - ctx.mouseWorld.y);
        const sameSide = (e.x - ctx.playerX) * dir >= -60;
        const score = distCursor + (sameSide ? 0 : 420);
        if (score < bestScore) {
          bestScore = score;
          locked = e;
        }
      }
      const tx = locked ? locked.x : Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, ctx.mouseWorld.x));
      const ty = locked ? locked.y - 50 : ctx.groundY - 48;
      const ang = Math.atan2(ty - oy, tx - ox);
      const speed = 1380;
      this.rockets.push({
        mode: 'direct',
        x: ox,
        y: oy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        targetEnemyId: locked ? locked.id : null,
        targetX: tx,
        targetY: ty,
        life: 0.9,
        trail: [{ x: ox, y: oy }],
      });
      ctx.playFireworkLaunch();
      ctx.addShake(14);
      ctx.spawnFloatingText(ctx.playerX, ctx.playerY - 135, 'LONG PHÁO TẬP TRUNG 100%!', 0xff5252, 21);
      ctx.pushEvent('Q: LONG PHÁO TẬP TRUNG — DỒN TOÀN BỘ PHÁO HOA & TIA ĐỐT VÀO MỤC TIÊU!');
    }
  }

  private addPowderStack(enemy: HuyiyangEnemyTarget, ctx: HuyiyangUpdateContext): void {
    const prev = this.powderStacks.get(enemy.id);
    const nextStacks = (prev?.stacks ?? 0) + 1;
    if (nextStacks >= 4) {
      this.powderStacks.delete(enemy.id);
      // CHAIN DETONATION!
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
    lockedEnemyId: number | null,
    damageMult: number
  ): void {
    for (let i = 0; i < count; i++) {
      const spreadX = lockedEnemyId !== null ? (Math.random() - 0.5) * 140 : (Math.random() - 0.5) * 340;
      this.sparks.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 20,
        vx: spreadX,
        vy: lockedEnemyId !== null ? -80 - Math.random() * 140 : -140 - Math.random() * 160,
        color,
        damage: Math.round((lockedEnemyId !== null ? 10 : 9) * damageMult),
        burnDps: Math.round((lockedEnemyId !== null ? 20 : 13) * damageMult),
        burnDuration: lockedEnemyId !== null ? 8.0 : 6.5, // Extended Burn DoT duration!
        lockedEnemyId,
        life: 1.5,
      });
    }
  }

  public update(dt: number, ctx: HuyiyangUpdateContext): void {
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

    // 4. Update Q — Dragon Rockets (Sky vs Direct Lock-On!)
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life -= dt;
      // Gently steer toward locked enemy in direct mode!
      if (r.mode === 'direct' && r.targetEnemyId !== null) {
        const target = ctx.enemies.find((e) => e.id === r.targetEnemyId && e.state !== 'death');
        if (target) {
          const ang = Math.atan2(target.y - 48 - r.y, target.x - r.x);
          const spd = 1380;
          r.vx = Math.cos(ang) * spd;
          r.vy = Math.sin(ang) * spd;
        }
      }
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 14) r.trail.shift();

      let trigger = r.life <= 0;
      let hitEnemyObj: HuyiyangEnemyTarget | null = null;
      if (r.mode === 'sky') {
        if (r.y <= r.targetY || Math.hypot(r.x - r.targetX, r.y - r.targetY) <= 38) {
          trigger = true;
        }
      } else {
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          if (Math.abs(e.x - r.x) <= 52 && Math.abs(e.y - 48 - r.y) <= 68) {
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
            centerX: r.x,
            centerY: Math.min(ctx.groundY - 260, r.y),
            targetEnemyId: null,
            burstsLeft: 8,
            burstAcc: 0,
          };
        } else {
          // Direct Mode: Concentrate ALL 6 mega firework bursts + burning sparks onto this single enemy (không tách lẻ!)
          const lockId = hitEnemyObj?.id ?? r.targetEnemyId;
          this.rainSeq = {
            active: true,
            mode: 'direct',
            centerX: hitEnemyObj ? hitEnemyObj.x : r.x,
            centerY: hitEnemyObj ? hitEnemyObj.y - 52 : Math.min(ctx.groundY - 48, r.y),
            targetEnemyId: lockId,
            burstsLeft: 6,
            burstAcc: 0,
          };
        }
        ctx.playFireworkBurst();
        ctx.addShake(20);
        this.rockets.splice(i, 1);
      }
    }

    // 5. Update Q Fireworks Sequence (Sky Rain OR Direct Concentrated!)
    if (this.rainSeq.active) {
      this.rainSeq.burstAcc -= dt;
      if (this.rainSeq.burstAcc <= 0 && this.rainSeq.burstsLeft > 0) {
        this.rainSeq.burstsLeft--;
        const color = FIREWORK_COLORS[this.rainSeq.burstsLeft % FIREWORK_COLORS.length];

        if (this.rainSeq.mode === 'sky') {
          this.rainSeq.burstAcc = 0.24;
          const bx = Math.max(
            ctx.arenaLeft + 90,
            Math.min(ctx.arenaRight - 90, this.rainSeq.centerX + (Math.random() - 0.5) * 580)
          );
          const by = Math.max(95, this.rainSeq.centerY + (Math.random() - 0.5) * 120);
          this.bursts.push({ x: bx, y: by, life: 0.52, maxLife: 0.52, radius: 155, color, spokes: 14 });
          // Ground blast below sky firework + 5 burning sparks raining down!
          this.bursts.push({ x: bx, y: ctx.groundY - 26, life: 0.36, maxLife: 0.36, radius: 130, color, spokes: 10 });
          this.spawnFallingSparks(bx, by, 5, color, null, ctx.damageMult);
          ctx.playFireworkBurst();
          ctx.addShake(11);
          const skyDmg = Math.round(25 * ctx.damageMult);
          for (const e of ctx.enemies) {
            if (e.state === 'death') continue;
            if (Math.abs(e.x - bx) <= 155) { // +15% blast reach!
              // 2.0s STUN + Damage + Extended 6.5s Burn DoT!
              ctx.dealFirecrackerDamage(e.id, skyDmg, 0, -95, e.isBoss ? 0 : 2.0, true, false, 'PHÁO HOA STUN 2s!');
              ctx.applyBurnDot(e.id, 6.5, Math.round(13 * ctx.damageMult));
            }
          }
        } else {
          // DIRECT CONCENTRATED MODE: Every single burst & falling spark stacks straight onto the target (không tách lẻ)!
          this.rainSeq.burstAcc = 0.14;
          const target =
            this.rainSeq.targetEnemyId !== null
              ? ctx.enemies.find((e) => e.id === this.rainSeq.targetEnemyId && e.state !== 'death')
              : null;
          const bx = target ? target.x + (Math.random() - 0.5) * 34 : this.rainSeq.centerX;
          const by = target ? target.y - 54 + (Math.random() - 0.5) * 38 : this.rainSeq.centerY;
          this.bursts.push({ x: bx, y: by, life: 0.42, maxLife: 0.42, radius: 138, color, spokes: 14 });
          this.spawnFallingSparks(bx, by - 45, 4, color, target ? target.id : null, ctx.damageMult);
          ctx.playFireworkBurst();
          ctx.addShake(13);

          const focusDmg = Math.round(24 * ctx.damageMult);
          if (target) {
            // 2.0s STUN + Concentrated Damage + Extended 8.0s Burn DoT!
            ctx.dealFirecrackerDamage(target.id, focusDmg, 0, -75, target.isBoss ? 0 : 2.0, true, true, 'TẬP TRUNG STUN 2s!');
            ctx.applyBurnDot(target.id, 8.0, Math.round(20 * ctx.damageMult));
            this.addPowderStack(target, ctx);
          } else {
            for (const e of ctx.enemies) {
              if (e.state === 'death') continue;
              if (Math.hypot(e.x - bx, e.y - 46 - by) <= 138) {
                ctx.dealFirecrackerDamage(e.id, focusDmg, 0, -75, e.isBoss ? 0 : 2.0, true, true, 'LONG PHÁO STUN 2s!');
                ctx.applyBurnDot(e.id, 7.0, Math.round(15 * ctx.damageMult));
              }
            }
          }
        }

        if (this.rainSeq.burstsLeft <= 0) {
          this.rainSeq.active = false;
        }
      }
    }

    // 6. Update Falling Firework Sparks (Cấu rỉa + Đốt cháy!)
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.vy += 640 * dt;
      if (sp.lockedEnemyId !== null) {
        const locked = ctx.enemies.find((e) => e.id === sp.lockedEnemyId && e.state !== 'death');
        if (locked) {
          sp.vx += (locked.x - sp.x) * 6.5 * dt;
        }
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;

      let landed = sp.life <= 0 || sp.y >= ctx.groundY - 4;
      for (const e of ctx.enemies) {
        if (e.state === 'death') continue;
        if (sp.lockedEnemyId !== null && e.id !== sp.lockedEnemyId) continue;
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
            .stroke({ width: 12 * f, color: t % 2 === 0 ? 0xfacc15 : 0xef4444, alpha: 0.8 * f, cap: 'round' });
        }
      }
      g.circle(r.x, r.y, 13).fill({ color: 0xfef08a, alpha: 0.95 });
      g.circle(r.x, r.y, 20).stroke({ width: 3.5, color: 0xef4444, alpha: 0.85 });
    }

    // 4. Chinese Firework Starbursts!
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

    // 5. Falling Burning Firework Sparks!
    for (const sp of this.sparks) {
      g.moveTo(sp.x, sp.y)
        .lineTo(sp.x - sp.vx * 0.035, sp.y - sp.vy * 0.035)
        .stroke({ width: 4, color: sp.color, alpha: 0.92, cap: 'round' });
      g.circle(sp.x, sp.y, 4.2).fill({ color: 0xfef9c3, alpha: 0.98 });
    }

    // 6. UX Dual-Mode Q Aim Indicator (Sky Rain vs 100% Concentrated Lock-On) when Q is ready!
    if (ctx.qReady && !this.isUltActive()) {
      const aimSky = ctx.mouseWorld.y < ctx.playerY - 165;
      const pulse = 0.72 + Math.sin(ctx.clock * 10) * 0.24;
      const mx = Math.max(ctx.arenaLeft + 48, Math.min(ctx.arenaRight - 48, ctx.mouseWorld.x));
      const my = Math.max(58, Math.min(ctx.groundY - 12, ctx.mouseWorld.y));

      if (aimSky) {
        // Sky Fireworks Rain indicator
        const targetX = Math.max(ctx.arenaLeft + 160, Math.min(ctx.arenaRight - 160, mx));
        const skyY = Math.max(95, ctx.groundY - 355);
        g.moveTo(ctx.handPos.x, ctx.handPos.y)
          .lineTo(targetX, skyY)
          .stroke({ width: 2.2, color: 0xfacc15, alpha: 0.36 * pulse });
        g.circle(targetX, skyY, 26).stroke({ width: 2.4, color: 0xfacc15, alpha: 0.85 * pulse });
        g.circle(targetX, skyY, 10).stroke({ width: 1.8, color: 0xfef9c3, alpha: 0.9 * pulse });
        // Ground rain zone preview
        g.ellipse(targetX, ctx.groundY - 6, 175, 18).stroke({ width: 2, color: 0xfacc15, alpha: 0.48 * pulse });
        g.ellipse(targetX, ctx.groundY - 6, 175, 18).fill({ color: 0xfacc15, alpha: 0.08 * pulse });

        this.aimLabel.text = '[Q] MƯA PHÁO HOA (TRỜI)';
        this.aimLabel.style.fill = '#fde047';
        this.aimLabel.position.set(targetX, Math.max(46, skyY - 32));
        this.aimLabel.visible = true;
      } else {
        // Direct 100% Concentrated Lock-On indicator
        const dir = mx >= ctx.playerX ? 1 : -1;
        let locked: HuyiyangEnemyTarget | null = null;
        let bestScore = Infinity;
        for (const e of ctx.enemies) {
          if (e.state === 'death') continue;
          const distCursor = Math.hypot(e.x - mx, e.y - 48 - my);
          const sameSide = (e.x - ctx.playerX) * dir >= -60;
          const score = distCursor + (sameSide ? 0 : 420);
          if (score < bestScore) {
            bestScore = score;
            locked = e;
          }
        }
        const tx = locked ? locked.x : mx;
        const ty = locked ? locked.y - 50 : ctx.groundY - 48;
        g.moveTo(ctx.handPos.x, ctx.handPos.y)
          .lineTo(tx, ty)
          .stroke({ width: 2.4, color: 0xef4444, alpha: 0.42 * pulse });
        g.circle(tx, ty, 30).stroke({ width: 2.6, color: 0xff5252, alpha: 0.9 * pulse });
        g.moveTo(tx - 38, ty).lineTo(tx - 18, ty)
          .moveTo(tx + 18, ty).lineTo(tx + 38, ty)
          .moveTo(tx, ty - 38).lineTo(tx, ty - 18)
          .moveTo(tx, ty + 18).lineTo(tx, ty + 38)
          .stroke({ width: 2.4, color: 0xfef08a, alpha: 0.92 * pulse });

        this.aimLabel.text = '[Q] KHÓA TẬP TRUNG 100%';
        this.aimLabel.style.fill = '#fca5a5';
        this.aimLabel.position.set(tx, ty - 38);
        this.aimLabel.visible = true;
      }
    } else {
      this.aimLabel.visible = false;
    }
  }
}
