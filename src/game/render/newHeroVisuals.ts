import { Graphics } from 'pixi.js';
import { FighterPalette, SkeletonJoints } from '../types';
import { renderWave2HeroVisuals, Wave2HeroVisualOptions } from './wave2HeroVisuals';

export interface NewHeroVisualOptions extends Wave2HeroVisualOptions {
  // Takayo (Mecha Titan Fighter)
  hasMechaGauntlets?: boolean;
  takayoRobotActive?: boolean;
  takayoChestOpen?: number; // 0..1
  // Oceanor (Abyssal Trident Summoner)
  hasTrident?: boolean;
  oceanorSharkActive?: boolean;
  // Huyiyang (Chinese Firecracker Marksman)
  hasFirecrackerKit?: boolean;
  huyiyangTripleReady?: boolean;
  huyiyangChargingQ?: boolean;
  huyiyangChargePower?: number;
  huyiyangChargeAimAngle?: number;
  // Denrai Q Dual-Wield Left Revolver!
  hasDualRevolver?: boolean;
  // New Debuff indicators on enemies
  isAtkDebuffed?: boolean;
  isBurning?: boolean;
}

export function renderNewHeroVisuals(
  gl: Graphics,
  bd: Graphics,
  joints: SkeletonJoints,
  facing: 1 | -1,
  palette: FighterPalette,
  scale: number,
  alphaMult: number,
  clock: number,
  opts: NewHeroVisualOptions
): void {
  const headR = 11.5 * scale;

  // 1. TAKAYO — Heavy Cyber-Mecha Armor, Hydraulic Gauntlets & Giant Robot Chest Missile Bay!
  if (opts.hasMechaGauntlets) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const isRobot = Boolean(opts.takayoRobotActive);
    const chestOpen = opts.takayoChestOpen ?? 0;

    // Cyber Visor Helmet + Horns when in Giant Robot Form!
    bd.moveTo(hx - headR * 0.9, hy - headR * 0.2)
      .lineTo(hx + facing * headR * 1.15, hy - headR * 0.15)
      .stroke({ width: 5.2 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(hx - facing * headR * 0.25, hy - headR * 0.2)
      .lineTo(hx + facing * headR * 1.15, hy - headR * 0.15)
      .stroke({ width: (isRobot ? 3.8 : 2.6) * scale, color: isRobot ? 0xef4444 : 0x22d3ee, alpha: 0.98 * alphaMult, cap: 'round' });

    if (isRobot) {
      // Iconic V-Fin Mecha Antenna Horns!
      gl.moveTo(hx, hy - headR * 0.9)
        .lineTo(hx - facing * 13 * scale, hy - headR * 2.0)
        .moveTo(hx, hy - headR * 0.9)
        .lineTo(hx + facing * 15 * scale, hy - headR * 1.9)
        .stroke({ width: 3.2 * scale, color: 0xfef08a, alpha: 0.95 * alphaMult, cap: 'round' });
    }

    // Heavy Armored Shoulder Pauldrons
    for (const sh of [joints.shoulderL, joints.shoulderR]) {
      const pr = (isRobot ? 11.5 : 7.8) * scale;
      bd.circle(sh.x, sh.y - 2 * scale, pr).fill({ color: 0x1e1b4b, alpha: 0.98 * alphaMult });
      gl.circle(sh.x, sh.y - 2 * scale, pr).stroke({
        width: (isRobot ? 2.8 : 2.0) * scale,
        color: isRobot ? 0x38bdf8 : 0x818cf8,
        alpha: 0.92 * alphaMult,
      });
    }

    // Chest Arc Reactor & Opening Missile Hatch (in Q!)
    const cx = joints.chest.x;
    const cy = joints.chest.y + 4 * scale;
    const coreR = (isRobot ? 9.5 : 5.5) * scale;
    bd.rect(cx - coreR * 1.2, cy - coreR * 0.9, coreR * 2.4, coreR * 1.8).fill({ color: 0x0f172a, alpha: 0.96 * alphaMult });
    gl.circle(cx, cy, coreR * (0.65 + chestOpen * 0.45)).fill({
      color: chestOpen > 0.15 ? 0xef4444 : 0x38bdf8,
      alpha: (0.75 + Math.sin(clock * 16) * 0.2) * alphaMult,
    });
    if (chestOpen > 0.08) {
      // Twin Armored Chest Doors swinging open revealing glowing red missile pods!
      const swing = chestOpen * 13 * scale;
      bd.rect(cx - coreR * 1.3 - swing, cy - coreR, coreR * 0.9, coreR * 2).fill({ color: 0x312e81, alpha: 0.95 });
      bd.rect(cx + coreR * 0.4 + swing, cy - coreR, coreR * 0.9, coreR * 2).fill({ color: 0x312e81, alpha: 0.95 });
      gl.circle(cx - 4 * scale, cy - 3 * scale, 3 * scale).fill({ color: 0xfef08a, alpha: 0.98 });
      gl.circle(cx + 4 * scale, cy + 3 * scale, 3 * scale).fill({ color: 0xef4444, alpha: 0.98 });
    }

    // Massive Hydraulic Cyber-Gauntlets on BOTH hands!
    for (const [el, hd] of [
      [joints.elbowL, joints.handL],
      [joints.elbowR, joints.handR],
    ] as const) {
      const gr = (isRobot ? 10.5 : 7.2) * scale;
      bd.moveTo(el.x, el.y).lineTo(hd.x, hd.y).stroke({ width: gr * 1.5, color: 0x1e293b, alpha: 0.98 * alphaMult, cap: 'round' });
      bd.circle(hd.x, hd.y, gr).fill({ color: 0x0f172a, alpha: 0.98 * alphaMult });
      gl.circle(hd.x, hd.y, gr).stroke({
        width: 2.5 * scale,
        color: isRobot ? 0xfef08a : 0x38bdf8,
        alpha: 0.94 * alphaMult,
      });
    }
  }

  // 2. OCEANOR — Sea-King Fin Crown + Bioluminescent 3-Pronged Abyssal Trident!
  if (opts.hasTrident) {
    const hx = joints.head.x;
    const hy = joints.head.y;

    // 3-Peak Coral/Fin Crown on head
    gl.moveTo(hx - 9 * scale, hy - headR * 0.85)
      .lineTo(hx - 6 * scale, hy - headR * 1.7)
      .lineTo(hx, hy - headR * 1.1)
      .lineTo(hx + facing * 3 * scale, hy - headR * 1.95)
      .lineTo(hx + 7 * scale, hy - headR * 1.1)
      .lineTo(hx + 10 * scale, hy - headR * 1.65)
      .stroke({ width: 2.4 * scale, color: 0x67e8f9, alpha: 0.95 * alphaMult, join: 'round' });

    // Ornate Abyssal Trident held in Right Hand (aligned along forearm!)
    const h = joints.handR;
    const el = joints.elbowR;
    const ang = Math.atan2(h.y - el.y, h.x - el.x);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const nx = -dy;
    const ny = dx;

    const tailX = h.x - dx * 42 * scale;
    const tailY = h.y - dy * 42 * scale;
    const headBaseX = h.x + dx * 52 * scale;
    const headBaseY = h.y + dy * 52 * scale;
    const tipMidX = h.x + dx * 82 * scale;
    const tipMidY = h.y + dy * 82 * scale;

    // Shaft
    bd.moveTo(tailX, tailY).lineTo(headBaseX, headBaseY).stroke({ width: 5.2 * scale, color: 0x0e7490, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(tailX, tailY).lineTo(tipMidX, tipMidY).stroke({ width: 2.4 * scale, color: 0x67e8f9, alpha: 0.94 * alphaMult, cap: 'round' });

    // 3 Glowing Trident Prongs!
    const sideW = 13 * scale;
    const p1X = headBaseX + nx * sideW + dx * 24 * scale;
    const p1Y = headBaseY + ny * sideW + dy * 24 * scale;
    const p2X = headBaseX - nx * sideW + dx * 24 * scale;
    const p2Y = headBaseY - ny * sideW + dy * 24 * scale;
    gl.moveTo(headBaseX + nx * sideW, headBaseY + ny * sideW)
      .lineTo(p1X, p1Y)
      .moveTo(headBaseX - nx * sideW, headBaseY - ny * sideW)
      .lineTo(p2X, p2Y)
      .moveTo(headBaseX + nx * sideW, headBaseY + ny * sideW)
      .lineTo(headBaseX - nx * sideW, headBaseY - ny * sideW)
      .stroke({ width: 3.2 * scale, color: opts.oceanorSharkActive ? 0xfef08a : 0xa5f3fc, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.circle(headBaseX, headBaseY, 4.8 * scale).fill({ color: 0xfef08a, alpha: 0.95 * alphaMult });
  }

  // 3. HUYIYANG — Chinese Imperial Hat, Golden Lantern Tassel, Hip Firecracker Gourd & Lit Cracker!
  if (opts.hasFirecrackerKit) {
    const hx = joints.head.x;
    const hy = joints.head.y;

    // Festive Traditional Chinese Conical Hat (crimson-black brim + gold lantern rim!)
    const brimY = hy - headR * 0.55;
    const hatPts = [
      hx - 23 * scale, brimY + 3 * scale,
      hx, brimY - 16 * scale,
      hx + 23 * scale, brimY + 3 * scale,
    ];
    bd.poly(hatPts).fill({ color: 0x450a0a, alpha: 0.98 * alphaMult });
    gl.poly(hatPts).stroke({ width: 2.2 * scale, color: 0xfacc15, alpha: 0.95 * alphaMult, join: 'round' });
    gl.circle(hx, brimY - 16 * scale, 3.2 * scale).fill({ color: 0xef4444, alpha: 0.98 * alphaMult });

    // Jade & Gold Festive Tassel dangling at hip firecracker pouch!
    const px = joints.hip.x - facing * 12 * scale;
    const py = joints.hip.y + 4 * scale;
    bd.rect(px - 6 * scale, py - 8 * scale, 12 * scale, 16 * scale).fill({ color: 0x991b1b, alpha: 0.98 * alphaMult });
    gl.rect(px - 6 * scale, py - 8 * scale, 12 * scale, 16 * scale).stroke({ width: 1.8 * scale, color: 0xfacc15, alpha: 0.95 });

    // Lit Red Firecracker OR Imperial Dragon Firework Tube held in Right Hand!
    const hr = joints.handR;
    const sparkPulse = 3.5 + Math.sin(clock * 28) * 1.5;
    if (opts.huyiyangChargingQ) {
      const pwr = Math.max(0, Math.min(1, opts.huyiyangChargePower ?? 0));
      const ang = opts.huyiyangChargeAimAngle ?? (facing > 0 ? -0.35 : Math.PI + 0.35);
      const ux = Math.cos(ang);
      const uy = Math.sin(ang);
      const tailX = hr.x - ux * 16 * scale;
      const tailY = hr.y - uy * 16 * scale;
      const tipX = hr.x + ux * (26 + pwr * 8) * scale;
      const tipY = hr.y + uy * (26 + pwr * 8) * scale;

      // Glowing Imperial Dragon Firework cylinder
      gl.moveTo(tailX, tailY).lineTo(tipX, tipY).stroke({
        width: (13 + pwr * 6) * scale,
        color: pwr >= 0.85 ? 0xfef08a : 0xef4444,
        alpha: (0.38 + pwr * 0.38) * alphaMult,
        cap: 'round',
      });
      bd.moveTo(tailX, tailY).lineTo(tipX, tipY).stroke({
        width: 8.5 * scale,
        color: 0xb91c1c,
        alpha: 0.98 * alphaMult,
        cap: 'round',
      });
      gl.moveTo(tailX + ux * 6 * scale, tailY + uy * 6 * scale)
        .lineTo(tipX - ux * 5 * scale, tipY - uy * 5 * scale)
        .stroke({
          width: 4.0 * scale,
          color: 0xfacc15,
          alpha: 0.96 * alphaMult,
          cap: 'round',
        });
      // Fierce sizzling dragon fuse sparks at the rocket tip
      const fuseR = (5.5 + pwr * 6.5 + Math.sin(clock * 42) * 2.2) * scale;
      gl.circle(tipX, tipY, fuseR).fill({ color: 0xfef9c3, alpha: 0.98 * alphaMult });
      gl.circle(tipX, tipY, fuseR * 1.65).stroke({
        width: 2.2 * scale,
        color: pwr >= 0.85 ? 0xff5252 : 0xfacc15,
        alpha: (0.7 + pwr * 0.3) * alphaMult,
      });
    } else {
      bd.rect(hr.x - 4 * scale, hr.y - 8 * scale, 8 * scale, 16 * scale).fill({ color: 0xef4444, alpha: 0.98 * alphaMult });
      gl.rect(hr.x - 4 * scale, hr.y - 8 * scale, 8 * scale, 16 * scale).stroke({
        width: 1.8 * scale,
        color: opts.huyiyangTripleReady ? 0xfef08a : 0xfacc15,
        alpha: 0.95,
      });
      gl.circle(hr.x, hr.y - 11 * scale, (opts.huyiyangTripleReady ? sparkPulse * 1.55 : sparkPulse) * scale).fill({
        color: 0xfef9c3,
        alpha: 0.98,
      });
    }
  }

  // 4. DENRAI Q UPGRADE — Dual-Wield Second Revolver in Left Hand!
  if (opts.hasDualRevolver) {
    const h = joints.handL;
    const barrelDirX = facing;
    const barrelDirY = 0.08;
    const tipX = h.x + barrelDirX * 22 * scale;
    const tipY = h.y + barrelDirY * 22 * scale;
    gl.moveTo(h.x, h.y).lineTo(tipX, tipY).stroke({ width: 7 * scale, color: palette.slashMid, alpha: 0.45 * alphaMult, cap: 'round' });
    bd.moveTo(h.x, h.y).lineTo(tipX, tipY).stroke({ width: 4.4 * scale, color: 0x1e293b, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(h.x + barrelDirX * 3 * scale, h.y).lineTo(tipX, tipY).stroke({ width: 2.2 * scale, color: 0xfef08a, alpha: 0.95 * alphaMult, cap: 'round' });
  }

  // 5. ENEMY DEBUFF INDICATORS (Takayo -20% ATK Debuff / Huyiyang Burn DoT!)
  if (opts.isAtkDebuffed) {
    const ringY = joints.head.y - 18 * scale;
    gl.moveTo(joints.head.x - 8 * scale, ringY - 4 * scale)
      .lineTo(joints.head.x, ringY + 5 * scale)
      .lineTo(joints.head.x + 8 * scale, ringY - 4 * scale)
      .stroke({ width: 2.6 * scale, color: 0x60a5fa, alpha: 0.92, cap: 'round', join: 'round' });
  }
  if (opts.isBurning) {
    const fl = Math.sin(clock * 24) * 5 * scale;
    gl.circle(joints.chest.x + fl, joints.chest.y - 6 * scale, 7 * scale).fill({ color: 0xef4444, alpha: 0.45 });
    gl.circle(joints.chest.x - fl * 0.6, joints.chest.y - 14 * scale, 4.5 * scale).fill({ color: 0xfacc15, alpha: 0.78 });
  }

  // 6. Wave 2 Heroes (Kensei, Chronos, Nagozae, ZhiMing) + Aether Flight Altitude Gauge!
  renderWave2HeroVisuals(gl, bd, joints, facing, palette, scale, alphaMult, clock, opts);
}
