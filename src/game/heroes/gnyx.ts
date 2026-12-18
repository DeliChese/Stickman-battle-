import { Container, Graphics } from 'pixi.js';
import { Vec2 } from '../types';

export interface GNyxEnemyTarget {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isElite: boolean;
  isDummy: boolean;
  state: string;
  isAttackingActive: boolean;
  attackDamage: number;
}

export interface GNyxUpdateContext {
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  handL: Vec2;
  handR: Vec2;
  mouseWorld: Vec2;
  enemies: GNyxEnemyTarget[];
  groundY: number;
  arenaLeft: number;
  arenaRight: number;
  damageMult: number;
  vfxScale: number;
  vitalityLevel: number;
  skillEMaxCd: number;
  clock: number;
  dealDirectDamage: (
    enemyId: number,
    rawDmg: number,
    knockbackX: number,
    knockbackY: number,
    stunSec: number,
    heavy: boolean,
    isStageSpread?: boolean
  ) => void;
  bindEnemyForStage: (enemyId: number, dt: number, isBoss: boolean, isElite: boolean) => void;
  addSkillECooldown: (extraSec: number) => void;
  setSkillECooldown: (cdSec: number) => void;
  addShake: (amount: number) => void;
  spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
  pushEvent: (label: string) => void;
  playSlash: (comboStep: number) => void;
  playDash: () => void;
  playBurst: () => void;
}

type PuppetMotion =
  | { kind: 'idle' }
  | {
      kind: 'pull';
      startX: number;
      startY: number;
      timer: number;
      duration: number;
      empowered: boolean;
      hitIds: Set<number>;
    }
  | {
      kind: 'throw';
      startX: number;
      startY: number;
      targetX: number;
      targetY: number;
      timer: number;
      duration: number;
    };

export class GNyxController {
  public readonly container = new Container();
  private readonly stringGfx = new Graphics();
  private readonly glowGfx = new Graphics();
  private readonly bodyGfx = new Graphics();

  // Puppet state
  public puppetX = 0;
  public puppetY = 0;
  public puppetHp = 120;
  public puppetMaxHp = 120;
  public puppetRespawnTimer = 0; // 6s when shattered
  public mode: 'follow' | 'hold' = 'follow';
  private modeToggleCd = 0;
  private puppetFacing: 1 | -1 = 1;
  private puppetAttackFlash = 0;
  private puppetHitCooldowns = new Map<number, number>(); // per-enemy cooldown to avoid 60fps instant puppet melt
  private motion: PuppetMotion = { kind: 'idle' };

  // Pinch (Kẹp Chỉ) per-enemy cooldown (1.5s)
  private pinchCooldowns = new Map<number, number>();

  // Skill E Hold/Tap (Giật Chỉ)
  public holdingE = false;
  public holdETimer = 0;
  public chainPullTimer = 0; // 3.0s window after Throw for free +30% Pull!
  private aimX = 0;
  private aimY = 0;

  // Skill Q (Sân Khấu Rối Ma — 4.0s)
  public stageTimer = 0;
  public linkedEnemyIds = new Set<number>();
  private linkedEnemyPositions = new Map<number, Vec2>();
  private isSpreadingDamage = false;

  constructor() {
    this.stringGfx.blendMode = 'add';
    this.glowGfx.blendMode = 'add';
    this.container.addChild(this.stringGfx);
    this.container.addChild(this.glowGfx);
    this.container.addChild(this.bodyGfx);
  }

  public reset(playerX = 2500, groundY = 560, vitalityLevel = 0): void {
    this.puppetMaxHp = 120 + vitalityLevel * 15;
    this.puppetHp = this.puppetMaxHp;
    this.puppetX = playerX + 180;
    this.puppetY = groundY - 12;
    this.puppetRespawnTimer = 0;
    this.mode = 'follow';
    this.modeToggleCd = 0;
    this.puppetFacing = 1;
    this.puppetAttackFlash = 0;
    this.puppetHitCooldowns.clear();
    this.pinchCooldowns.clear();
    this.motion = { kind: 'idle' };
    this.holdingE = false;
    this.holdETimer = 0;
    this.chainPullTimer = 0;
    this.stageTimer = 0;
    this.linkedEnemyIds.clear();
    this.linkedEnemyPositions.clear();
    this.isSpreadingDamage = false;
    this.stringGfx.clear();
    this.glowGfx.clear();
    this.bodyGfx.clear();
  }

  public isPuppetAlive(): boolean {
    return this.puppetRespawnTimer <= 0 && this.puppetHp > 0;
  }

  public takePuppetDamage(damage: number): void {
    if (!this.isPuppetAlive() || this.isStageActive()) return;
    this.puppetHp = Math.max(0, this.puppetHp - damage);
    if (this.puppetHp > 0) return;
    this.puppetRespawnTimer = 6;
    this.holdingE = false;
    this.motion = { kind: 'idle' };
  }

  public isStageActive(): boolean {
    return this.stageTimer > 0;
  }

  /** [R] Toggle Follow <-> Hold (0.5s CD) */
  public toggleMode(
    spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void,
    pushEvent: (label: string) => void
  ): boolean {
    if (this.modeToggleCd > 0 || !this.isPuppetAlive()) return false;
    this.modeToggleCd = 0.5;
    this.mode = this.mode === 'follow' ? 'hold' : 'follow';
    const label = this.mode === 'hold' ? 'HÌNH NHÂN: GIỮ CHỖ!' : 'HÌNH NHÂN: THEO CHÂN!';
    spawnFloatingText(this.puppetX, this.puppetY - 92, label, 0xf0abfc, 16);
    pushEvent(label);
    return true;
  }

  /** Begin holding E key (decides Pull vs Throw on release) */
  public beginHoldE(skillECooldown: number, phase: string): boolean {
    if (!this.isPuppetAlive()) return false;
    const canFreePull = this.chainPullTimer > 0;
    if (phase === 'playing' && skillECooldown > 0 && !canFreePull) return false;
    this.holdingE = true;
    this.holdETimer = 0;
    return true;
  }

  /** Release E key (or tap from UI): <0.28s = Pull, >=0.28s = Throw to cursor! */
  public releaseHoldE(
    playerX: number,
    playerY: number,
    mouseWorld: Vec2,
    groundY: number,
    arenaLeft: number,
    arenaRight: number,
    skillEMaxCd: number,
    ctxCallbacks: {
      setSkillECooldown: (cd: number) => void;
      spawnAuraRing: (x: number, y: number, color: number, radius: number) => void;
      spawnFloatingText: (x: number, y: number, text: string, color: number, size: number) => void;
      pushEvent: (label: string) => void;
      playDash: () => void;
    }
  ): boolean {
    if (!this.holdingE || !this.isPuppetAlive()) {
      this.holdingE = false;
      return false;
    }
    const wasThrow = this.holdETimer >= 0.28;
    this.holdingE = false;
    this.holdETimer = 0;

    if (wasThrow) {
      // Throw Puppet toward cursor (max 600px / 12m), lands & auto-switches to HOLD!
      const dx = mouseWorld.x - playerX;
      const clampedDx = Math.max(-600, Math.min(600, dx));
      const tx = Math.max(arenaLeft + 65, Math.min(arenaRight - 65, playerX + clampedDx));
      const ty = groundY - 10;
      this.motion = {
        kind: 'throw',
        startX: this.puppetX,
        startY: this.puppetY,
        targetX: tx,
        targetY: ty,
        timer: 0,
        duration: 0.24,
      };
      this.mode = 'hold';
      this.chainPullTimer = 3.0; // Opens 3s free Pull window!
      ctxCallbacks.setSkillECooldown(skillEMaxCd);
      ctxCallbacks.spawnAuraRing(this.puppetX, this.puppetY - 40, 0xd946ef, 82);
      ctxCallbacks.spawnFloatingText(tx, ty - 70, 'NÉM RỐI — CHUYỀN CHỈ 3s!', 0xf0abfc, 16);
      ctxCallbacks.pushEvent('NÉM HÌNH NHÂN — CHẠM E TRONG 3s ĐỂ KÉO MIỄN CD (+30% ST)!');
      ctxCallbacks.playDash();
      return true;
    } else {
      // Quick tap = PULL Puppet back to G-Nyx, sweeping enemies along the thread!
      const empowered = this.chainPullTimer > 0;
      this.chainPullTimer = 0;
      this.motion = {
        kind: 'pull',
        startX: this.puppetX,
        startY: this.puppetY,
        timer: 0,
        duration: 0.25,
        empowered,
        hitIds: new Set(),
      };
      if (!empowered) {
        ctxCallbacks.setSkillECooldown(skillEMaxCd);
      }
      ctxCallbacks.spawnAuraRing(playerX, playerY - 46, 0xe879f9, 88);
      if (empowered) {
        ctxCallbacks.spawnFloatingText(playerX, playerY - 108, 'CHUYỀN CHỈ! +30% ST', 0xe0f2fe, 19);
        ctxCallbacks.pushEvent('CHUYỀN CHỈ — KÉO RỐI MIỄN HỒI CHIÊU (+30% ST)!');
      }
      ctxCallbacks.playDash();
      return true;
    }
  }

  /** Trigger synchronized puppet strike on player basic attack (1/2/3/air) */
  public triggerPuppetBasicAttack(
    baseDamage: number,
    isHeavyHit3: boolean,
    ctx: {
      playerX: number;
      playerY: number;
      enemies: GNyxEnemyTarget[];
      damageMult: number;
      vfxScale: number;
      dealDirectDamage: GNyxUpdateContext['dealDirectDamage'];
      spawnAuraRing: GNyxUpdateContext['spawnAuraRing'];
      spawnFloatingText: GNyxUpdateContext['spawnFloatingText'];
      pushEvent: GNyxUpdateContext['pushEvent'];
    }
  ): void {
    if (!this.isPuppetAlive()) return;
    this.puppetAttackFlash = 0.24;
    const scale = this.isStageActive() ? 1.0 : 0.78;
    const hitRadius = (this.isStageActive() ? 148 : 118) * ctx.vfxScale;
    ctx.spawnAuraRing(this.puppetX, this.puppetY - 46, 0xe879f9, hitRadius * 0.72);

    for (const e of ctx.enemies) {
      if (e.state === 'death') continue;
      if (Math.abs(e.x - this.puppetX) <= hitRadius && Math.abs(e.y - this.puppetY) <= 105) {
        let dmg = Math.max(1, Math.round(baseDamage * scale * ctx.damageMult));
        let stun = 0;
        const pinched = this.tryTriggerPinch(e.id, e.x, e.y, ctx.playerX, ctx.playerY);
        if (pinched) {
          dmg = Math.round(dmg * 1.55);
          stun = e.isBoss ? 0 : 0.8;
          ctx.spawnFloatingText(e.x, e.y - 108, 'KẸP CHỈ! +40%', 0xe0f2fe, 18);
          ctx.pushEvent('KẸP CHỈ — +40% SÁT THƯƠNG & CHOÁNG!');
        }
        const pullTowardMid = isHeavyHit3 ? Math.sign((ctx.playerX + this.puppetX) * 0.5 - e.x) * 230 : 0;
        ctx.dealDirectDamage(e.id, dmg, pullTowardMid, -55, stun, isHeavyHit3 || pinched);
      }
    }
  }

  /** Check & consume Kẹp Chỉ (+40% DMG + 0.6s Stun, 1.5s CD/enemy) if enemy is within 60px of the string segment */
  public tryTriggerPinch(
    enemyId: number,
    enemyX: number,
    enemyY: number,
    playerX: number,
    playerY: number
  ): boolean {
    if (!this.isPuppetAlive()) return false;
    if ((this.pinchCooldowns.get(enemyId) ?? 0) > 0) return false;

    const minX = Math.min(playerX, this.puppetX) + 12;
    const maxX = Math.max(playerX, this.puppetX) - 12;
    if (maxX <= minX || enemyX < minX || enemyX > maxX) return false;

    // Point-to-segment distance between (playerX, playerY-48) and (puppetX, puppetY-48)
    const ax = playerX;
    const ay = playerY - 48;
    const bx = this.puppetX;
    const by = this.puppetY - 48;
    const px = enemyX;
    const py = enemyY - 48;
    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 1600) return false; // Too close together to form a thread clamp
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
    const dist = Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
    if (dist <= 60) {
      this.pinchCooldowns.set(enemyId, 1.5);
      return true;
    }
    return false;
  }

  /** Q — Sân Khấu Rối Ma: bind up to 8 enemies within 600px for 4.0s, Puppet becomes Lead Actor (100% DMG, unbreakable) */
  public startStageQ(
    playerX: number,
    enemies: GNyxEnemyTarget[],
    spawnAuraRing: (x: number, y: number, color: number, radius: number) => void,
    pushEvent: (label: string) => void
  ): number {
    // Instantly revive puppet at full HP if it was down!
    if (!this.isPuppetAlive()) {
      this.puppetRespawnTimer = 0;
      this.puppetHp = this.puppetMaxHp;
      this.puppetX = playerX + 140;
    }
    this.stageTimer = 4.0;
    this.linkedEnemyIds.clear();
    const candidates = enemies
      .filter((e) => e.state !== 'death' && Math.abs(e.x - playerX) <= 640)
      .sort((a, b) => Math.abs(a.x - playerX) - Math.abs(b.x - playerX))
      .slice(0, 10);
    for (const e of candidates) {
      this.linkedEnemyIds.add(e.id);
      this.linkedEnemyPositions.set(e.id, { x: e.x, y: e.y });
      spawnAuraRing(e.x, e.y - 46, 0xd946ef, 84);
    }
    spawnAuraRing(this.puppetX, this.puppetY - 48, 0xe0f2fe, 150);
    pushEvent(
      candidates.length === 1
        ? 'SÂN KHẤU RỐI MA — ĐỘC DIỄN (+38% ST TRỰC TIẾP)!'
        : candidates.length > 1
        ? `SÂN KHẤU RỐI MA — TRÓI ${candidates.length} ĐỊCH (LAN 62% ST)!`
        : 'SÂN KHẤU RỐI MA — DIỄN VIÊN CHÍNH (4s)!'
    );
    return candidates.length;
  }

  /** Propagate 52% damage to all OTHER enemies linked on the Q stage, OR +25% Solo Bonus when only 1 enemy is bound! */
  public propagateStageDamage(
    sourceEnemyId: number,
    dealtDmg: number,
    dealDirectDamage: GNyxUpdateContext['dealDirectDamage'],
    spawnFloatingText: GNyxUpdateContext['spawnFloatingText']
  ): void {
    if (!this.isStageActive() || this.isSpreadingDamage) return;
    if (!this.linkedEnemyIds.has(sourceEnemyId) || this.linkedEnemyIds.size === 0) return;

    this.isSpreadingDamage = true;
    try {
      if (this.linkedEnemyIds.size === 1) {
        // Solo Boss / 1v1 Duel: convert spread into +38% bonus direct damage on the sole bound target!
        const soloBonus = Math.max(1, Math.round(dealtDmg * 0.38));
        const pos = this.linkedEnemyPositions.get(sourceEnemyId);
        dealDirectDamage(sourceEnemyId, soloBonus, 0, -14, 0, false, true);
        if (pos) {
          spawnFloatingText(pos.x, pos.y - 114, `ĐỘC DIỄN +38%! (+${soloBonus})`, 0xfef08a, 16);
        }
        return;
      }

      const sharedDmg = Math.max(1, Math.round(dealtDmg * 0.62));
      for (const otherId of this.linkedEnemyIds) {
        if (otherId === sourceEnemyId) continue;
        const pos = this.linkedEnemyPositions.get(otherId);
        dealDirectDamage(otherId, sharedDmg, 0, -18, 0, false, true);
        if (pos) {
          spawnFloatingText(pos.x, pos.y - 96, `LAN ${sharedDmg}`, 0xe879f9, 14);
        }
      }
    } finally {
      this.isSpreadingDamage = false;
    }
  }

  public update(dt: number, ctx: GNyxUpdateContext): void {
    // Update Max HP with vitality upgrade
    const targetMax = 80 + ctx.vitalityLevel * 15;
    if (targetMax !== this.puppetMaxHp) {
      const diff = targetMax - this.puppetMaxHp;
      this.puppetMaxHp = targetMax;
      if (this.isPuppetAlive()) this.puppetHp = Math.min(this.puppetMaxHp, this.puppetHp + Math.max(0, diff));
    }

    if (this.modeToggleCd > 0) this.modeToggleCd = Math.max(0, this.modeToggleCd - dt);
    if (this.chainPullTimer > 0) this.chainPullTimer = Math.max(0, this.chainPullTimer - dt);
    if (this.puppetAttackFlash > 0) this.puppetAttackFlash = Math.max(0, this.puppetAttackFlash - dt);

    // Tick cooldown maps
    for (const [id, cd] of this.pinchCooldowns) {
      if (cd - dt <= 0) this.pinchCooldowns.delete(id);
      else this.pinchCooldowns.set(id, cd - dt);
    }
    for (const [id, cd] of this.puppetHitCooldowns) {
      if (cd - dt <= 0) this.puppetHitCooldowns.delete(id);
      else this.puppetHitCooldowns.set(id, cd - dt);
    }

    // Hold E aiming tracker
    if (this.holdingE) {
      this.holdETimer += dt;
      const clampedDx = Math.max(-600, Math.min(600, ctx.mouseWorld.x - ctx.playerX));
      this.aimX = Math.max(ctx.arenaLeft + 65, Math.min(ctx.arenaRight - 65, ctx.playerX + clampedDx));
      this.aimY = ctx.groundY - 10;
    }

    // Puppet respawn timer
    if (this.puppetRespawnTimer > 0) {
      this.puppetRespawnTimer = Math.max(0, this.puppetRespawnTimer - dt);
      if (this.puppetRespawnTimer <= 0) {
        this.puppetHp = this.puppetMaxHp;
        this.puppetX = Math.max(
          ctx.arenaLeft + 60,
          Math.min(ctx.arenaRight - 60, ctx.playerX + ctx.playerFacing * 150)
        );
        this.puppetY = ctx.groundY - 12;
        this.mode = 'follow';
        ctx.spawnAuraRing(this.puppetX, this.puppetY - 46, 0xd946ef, 95);
        ctx.spawnFloatingText(this.puppetX, this.puppetY - 96, 'HÌNH NHÂN TÁI SINH!', 0xf0abfc, 16);
      }
    }

    // Update live Puppet motion & AI
    if (this.isPuppetAlive()) {
      if (this.motion.kind === 'pull') {
        this.motion.timer += dt;
        const t = Math.min(1, this.motion.timer / this.motion.duration);
        const destX = ctx.playerX + ctx.playerFacing * 54;
        const destY = ctx.groundY - 12;
        this.puppetX = this.motion.startX + (destX - this.motion.startX) * t;
        this.puppetY = this.motion.startY + (destY - this.motion.startY) * t;

        const basePullDmg = this.motion.empowered ? 36 : 28;
        const pullDmg = Math.round(basePullDmg * ctx.damageMult);
        for (const e of ctx.enemies) {
          if (e.state === 'death' || this.motion.hitIds.has(e.id)) continue;
          if (Math.abs(e.x - this.puppetX) <= 78 && Math.abs(e.y - this.puppetY) <= 105) {
            this.motion.hitIds.add(e.id);
            const kbDir = Math.sign(ctx.playerX - e.x) || -ctx.playerFacing;
            ctx.dealDirectDamage(e.id, pullDmg, kbDir * 320, -110, e.isBoss ? 0 : 0.4, this.motion.empowered);
            ctx.spawnAuraRing(e.x, e.y - 44, 0xe879f9, 72);
          }
        }
        if (t >= 1) {
          this.motion = { kind: 'idle' };
        }
      } else if (this.motion.kind === 'throw') {
        this.motion.timer += dt;
        const t = Math.min(1, this.motion.timer / this.motion.duration);
        const arc = Math.sin(t * Math.PI) * 115;
        this.puppetX = this.motion.startX + (this.motion.targetX - this.motion.startX) * t;
        this.puppetY = this.motion.startY + (this.motion.targetY - this.motion.startY) * t - arc;
        if (t >= 1) {
          // Landing AoE explosion (100px radius, 24 DMG)
          const tx = this.motion.targetX;
          const ty = this.motion.targetY;
          this.puppetX = tx;
          this.puppetY = ty;
          this.motion = { kind: 'idle' };
          const landDmg = Math.round(24 * ctx.damageMult);
          const blastRadius = 100 * ctx.vfxScale;
          ctx.spawnAuraRing(tx, ty - 24, 0xd946ef, blastRadius);
          ctx.addShake(10);
          ctx.playSlash(3);
          for (const e of ctx.enemies) {
            if (e.state === 'death') continue;
            if (Math.abs(e.x - tx) <= blastRadius && Math.abs(e.y - ty) <= 115) {
              ctx.dealDirectDamage(e.id, landDmg, Math.sign(e.x - tx) * 190, -140, 0, false);
            }
          }
        }
      } else {
        // Normal Follow or Hold behavior
        if (this.mode === 'follow') {
          let desiredX = ctx.playerX + ctx.playerFacing * 250;
          // Nudge slightly toward closest live enemy to naturally bracket enemies!
          let nearest: GNyxEnemyTarget | null = null;
          let nearestDist = 520;
          for (const e of ctx.enemies) {
            if (e.state === 'death') continue;
            const d = Math.abs(e.x - ctx.playerX);
            if (d < nearestDist) {
              nearestDist = d;
              nearest = e;
            }
          }
          if (nearest) {
            const side = nearest.x >= ctx.playerX ? 1 : -1;
            desiredX = nearest.x + side * 125;
          }
          desiredX = Math.max(ctx.arenaLeft + 65, Math.min(ctx.arenaRight - 65, desiredX));
          const dx = desiredX - this.puppetX;
          if (Math.abs(dx) > 8) {
            const step = Math.sign(dx) * Math.min(Math.abs(dx), 380 * dt);
            this.puppetX += step;
            this.puppetFacing = dx >= 0 ? 1 : -1;
          }
        }
        this.puppetY = ctx.groundY - 12;
      }

      // Enemy attacks hitting Puppet (mitigated by 6 Armor; unbreakable during Q Stage!)
      if (!this.isStageActive()) {
        for (const e of ctx.enemies) {
          if (e.state === 'death' || !e.isAttackingActive || e.isDummy) continue;
          if ((this.puppetHitCooldowns.get(e.id) ?? 0) > 0) continue;
          if (Math.abs(e.x - this.puppetX) <= 95 && Math.abs(e.y - this.puppetY) <= 95) {
            this.puppetHitCooldowns.set(e.id, 0.55);
            const taken = Math.max(1, Math.round(e.attackDamage * (100 / 106)));
            this.puppetHp = Math.max(0, this.puppetHp - taken);
            ctx.spawnFloatingText(this.puppetX, this.puppetY - 82, `-${taken}`, 0xfda4af, 15);
            if (this.puppetHp <= 0) {
              this.puppetRespawnTimer = 6.0;
              this.holdingE = false;
              this.motion = { kind: 'idle' };
              ctx.addSkillECooldown(2.0);
              ctx.spawnAuraRing(this.puppetX, this.puppetY - 46, 0xf43f5e, 115);
              ctx.spawnFloatingText(this.puppetX, this.puppetY - 98, 'RỐI VỠ! (+2s CD E)', 0xf43f5e, 18);
              ctx.pushEvent('HÌNH NHÂN BỊ PHÁ VỠ — TÁI SINH SAU 6s (+2s HỒI CHIÊU E)!');
              break;
            }
          }
        }
      }
    }

    // Update Q — Sân Khấu Rối Ma (4s)
    this.linkedEnemyPositions.clear();
    if (this.stageTimer > 0) {
      this.stageTimer -= dt;
      for (const e of ctx.enemies) {
        if (this.linkedEnemyIds.has(e.id)) {
          if (e.state === 'death') {
            this.linkedEnemyIds.delete(e.id);
          } else {
            this.linkedEnemyPositions.set(e.id, { x: e.x, y: e.y });
            ctx.bindEnemyForStage(e.id, dt, e.isBoss, e.isElite);
          }
        }
      }

      // Curtain Call (Hạ Màn) when 4s expires!
      if (this.stageTimer <= 0) {
        this.stageTimer = 0;
        const finaleDmg = Math.round(54 * ctx.damageMult);
        for (const e of ctx.enemies) {
          if (e.state === 'death' || !this.linkedEnemyIds.has(e.id)) continue;
          ctx.dealDirectDamage(e.id, finaleDmg, 0, -140, e.isBoss ? 0 : 0.8, true, true);
          ctx.spawnAuraRing(e.x, e.y - 46, 0xf0abfc, 110);
        }
        if (this.linkedEnemyIds.size > 0) {
          ctx.playBurst();
          ctx.addShake(16);
          ctx.pushEvent('HẠ MÀN — NỔ CHỈ TOÀN SÂN KHẤU!');
        }
        this.linkedEnemyIds.clear();
      }
    }

    this.render(ctx);
  }

  private render(ctx: GNyxUpdateContext): void {
    const sg = this.stringGfx;
    const gl = this.glowGfx;
    const bd = this.bodyGfx;
    sg.clear();
    gl.clear();
    bd.clear();

    const clock = ctx.clock;

    // 1. Render Throw Aim Reticle when holding E >= 0.22s
    if (this.holdingE && this.holdETimer >= 0.22) {
      const ready = this.holdETimer >= 0.28;
      const col = ready ? 0xf0abfc : 0x94a3b8;
      gl.circle(this.aimX, this.aimY - 12, ready ? 44 : 26).stroke({
        width: ready ? 3 : 2,
        color: col,
        alpha: 0.78,
      });
      gl.moveTo(ctx.playerX, ctx.playerY - 46)
        .lineTo(this.aimX, this.aimY - 12)
        .stroke({ width: 2, color: col, alpha: 0.4 });
    }

    // 2. Render Q Stage Links connecting Puppet/Player to every bound enemy
    if (this.isStageActive()) {
      const anchorX = this.isPuppetAlive() ? this.puppetX : ctx.playerX;
      const anchorY = (this.isPuppetAlive() ? this.puppetY : ctx.playerY) - 66;
      for (const [, pos] of this.linkedEnemyPositions) {
        sg.moveTo(anchorX, anchorY)
          .lineTo(pos.x, pos.y - 48)
          .stroke({ width: 3.2, color: 0xd946ef, alpha: 0.52 });
        sg.moveTo(anchorX, anchorY)
          .lineTo(pos.x, pos.y - 48)
          .stroke({ width: 1.4, color: 0xe0f2fe, alpha: 0.9 });
        gl.ellipse(pos.x, pos.y - 46, 26, 12).stroke({ width: 2.2, color: 0xf0abfc, alpha: 0.85 });
      }
    }

    if (!this.isPuppetAlive()) return;

    const scale = this.isStageActive() ? 1.5 : 1.0;
    const hover = Math.sin(clock * 4.5) * 6;
    const px = this.puppetX;
    const py = this.puppetY - 44 * scale + hover;

    // 3. Draw 10 Glowing Marionette Threads from G-Nyx's hands to Puppet!
    const anchors: Vec2[] = [
      { x: px, y: py - 24 * scale },
      { x: px - 14 * scale, y: py - 8 * scale },
      { x: px + 14 * scale, y: py - 8 * scale },
      { x: px - 22 * scale, y: py + 12 * scale },
      { x: px + 22 * scale, y: py + 12 * scale },
    ];
    for (let i = 0; i < 5; i++) {
      const a = anchors[i];
      const sway = Math.sin(clock * 6 + i * 1.1) * 5;
      // 5 threads from Left hand + 5 threads from Right hand = 10 luminous threads!
      const hL = { x: ctx.handL.x, y: ctx.handL.y + (i - 2) * 2.2 };
      const hR = { x: ctx.handR.x, y: ctx.handR.y + (i - 2) * 2.2 };
      const midLX = (hL.x + a.x) * 0.5;
      const midLY = (hL.y + a.y) * 0.5 + 14 + sway;
      const midRX = (hR.x + a.x) * 0.5;
      const midRY = (hR.y + a.y) * 0.5 - 10 - sway;

      sg.moveTo(hL.x, hL.y)
        .quadraticCurveTo(midLX, midLY, a.x, a.y)
        .stroke({ width: 1.4, color: 0xe0f2fe, alpha: 0.45 });
      sg.moveTo(hR.x, hR.y)
        .quadraticCurveTo(midRX, midRY, a.x, a.y)
        .stroke({ width: 1.5, color: 0xe879f9, alpha: 0.48 });
    }

    // Highlight central Clamp Zone line (60px pinch indicator)
    sg.moveTo(ctx.playerX, ctx.playerY - 48)
      .lineTo(px, py)
      .stroke({ width: this.chainPullTimer > 0 ? 5.5 : 3.2, color: 0xd946ef, alpha: 0.32 });

    // 4. Draw Spectral Marionette Puppet (Crescent-Moon Head + Tattered Cloak + Twin String Blades)
    // Outer spectral aura
    gl.circle(px, py, (this.isStageActive() ? 42 : 28) * scale).fill({
      color: 0xd946ef,
      alpha: this.isStageActive() ? 0.24 : 0.14,
    });
    if (this.mode === 'hold') {
      // Hold-position sigil ring on ground
      gl.ellipse(px, ctx.groundY - 4, 34 * scale, 10).stroke({
        width: 2.2,
        color: 0xe0f2fe,
        alpha: 0.68,
      });
    }

    // Tattered floating cloak torso
    const cloakPts = [
      px - 13 * scale, py - 10 * scale,
      px + 13 * scale, py - 10 * scale,
      px + 20 * scale, py + 24 * scale,
      px + 6 * scale, py + 18 * scale,
      px, py + 28 * scale,
      px - 8 * scale, py + 18 * scale,
      px - 20 * scale, py + 24 * scale,
    ];
    bd.poly(cloakPts).fill({ color: 0x16081d, alpha: 0.96 });
    gl.poly(cloakPts).stroke({
      width: 2.4 * scale,
      color: this.isStageActive() ? 0xe0f2fe : 0xd946ef,
      alpha: 0.92,
      join: 'round',
    });

    // Crescent-Moon Mask Head (explicit moveTo before arc prevents Pixi v8 line from (0,0)!)
    const headY = py - 24 * scale;
    const headR = 11 * scale;
    const arcStart = -Math.PI * 0.78;
    const arcEnd = Math.PI * 0.78;
    bd.circle(px, headY, headR).fill({ color: 0x1e0929, alpha: 0.98 });
    gl.moveTo(px + Math.cos(arcStart) * headR, headY + Math.sin(arcStart) * headR)
      .arc(px, headY, headR, arcStart, arcEnd)
      .stroke({
        width: 3.2 * scale,
        color: 0xf5d0fe,
        alpha: 0.96,
        cap: 'round',
      });
    // Twin icy eyes
    gl.circle(px + this.puppetFacing * 3.5 * scale, headY - 1 * scale, 2.2 * scale).fill({
      color: 0xe0f2fe,
      alpha: 0.98,
    });

    // Puppet arms + spinning slash blades during synchronized attack!
    const atkBoost = this.puppetAttackFlash > 0 ? 1 : 0;
    const bladeLen = (24 + atkBoost * 28) * scale;
    const swing = atkBoost ? Math.sin(clock * 45) * 1.4 : 0.35;
    for (const dir of [-1, 1] as const) {
      const sx = px + dir * 14 * scale;
      const sy = py - 2 * scale;
      const ex = sx + dir * Math.cos(swing) * bladeLen;
      const ey = sy + Math.sin(swing) * bladeLen * dir;
      gl.moveTo(sx, sy).lineTo(ex, ey).stroke({
        width: (atkBoost ? 5.2 : 2.6) * scale,
        color: atkBoost ? 0xe0f2fe : 0xe879f9,
        alpha: 0.92,
        cap: 'round',
      });
    }

    // Mini HP bar above Puppet if damaged
    if (this.puppetHp < this.puppetMaxHp && !this.isStageActive()) {
      const bw = 44;
      const bx = px - bw / 2;
      const by = headY - 22;
      const ratio = Math.max(0, this.puppetHp / this.puppetMaxHp);
      bd.rect(bx, by, bw, 5).fill({ color: 0x0f172a, alpha: 0.85 });
      bd.rect(bx, by, bw * ratio, 5).fill({ color: 0xe879f9, alpha: 0.95 });
    }
  }
}
