import { Graphics } from 'pixi.js';
import { FighterPalette, SkeletonJoints } from '../types';

export interface Wave2HeroVisualOptions {
  // Kensei (Nodachi Parry Fighter)
  hasNodachiParry?: boolean;
  kenseiDomainActive?: boolean;
  // Chronos (Time-Space Mage)
  hasChronoClock?: boolean;
  chronosTimeStopActive?: boolean;
  // Nagozae (Shadow Clone Assassin)
  hasShadowKunai?: boolean;
  // ZhiMing (Dragon Wine Sword-Mage)
  hasDragonWineSword?: boolean;
  zhimingSwordDrawn?: boolean; // Sword rests diagonally at hip when idle; drawn ONLY during attacks/Dragon Q!
  zhimingDrunk?: boolean; // Drunken Sword fierce aura!
  zhimingHangover?: boolean; // Dizzy hangover slow indicator!
  zhimingDrinking?: boolean; // Hoisting wine gourd mid-air!
  // Aether Q Flight Altitude Gauge!
  aetherFlightAltitudeFrac?: number; // 0..1 when Aether is flying in Q Storm
  // TFuneon (SWAT Tactical Hybrid — Ballistic Shield, 2 Batons, Assault Rifle, SMG!)
  hasSwatShield?: boolean;
  tfuneonStance?: 'melee' | 'ranged';
  tfuneonWeaponMode?: 'steel_baton' | 'electric_baton' | 'rifle' | 'smg';
  tfuneonFortifying?: boolean;
  tfuneonEmpowered?: boolean;
  tfuneonSmgHeat?: number; // 0..100
  tfuneonAimAngle?: number;
  // Veldris (Eclipse Rail-Crossbow Marksman)
  hasRailbow?: boolean;
  veldrisAimAngle?: number;
  veldrisEmpowered?: boolean;
  veldrisShotCount?: number;
  // Kohano (Deep-Blue & Black Assassin — white mask, round glasses, headphones, iron bat)
  hasKohanoGear?: boolean;
  // Enader (Cyan Tactical Marksman — backpack/shades/pistol <-> Scouter/rail-sniper)
  hasEnaderGear?: boolean;
  enaderSniperMode?: boolean;
  enaderAimAngle?: number;
}

export function renderWave2HeroVisuals(
  gl: Graphics,
  bd: Graphics,
  joints: SkeletonJoints,
  facing: 1 | -1,
  _palette: FighterPalette,
  scale: number,
  alphaMult: number,
  clock: number,
  opts: Wave2HeroVisualOptions
): void {
  const headR = 11.5 * scale;

  // 1. KENSEI — Ragged Straw Hat (Nón Rơm Rách), Sleeveless Haori & Long Crimson-Silver Nodachi!
  if (opts.hasNodachiParry) {
    const hx = joints.head.x;
    const hy = joints.head.y;

    // Sleeveless Haori cloak fluttering behind torso
    const wave = Math.sin(clock * 7.5) * 4 * scale;
    const haoriPts = [
      joints.chest.x - facing * 5 * scale, joints.chest.y - 2 * scale,
      joints.chest.x + facing * 7 * scale, joints.chest.y,
      joints.hip.x + facing * 12 * scale, joints.hip.y + 18 * scale,
      joints.hip.x - facing * (20 + wave * 0.4) * scale, joints.hip.y + 22 * scale,
      joints.hip.x - facing * 14 * scale, joints.hip.y + 4 * scale,
    ];
    bd.poly(haoriPts).fill({ color: 0x1e293b, alpha: 0.94 * alphaMult });
    gl.poly(haoriPts).stroke({ width: 2.0 * scale, color: 0xdc2626, alpha: 0.9 * alphaMult, join: 'round' });

    // Ragged Ronin Straw Hat (wide jagged brim!)
    const brimY = hy - headR * 0.48;
    const hatPts = [
      hx - 28 * scale, brimY + 5 * scale,
      hx - 14 * scale, brimY - 6 * scale,
      hx, brimY - 15 * scale,
      hx + 15 * scale, brimY - 5 * scale,
      hx + 27 * scale, brimY + 6 * scale,
      hx + 10 * scale, brimY + 2 * scale,
      hx - 11 * scale, brimY + 3 * scale,
    ];
    bd.poly(hatPts).fill({ color: 0x292524, alpha: 0.98 * alphaMult });
    gl.poly(hatPts).stroke({
      width: 2.2 * scale,
      color: opts.kenseiDomainActive ? 0xdc2626 : 0xe2e8f0,
      alpha: 0.95 * alphaMult,
      join: 'round',
    });

    // Long Curved Nodachi held in Right Hand!
    const h = joints.handR;
    const el = joints.elbowR;
    const ang = Math.atan2(h.y - el.y, h.x - el.x);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const nx = -dy;
    const ny = dx;

    const hiltTailX = h.x - dx * 22 * scale;
    const hiltTailY = h.y - dy * 22 * scale;
    const tipX = h.x + dx * 92 * scale;
    const tipY = h.y + dy * 92 * scale;
    const midX = h.x + dx * 48 * scale + nx * 6 * scale;
    const midY = h.y + dy * 48 * scale + ny * 6 * scale;

    // Hilt & crimson tsuba guard
    bd.moveTo(hiltTailX, hiltTailY).lineTo(h.x + dx * 4 * scale, h.y + dy * 4 * scale)
      .stroke({ width: 4.5 * scale, color: 0x7f1d1d, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(h.x + nx * 8 * scale, h.y + ny * 8 * scale)
      .lineTo(h.x - nx * 8 * scale, h.y - ny * 8 * scale)
      .stroke({ width: 3.2 * scale, color: 0xdc2626, alpha: 0.98 * alphaMult, cap: 'round' });

    // Platinum-Silver Nodachi Blade + Crimson Edge Aura
    gl.moveTo(h.x, h.y).quadraticCurveTo(midX, midY, tipX, tipY)
      .stroke({ width: (opts.kenseiDomainActive ? 7.5 : 5.2) * scale, color: 0xdc2626, alpha: 0.52 * alphaMult, cap: 'round' });
    gl.moveTo(h.x, h.y).quadraticCurveTo(midX, midY, tipX, tipY)
      .stroke({ width: 2.6 * scale, color: 0xf8fafc, alpha: 0.98 * alphaMult, cap: 'round' });
  }

  // 2. CHRONOS — Rotating Ancient Clockwork Gear Halo behind back + Hourglass/Clock-Hand Staff!
  if (opts.hasChronoClock) {
    const cx = joints.chest.x - facing * 6 * scale;
    const cy = joints.chest.y - 2 * scale;
    const gearR = 30 * scale;
    const rot = clock * (opts.chronosTimeStopActive ? 0.15 : 1.1);

    // Outer Gold Clock Ring & Inner Cyan Gear Ring
    gl.circle(cx, cy, gearR).stroke({ width: 2.6 * scale, color: 0xfbbf24, alpha: 0.85 * alphaMult });
    gl.circle(cx, cy, gearR * 0.68).stroke({ width: 1.8 * scale, color: 0x38bdf8, alpha: 0.78 * alphaMult });
    // 8 Clockwork Gear Teeth rotating slowly
    for (let t = 0; t < 8; t++) {
      const a = rot + (t / 8) * Math.PI * 2;
      gl.moveTo(cx + Math.cos(a) * gearR * 0.82, cy + Math.sin(a) * gearR * 0.82)
        .lineTo(cx + Math.cos(a) * gearR * 1.2, cy + Math.sin(a) * gearR * 1.2)
        .stroke({ width: 3.6 * scale, color: 0xfbbf24, alpha: 0.88 * alphaMult, cap: 'round' });
    }
    // Rotating clock hands inside back halo
    gl.moveTo(cx, cy)
      .lineTo(cx + Math.cos(rot * 2.2) * gearR * 0.75, cy + Math.sin(rot * 2.2) * gearR * 0.75)
      .stroke({ width: 2.2 * scale, color: 0xfef9c3, alpha: 0.92 * alphaMult, cap: 'round' });

    // Hourglass / Clock-Hand Staff held in Right Hand!
    const h = joints.handR;
    const el = joints.elbowR;
    const ang = Math.atan2(h.y - el.y, h.x - el.x);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const nx = -dy;
    const ny = dx;

    const tailX = h.x - dx * 32 * scale;
    const tailY = h.y - dy * 32 * scale;
    const topX = h.x + dx * 48 * scale;
    const topY = h.y + dy * 48 * scale;
    bd.moveTo(tailX, tailY).lineTo(topX, topY).stroke({ width: 4.4 * scale, color: 0x1e293b, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(tailX, tailY).lineTo(topX, topY).stroke({ width: 2.0 * scale, color: 0xfbbf24, alpha: 0.92 * alphaMult, cap: 'round' });

    // Glowing Hourglass / Chrono Ring Tip!
    const orbX = topX + dx * 10 * scale;
    const orbY = topY + dy * 10 * scale;
    gl.circle(orbX, orbY, 10 * scale).stroke({ width: 2.4 * scale, color: 0xfbbf24, alpha: 0.95 * alphaMult });
    gl.poly([
      orbX - nx * 5 * scale - dx * 6 * scale, orbY - ny * 5 * scale - dy * 6 * scale,
      orbX + nx * 5 * scale - dx * 6 * scale, orbY + ny * 5 * scale - dy * 6 * scale,
      orbX, orbY,
      orbX - nx * 5 * scale + dx * 6 * scale, orbY - ny * 5 * scale + dy * 6 * scale,
      orbX + nx * 5 * scale + dx * 6 * scale, orbY + ny * 5 * scale + dy * 6 * scale,
    ]).fill({ color: 0x38bdf8, alpha: 0.88 * alphaMult });
  }

  // 3. NAGOZAE — Shinobi Face Mask, Flowing Shadow-Ribbon Scarf & Umbral Tanto + Kunai!
  if (opts.hasShadowKunai) {
    const hx = joints.head.x;
    const hy = joints.head.y;

    // Shinobi Face Mask + Neon Cyan Forehead Band
    bd.rect(hx - headR * 0.85, hy - 1 * scale, headR * 1.7, headR * 0.95).fill({ color: 0x1e1038, alpha: 0.98 * alphaMult });
    gl.moveTo(hx - headR * 0.95, hy - headR * 0.45)
      .lineTo(hx + headR * 0.95, hy - headR * 0.45)
      .stroke({ width: 3.0 * scale, color: 0x38bdf8, alpha: 0.96 * alphaMult, cap: 'round' });

    // Long Flowing Shadow Ribbon Scarf trailing behind!
    const w1 = Math.sin(clock * 11) * 8 * scale;
    const w2 = Math.cos(clock * 9) * 10 * scale;
    gl.moveTo(joints.neck.x, joints.neck.y)
      .quadraticCurveTo(
        joints.neck.x - facing * 28 * scale,
        joints.neck.y - 4 * scale + w1,
        joints.neck.x - facing * 58 * scale,
        joints.neck.y + 8 * scale + w2
      )
      .stroke({ width: 6.2 * scale, color: 0x7c3aed, alpha: 0.78 * alphaMult, cap: 'round' });
    gl.moveTo(joints.neck.x, joints.neck.y)
      .quadraticCurveTo(
        joints.neck.x - facing * 28 * scale,
        joints.neck.y - 4 * scale + w1,
        joints.neck.x - facing * 58 * scale,
        joints.neck.y + 8 * scale + w2
      )
      .stroke({ width: 2.0 * scale, color: 0x38bdf8, alpha: 0.92 * alphaMult, cap: 'round' });

    // Sleek Umbral Tanto in Right Hand + Glowing Shadow Kunai in Left Hand!
    const hr = joints.handR;
    const er = joints.elbowR;
    const angR = Math.atan2(hr.y - er.y, hr.x - er.x);
    gl.moveTo(hr.x, hr.y)
      .lineTo(hr.x + Math.cos(angR) * 34 * scale, hr.y + Math.sin(angR) * 34 * scale)
      .stroke({ width: 4.5 * scale, color: 0x7c3aed, alpha: 0.65 * alphaMult, cap: 'round' });
    gl.moveTo(hr.x, hr.y)
      .lineTo(hr.x + Math.cos(angR) * 34 * scale, hr.y + Math.sin(angR) * 34 * scale)
      .stroke({ width: 2.2 * scale, color: 0xbae6fd, alpha: 0.98 * alphaMult, cap: 'round' });

    const hl = joints.handL;
    gl.moveTo(hl.x, hl.y)
      .lineTo(hl.x + facing * 18 * scale, hl.y - 6 * scale)
      .stroke({ width: 3.0 * scale, color: 0x38bdf8, alpha: 0.95 * alphaMult, cap: 'round' });
  }

  // 4. ZHIMING — Ancient Chinese Sword-Mage Flowing Robe, Hip Wine Gourd & Venom-Wine Jian!
  if (opts.hasDragonWineSword) {
    const hx = joints.head.x;
    const hy = joints.head.y;

    // Classical Chinese Topknot + Crimson-Gold Hair Ribbon
    bd.circle(hx - facing * 2 * scale, hy - headR * 1.1, 5.2 * scale).fill({ color: 0x1c0a06, alpha: 0.98 * alphaMult });
    gl.circle(hx - facing * 2 * scale, hy - headR * 1.1, 5.2 * scale).stroke({ width: 2.0 * scale, color: 0xfacc15, alpha: 0.95 * alphaMult });
    const hWave = Math.sin(clock * 8) * 6 * scale;
    gl.moveTo(hx - facing * 4 * scale, hy - headR * 1.0)
      .quadraticCurveTo(hx - facing * 22 * scale, hy - headR * 0.6 + hWave, hx - facing * 42 * scale, hy + 2 * scale - hWave)
      .stroke({ width: 3.2 * scale, color: 0xf97316, alpha: 0.88 * alphaMult, cap: 'round' });

    // Flowing Ancient Martial Robe (vermilion & gold trim)
    const rWave = Math.sin(clock * 6.5) * 6 * scale;
    const robePts = [
      joints.chest.x - facing * 6 * scale, joints.chest.y,
      joints.chest.x + facing * 8 * scale, joints.chest.y,
      joints.hip.x + facing * 16 * scale, joints.hip.y + 24 * scale,
      joints.hip.x - facing * (22 + rWave * 0.4) * scale, joints.hip.y + 28 * scale,
      joints.hip.x - facing * 15 * scale, joints.hip.y + 6 * scale,
    ];
    bd.poly(robePts).fill({ color: 0x450a0a, alpha: 0.92 * alphaMult });
    gl.poly(robePts).stroke({ width: 2.2 * scale, color: 0xfacc15, alpha: 0.9 * alphaMult, join: 'round' });

    // Iconic Wine Gourd (Bầu Rượu) — hoisted to mouth during Air E drink, else tied at hip!
    const gx = opts.zhimingDrinking ? joints.handR.x : joints.hip.x - facing * 13 * scale;
    const gy = opts.zhimingDrinking ? joints.handR.y - 4 * scale : joints.hip.y + 5 * scale;
    bd.circle(gx, gy + 5 * scale, 6.8 * scale).fill({ color: 0x92400e, alpha: 0.98 * alphaMult });
    bd.circle(gx, gy - 3 * scale, 4.5 * scale).fill({ color: 0x92400e, alpha: 0.98 * alphaMult });
    gl.circle(gx, gy + 5 * scale, 6.8 * scale).stroke({ width: 1.8 * scale, color: 0xfacc15, alpha: 0.95 * alphaMult });
    gl.circle(gx, gy - 8 * scale, 3.0 * scale).fill({ color: 0x10b981, alpha: 0.95 * alphaMult }); // Emerald wine glow!

    // Ornate Diagonal Hip Scabbard (Kiếm vắt chéo bên hông!)
    const scStartX = joints.hip.x + facing * 16 * scale;
    const scStartY = joints.hip.y - 10 * scale;
    const scEndX = joints.hip.x - facing * 42 * scale;
    const scEndY = joints.hip.y + 24 * scale;
    bd.moveTo(scStartX, scStartY).lineTo(scEndX, scEndY)
      .stroke({ width: 5.2 * scale, color: 0x450a0a, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(scStartX, scStartY).lineTo(scEndX, scEndY)
      .stroke({ width: 2.0 * scale, color: 0xfacc15, alpha: 0.88 * alphaMult, cap: 'round' });

    if (opts.zhimingSwordDrawn) {
      // Drawn Ancient Straight Jian Sword in Right Hand coated in Emerald Venom-Wine & Dragon Gold!
      const h = joints.handR;
      const el = joints.elbowR;
      const ang = Math.atan2(h.y - el.y, h.x - el.x);
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const nx = -dy;
      const ny = dx;

      const tipX = h.x + dx * 74 * scale;
      const tipY = h.y + dy * 74 * scale;
      gl.moveTo(h.x + nx * 9 * scale, h.y + ny * 9 * scale)
        .lineTo(h.x - nx * 9 * scale, h.y - ny * 9 * scale)
        .stroke({ width: 3.4 * scale, color: 0xfacc15, alpha: 0.98 * alphaMult, cap: 'round' });
      gl.moveTo(h.x - dx * 12 * scale, h.y - dy * 12 * scale)
        .lineTo(h.x - dx * 24 * scale, h.y - dy * 24 * scale + 8 * scale)
        .stroke({ width: 2.4 * scale, color: 0xf97316, alpha: 0.92 * alphaMult, cap: 'round' });
      gl.moveTo(h.x, h.y).lineTo(tipX, tipY)
        .stroke({ width: (opts.zhimingDrunk ? 8.2 : 6.2) * scale, color: opts.zhimingDrunk ? 0x34d399 : 0x10b981, alpha: 0.56 * alphaMult, cap: 'round' });
      gl.moveTo(h.x, h.y).lineTo(tipX, tipY)
        .stroke({ width: 2.6 * scale, color: 0xfef08a, alpha: 0.98 * alphaMult, cap: 'round' });
    } else {
      // Sword Sheathed Diagonally at Hip: show protruding Golden Jian Crossguard, Hilt & Red Tassel!
      const hiltX = scStartX + facing * 14 * scale;
      const hiltY = scStartY - 8 * scale;
      gl.moveTo(scStartX - facing * 4 * scale, scStartY - 7 * scale)
        .lineTo(scStartX + facing * 4 * scale, scStartY + 7 * scale)
        .stroke({ width: 3.2 * scale, color: 0xfacc15, alpha: 0.98 * alphaMult, cap: 'round' });
      gl.moveTo(scStartX, scStartY).lineTo(hiltX, hiltY)
        .stroke({ width: 3.0 * scale, color: 0xfef08a, alpha: 0.95 * alphaMult, cap: 'round' });
      gl.moveTo(hiltX, hiltY).lineTo(hiltX + facing * 8 * scale, hiltY + 12 * scale)
        .stroke({ width: 2.2 * scale, color: 0xf97316, alpha: 0.92 * alphaMult, cap: 'round' });
    }

    // Drunken Sword Fierce Aura (Say Rượu — emerald-crimson aura wisps!)
    if (opts.zhimingDrunk) {
      const pulse = 0.78 + Math.sin(clock * 14) * 0.2;
      gl.circle(joints.chest.x, joints.chest.y, 34 * scale * pulse).stroke({ width: 2.4 * scale, color: 0x34d399, alpha: 0.72 * alphaMult });
      gl.circle(hx + facing * 4 * scale, hy + 2 * scale, 4.5 * scale).fill({ color: 0xf43f5e, alpha: 0.65 * alphaMult }); // Rosy drunken flush!
    }

    // Hangover Slow Dizzy Ring above head!
    if (opts.zhimingHangover) {
      const oy = hy - headR * 1.95;
      gl.ellipse(hx, oy, 16 * scale, 5 * scale).stroke({ width: 2.0 * scale, color: 0xa855f7, alpha: 0.85 });
      for (let s = 0; s < 3; s++) {
        const a = clock * 6 + (s * Math.PI * 2) / 3;
        gl.circle(hx + Math.cos(a) * 16 * scale, oy + Math.sin(a) * 5 * scale, 3 * scale).fill({ color: 0x34d399, alpha: 0.96 });
      }
    }
  }

  // 5. AETHER Q FLIGHT ALTITUDE GAUGE (compact sleek bar next to Aether while flying with W/S!)
  if (opts.aetherFlightAltitudeFrac !== undefined && opts.aetherFlightAltitudeFrac >= 0) {
    const frac = Math.max(0, Math.min(1, opts.aetherFlightAltitudeFrac));
    const gx = joints.chest.x - facing * 46 * scale;
    const barH = 54 * scale;
    const topY = joints.chest.y - barH * 0.5;
    const botY = topY + barH;
    gl.moveTo(gx, topY).lineTo(gx, botY).stroke({ width: 3 * scale, color: 0x38bdf8, alpha: 0.45, cap: 'round' });
    const markerY = botY - frac * barH;
    gl.circle(gx, markerY, 4.5 * scale).fill({ color: 0xfef08a, alpha: 0.98 });
    // Tiny up/down chevron hints for W/S
    gl.moveTo(gx - 4 * scale, topY - 4 * scale).lineTo(gx, topY - 9 * scale).lineTo(gx + 4 * scale, topY - 4 * scale)
      .moveTo(gx - 4 * scale, botY + 4 * scale).lineTo(gx, botY + 9 * scale).lineTo(gx + 4 * scale, botY + 4 * scale)
      .stroke({ width: 1.8 * scale, color: 0x7dd3fc, alpha: 0.85, cap: 'round', join: 'round' });
  }

  // 6. TFUNEON — Elite SWAT Operator: Ballistic Helmet + Visor, Kevlar Armor Vest, Pauldrons, Utility Belt, Riot Shield, Dual Batons, Rifle & SMG!
  if (opts.hasSwatShield) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const fort = Boolean(opts.tfuneonFortifying);
    const emp = Boolean(opts.tfuneonEmpowered);
    const accentCol = fort || emp ? 0xfacc15 : 0x3b82f6;
    const brightCol = fort || emp ? 0xfef08a : 0x93c5fd;

    // 6a. Tactical Kevlar Armor Vest (Chest to Hip) + Shoulder Pads + Utility Belt + Knee Pads
    const cx = joints.chest.x;
    const cy = joints.chest.y;
    const hipX = joints.hip.x;
    const hipY = joints.hip.y;
    const vestPts = [
      cx - 10 * scale, cy - 3 * scale,
      cx + 10 * scale, cy - 3 * scale,
      hipX + 9 * scale, hipY - 2 * scale,
      hipX - 9 * scale, hipY - 2 * scale,
    ];
    bd.poly(vestPts).fill({ color: 0x0f172a, alpha: 0.98 * alphaMult });
    gl.poly(vestPts).stroke({ width: 2.2 * scale, color: accentCol, alpha: 0.92 * alphaMult, join: 'round' });
    // Kevlar chest armor plate stripe & tactical SWAT chest bar
    gl.moveTo(cx - 7 * scale, cy + 3 * scale)
      .lineTo(cx + 7 * scale, cy + 3 * scale)
      .stroke({ width: 2.8 * scale, color: brightCol, alpha: 0.9 * alphaMult, cap: 'round' });
    gl.moveTo(cx - 5 * scale, cy + 9 * scale)
      .lineTo(cx + 5 * scale, cy + 9 * scale)
      .stroke({ width: 2.0 * scale, color: accentCol, alpha: 0.85 * alphaMult, cap: 'round' });

    // Armored SWAT Shoulder Pauldrons (Left & Right)
    for (const sh of [joints.shoulderL, joints.shoulderR]) {
      bd.roundRect(sh.x - 6.5 * scale, sh.y - 5 * scale, 13 * scale, 9 * scale, 3 * scale)
        .fill({ color: 0x1e293b, alpha: 0.98 * alphaMult });
      gl.roundRect(sh.x - 6.5 * scale, sh.y - 5 * scale, 13 * scale, 9 * scale, 3 * scale)
        .stroke({ width: 1.8 * scale, color: accentCol, alpha: 0.92 * alphaMult });
    }

    // Tactical Utility Belt + Ammo Pouches & Spare Holstered Baton on Hip
    bd.roundRect(hipX - 10.5 * scale, hipY - 4 * scale, 21 * scale, 6 * scale, 2 * scale)
      .fill({ color: 0x1e293b, alpha: 0.98 * alphaMult });
    gl.roundRect(hipX - 10.5 * scale, hipY - 4 * scale, 21 * scale, 6 * scale, 2 * scale)
      .stroke({ width: 1.6 * scale, color: brightCol, alpha: 0.88 * alphaMult });
    // Belt pouches
    gl.rect(hipX - 7 * scale, hipY - 3 * scale, 4 * scale, 4.5 * scale).fill({ color: accentCol, alpha: 0.85 * alphaMult });
    gl.rect(hipX + 3 * scale, hipY - 3 * scale, 4 * scale, 4.5 * scale).fill({ color: accentCol, alpha: 0.85 * alphaMult });

    // Armored Tactical Knee Pads
    for (const kn of [joints.kneeL, joints.kneeR]) {
      bd.circle(kn.x + facing * 2 * scale, kn.y, 4.5 * scale).fill({ color: 0x1e293b, alpha: 0.96 * alphaMult });
      gl.circle(kn.x + facing * 2 * scale, kn.y, 4.5 * scale).stroke({ width: 1.6 * scale, color: accentCol, alpha: 0.88 * alphaMult });
    }

    // 6b. Iconic SWAT Ballistic Helmet (closed polygon — zero stray lines!) + Glowing Tactical Visor + Short Comms Mic
    const helmetPts = [
      hx - facing * headR * 1.18, hy + headR * 0.25,
      hx - facing * headR * 1.12, hy - headR * 0.88,
      hx - facing * headR * 0.35, hy - headR * 1.38,
      hx + facing * headR * 0.72, hy - headR * 1.32,
      hx + facing * headR * 1.24, hy - headR * 0.62,
      hx + facing * headR * 1.22, hy - headR * 0.08,
      hx - facing * headR * 0.35, hy - headR * 0.05,
      hx - facing * headR * 0.55, hy + headR * 0.42,
    ];
    bd.poly(helmetPts).fill({ color: 0x1e293b, alpha: 0.99 * alphaMult });
    gl.poly(helmetPts).stroke({ width: 2.2 * scale, color: accentCol, alpha: 0.96 * alphaMult, join: 'round' });
    // Top NVG / Tactical Rail ridge on helmet
    gl.moveTo(hx - facing * headR * 0.2, hy - headR * 1.36)
      .lineTo(hx + facing * headR * 0.65, hy - headR * 1.32)
      .stroke({ width: 2.8 * scale, color: brightCol, alpha: 0.95 * alphaMult, cap: 'round' });
    // Glowing Tactical Ballistic Visor Goggles!
    const visorX = facing === 1 ? hx + headR * 0.05 : hx - headR * 1.28;
    bd.roundRect(visorX, hy - headR * 0.48, headR * 1.24, headR * 0.56, 2.5 * scale)
      .fill({ color: 0x0c4a6e, alpha: 0.96 * alphaMult });
    gl.roundRect(visorX, hy - headR * 0.48, headR * 1.24, headR * 0.56, 2.5 * scale)
      .stroke({ width: 2.0 * scale, color: emp ? 0xfacc15 : 0x38bdf8, alpha: 0.98 * alphaMult });
    gl.moveTo(visorX + 2 * scale, hy - headR * 0.22)
      .lineTo(visorX + headR * 1.1, hy - headR * 0.22)
      .stroke({ width: 2.2 * scale, color: emp ? 0xfef08a : 0xe0f2fe, alpha: 0.95 * alphaMult, cap: 'round' });
    // Short helmet comms earpiece antenna (only 9px tall)
    gl.moveTo(hx - facing * headR * 0.95, hy - headR * 0.72)
      .lineTo(hx - facing * headR * 1.15, hy - headR * 1.52)
      .stroke({ width: 1.8 * scale, color: brightCol, alpha: 0.9 * alphaMult, cap: 'round' });

    // Empowered Suppression Rage Aura!
    if (emp) {
      const pulse = 0.88 + Math.sin(clock * 16) * 0.12;
      gl.circle(cx, cy, 40 * scale * pulse).stroke({ width: 2.8 * scale, color: 0xfacc15, alpha: 0.82 * alphaMult });
    }

    // 6c. Iconic SWAT Ballistic Riot Shield held on Left Arm (with beveled tactical silhouette & glowing viewport!)
    const shX = joints.handL.x + facing * (fort ? 12 : 8) * scale;
    const shY = joints.handL.y + (fort ? 4 : 0) * scale;
    const shW = (fort ? 17 : 13) * scale;
    const shH = (fort ? 64 : 48) * scale;
    const shPts = [
      shX - shW * 0.42, shY - shH * 0.5,
      shX + shW * 0.42, shY - shH * 0.5,
      shX + shW * 0.52, shY - shH * 0.36,
      shX + shW * 0.52, shY + shH * 0.36,
      shX + shW * 0.38, shY + shH * 0.5,
      shX - shW * 0.38, shY + shH * 0.5,
      shX - shW * 0.52, shY + shH * 0.36,
      shX - shW * 0.52, shY - shH * 0.36,
    ];
    bd.poly(shPts).fill({ color: 0x0f172a, alpha: 0.97 * alphaMult });
    gl.poly(shPts).stroke({
      width: (fort ? 3.2 : 2.4) * scale,
      color: accentCol,
      alpha: 0.96 * alphaMult,
      join: 'round',
    });
    // Ballistic Viewport Slit on upper shield + Tactical SWAT stripe
    gl.roundRect(shX - shW * 0.36, shY - shH * 0.32, shW * 0.72, 7 * scale, 1.5 * scale).fill({
      color: brightCol,
      alpha: 0.95 * alphaMult,
    });
    gl.moveTo(shX - shW * 0.36, shY + shH * 0.14)
      .lineTo(shX + shW * 0.36, shY + shH * 0.14)
      .stroke({ width: 2.2 * scale, color: accentCol, alpha: 0.85 * alphaMult, cap: 'round' });

    // 6d. Right-Hand Tactical Weapon (Steel Baton / Electric Stun Baton / Assault Rifle / SMG!)
    const hr = joints.handR;
    const er = joints.elbowR;
    const wMode = opts.tfuneonWeaponMode ?? (opts.tfuneonStance === 'melee' ? 'steel_baton' : 'rifle');
    // Show spare second baton clipped at hip!
    const spareColor = wMode === 'electric_baton' ? 0x93c5fd : 0x38bdf8;
    bd.moveTo(hipX - facing * 8 * scale, hipY + 2 * scale)
      .lineTo(hipX - facing * 17 * scale, hipY + 18 * scale)
      .stroke({ width: 4.2 * scale, color: 0x1e293b, alpha: 0.95 * alphaMult, cap: 'round' });
    gl.moveTo(hipX - facing * 9 * scale, hipY + 4 * scale)
      .lineTo(hipX - facing * 17 * scale, hipY + 18 * scale)
      .stroke({ width: 1.8 * scale, color: spareColor, alpha: 0.85 * alphaMult, cap: 'round' });

    const aimA =
      opts.tfuneonAimAngle !== undefined && (wMode === 'rifle' || wMode === 'smg')
        ? opts.tfuneonAimAngle
        : Math.atan2(hr.y - er.y, hr.x - er.x);
    const dx = Math.cos(aimA);
    const dy = Math.sin(aimA);
    const nx = -dy;
    const ny = dx;

    if (wMode === 'steel_baton' || wMode === 'electric_baton') {
      const len = (wMode === 'electric_baton' ? 40 : 44) * scale;
      const tipX = hr.x + dx * len;
      const tipY = hr.y + dy * len;
      bd.moveTo(hr.x - dx * 7 * scale, hr.y - dy * 7 * scale)
        .lineTo(tipX, tipY)
        .stroke({ width: 5.8 * scale, color: 0x1e293b, alpha: 0.98 * alphaMult, cap: 'round' });
      // Tonfa side handle
      bd.moveTo(hr.x + dx * 6 * scale, hr.y + dy * 6 * scale)
        .lineTo(hr.x + dx * 6 * scale + nx * 8 * scale, hr.y + dy * 6 * scale + ny * 8 * scale)
        .stroke({ width: 3.4 * scale, color: 0x334155, alpha: 0.96 * alphaMult, cap: 'round' });
      gl.moveTo(hr.x, hr.y).lineTo(tipX, tipY).stroke({
        width: (wMode === 'electric_baton' ? 3.8 : 2.6) * scale,
        color: wMode === 'electric_baton' ? 0x38bdf8 : emp ? 0xfacc15 : 0x93c5fd,
        alpha: 0.96 * alphaMult,
        cap: 'round',
      });
      if (wMode === 'electric_baton') {
        gl.circle(tipX, tipY, (6.5 + Math.sin(clock * 45) * 2) * scale).fill({ color: 0xe0f2fe, alpha: 0.96 });
      }
    } else if (wMode === 'smg') {
      // Compact Submachine Gun with vertical foregrip, magazine & glowing hot barrel!
      const heat = (opts.tfuneonSmgHeat ?? 0) / 100;
      const barrelCol = heat > 0.65 ? 0xef4444 : 0xfacc15;
      const tipX = hr.x + dx * 32 * scale;
      const tipY = hr.y + dy * 32 * scale;
      bd.moveTo(hr.x - dx * 9 * scale, hr.y - dy * 9 * scale)
        .lineTo(tipX, tipY)
        .stroke({ width: 7.0 * scale, color: 0x1e293b, alpha: 0.98 * alphaMult, cap: 'round' });
      // Extended SMG magazine
      bd.moveTo(hr.x + dx * 10 * scale, hr.y + dy * 10 * scale)
        .lineTo(hr.x + dx * 12 * scale - nx * 12 * scale * facing, hr.y + dy * 12 * scale - ny * 12 * scale * facing)
        .stroke({ width: 3.6 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
      gl.moveTo(hr.x + dx * 4 * scale, hr.y + dy * 4 * scale)
        .lineTo(tipX, tipY)
        .stroke({ width: 3.2 * scale, color: barrelCol, alpha: 0.96 * alphaMult, cap: 'round' });
    } else {
      // High-Damage Tactical Assault Rifle (stock, receiver, magazine, optic scope, barrel!)
      const tipX = hr.x + dx * 46 * scale;
      const tipY = hr.y + dy * 46 * scale;
      bd.moveTo(hr.x - dx * 15 * scale, hr.y - dy * 15 * scale)
        .lineTo(tipX, tipY)
        .stroke({ width: 5.8 * scale, color: 0x1e293b, alpha: 0.98 * alphaMult, cap: 'round' });
      // Curved rifle magazine
      bd.moveTo(hr.x + dx * 13 * scale, hr.y + dy * 13 * scale)
        .lineTo(hr.x + dx * 16 * scale - nx * 11 * scale * facing, hr.y + dy * 16 * scale - ny * 11 * scale * facing)
        .stroke({ width: 3.4 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
      gl.moveTo(hr.x + dx * 4 * scale, hr.y + dy * 4 * scale)
        .lineTo(tipX, tipY)
        .stroke({ width: 2.4 * scale, color: 0x60a5fa, alpha: 0.96 * alphaMult, cap: 'round' });
      // Holographic Tactical Sight on top of receiver
      gl.circle(hr.x + dx * 10 * scale + nx * 5 * scale * facing, hr.y + dy * 10 * scale + ny * 5 * scale * facing, 2.8 * scale)
        .fill({ color: 0xfacc15, alpha: 0.96 });
    }
  }

  // 7. VELDRIS — Eclipse Rail-Marksman: Sharp Hooded Ranger Cowl, Asymmetric Half-Cape, Emerald Visor & Twin-Limb Rail-Crossbow!
  if (opts.hasRailbow) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const cx = joints.chest.x;
    const cy = joints.chest.y;
    const hipX = joints.hip.x;
    const hipY = joints.hip.y;
    const emp = Boolean(opts.veldrisEmpowered);
    const coreCol = emp ? 0xa7f3d0 : 0x34d399;
    const glowCol = emp ? 0x2dd4bf : 0x10b981;

    // 7a. Asymmetric Ranger Half-Cape fluttering behind shoulders
    const sway = Math.sin(clock * 8.2) * 5 * scale;
    const capePts = [
      cx - facing * 4 * scale, cy - 5 * scale,
      cx + facing * 6 * scale, cy - 2 * scale,
      hipX + facing * 4 * scale, hipY + 12 * scale,
      hipX - facing * (26 + sway * 0.45) * scale, hipY + 24 * scale,
      hipX - facing * 17 * scale, hipY + 2 * scale,
    ];
    bd.poly(capePts).fill({ color: 0x06201a, alpha: 0.96 * alphaMult });
    gl.poly(capePts).stroke({ width: 2.0 * scale, color: glowCol, alpha: 0.9 * alphaMult, join: 'round' });

    // Slim Tactical Chest Harness & Quiver Capacitor on back
    bd.moveTo(cx - facing * 7 * scale, cy - 3 * scale)
      .lineTo(hipX + facing * 7 * scale, hipY)
      .stroke({ width: 3.4 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(cx - facing * 7 * scale, cy - 3 * scale)
      .lineTo(hipX + facing * 7 * scale, hipY)
      .stroke({ width: 1.5 * scale, color: coreCol, alpha: 0.9 * alphaMult, cap: 'round' });

    // 7b. Sharp Pointed Ranger Hood + Glowing Emerald Sniper Monocle Visor!
    const hoodPts = [
      hx - facing * headR * 1.38, hy + headR * 0.35,
      hx - facing * headR * 1.12, hy - headR * 0.85,
      hx - facing * headR * 0.25, hy - headR * 1.48,
      hx + facing * headR * 0.95, hy - headR * 1.24,
      hx + facing * headR * 1.34, hy - headR * 0.38,
      hx + facing * headR * 0.35, hy - headR * 0.42,
      hx - facing * headR * 0.42, hy + headR * 0.48,
    ];
    bd.poly(hoodPts).fill({ color: 0x042f2e, alpha: 0.99 * alphaMult });
    gl.poly(hoodPts).stroke({ width: 2.1 * scale, color: glowCol, alpha: 0.96 * alphaMult, join: 'round' });
    // Glowing Sniper Optic Visor Slit
    gl.moveTo(hx + facing * headR * 0.18, hy - headR * 0.14)
      .lineTo(hx + facing * headR * 1.18, hy - headR * 0.18)
      .stroke({ width: (emp ? 3.4 : 2.6) * scale, color: emp ? 0xf0fdfa : 0x34d399, alpha: 0.98 * alphaMult, cap: 'round' });

    // 7c. Signature Eclipse Twin-Limb Magnetic Rail-Crossbow!
    const hr = joints.handR;
    const er = joints.elbowR;
    const aimA =
      opts.veldrisAimAngle !== undefined
        ? opts.veldrisAimAngle
        : Math.atan2(hr.y - er.y, hr.x - er.x);
    const dx = Math.cos(aimA);
    const dy = Math.sin(aimA);
    const nx = -dy;
    const ny = dx;

    const stockX = hr.x - dx * 15 * scale;
    const stockY = hr.y - dy * 15 * scale;
    const muzzleX = hr.x + dx * 48 * scale;
    const muzzleY = hr.y + dy * 48 * scale;
    const limbBaseX = hr.x + dx * 28 * scale;
    const limbBaseY = hr.y + dy * 28 * scale;

    // Main Obsidian Rail Chassis
    bd.moveTo(stockX, stockY)
      .lineTo(muzzleX, muzzleY)
      .stroke({ width: 5.4 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult, cap: 'round' });
    // Twin Split Magnetic Acceleration Rails
    gl.moveTo(hr.x + dx * 6 * scale + nx * 2.8 * scale, hr.y + dy * 6 * scale + ny * 2.8 * scale)
      .lineTo(muzzleX + nx * 2.4 * scale, muzzleY + ny * 2.4 * scale)
      .moveTo(hr.x + dx * 6 * scale - nx * 2.8 * scale, hr.y + dy * 6 * scale - ny * 2.8 * scale)
      .lineTo(muzzleX - nx * 2.4 * scale, muzzleY - ny * 2.4 * scale)
      .stroke({ width: 1.9 * scale, color: glowCol, alpha: 0.95 * alphaMult, cap: 'round' });

    // Swept Twin Crossbow Prod Limbs (upper + lower bow wings!)
    const upperTipX = limbBaseX - dx * 10 * scale + nx * 20 * scale;
    const upperTipY = limbBaseY - dy * 10 * scale + ny * 20 * scale;
    const lowerTipX = limbBaseX - dx * 10 * scale - nx * 20 * scale;
    const lowerTipY = limbBaseY - dy * 10 * scale - ny * 20 * scale;

    bd.moveTo(limbBaseX, limbBaseY).lineTo(upperTipX, upperTipY)
      .moveTo(limbBaseX, limbBaseY).lineTo(lowerTipX, lowerTipY)
      .stroke({ width: 3.6 * scale, color: 0x064e3b, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(limbBaseX, limbBaseY).lineTo(upperTipX, upperTipY)
      .moveTo(limbBaseX, limbBaseY).lineTo(lowerTipX, lowerTipY)
      .stroke({ width: 1.8 * scale, color: coreCol, alpha: 0.95 * alphaMult, cap: 'round' });

    // Energy Bowstring drawn taut to the rail core!
    const stringPullX = hr.x + dx * (emp ? 2 : 10) * scale;
    const stringPullY = hr.y + dy * (emp ? 2 : 10) * scale;
    gl.moveTo(upperTipX, upperTipY)
      .lineTo(stringPullX, stringPullY)
      .lineTo(lowerTipX, lowerTipY)
      .stroke({ width: (emp ? 2.2 : 1.4) * scale, color: emp ? 0xf0fdfa : 0x6ee7b7, alpha: 0.92 * alphaMult });

    // Charged Emerald Rail-Bolt loaded on the track (blazing bright on 3rd Empowered Piercing Shot!)
    const boltTailX = stringPullX;
    const boltTailY = stringPullY;
    const boltTipX = muzzleX + dx * (emp ? 12 : 6) * scale;
    const boltTipY = muzzleY + dy * (emp ? 12 : 6) * scale;
    gl.moveTo(boltTailX, boltTailY)
      .lineTo(boltTipX, boltTipY)
      .stroke({ width: (emp ? 4.4 : 2.2) * scale, color: emp ? 0x2dd4bf : 0x34d399, alpha: (emp ? 0.95 : 0.78) * alphaMult, cap: 'round' });
    if (emp) {
      const pulse = 5.2 + Math.sin(clock * 28) * 1.8;
      gl.circle(boltTipX, boltTipY, pulse * scale).fill({ color: 0x2dd4bf, alpha: 0.45 * alphaMult });
      gl.circle(boltTipX, boltTipY, 2.8 * scale).fill({ color: 0xffffff, alpha: 0.98 * alphaMult });
    }
  }

  // 8. KOHANO — Casual Deep-Blue & Black outfit, White Face Mask, Round Glasses, Over-Ear Headphones & Iron Baseball Bat!
  if (opts.hasKohanoGear) {
    const hx = joints.head.x;
    const hy = joints.head.y;

    // Casual deep-blue hoodie/jacket torso overlay
    bd.moveTo(joints.chest.x, joints.chest.y - 4 * scale)
      .lineTo(joints.hip.x, joints.hip.y + 4 * scale)
      .stroke({ width: 11.5 * scale, color: 0x1e3a8a, alpha: 0.94 * alphaMult, cap: 'round' });
    gl.moveTo(joints.chest.x + facing * 3 * scale, joints.chest.y - 2 * scale)
      .lineTo(joints.hip.x + facing * 3 * scale, joints.hip.y + 3 * scale)
      .stroke({ width: 2.0 * scale, color: 0x3b82f6, alpha: 0.85 * alphaMult });

    // White cloth face mask covering lower face
    bd.roundRect(hx - 4.5 * scale + facing * 3.5 * scale, hy + 1 * scale, 9.5 * scale, 7 * scale, 2.5 * scale)
      .fill({ color: 0xf8fafc, alpha: 0.98 * alphaMult });
    bd.roundRect(hx - 4.5 * scale + facing * 3.5 * scale, hy + 1 * scale, 9.5 * scale, 7 * scale, 2.5 * scale)
      .stroke({ width: 1.0 * scale, color: 0x94a3b8, alpha: 0.8 * alphaMult });

    // Round glasses frames
    const gx = hx + facing * 4.5 * scale;
    const gy = hy - 2.2 * scale;
    gl.circle(gx, gy, 3.6 * scale).stroke({ width: 1.4 * scale, color: 0xe2e8f0, alpha: 0.96 * alphaMult });
    gl.circle(gx + facing * 5.2 * scale, gy, 3.2 * scale).stroke({ width: 1.3 * scale, color: 0xe2e8f0, alpha: 0.88 * alphaMult });
    gl.moveTo(gx + facing * 3 * scale, gy).lineTo(gx + facing * 2.5 * scale, gy)
      .stroke({ width: 1.2 * scale, color: 0xe2e8f0, alpha: 0.9 * alphaMult });

    // Over-ear headphones (band + glowing deep-blue earcups)
    gl.arc(hx, hy - 1.5 * scale, 12.6 * scale, Math.PI * 1.08, Math.PI * 1.92)
      .stroke({ width: 3.4 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult });
    gl.arc(hx, hy - 1.5 * scale, 12.6 * scale, Math.PI * 1.15, Math.PI * 1.85)
      .stroke({ width: 1.5 * scale, color: 0x3b82f6, alpha: 0.92 * alphaMult });
    bd.roundRect(hx - 4.5 * scale - facing * 5 * scale, hy - 4.5 * scale, 8 * scale, 10.5 * scale, 3 * scale)
      .fill({ color: 0x090d16, alpha: 0.98 * alphaMult });
    gl.circle(hx - 0.5 * scale - facing * 5 * scale, hy + 0.8 * scale, 2.8 * scale)
      .stroke({ width: 1.6 * scale, color: 0x60a5fa, alpha: 0.95 * alphaMult });

    // Heavy Iron Baseball Bat held in Right Hand
    const h = joints.handR;
    const el = joints.elbowR;
    const ang = Math.atan2(h.y - el.y, h.x - el.x);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const handleX = h.x - dx * 8 * scale;
    const handleY = h.y - dy * 8 * scale;
    const midX = h.x + dx * 28 * scale;
    const midY = h.y + dy * 28 * scale;
    const tipX = h.x + dx * 58 * scale;
    const tipY = h.y + dy * 58 * scale;
    // Wrapped black/blue grip handle
    bd.moveTo(handleX, handleY).lineTo(midX, midY)
      .stroke({ width: 4.2 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(handleX, handleY).lineTo(midX, midY)
      .stroke({ width: 1.8 * scale, color: 0x1d4ed8, alpha: 0.9 * alphaMult, cap: 'round' });
    // Tapered metallic iron barrel
    bd.moveTo(midX, midY).lineTo(tipX, tipY)
      .stroke({ width: 9.2 * scale, color: 0x475569, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(midX, midY).lineTo(tipX, tipY)
      .stroke({ width: 4.2 * scale, color: 0xe2e8f0, alpha: 0.85 * alphaMult, cap: 'round' });
    gl.circle(tipX, tipY, 3.8 * scale).fill({ color: 0x94a3b8, alpha: 0.96 * alphaMult });
  }

  // 9. ENADER — Cyan Special-Ops Tactical Shirt, Backpack + Shades + Pistol  <-->  No Backpack + Single-Eye Scouter + Global Rail Sniper!
  if (opts.hasEnaderGear) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const sniper = Boolean(opts.enaderSniperMode);

    // Special-ops cyan tactical vest
    bd.moveTo(joints.chest.x, joints.chest.y - 3 * scale)
      .lineTo(joints.hip.x, joints.hip.y + 3 * scale)
      .stroke({ width: 11.5 * scale, color: 0x0891b2, alpha: 0.95 * alphaMult, cap: 'round' });
    gl.moveTo(joints.chest.x - facing * 4 * scale, joints.chest.y + 2 * scale)
      .lineTo(joints.chest.x + facing * 6 * scale, joints.chest.y + 2 * scale)
      .stroke({ width: 2.2 * scale, color: 0xa5f3fc, alpha: 0.9 * alphaMult });

    if (!sniper) {
      // Tactical backpack on back (removed during Q Sniper mode!)
      const packX = joints.chest.x - facing * 13 * scale;
      const packY = joints.chest.y - 3 * scale;
      bd.roundRect(packX - 7 * scale, packY, 14 * scale, 22 * scale, 4 * scale)
        .fill({ color: 0x0f172a, alpha: 0.98 * alphaMult });
      gl.roundRect(packX - 7 * scale, packY, 14 * scale, 22 * scale, 4 * scale)
        .stroke({ width: 1.6 * scale, color: 0x22d3ee, alpha: 0.9 * alphaMult });

      // Black tactical sunglasses
      bd.roundRect(hx - 2 * scale + facing * 3 * scale, hy - 4.5 * scale, 11 * scale, 5 * scale, 1.5 * scale)
        .fill({ color: 0x020617, alpha: 0.98 * alphaMult });
      gl.moveTo(hx - 1 * scale + facing * 3 * scale, hy - 2 * scale)
        .lineTo(hx + 8 * scale + facing * 3 * scale, hy - 2 * scale)
        .stroke({ width: 1.2 * scale, color: 0x67e8f9, alpha: 0.85 * alphaMult });
    } else {
      // Single-eye glowing cyan Scouter lens (replaces sunglasses in Q Sniper mode!)
      const sx = hx + facing * 7.5 * scale;
      const sy = hy - 2.2 * scale;
      gl.moveTo(hx - facing * 8 * scale, sy).lineTo(sx, sy)
        .stroke({ width: 2.0 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult });
      gl.roundRect(sx - 5 * scale, sy - 4.2 * scale, 10 * scale, 8.4 * scale, 2 * scale)
        .fill({ color: 0x06b6d4, alpha: 0.55 * alphaMult });
      gl.roundRect(sx - 5 * scale, sy - 4.2 * scale, 10 * scale, 8.4 * scale, 2 * scale)
        .stroke({ width: 1.8 * scale, color: 0xa5f3fc, alpha: 0.98 * alphaMult });
      gl.circle(sx, sy, 2.2 * scale).fill({ color: 0xef4444, alpha: 0.95 * alphaMult });
    }

    // Weapon: Pistol (normal) or Long Cyan Rail Sniper (Q active)
    const hr = joints.handR;
    const er = joints.elbowR;
    const aimA =
      typeof opts.enaderAimAngle === 'number' && Number.isFinite(opts.enaderAimAngle)
        ? opts.enaderAimAngle
        : Math.atan2(hr.y - er.y, hr.x - er.x);
    const dx = Math.cos(aimA);
    const dy = Math.sin(aimA);

    if (!sniper) {
      // Sleek 8-round cyan tactical pistol
      const mx = hr.x + dx * 24 * scale;
      const my = hr.y + dy * 24 * scale;
      bd.moveTo(hr.x - dx * 4 * scale, hr.y - dy * 4 * scale)
        .lineTo(mx, my)
        .stroke({ width: 5.0 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
      gl.moveTo(hr.x + dx * 3 * scale, hr.y + dy * 3 * scale)
        .lineTo(mx, my)
        .stroke({ width: 2.0 * scale, color: 0x22d3ee, alpha: 0.95 * alphaMult, cap: 'round' });
    } else {
      // Long Scouter Rail-Sniper Rifle + red laser emitter
      const stockX = hr.x - dx * 22 * scale;
      const stockY = hr.y - dy * 22 * scale;
      const muzX = hr.x + dx * 72 * scale;
      const muzY = hr.y + dy * 72 * scale;
      bd.moveTo(stockX, stockY).lineTo(muzX, muzY)
        .stroke({ width: 5.8 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult, cap: 'round' });
      gl.moveTo(hr.x, hr.y).lineTo(muzX, muzY)
        .stroke({ width: 2.4 * scale, color: 0x22d3ee, alpha: 0.96 * alphaMult, cap: 'round' });
      gl.circle(muzX, muzY, 3.8 * scale).fill({ color: 0xef4444, alpha: 0.95 * alphaMult });
      // Mounted optic scope
      gl.rect(hr.x + dx * 12 * scale - 4 * scale, hr.y + dy * 12 * scale - 8 * scale, 16 * scale, 5 * scale)
        .fill({ color: 0x0891b2, alpha: 0.95 * alphaMult });
    }
  }
}
