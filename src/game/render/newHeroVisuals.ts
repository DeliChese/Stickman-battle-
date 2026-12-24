import { Graphics } from 'pixi.js';
import { drawTakayoRobot } from './takayoRobotVisuals';
import { FighterPalette, SkeletonJoints } from '../types';
import { renderWave2HeroVisuals, Wave2HeroVisualOptions } from './wave2HeroVisuals';

export interface NewHeroVisualOptions extends Wave2HeroVisualOptions {
  // Takayo (Mecha Titan Fighter)
  hasMechaGauntlets?: boolean;
  takayoRobotActive?: boolean;
  takayoRocketProgress?: number;
  // Oceanor (Abyssal Trident Summoner)
  hasTrident?: boolean;
  oceanorSharkActive?: boolean;
  // Haliyang (internal id: huyiyang — Festive Tết Firecracker Marksman)
  hasFirecrackerKit?: boolean;
  huyiyangTripleReady?: boolean;
  huyiyangChargingQ?: boolean;
  huyiyangChargePower?: number;
  huyiyangChargeAimAngle?: number;
  huyiyangFuseProgress?: number;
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

  // 1. TAKAYO — Heavy Cyber-Mecha Armor & Hydraulic Gauntlets
  if (opts.hasMechaGauntlets && opts.takayoRobotActive) {
    drawTakayoRobot(bd, gl, joints, facing, scale, alphaMult, clock, opts.takayoRocketProgress);
  } else if (opts.hasMechaGauntlets) {
    const hx = joints.head.x;
    const hy = joints.head.y;

    // Classic Gundam-themed pilot visor & mini white-gold brow crest
    bd.moveTo(hx - headR * 0.9, hy - headR * 0.2)
      .lineTo(hx + facing * headR * 1.15, hy - headR * 0.15)
      .stroke({ width: 5.2 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(hx - facing * headR * 0.25, hy - headR * 0.2)
      .lineTo(hx + facing * headR * 1.15, hy - headR * 0.15)
      .stroke({ width: 2.6 * scale, color: 0x22d3ee, alpha: 0.98 * alphaMult, cap: 'round' });
    bd.poly([
      hx, hy - headR * 0.95,
      hx - 11 * scale, hy - headR * 1.45,
      hx - 9 * scale, hy - headR * 1.15,
      hx, hy - headR * 0.72,
      hx + 9 * scale, hy - headR * 1.15,
      hx + 11 * scale, hy - headR * 1.45,
    ]).fill({ color: 0xfacc15, alpha: 0.96 * alphaMult });

    // Classic White & Blue Armored Shoulder Pauldrons with Crimson Rim
    for (const sh of [joints.shoulderL, joints.shoulderR]) {
      const pr = 8.0 * scale;
      bd.circle(sh.x, sh.y - 2 * scale, pr).fill({ color: 0xf1f5f9, alpha: 0.98 * alphaMult });
      bd.circle(sh.x, sh.y - 2 * scale, pr).stroke({
        width: 2.0 * scale,
        color: 0xdc2626,
        alpha: 0.94 * alphaMult,
      });
    }

    // Hydraulic Gundam-Palette Gauntlets (White forearm, Royal-Blue cuff, Red/Gold fist)
    for (const [el, hd] of [
      [joints.elbowL, joints.handL],
      [joints.elbowR, joints.handR],
    ] as const) {
      const gr = 7.5 * scale;
      bd.moveTo(el.x, el.y).lineTo(hd.x, hd.y).stroke({ width: gr * 1.55, color: 0xe2e8f0, alpha: 0.98 * alphaMult, cap: 'round' });
      bd.moveTo(el.x, el.y).lineTo(hd.x, hd.y).stroke({ width: gr * 0.75, color: 0x1d4ed8, alpha: 0.9 * alphaMult, cap: 'round' });
      bd.circle(hd.x, hd.y, gr).fill({ color: 0x1e293b, alpha: 0.98 * alphaMult });
      gl.circle(hd.x, hd.y, gr).stroke({
        width: 2.2 * scale,
        color: 0xfacc15,
        alpha: 0.92 * alphaMult,
      });
    }
  }

  // 2. OCEANOR — Royal Navy-Gold Sea-King Cape with Wave Hem + Crown + Bioluminescent Abyssal Trident!
  if (opts.hasTrident) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const waveA = Math.sin(clock * 3.8) * 5.5 * scale;
    const waveB = Math.sin(clock * 4.5 + 0.8) * 4.0 * scale;

    // Two-layer billowing Royal Navy-Gold Sea-King Cape with sculpted wave-crest hem
    const sX = joints.neck.x;
    const sY = joints.neck.y + 3 * scale;
    const backCape = [
      sX - facing * 4 * scale, sY,
      sX - facing * 28 * scale + waveA * 0.4, sY + 24 * scale,
      sX - facing * 42 * scale + waveA, sY + 52 * scale,
      sX - facing * 30 * scale + waveB, sY + 46 * scale,
      sX - facing * 22 * scale + waveA * 0.7, sY + 56 * scale,
      sX - facing * 12 * scale + waveB * 0.5, sY + 48 * scale,
      sX - facing * 2 * scale + waveA * 0.3, sY + 54 * scale,
      sX + facing * 10 * scale, sY + 40 * scale,
      sX + facing * 6 * scale, sY + 4 * scale,
    ];
    bd.poly(backCape).fill({ color: 0x0b1f4d, alpha: 0.94 * alphaMult });
    bd.poly(backCape).stroke({ width: 2.0 * scale, color: 0xfacc15, alpha: 0.9 * alphaMult, join: 'round' });

    // Inner ocean-sapphire cape lining + subtle cyan bioluminescent wave edge
    const innerCape = [
      sX - facing * 4 * scale, sY + 2 * scale,
      sX - facing * 21 * scale + waveB * 0.5, sY + 26 * scale,
      sX - facing * 28 * scale + waveB, sY + 45 * scale,
      sX - facing * 14 * scale + waveA * 0.4, sY + 40 * scale,
      sX + facing * 3 * scale, sY + 44 * scale,
      sX + facing * 5 * scale, sY + 6 * scale,
    ];
    bd.poly(innerCape).fill({ color: 0x1e3a8a, alpha: 0.88 * alphaMult });
    gl.moveTo(sX - facing * 42 * scale + waveA, sY + 52 * scale)
      .quadraticCurveTo(sX - facing * 24 * scale + waveB, sY + 58 * scale, sX - facing * 2 * scale + waveA * 0.3, sY + 54 * scale)
      .stroke({ width: 1.9 * scale, color: 0x67e8f9, alpha: 0.72 * alphaMult, cap: 'round' });

    // Gilded royal collar mantle & coral brooch clasp
    bd.poly([
      sX - facing * 12 * scale, sY + 2 * scale,
      sX + facing * 12 * scale, sY + 2 * scale,
      sX + facing * 9 * scale, sY + 11 * scale,
      sX - facing * 9 * scale, sY + 11 * scale,
    ])
      .fill({ color: 0x172554, alpha: 0.96 * alphaMult })
      .stroke({ width: 1.8 * scale, color: 0xfbbf24, alpha: 0.95 * alphaMult, join: 'round' });
    gl.circle(sX + facing * 3 * scale, sY + 6 * scale, 3.3 * scale).fill({ color: 0x67e8f9, alpha: 0.96 * alphaMult });

    // Refined 3-Peak Gold & Cyan Sea-King Crown
    bd.poly([
      hx - 10 * scale, hy - headR * 0.8,
      hx - 8 * scale, hy - headR * 1.75,
      hx - 2 * scale, hy - headR * 1.12,
      hx + facing * 2 * scale, hy - headR * 2.08,
      hx + 6 * scale, hy - headR * 1.12,
      hx + 11 * scale, hy - headR * 1.7,
      hx + 10 * scale, hy - headR * 0.8,
    ])
      .fill({ color: 0xfacc15, alpha: 0.95 * alphaMult })
      .stroke({ width: 1.6 * scale, color: 0x0e7490, alpha: 0.92 * alphaMult, join: 'round' });
    gl.circle(hx + facing * 2 * scale, hy - headR * 1.45, 2.5 * scale).fill({ color: 0x67e8f9, alpha: 0.98 * alphaMult });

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

    bd.moveTo(tailX, tailY).lineTo(headBaseX, headBaseY).stroke({ width: 5.2 * scale, color: 0x0e7490, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(tailX, tailY).lineTo(tipMidX, tipMidY).stroke({ width: 2.4 * scale, color: 0x67e8f9, alpha: 0.94 * alphaMult, cap: 'round' });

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

  // 3. HALIYANG (internal id: huyiyang) — Festive Tết Brocade Jacket, Wide Tassel Hat & 1.2s Fuse-Spark Indicator!
  if (opts.hasFirecrackerKit) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const tasselSway = Math.sin(clock * 5.4) * 4.5 * scale;
    const tAngle = Math.atan2((joints.hip.x - joints.neck.x) * -facing, joints.hip.y - joints.neck.y);
    const tc = Math.cos(tAngle) * scale;
    const ts = Math.sin(tAngle) * scale;
    const torso = (pts: number[]) => {
      const out = new Array<number>(pts.length);
      for (let i = 0; i < pts.length; i += 2) {
        out[i] = joints.neck.x + facing * (pts[i] * tc - pts[i + 1] * ts);
        out[i + 1] = joints.neck.y + (pts[i] * ts + pts[i + 1] * tc);
      }
      return out;
    };

    // Festive Crimson & Gold Tết Brocade Jacket (áo gấm Tết) + Frog-button clasps + Jade waist sash
    bd.poly(torso([-11, 2, 11, 2, 13, 30, -13, 30]))
      .fill({ color: 0xb91c1c, alpha: 0.96 * alphaMult })
      .stroke({ width: 1.9 * scale, color: 0xfacc15, alpha: 0.95 * alphaMult, join: 'round' });
    // Flared festive jacket lower skirt flaps
    bd.poly(torso([-12, 26, 12, 26, 15, 38, 4, 36, 0, 39, -4, 36, -15, 38]))
      .fill({ color: 0x991b1b, alpha: 0.96 * alphaMult })
      .stroke({ width: 1.6 * scale, color: 0xfde047, alpha: 0.9 * alphaMult, join: 'round' });
    // High golden Mandarin collar
    bd.poly(torso([-7, 0, 7, 0, 6, 6, -6, 6]))
      .fill({ color: 0x7f1d1d, alpha: 0.98 * alphaMult })
      .stroke({ width: 1.4 * scale, color: 0xfacc15, alpha: 0.95 * alphaMult });
    // Traditional golden frog-button clasps down chest
    for (let b = 0; b < 3; b++) {
      const seg = torso([-4, 10 + b * 6, 4, 10 + b * 6]);
      bd.moveTo(seg[0], seg[1]).lineTo(seg[2], seg[3]).stroke({
        width: 2.0 * scale,
        color: 0xfde047,
        alpha: 0.95 * alphaMult,
        cap: 'round',
      });
    }
    // Jade-gold festive waist sash
    bd.poly(torso([-12, 23, 12, 23, 12, 28, -12, 28]))
      .fill({ color: 0x059669, alpha: 0.95 * alphaMult })
      .stroke({ width: 1.3 * scale, color: 0xfacc15, alpha: 0.95 * alphaMult });

    // Wide Dark-Lacquer Hat with Golden Brim & Twin Swaying Red-Gold Silk Tassels!
    const brimY = hy - headR * 0.52;
    const hatPts = [
      hx - 29 * scale, brimY + 3.5 * scale,
      hx - 14 * scale, brimY - 12 * scale,
      hx, brimY - 18 * scale,
      hx + 14 * scale, brimY - 12 * scale,
      hx + 29 * scale, brimY + 3.5 * scale,
    ];
    bd.poly(hatPts).fill({ color: 0x3b0a0a, alpha: 0.98 * alphaMult });
    bd.poly(hatPts).stroke({ width: 2.3 * scale, color: 0xfacc15, alpha: 0.96 * alphaMult, join: 'round' });
    gl.circle(hx, brimY - 18 * scale, 3.6 * scale).fill({ color: 0xef4444, alpha: 0.98 * alphaMult });
    // Twin swaying festive silk tassels hanging from both brim tips
    for (const side of [-1, 1]) {
      const tx = hx + side * 26 * scale;
      const ty = brimY + 4 * scale;
      bd.moveTo(tx, ty)
        .lineTo(tx + tasselSway * 0.65, ty + 16 * scale)
        .stroke({ width: 2.1 * scale, color: 0xef4444, alpha: 0.95 * alphaMult, cap: 'round' });
      gl.circle(tx + tasselSway * 0.65, ty + 17 * scale, 2.8 * scale).fill({ color: 0xfacc15, alpha: 0.98 * alphaMult });
    }

    // Hip Firecracker Gourd Pouch with gold rim
    const px = joints.hip.x - facing * 13 * scale;
    const py = joints.hip.y + 5 * scale;
    bd.roundRect(px - 6.5 * scale, py - 8.5 * scale, 13 * scale, 17 * scale, 4 * scale)
      .fill({ color: 0x991b1b, alpha: 0.98 * alphaMult });
    gl.roundRect(px - 6.5 * scale, py - 8.5 * scale, 13 * scale, 17 * scale, 4 * scale)
      .stroke({ width: 1.8 * scale, color: 0xfacc15, alpha: 0.95 * alphaMult });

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
      const fuseR = (5.5 + pwr * 6.5 + Math.sin(clock * 42) * 2.2) * scale;
      gl.circle(tipX, tipY, fuseR).fill({ color: 0xfef9c3, alpha: 0.98 * alphaMult });
      gl.circle(tipX, tipY, fuseR * 1.65).stroke({
        width: 2.2 * scale,
        color: pwr >= 0.85 ? 0xff5252 : 0xfacc15,
        alpha: (0.7 + pwr * 0.3) * alphaMult,
      });
    } else {
      const fuseProg = Math.max(0, Math.min(1, opts.huyiyangFuseProgress ?? 1));
      const lighting = fuseProg < 0.99;
      bd.rect(hr.x - 4 * scale, hr.y - 8 * scale, 8 * scale, 16 * scale).fill({ color: 0xef4444, alpha: 0.98 * alphaMult });
      gl.rect(hr.x - 4 * scale, hr.y - 8 * scale, 8 * scale, 16 * scale).stroke({
        width: 1.8 * scale,
        color: opts.huyiyangTripleReady ? 0xfef08a : 0xfacc15,
        alpha: 0.95 * alphaMult,
      });

      // Diegetic 1.2s Fuse-Lighting Spark Progress Arc!
      const tipX = hr.x;
      const tipY = hr.y - 11 * scale;
      if (lighting) {
        const arcR = 12 * scale;
        gl.circle(tipX, tipY, arcR).stroke({ width: 2.0 * scale, color: 0x450a0a, alpha: 0.58 * alphaMult });
        const endA = -Math.PI * 0.5 + Math.PI * 2 * fuseProg;
        gl.moveTo(tipX, tipY - arcR)
          .arc(tipX, tipY, arcR, -Math.PI * 0.5, endA)
          .stroke({ width: 2.8 * scale, color: 0xfacc15, alpha: 0.96 * alphaMult });
        const sx = tipX + Math.cos(endA) * arcR;
        const sy = tipY + Math.sin(endA) * arcR;
        gl.circle(sx, sy, (3.6 + Math.sin(clock * 46) * 1.3) * scale).fill({ color: 0xfef9c3, alpha: 0.98 * alphaMult });
      }
      gl.circle(tipX, tipY, (opts.huyiyangTripleReady ? sparkPulse * 1.55 : lighting ? sparkPulse * 1.2 : sparkPulse) * scale).fill({
        color: lighting ? 0xfbbf24 : 0xfef9c3,
        alpha: 0.98 * alphaMult,
      });
    }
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
