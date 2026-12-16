import { Graphics } from 'pixi.js';
import type { DuelUpdateContext } from './duelAi';

interface AiMissile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface AiShark {
  active: boolean;
  phase: 'outbound' | 'returning';
  x: number;
  y: number;
  facing: 1 | -1;
  traveled: number;
  hitOut: boolean;
  hitRet: boolean;
}

interface AiBeam {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

interface AiFireworkBurst {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: number;
}

export class DuelAiNewHeroesExtension {
  public takayoRobotTimer = 0;
  public takayoMissileTimer = 0;
  private takayoMissileAcc = 0;
  private missiles: AiMissile[] = [];

  private shark: AiShark = {
    active: false,
    phase: 'outbound',
    x: 0,
    y: 0,
    facing: -1,
    traveled: 0,
    hitOut: false,
    hitRet: false,
  };
  private oceanBeam: AiBeam = { active: false, x1: 0, y1: 0, x2: 0, y2: 0, life: 0, maxLife: 0.36 };
  private bursts: AiFireworkBurst[] = [];
  private huyiyangRainLeft = 0;
  private huyiyangRainAcc = 0;
  private huyiyangRainX = 0;

  public reset(): void {
    this.takayoRobotTimer = 0;
    this.takayoMissileTimer = 0;
    this.takayoMissileAcc = 0;
    this.missiles = [];
    this.shark.active = false;
    this.oceanBeam.active = false;
    this.bursts = [];
    this.huyiyangRainLeft = 0;
    this.huyiyangRainAcc = 0;
  }

  public isTakayoRobot(): boolean {
    return this.takayoRobotTimer > 0;
  }

  public isTakayoChestOpen(): boolean {
    return this.takayoMissileTimer > 0;
  }

  public isOceanorShark(): boolean {
    return this.shark.active;
  }

  public castSkillE(
    heroId: 'takayo' | 'oceanor' | 'huyiyang',
    ctx: DuelUpdateContext,
    dir: 1 | -1,
    setStatus: (label: string, dur: number) => void,
    computeStun: (base: number) => number
  ): void {
    const { ai, player } = ctx;
    if (heroId === 'takayo') {
      if (this.takayoRobotTimer > 0) {
        setStatus('E [ROBOT]: MỞ NGỰC TÊN LỬA!', 1.4);
        ctx.setAiState('takayoChestMissiles', 1.25);
        this.takayoMissileTimer = 1.2;
        this.takayoMissileAcc = 0.08;
        ctx.playBurst();
      } else {
        setStatus('E: VẬT NGÃ PHÁ GIÁP!', 1.2);
        const destX = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, ai.x + dir * 240));
        ctx.setAiState('takayoSkillE', 0.44, 0.2);
        ctx.setAiPosition(destX, ai.y, dir * 180, 0, dir);
        ctx.playDash();
        if (Math.abs(player.x - destX) <= 105) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(26, -dir * 320, -145, true, computeStun(0.65), 'VẬT NGÃ!');
        }
      }
      return;
    }

    if (heroId === 'oceanor') {
      setStatus('E: ĐINH BA LÔI HẢI!', 1.3);
      ctx.setAiState('oceanorSkillE', 0.52);
      const x1 = ai.x + dir * 32;
      const y1 = ai.y - 52;
      const x2 = Math.max(ctx.arenaLeft + 40, Math.min(ctx.arenaRight - 40, x1 + dir * 720));
      this.oceanBeam = { active: true, x1, y1, x2, y2: y1, life: 0.36, maxLife: 0.36 };
      ctx.playBurst();
      if ((player.x - x1) * dir >= -20 && Math.abs(player.x - x1) <= 720 && Math.abs(player.y - 48 - y1) <= 76) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(28, dir * 420, -140, true, computeStun(0.8), 'LÔI HẢI!');
      }
      return;
    }

    if (heroId === 'huyiyang') {
      setStatus('E: TRÀNG PHÁO BÁT QUÁI!', 1.3);
      ctx.setAiState('huyiyangSkillE', 0.44);
      ctx.playBurst();
      for (let k = 0; k < 4; k++) {
        const bx = Math.max(ctx.arenaLeft + 60, Math.min(ctx.arenaRight - 60, ai.x + dir * (95 + k * 90)));
        this.bursts.push({ x: bx, y: ctx.groundY - 22, life: 0.35 + k * 0.08, maxLife: 0.35 + k * 0.08, color: k === 3 ? 0xfacc15 : 0xef4444 });
        if (Math.abs(player.x - bx) <= 85) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(k === 3 ? 20 : 10, dir * 210, -110, k === 3, k === 3 ? computeStun(0.5) : 0, 'TRÀNG PHÁO!');
        }
      }
    }
  }

  public castSkillQ(
    heroId: 'takayo' | 'oceanor' | 'huyiyang',
    ctx: DuelUpdateContext,
    dir: 1 | -1,
    setStatus: (label: string, dur: number) => void
  ): void {
    const { ai, player } = ctx;
    if (heroId === 'takayo') {
      setStatus('Q: BIẾN HÌNH ROBOT ĐẠI CỠ!', 2.6);
      this.takayoRobotTimer = 7.5;
      ctx.setAiState('takayoTransformQ', 0.52, 0.35);
      ctx.spawnAuraRing(ai.x, ai.y - 56, 0x38bdf8, 210);
      if (Math.abs(player.x - ai.x) <= 210) {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(32, dir * 320, -150, true, 0, 'TITAN ROBOT!');
      }
      return;
    }

    if (heroId === 'oceanor') {
      setStatus('Q: CÁ MẬP TRẮNG ĐẠI DƯƠNG!', 2.2);
      ctx.setAiState('oceanorSkillQ', 0.52);
      this.shark = {
        active: true,
        phase: 'outbound',
        x: ai.x + dir * 36,
        y: ctx.groundY - 50,
        facing: dir,
        traveled: 0,
        hitOut: false,
        hitRet: false,
      };
      return;
    }

    if (heroId === 'huyiyang') {
      setStatus('Q: LONG PHÁO KHAI XUÂN!', 2.2);
      ctx.setAiState('huyiyangSkillQ', 0.52);
      this.huyiyangRainLeft = 5;
      this.huyiyangRainAcc = 0.16;
      this.huyiyangRainX = player.x;
    }
  }

  public update(ctx: DuelUpdateContext): void {
    const { dt, ai, player } = ctx;
    if (this.takayoRobotTimer > 0) this.takayoRobotTimer = Math.max(0, this.takayoRobotTimer - dt);

    // Takayo AI Chest Missiles
    if (this.takayoMissileTimer > 0) {
      this.takayoMissileTimer = Math.max(0, this.takayoMissileTimer - dt);
      this.takayoMissileAcc -= dt;
      if (this.takayoMissileAcc <= 0) {
        this.takayoMissileAcc = 0.17;
        const ang = Math.atan2(player.y - 48 - (ai.y - 68), player.x - ai.x) + (Math.random() - 0.5) * 0.16;
        this.missiles.push({
          x: ai.x + ai.facing * 20,
          y: ai.y - 68,
          vx: Math.cos(ang) * 920,
          vy: Math.sin(ang) * 920,
          life: 1.2,
        });
        ctx.playShoot(false);
      }
    }

    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.life -= dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const hitP = Math.abs(m.x - player.x) <= 36 && Math.abs(m.y - (player.y - 46)) <= 54;
      if (hitP && player.state !== 'death') {
        if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
        else ctx.damagePlayer(14, Math.sign(m.vx || 1) * 170, -80, false, 0, 'TÊN LỬA!');
        this.bursts.push({ x: m.x, y: m.y, life: 0.25, maxLife: 0.25, color: 0xef4444 });
        this.missiles.splice(i, 1);
      } else if (m.life <= 0 || m.y >= ctx.groundY) {
        this.missiles.splice(i, 1);
      }
    }

    // Oceanor AI Great White Shark (200% outbound -> 150% returning)
    if (this.shark.active) {
      const s = this.shark;
      const step = 1120 * dt;
      if (s.phase === 'outbound') {
        s.x += s.facing * step;
        s.traveled += step;
        if (!s.hitOut && Math.abs(s.x - player.x) <= 84 && Math.abs(s.y - (player.y - 46)) <= 84) {
          s.hitOut = true;
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(36, s.facing * 260, -140, true, 0, 'CÁ MẬP 200%!');
        }
        if (s.traveled >= 760 || s.x <= ctx.arenaLeft + 80 || s.x >= ctx.arenaRight - 80) {
          s.phase = 'returning';
          s.facing = ai.x >= s.x ? 1 : -1;
        }
      } else {
        const dx = ai.x - s.x;
        s.facing = dx >= 0 ? 1 : -1;
        s.x += s.facing * Math.min(Math.abs(dx), step);
        if (!s.hitRet && Math.abs(s.x - player.x) <= 84 && Math.abs(s.y - (player.y - 46)) <= 84) {
          s.hitRet = true;
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(27, s.facing * 220, -110, true, 0, 'CÁ MẬP 150%!');
        }
        if (Math.abs(ai.x - s.x) <= 44) {
          s.active = false;
        }
      }
    }

    if (this.oceanBeam.active) {
      this.oceanBeam.life -= dt;
      if (this.oceanBeam.life <= 0) this.oceanBeam.active = false;
    }

    // Huyiyang AI Q Fireworks Rain
    if (this.huyiyangRainLeft > 0) {
      this.huyiyangRainAcc -= dt;
      if (this.huyiyangRainAcc <= 0) {
        this.huyiyangRainAcc = 0.26;
        this.huyiyangRainLeft--;
        const bx = Math.max(ctx.arenaLeft + 80, Math.min(ctx.arenaRight - 80, this.huyiyangRainX + (Math.random() - 0.5) * 180));
        this.bursts.push({ x: bx, y: ctx.groundY - 46, life: 0.4, maxLife: 0.4, color: this.huyiyangRainLeft % 2 === 0 ? 0xfacc15 : 0xef4444 });
        ctx.playBurst();
        if (Math.abs(player.x - bx) <= 115) {
          if (player.invincibleTimer > 0) ctx.triggerPlayerPerfectDodge();
          else ctx.damagePlayer(18, 0, -90, true, 0, 'PHÁO HOA!');
        }
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].life -= dt;
      if (this.bursts[i].life <= 0) this.bursts.splice(i, 1);
    }
  }

  public render(g: Graphics): void {
    for (const m of this.missiles) {
      g.circle(m.x, m.y, 6).fill({ color: 0xfef08a, alpha: 0.95 });
      g.circle(m.x, m.y, 10).stroke({ width: 2.5, color: 0xef4444, alpha: 0.85 });
    }
    if (this.oceanBeam.active) {
      const b = this.oceanBeam;
      const a = b.life / b.maxLife;
      g.moveTo(b.x1, b.y1).lineTo(b.x2, b.y2).stroke({ width: 26 * a, color: 0x22d3ee, alpha: 0.65 * a, cap: 'round' });
      g.moveTo(b.x1, b.y1).lineTo(b.x2, b.y2).stroke({ width: 8 * a, color: 0xecfeff, alpha: 0.95 * a, cap: 'round' });
    }
    if (this.shark.active) {
      const s = this.shark;
      const d = s.facing;
      g.poly([
        s.x - d * 88, s.y - 20,
        s.x - d * 64, s.y,
        s.x - d * 82, s.y + 20,
        s.x + d * 55, s.y + 22,
        s.x + d * 86, s.y - 6,
        s.x + d * 4, s.y - 56,
      ])
        .fill({ color: 0xe2f8ff, alpha: 0.85 })
        .stroke({ width: 3, color: s.phase === 'outbound' ? 0xfef08a : 0x22d3ee, alpha: 0.95 });
    }
    for (const b of this.bursts) {
      const p = 1 - b.life / b.maxLife;
      const a = 1 - p;
      const rad = 105 * (0.25 + 0.75 * p);
      g.circle(b.x, b.y, rad).stroke({ width: 5 * a, color: b.color, alpha: 0.8 * a });
      g.circle(b.x, b.y, rad * 0.45).fill({ color: 0xfef08a, alpha: 0.35 * a });
    }
  }
}
