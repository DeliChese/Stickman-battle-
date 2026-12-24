import { Graphics } from 'pixi.js';
import { CHRONOS_TIME_STOP_SECONDS } from '../heroes/chronos';
import { KENSEI_Q } from '../heroes/kenseiQ';
import type { DuelUpdateContext } from './duelAi';

interface AiWave {
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  color: number;
  damage: number;
  life: number;
  hit: boolean;
}

interface AiClone {
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
}

interface AiDragonBreath {
  active: boolean;
  timer: number;
  tickAcc: number;
  dir: 1 | -1;
}

interface AiGreatDragon {
  active: boolean;
  startX: number;
  endX: number;
  y: number;
  progress: number;
  hit: boolean;
}

export class DuelAiWave2HeroesExtension {
  public kenseiParryTimer = 0;
  public kenseiDomainTimer = 0;
  public chronosTimeStopTimer = 0;
  private chronosHistory: Array<{ x: number; y: number; hp: number }> = [];
  private chronosSampleAcc = 0;
  private nagozaeClones: AiClone[] = [];
  private nagozaeUltLeft = 0;
  private nagozaeUltAcc = 0;
  private zhimingBreath: AiDragonBreath = { active: false, timer: 0, tickAcc: 0, dir: -1 };
  private zhimingDragon: AiGreatDragon = { active: false, startX: 0, endX: 0, y: 0, progress: 0, hit: false };
  private tfuneonSmgShotsLeft = 0;
  private tfuneonSmgAcc = 0;
  private tfuneonSmgDir: 1 | -1 = -1;
  private waves: AiWave[] = [];

  public reset(): void {
    this.kenseiParryTimer = 0;
    this.kenseiDomainTimer = 0;
    this.chronosTimeStopTimer = 0;
    this.chronosHistory = [];
    this.chronosSampleAcc = 0;
    this.nagozaeClones = [];
    this.nagozaeUltLeft = 0;
    this.nagozaeUltAcc = 0;
    this.zhimingBreath.active = false;
    this.zhimingDragon.active = false;
    this.tfuneonSmgShotsLeft = 0;
    this.tfuneonSmgAcc = 0;
    this.waves = [];
  }

  public isKenseiDomain(): boolean {
    return this.kenseiDomainTimer > 0;
  }

  public isChronosTimeStop(): boolean {
    return this.chronosTimeStopTimer > 0;
  }

  public castSkillE(
    heroId: 'kensei' | 'chronos' | 'nagozae' | 'zhiming' | 'tfuneon' | 'takiiro' | 'pilera' | 'mscapetank' | 'lortencha',
    ctx: DuelUpdateContext,
    dir: 1 | -1,
    setStatus: (label: string, dur: number) => void,
    computeStun: (base: number) => number
  ): void {
    const { ai, player } = ctx;
    if (heroId === 'kensei') {
      setStatus('E: TUYỆT PHẢN IAIDO!', 0.9);
      this.kenseiParryTimer = this.kenseiDomainTimer > 0 ? 0.4 : 0.28;
      ctx.setAiState('kenseiParryE', 0.42, 0.34);
      ctx.spawnAuraRing(ai.x, ai.y - 50, 0x38bdf8, 95);
      // Launch counter wave if player is nearby/attacking!
      if (Math.abs(player.x - ai.x) <= 220) {
        this.waves.push({
          x: ai.x + dir * 32,
          y: ai.y - 52,
          vx: dir * 1080,
          facing: dir,
          color: 0x38bdf8,
          damage: 28,
          life: 0.4,
          hit: false,
        });
        ctx.playSlash(5);
      }
      return;
    }

    if (heroId === 'chronos') {
      setStatus('E: ĐẢO NGƯỢC THỜI GIAN!', 1.2);
      ctx.setAiState('chronosRewindE', 0.36, 0.28);
      const past = this.chronosHistory[0];
      const oldX = ai.x;
      const destX = past
        ? Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, past.x))
        : Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, ai.x - dir * 220));
      ctx.spawnAuraRing(oldX, ai.y - 48, 0xfbbf24, 155);
      ctx.setAiPosition(destX, ctx.groundY, 0, 0, dir);
      ctx.spawnAuraRing(destX, ctx.groundY - 48, 0x38bdf8, 165);
      ctx.playBurst();
      if (Math.abs(player.x - oldX) <= 155 || Math.abs(player.x - destX) <= 165) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(24, dir * 260, -120, true, 0, 'XUNG NHỊP THỜI GIAN!');
      }
      return;
    }

    if (heroId === 'nagozae') {
      setStatus('E: ẢNH BỘ PHÂN THÂN!', 1.1);
      ctx.setAiState('nagozaeSkillE', 0.34, 0.24);
      if (this.nagozaeClones.length >= 3) this.nagozaeClones.shift();
      this.nagozaeClones.push({ x: ai.x, y: ai.y, facing: dir, life: 5.5 });
      const destX = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, ai.x + dir * 260));
      ctx.setAiPosition(destX, ai.y, dir * 120, 0, dir);
      ctx.playDash();
      // Throw 3 shadow kunai waves!
      this.waves.push({
        x: destX + dir * 22,
        y: ai.y - 50,
        vx: dir * 1040,
        facing: dir,
        color: 0x7c3aed,
        damage: 20,
        life: 0.65,
        hit: false,
      });
      if (Math.abs(player.x - destX) <= 95) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(20, dir * 200, -80, false, computeStun(0.35), 'ẢNH BỘ!');
      }
      return;
    }

    if (heroId === 'zhiming') {
      setStatus('E: PHUN LỬA ĐẠO!', 1.2);
      ctx.setAiState('zhimingBreathE', 0.95);
      this.zhimingBreath = { active: true, timer: 0.92, tickAcc: 0.08, dir };
      ctx.playBurst();
      return;
    }

    if (heroId === 'tfuneon') {
      const dist = Math.abs(player.x - ai.x);
      if (dist <= 175) {
        setStatus('E: ĐẨY KHIÊN 5M + CHÍCH ĐIỆN!', 1.1);
        ctx.setAiState('tfuneonShockE', 0.44, 0.22);
        ctx.spawnAuraRing(ai.x + dir * 48, ai.y - 48, 0x38bdf8, 130);
        ctx.playBurst();
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(26, dir * 560, -110, true, computeStun(0.7), 'ĐẨY 5M + SỐC ĐIỆN!');
      } else {
        setStatus('E: THỦ SÂU SWAT + BẮN TỈA!', 1.1);
        ctx.setAiState('tfuneonFortifyE', 0.65, 0.35);
        ctx.spawnAuraRing(ai.x, ai.y - 48, 0x3b82f6, 110);
        this.waves.push({
          x: ai.x + dir * 30,
          y: ai.y - 52,
          vx: dir * 1240,
          facing: dir,
          color: 0x60a5fa,
          damage: 22,
          life: 0.72,
          hit: false,
        });
        ctx.playShoot(true);
      }
      return;
    }

    if (heroId === 'takiiro') {
      const dist = Math.abs(player.x - ai.x);
      if (dist <= 700) {
        setStatus('E: ẤN KÉO VÔ HÌNH — CHÍ MẠNG!', 1.25);
        ctx.setAiState('takiiroPullE', 0.62, 0.3);
        ctx.spawnAuraRing(player.x, player.y - 46, 0x4ade80, 96);
        ctx.playBurst();
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(32, -dir * 260, -120, true, 0.55, 'ẤN KÉO CRIT!');
      }
      return;
    }

    if (heroId === 'pilera') {
      setStatus('E: TRỤ HỘ MỆNH!', 1.2);
      ctx.setAiState('pileraPylonE', 0.48, 0.28);
      ctx.spawnAuraRing(ai.x + dir * 70, ctx.groundY - 40, 0x34d399, 155);
      this.waves.push({
        x: ai.x + dir * 32,
        y: ai.y - 52,
        vx: dir * 760,
        facing: dir,
        color: 0x34d399,
        damage: 19,
        life: 0.72,
        hit: false,
      });
      ctx.playBurst();
      return;
    }

    if (heroId === 'mscapetank') {
      setStatus('E: KHIÊN LỤC GIÁC!', 1.2);
      ctx.setAiState('mscapetankWallE', 0.48, 0.28);
      ctx.spawnAuraRing(ai.x + dir * 56, ai.y - 48, 0xf59e0b, 145);
      ctx.playBurst();
      if (Math.abs(player.x - ai.x) <= 180) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(24, dir * 360, -120, true, 0, 'XUNG KÍCH KHIÊN!');
      }
      return;
    }

    if (heroId === 'lortencha') {
      setStatus('E: SÓNG NHỊP ĐIỆU!', 1.2);
      ctx.setAiState('lortenchaTideE', 0.5, 0.28);
      ctx.spawnAuraRing(ai.x, ai.y - 48, 0x8b5cf6, 160);
      this.waves.push({
        x: ai.x + dir * 28,
        y: ai.y - 50,
        vx: dir * 820,
        facing: dir,
        color: 0x8b5cf6,
        damage: 21,
        life: 0.65,
        hit: false,
      });
      ctx.playBurst();
    }
  }

  public castSkillQ(
    heroId: 'kensei' | 'chronos' | 'nagozae' | 'zhiming' | 'tfuneon' | 'takiiro' | 'pilera' | 'mscapetank' | 'lortencha',
    ctx: DuelUpdateContext,
    dir: 1 | -1,
    setStatus: (label: string, dur: number) => void
  ): void {
    const { ai, player } = ctx;
    if (heroId === 'kensei') {
      setStatus('Q: NHẤT KIẾM ĐOẠT THỜI!', 3.8);
      if (this.kenseiDomainTimer > 0) return;
      this.kenseiDomainTimer = KENSEI_Q.domainDuration;
      ctx.setAiState('kenseiSkillQ', KENSEI_Q.castDuration);
      ctx.spawnAuraRing(ai.x, ai.y - 50, 0x6366f1, 220);
      ctx.playBurst();
      this.waves.push({
        x: ai.x + dir * 40,
        y: ai.y - 54,
        vx: dir * 1240,
        facing: dir,
        color: 0xf8fafc,
        damage: 34,
        life: 0.55,
        hit: false,
      });
      return;
    }

    if (heroId === 'chronos') {
      setStatus('Q: ĐÓNG BĂNG THỜI GIAN!', CHRONOS_TIME_STOP_SECONDS);
      this.chronosTimeStopTimer = CHRONOS_TIME_STOP_SECONDS;
      ctx.setAiState('chronosTimeStopQ', 0.52, 0.35);
      ctx.spawnAuraRing(ai.x, ai.y - 50, 0xfbbf24, 280);
      ctx.playBurst();
      // Launch 2 delayed chrono waves
      this.waves.push({
        x: ai.x + dir * 32,
        y: ai.y - 52,
        vx: dir * 940,
        facing: dir,
        color: 0xfbbf24,
        damage: 32,
        life: 0.85,
        hit: false,
      });
      return;
    }

    if (heroId === 'nagozae') {
      setStatus('Q: BÁCH ẢNH LOẠN TRẢM!', 1.8);
      ctx.setAiState('nagozaeSkillQ', 0.95, 0.45);
      this.nagozaeClones = [
        { x: Math.max(ctx.arenaLeft + 60, player.x - 110), y: ctx.groundY, facing: 1, life: 4.5 },
        { x: Math.min(ctx.arenaRight - 60, player.x + 110), y: ctx.groundY, facing: -1, life: 4.5 },
      ];
      this.nagozaeUltLeft = 4;
      this.nagozaeUltAcc = 0.14;
      ctx.playDash();
      return;
    }

    if (heroId === 'zhiming') {
      setStatus('Q: LONG ĐẠO CỬU THIÊN — CỰ LONG LỬA!', 2.2);
      ctx.setAiState('zhimingDragonQ', 0.72, 0.35);
      this.zhimingDragon = {
        active: true,
        startX: ai.x - dir * 80,
        endX: Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, player.x + dir * 240)),
        y: ctx.groundY - 70,
        progress: 0,
        hit: false,
      };
      ctx.playBurst();
      ctx.addShake(18);
      return;
    }

    if (heroId === 'tfuneon') {
      const dist = Math.abs(player.x - ai.x);
      if (dist <= 155) {
        setStatus('Q CẬN CHIẾN: ĐẬP KHIÊN → DÙI CUI ÁP CHẾ!', 1.5);
        ctx.setAiState('tfuneonCloseCrushQ', 0.75, 0.36);
        ctx.spawnAuraRing(ai.x + dir * 42, ai.y - 50, 0xfacc15, 145);
        ctx.playBurst();
        ctx.addShake(18);
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(38, dir * 280, -155, true, 0.85, 'ÁP CHẾ SWAT CRIT!');
      } else {
        setStatus('Q TẦM XA: TIỂU LIÊN SẤY XUYÊN GIÁP!', 1.7);
        ctx.setAiState('tfuneonSmgSprayQ', 1.15, 0.2);
        this.tfuneonSmgShotsLeft = 7;
        this.tfuneonSmgAcc = 0.06;
        this.tfuneonSmgDir = dir;
        ctx.spawnAuraRing(ai.x, ai.y - 52, 0x60a5fa, 125);
        ctx.playShoot(true);
      }
      return;
    }

    if (heroId === 'takiiro') {
      setStatus('Q: THIÊN THẠCH VÔ TRỌNG!', 1.8);
      ctx.setAiState('takiiroMeteorQ', 1.25, 0.4);
      ctx.spawnAuraRing(player.x, ctx.groundY - 12, 0x22c55e, 195);
      ctx.playBurst();
      ctx.addShake(18);
      if (Math.abs(player.x - ai.x) <= 560) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(46, dir * 240, -185, true, 0.9, 'THIÊN THẠCH VÔ TRỌNG!');
      }
      return;
    }

    if (heroId === 'pilera') {
      setStatus('Q: ĐÀI THÁNH TƯỢNG!', 1.8);
      ctx.setAiState('pileraObeliskQ', 0.8, 0.42);
      ctx.spawnAuraRing(ai.x, ctx.groundY - 40, 0xfef08a, 240);
      ctx.playBurst();
      if (Math.abs(player.x - ai.x) <= 260) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(30, dir * 320, -140, true, 0, 'THÁNH QUANG ĐẨY LÙI!');
      }
      return;
    }

    if (heroId === 'mscapetank') {
      setStatus('Q: BIẾN HÌNH XE TĂNG PHÁO ĐÀI!', 2.2);
      ctx.setAiState('mscapetankTransformQ', 0.85, 0.45);
      ctx.spawnAuraRing(ai.x, ai.y - 46, 0xf59e0b, 220);
      this.waves.push({
        x: ai.x + dir * 48,
        y: ai.y - 54,
        vx: dir * 960,
        facing: dir,
        color: 0xf59e0b,
        damage: 38,
        life: 0.72,
        hit: false,
      });
      ctx.playBurst();
      ctx.addShake(16);
      return;
    }

    if (heroId === 'lortencha') {
      setStatus('Q: ĐẢO NGHỊCH ĐÈN HỒN!', 1.8);
      ctx.setAiState('lortenchaLanternQ', 0.8, 0.42);
      ctx.spawnAuraRing(player.x, ctx.groundY - 40, 0x8b5cf6, 230);
      ctx.playBurst();
      if (Math.abs(player.x - ai.x) <= 380) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(32, dir * 210, -110, true, 0.45, 'ĐÈN HỒN HỘI TỤ!');
      }
    }
  }

  public update(ctx: DuelUpdateContext): void {
    const { dt, ai, player } = ctx;
    if (this.kenseiParryTimer > 0) this.kenseiParryTimer = Math.max(0, this.kenseiParryTimer - dt);
    if (this.kenseiDomainTimer > 0) this.kenseiDomainTimer = Math.max(0, this.kenseiDomainTimer - dt);
    if (this.chronosTimeStopTimer > 0) this.chronosTimeStopTimer = Math.max(0, this.chronosTimeStopTimer - dt);

    // Record Chronos AI history
    this.chronosSampleAcc += dt;
    if (this.chronosSampleAcc >= 0.25) {
      this.chronosSampleAcc = 0;
      this.chronosHistory.push({ x: ai.x, y: ai.y, hp: ai.hp });
      if (this.chronosHistory.length > 14) this.chronosHistory.shift();
    }

    // Update Nagozae AI clones
    for (let i = this.nagozaeClones.length - 1; i >= 0; i--) {
      this.nagozaeClones[i].life -= dt;
      if (this.nagozaeClones[i].life <= 0) this.nagozaeClones.splice(i, 1);
    }
    if (this.nagozaeUltLeft > 0) {
      this.nagozaeUltAcc -= dt;
      if (this.nagozaeUltAcc <= 0) {
        this.nagozaeUltAcc = 0.17;
        this.nagozaeUltLeft--;
        const side: 1 | -1 = this.nagozaeUltLeft % 2 === 0 ? -1 : 1;
        const bx = Math.max(ctx.arenaLeft + 70, Math.min(ctx.arenaRight - 70, player.x + side * 76));
        ctx.setAiPosition(bx, ctx.groundY, 0, 0, (side * -1) as 1 | -1);
        ctx.playSlash(4);
        if (Math.abs(player.x - bx) <= 135) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(14, -side * 160, -70, this.nagozaeUltLeft === 0, this.nagozaeUltLeft === 0 ? 0.65 : 0, 'LOẠN TRẢM!');
        }
      }
    }

    // Update ZhiMing AI Dragon Breath E
    if (this.zhimingBreath.active) {
      this.zhimingBreath.timer -= dt;
      this.zhimingBreath.tickAcc -= dt;
      if (this.zhimingBreath.tickAcc <= 0) {
        this.zhimingBreath.tickAcc = 0.22;
        const d = this.zhimingBreath.dir;
        const dx = (player.x - ai.x) * d;
        if (dx >= -20 && dx <= 310 && Math.abs(player.y - ai.y) <= 105) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(11, d * 120, -30, false, 0, 'LỬA ĐẠO!');
        }
      }
      if (this.zhimingBreath.timer <= 0) this.zhimingBreath.active = false;
    }

    // Update ZhiMing AI Great Fire Dragon Q
    if (this.zhimingDragon.active) {
      const gd = this.zhimingDragon;
      gd.progress += dt / 0.78;
      const hx = gd.startX + (gd.endX - gd.startX) * Math.min(1, gd.progress);
      const hy = gd.y - Math.sin(gd.progress * Math.PI * 2) * 58;
      if (!gd.hit && Math.abs(player.x - hx) <= 115 && Math.abs(player.y - 48 - hy) <= 110) {
        gd.hit = true;
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(42, Math.sign(gd.endX - gd.startX || 1) * 320, -180, true, 0.8, 'CỰ LONG LỬA!');
      }
      if (gd.progress >= 1.05) gd.active = false;
    }

    // Update TFuneon AI SMG Spray Q
    if (this.tfuneonSmgShotsLeft > 0) {
      this.tfuneonSmgAcc -= dt;
      if (this.tfuneonSmgAcc <= 0) {
        this.tfuneonSmgAcc = 0.12;
        this.tfuneonSmgShotsLeft--;
        this.waves.push({
          x: ai.x + this.tfuneonSmgDir * 30,
          y: ai.y - 52 + (Math.random() - 0.5) * 16,
          vx: this.tfuneonSmgDir * 1360,
          facing: this.tfuneonSmgDir,
          color: 0xfacc15,
          damage: 11,
          life: 0.7,
          hit: false,
        });
        ctx.playShoot(false);
      }
    }

    // Update projectile waves
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life -= dt;
      w.x += w.vx * dt;
      if (!w.hit && Math.abs(w.x - player.x) <= 58 && Math.abs(w.y - (player.y - 48)) <= 76) {
        w.hit = true;
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(w.damage, w.facing * 240, -100, true, 0, 'PHẢN SÓNG!');
      }
      if (w.life <= 0) this.waves.splice(i, 1);
    }
  }

  public render(g: Graphics, aiX: number, aiY: number, clock: number): void {
    for (const c of this.nagozaeClones) {
      g.circle(c.x, c.y - 74, 10).stroke({ width: 2.2, color: 0x7c3aed, alpha: 0.78 });
      g.moveTo(c.x, c.y - 64).lineTo(c.x, c.y - 24).stroke({ width: 4, color: 0x38bdf8, alpha: 0.7, cap: 'round' });
    }
    if (this.zhimingBreath.active) {
      const d = this.zhimingBreath.dir;
      const ex = aiX + d * 300;
      g.moveTo(aiX + d * 20, aiY - 62)
        .lineTo(ex, aiY - 56 + Math.sin(clock * 28) * 18)
        .stroke({ width: 28, color: 0xf97316, alpha: 0.52, cap: 'round' });
      g.moveTo(aiX + d * 20, aiY - 62)
        .lineTo(ex, aiY - 56 + Math.sin(clock * 28) * 12)
        .stroke({ width: 10, color: 0xfef08a, alpha: 0.92, cap: 'round' });
    }
    if (this.zhimingDragon.active) {
      const gd = this.zhimingDragon;
      const hx = gd.startX + (gd.endX - gd.startX) * Math.min(1, gd.progress);
      const hy = gd.y - Math.sin(gd.progress * Math.PI * 2) * 58;
      const tx = gd.startX + (gd.endX - gd.startX) * Math.max(0, gd.progress - 0.38);
      const ty = gd.y - Math.sin(Math.max(0, gd.progress - 0.38) * Math.PI * 2) * 58;
      g.moveTo(tx, ty).lineTo(hx, hy).stroke({ width: 38, color: 0xf97316, alpha: 0.7, cap: 'round' });
      g.moveTo(tx, ty).lineTo(hx, hy).stroke({ width: 14, color: 0xfef08a, alpha: 0.96, cap: 'round' });
      g.circle(hx, hy, 26).fill({ color: 0xfacc15, alpha: 0.95 });
    }
    for (const w of this.waves) {
      g.circle(w.x, w.y, 16).fill({ color: w.color, alpha: 0.78 });
      g.circle(w.x, w.y, 26).stroke({ width: 3.5, color: 0xffffff, alpha: 0.85 });
    }
  }
}
