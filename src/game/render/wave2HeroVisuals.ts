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
  // Kohano (Deep-Blue & Black Fighter/Summoner — white mask, round glasses, headphones, iron bat)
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

  // 8. KOHANO — White Baseball Player Uniform with Deep-Blue Raglan Sleeves, White Face Mask, Round Glasses, Over-Ear Headphones & Iron Baseball Bat
  if (opts.hasKohanoGear) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const cx = joints.chest.x;
    const cy = joints.chest.y;
    const hipX = joints.hip.x;
    const hipY = joints.hip.y;

    // Baseball uniform torso axis for clean garment polygons
    const tdx = joints.neck.x - hipX;
    const tdy = joints.neck.y - hipY;
    const tlen = Math.hypot(tdx, tdy) || 1;
    const tux = tdx / tlen;
    const tuy = tdy / tlen;
    const tnx = -tuy;
    const tny = tux;

    // Back pants & leg stripes (white baseball pants + deep-blue outer seam + navy cleats)
    for (const [hipP, kneeP, footP, back] of [
      [hipX, joints.kneeL, joints.footL, true],
      [hipX, joints.kneeR, joints.footR, false],
    ] as const) {
      const pantCol = back ? 0xcbd5e1 : 0xf1f5f9;
      const stripeCol = back ? 0x1e3a8a : 0x2563eb;
      const sockCol = back ? 0x172554 : 0x1e3a8a;
      // Thigh + shin white baseball pants
      bd.moveTo(hipP, hipY).lineTo(kneeP.x, kneeP.y)
        .stroke({ width: 9.8 * scale, color: pantCol, alpha: 0.98 * alphaMult, cap: 'round', join: 'round' });
      bd.moveTo(kneeP.x, kneeP.y).lineTo(footP.x, footP.y - 3 * scale)
        .stroke({ width: 8.6 * scale, color: pantCol, alpha: 0.98 * alphaMult, cap: 'round', join: 'round' });
      // Deep-blue knee stirrup / high baseball sock
      bd.moveTo(
        kneeP.x + (footP.x - kneeP.x) * 0.45,
        kneeP.y + (footP.y - kneeP.y) * 0.45
      ).lineTo(footP.x, footP.y - 1 * scale)
        .stroke({ width: 7.4 * scale, color: sockCol, alpha: 0.98 * alphaMult, cap: 'round' });
      // Crisp blue side stripe down the pants
      gl.moveTo(hipP - facing * 2.5 * scale, hipY + 2 * scale)
        .lineTo(kneeP.x - facing * 2.2 * scale, kneeP.y)
        .lineTo(footP.x - facing * 1.8 * scale, footP.y - 6 * scale)
        .stroke({ width: 1.9 * scale, color: stripeCol, alpha: 0.9 * alphaMult, join: 'round' });
      // Athletic baseball cleat with bright white toe-cap
      bd.ellipse(footP.x + facing * 3.2 * scale, footP.y + 0.5 * scale, 7.6 * scale, 3.6 * scale)
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.ellipse(footP.x + facing * 5.2 * scale, footP.y + 0.3 * scale, 3.6 * scale, 2.0 * scale)
        .fill({ color: back ? 0x60a5fa : 0xe2e8f0, alpha: 0.9 * alphaMult });
    }

    // Raglan deep-blue sleeves + white batting forearm cuffs
    for (const [shP, elP, haP, back] of [
      [joints.shoulderL, joints.elbowL, joints.handL, true],
      [joints.shoulderR, joints.elbowR, joints.handR, false],
    ] as const) {
      const sleeveCol = back ? 0x172554 : 0x1e3a8a;
      const trimCol = back ? 0x3b82f6 : 0x60a5fa;
      bd.moveTo(shP.x, shP.y).lineTo(elP.x, elP.y)
        .stroke({ width: 8.8 * scale, color: sleeveCol, alpha: 0.99 * alphaMult, cap: 'round' });
      gl.moveTo(shP.x, shP.y).lineTo(elP.x, elP.y)
        .stroke({ width: 2.0 * scale, color: trimCol, alpha: 0.65 * alphaMult, cap: 'round' });
      // Forearm athletic undershirt + wrist batting tape
      bd.moveTo(elP.x, elP.y).lineTo(haP.x, haP.y)
        .stroke({ width: 6.4 * scale, color: back ? 0x0f172a : 0x1e293b, alpha: 0.98 * alphaMult, cap: 'round' });
      const wx = elP.x + (haP.x - elP.x) * 0.78;
      const wy = elP.y + (haP.y - elP.y) * 0.78;
      bd.circle(wx, wy, 3.8 * scale).fill({ color: 0xf8fafc, alpha: 0.96 * alphaMult });
      // Batting glove
      bd.circle(haP.x, haP.y, 4.2 * scale).fill({ color: 0x1d4ed8, alpha: 0.98 * alphaMult });
      gl.circle(haP.x, haP.y, 4.2 * scale).stroke({ width: 1.0 * scale, color: 0x93c5fd, alpha: 0.85 * alphaMult });
    }

    // White Button-Up Baseball Jersey Torso (layered shading + navy pinstripes + front placket!)
    const topL = { x: joints.neck.x - tnx * 10.6 * scale - tux * 2 * scale, y: joints.neck.y - tny * 10.6 * scale - tuy * 2 * scale };
    const topR = { x: joints.neck.x + tnx * 10.6 * scale - tux * 2 * scale, y: joints.neck.y + tny * 10.6 * scale - tuy * 2 * scale };
    const botR = { x: hipX + tnx * 8.4 * scale + tux * 1.5 * scale, y: hipY + tny * 8.4 * scale + tuy * 1.5 * scale };
    const botL = { x: hipX - tnx * 8.4 * scale + tux * 1.5 * scale, y: hipY - tny * 8.4 * scale + tuy * 1.5 * scale };
    const jerseyPts = [topL.x, topL.y, topR.x, topR.y, botR.x, botR.y, botL.x, botL.y];
    bd.poly(jerseyPts).fill({ color: 0xf8fafc, alpha: 0.99 * alphaMult });
    // Soft cool-blue shaded back panel for depth
    bd.poly([
      topL.x, topL.y,
      (topL.x + topR.x) * 0.5, (topL.y + topR.y) * 0.5,
      (botL.x + botR.x) * 0.5, (botL.y + botR.y) * 0.5,
      botL.x, botL.y,
    ]).fill({ color: 0xdbeafe, alpha: 0.52 * alphaMult });
    // Navy outer edge + vertical baseball pinstripes
    bd.poly(jerseyPts).stroke({ width: 1.5 * scale, color: 0x1e3a8a, alpha: 0.95 * alphaMult, join: 'round' });
    for (const s of [-0.55, -0.2, 0.2, 0.55]) {
      const px1 = joints.neck.x + tnx * (s * 10.6 * scale) - tux * 2 * scale;
      const py1 = joints.neck.y + tny * (s * 10.6 * scale) - tuy * 2 * scale;
      const px2 = hipX + tnx * (s * 8.4 * scale) + tux * 1.5 * scale;
      const py2 = hipY + tny * (s * 8.4 * scale) + tuy * 1.5 * scale;
      bd.moveTo(px1, py1).lineTo(px2, py2)
        .stroke({ width: 0.95 * scale, color: 0x1e40af, alpha: 0.55 * alphaMult });
    }
    // Button placket & cobalt collar piping + small blue "K" chest emblem
    bd.moveTo(joints.neck.x + facing * 1.5 * scale, joints.neck.y - 1 * scale)
      .lineTo(hipX + facing * 1.5 * scale, hipY)
      .stroke({ width: 2.2 * scale, color: 0x1d4ed8, alpha: 0.92 * alphaMult });
    for (let bi = 0; bi < 3; bi++) {
      const u = 0.28 + bi * 0.24;
      const bx = joints.neck.x + (hipX - joints.neck.x) * u + facing * 1.5 * scale;
      const by = joints.neck.y + (hipY - joints.neck.y) * u;
      bd.circle(bx, by, 1.0 * scale).fill({ color: 0xf8fafc, alpha: 0.98 * alphaMult });
    }
    // Chest blue team crest highlight
    gl.circle(cx + facing * 5.0 * scale, cy - 2.5 * scale, 2.5 * scale)
      .fill({ color: 0x2563eb, alpha: 0.92 * alphaMult });
    // Navy waist belt + silver buckle
    bd.moveTo(botL.x - tnx * 0.8 * scale, botL.y - tny * 0.8 * scale)
      .lineTo(botR.x + tnx * 0.8 * scale, botR.y + tny * 0.8 * scale)
      .stroke({ width: 4.0 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.rect(hipX + facing * 1.5 * scale - 2.6 * scale, hipY - 1.8 * scale, 5.2 * scale, 3.6 * scale)
      .fill({ color: 0x93c5fd, alpha: 0.96 * alphaMult });

    // Dark-navy styled hair cap inside head top (breaks pure black head interior!)
    {
      const a0 = Math.PI * 0.96;
      const a1 = Math.PI * 2.04;
      const rHair = 10.6 * scale;
      bd.moveTo(hx + Math.cos(a0) * rHair, hy - 1.2 * scale + Math.sin(a0) * rHair)
        .arc(hx, hy - 1.2 * scale, rHair, a0, a1)
        .fill({ color: 0x1e3a8a, alpha: 0.98 * alphaMult });
      const h0 = Math.PI * 1.15;
      const h1 = Math.PI * 1.78;
      const rHi = 8.6 * scale;
      const hiCx = hx + facing * 1.5 * scale;
      gl.moveTo(hiCx + Math.cos(h0) * rHi, hy - 2.0 * scale + Math.sin(h0) * rHi)
        .arc(hiCx, hy - 2.0 * scale, rHi, h0, h1)
        .stroke({ width: 2.0 * scale, color: 0x60a5fa, alpha: 0.72 * alphaMult, cap: 'round' });
    }

    // White pleated cloth face mask covering lower face
    const mx = hx - 4.5 * scale + facing * 3.8 * scale;
    const my = hy + 0.6 * scale;
    bd.roundRect(mx, my, 10.2 * scale, 7.6 * scale, 2.6 * scale)
      .fill({ color: 0xf8fafc, alpha: 0.99 * alphaMult });
    bd.roundRect(mx, my, 10.2 * scale, 7.6 * scale, 2.6 * scale)
      .stroke({ width: 1.0 * scale, color: 0x94a3b8, alpha: 0.85 * alphaMult });
    // Mask pleats + ear strap
    bd.moveTo(mx + 1.2 * scale, my + 2.6 * scale).lineTo(mx + 9.0 * scale, my + 2.6 * scale)
      .moveTo(mx + 1.2 * scale, my + 5.0 * scale).lineTo(mx + 9.0 * scale, my + 5.0 * scale)
      .stroke({ width: 0.8 * scale, color: 0xcbd5e1, alpha: 0.9 * alphaMult });

    // Round glasses with translucent sky-tinted lenses + silver frames
    const gx = hx + facing * 4.2 * scale;
    const gy = hy - 2.4 * scale;
    gl.circle(gx, gy, 3.6 * scale).fill({ color: 0x38bdf8, alpha: 0.24 * alphaMult });
    gl.circle(gx + facing * 5.2 * scale, gy, 3.1 * scale).fill({ color: 0x38bdf8, alpha: 0.22 * alphaMult });
    gl.circle(gx, gy, 3.6 * scale).stroke({ width: 1.35 * scale, color: 0xe2e8f0, alpha: 0.96 * alphaMult });
    gl.circle(gx + facing * 5.2 * scale, gy, 3.1 * scale).stroke({ width: 1.25 * scale, color: 0xe2e8f0, alpha: 0.9 * alphaMult });
    gl.moveTo(gx + facing * 3.1 * scale, gy).lineTo(gx + facing * 2.2 * scale, gy)
      .stroke({ width: 1.2 * scale, color: 0xe2e8f0, alpha: 0.9 * alphaMult });

    // Sculpted Over-Ear Headphones with pulsing Cobalt LED Ring
    const hpPulse = 0.78 + Math.sin(clock * 6) * 0.22;
    {
      const b0 = Math.PI * 1.06;
      const b1 = Math.PI * 1.94;
      const rBand = 12.8 * scale;
      bd.moveTo(hx + Math.cos(b0) * rBand, hy - 1.5 * scale + Math.sin(b0) * rBand)
        .arc(hx, hy - 1.5 * scale, rBand, b0, b1)
        .stroke({ width: 4.0 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult, cap: 'round' });
      const g0 = Math.PI * 1.16;
      const g1 = Math.PI * 1.84;
      gl.moveTo(hx + Math.cos(g0) * rBand, hy - 1.5 * scale + Math.sin(g0) * rBand)
        .arc(hx, hy - 1.5 * scale, rBand, g0, g1)
        .stroke({ width: 1.6 * scale, color: 0x60a5fa, alpha: 0.92 * hpPulse * alphaMult, cap: 'round' });
    }
    bd.roundRect(hx - 4.8 * scale - facing * 5.2 * scale, hy - 5.0 * scale, 8.8 * scale, 11.4 * scale, 3.2 * scale)
      .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
    bd.roundRect(hx - 4.8 * scale - facing * 5.2 * scale, hy - 5.0 * scale, 8.8 * scale, 11.4 * scale, 3.2 * scale)
      .stroke({ width: 1.2 * scale, color: 0x3b82f6, alpha: 0.85 * alphaMult });
    gl.circle(hx - 0.4 * scale - facing * 5.2 * scale, hy + 0.7 * scale, 2.9 * scale)
      .stroke({ width: 1.8 * scale, color: 0x60a5fa, alpha: 0.96 * hpPulse * alphaMult });
    gl.circle(hx - 0.4 * scale - facing * 5.2 * scale, hy + 0.7 * scale, 1.3 * scale)
      .fill({ color: 0xe0f2fe, alpha: 0.9 * hpPulse * alphaMult });

    // Heavy Brushed-Iron Baseball Bat in Right Hand (knob, diamond grip tape, tapered neck, steel barrel + kinetic blue sheen!)
    const h = joints.handR;
    const el = joints.elbowR;
    const ang = Math.atan2(h.y - el.y, h.x - el.x);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const nx = -dy;
    const ny = dx;
    const knobX = h.x - dx * 9.5 * scale;
    const knobY = h.y - dy * 9.5 * scale;
    const gripEndX = h.x + dx * 18 * scale;
    const gripEndY = h.y + dy * 18 * scale;
    const midX = h.x + dx * 30 * scale;
    const midY = h.y + dy * 30 * scale;
    const tipX = h.x + dx * 60 * scale;
    const tipY = h.y + dy * 60 * scale;
    // Bat knob
    bd.circle(knobX, knobY, 3.4 * scale).fill({ color: 0x1e3a8a, alpha: 0.98 * alphaMult });
    // Wrapped grip handle with cobalt spiral stripes
    bd.moveTo(knobX, knobY).lineTo(gripEndX, gripEndY)
      .stroke({ width: 4.5 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult, cap: 'round' });
    gl.moveTo(knobX + dx * 3 * scale, knobY + dy * 3 * scale).lineTo(gripEndX, gripEndY)
      .stroke({ width: 1.6 * scale, color: 0x3b82f6, alpha: 0.9 * alphaMult, cap: 'round' });
    // Tapered brushed-steel barrel polygon
    const batPts = [
      gripEndX + nx * 2.4 * scale, gripEndY + ny * 2.4 * scale,
      midX + nx * 4.5 * scale, midY + ny * 4.5 * scale,
      tipX + nx * 5.2 * scale, tipY + ny * 5.2 * scale,
      tipX - nx * 5.2 * scale, tipY - ny * 5.2 * scale,
      midX - nx * 4.5 * scale, midY - ny * 4.5 * scale,
      gripEndX - nx * 2.4 * scale, gripEndY - ny * 2.4 * scale,
    ];
    bd.poly(batPts).fill({ color: 0x475569, alpha: 0.99 * alphaMult });
    bd.poly(batPts).stroke({ width: 1.2 * scale, color: 0x0f172a, alpha: 0.92 * alphaMult, join: 'round' });
    // Bright specular ridge + kinetic blue empowered edge
    gl.moveTo(midX + nx * 1.6 * scale, midY + ny * 1.6 * scale)
      .lineTo(tipX + nx * 1.6 * scale, tipY + ny * 1.6 * scale)
      .stroke({ width: 3.0 * scale, color: 0xf8fafc, alpha: 0.88 * alphaMult, cap: 'round' });
    gl.moveTo(gripEndX - nx * 1.8 * scale, gripEndY - ny * 1.8 * scale)
      .lineTo(tipX - nx * 3.0 * scale, tipY - ny * 3.0 * scale)
      .stroke({ width: 2.2 * scale, color: 0x60a5fa, alpha: 0.88 * alphaMult, cap: 'round' });
    // End-cap disc
    bd.circle(tipX, tipY, 4.8 * scale).fill({ color: 0x94a3b8, alpha: 0.98 * alphaMult });
    gl.circle(tipX, tipY, 4.8 * scale).stroke({ width: 1.0 * scale, color: 0xe2e8f0, alpha: 0.85 * alphaMult });
  }

  // 9. ENADER — Rich Layered Cyan Special-Ops Tactical Suit, Backpack + Shades + Proper Pistol  <-->  No Backpack + Scouter + Rail Sniper!
  if (opts.hasEnaderGear) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const cx = joints.chest.x;
    const cy = joints.chest.y;
    const hipX = joints.hip.x;
    const hipY = joints.hip.y;
    const sniper = Boolean(opts.enaderSniperMode);

    const tdx = joints.neck.x - hipX;
    const tdy = joints.neck.y - hipY;
    const tlen = Math.hypot(tdx, tdy) || 1;
    const tux = tdx / tlen;
    const tuy = tdy / tlen;
    const tnx = -tuy;
    const tny = tux;

    // Combat Pants + Cyan Knee Guards + Armored Tactical Boots (breaks pure black legs!)
    for (const [kneeP, footP, back] of [
      [joints.kneeL, joints.footL, true],
      [joints.kneeR, joints.footR, false],
    ] as const) {
      const pantCol = back ? 0x0f2936 : 0x164e63;
      const strapCol = back ? 0x0891b2 : 0x22d3ee;
      bd.moveTo(hipX, hipY).lineTo(kneeP.x, kneeP.y)
        .stroke({ width: 9.6 * scale, color: pantCol, alpha: 0.98 * alphaMult, cap: 'round', join: 'round' });
      bd.moveTo(kneeP.x, kneeP.y).lineTo(footP.x, footP.y - 3 * scale)
        .stroke({ width: 8.4 * scale, color: pantCol, alpha: 0.98 * alphaMult, cap: 'round', join: 'round' });
      // Armored cyan-trimmed knee pad
      bd.circle(kneeP.x + facing * 1.5 * scale, kneeP.y, 4.4 * scale)
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.circle(kneeP.x + facing * 1.5 * scale, kneeP.y, 4.4 * scale)
        .stroke({ width: 1.3 * scale, color: strapCol, alpha: 0.9 * alphaMult });
      // Thigh holster strap
      gl.moveTo(hipX + (kneeP.x - hipX) * 0.45 - 3.5 * scale, hipY + (kneeP.y - hipY) * 0.45)
        .lineTo(hipX + (kneeP.x - hipX) * 0.45 + 3.5 * scale, hipY + (kneeP.y - hipY) * 0.45)
        .stroke({ width: 1.8 * scale, color: strapCol, alpha: 0.78 * alphaMult });
      // Combat boot
      bd.ellipse(footP.x + facing * 3.0 * scale, footP.y + 0.5 * scale, 7.6 * scale, 3.8 * scale)
        .fill({ color: 0x0b1520, alpha: 0.99 * alphaMult });
      gl.moveTo(footP.x - 2 * scale, footP.y - 1 * scale).lineTo(footP.x + facing * 6 * scale, footP.y - 1 * scale)
        .stroke({ width: 1.4 * scale, color: 0x22d3ee, alpha: 0.8 * alphaMult });
    }

    // Tactical Backpack (behind torso — shed during Q Scouter Sniper mode!)
    if (!sniper) {
      const packX = cx - facing * 14 * scale;
      const packY = cy - 4 * scale;
      bd.roundRect(packX - 7.8 * scale, packY, 15.6 * scale, 24 * scale, 4.2 * scale)
        .fill({ color: 0x0e2a38, alpha: 0.99 * alphaMult });
      bd.roundRect(packX - 7.8 * scale, packY, 15.6 * scale, 24 * scale, 4.2 * scale)
        .stroke({ width: 1.5 * scale, color: 0x22d3ee, alpha: 0.92 * alphaMult });
      // Twin glowing cyan power cells + comm antenna
      gl.roundRect(packX - 4.2 * scale, packY + 4 * scale, 3.4 * scale, 12 * scale, 1.4 * scale)
        .fill({ color: 0x22d3ee, alpha: 0.88 * alphaMult });
      gl.roundRect(packX + 0.8 * scale, packY + 4 * scale, 3.4 * scale, 12 * scale, 1.4 * scale)
        .fill({ color: 0x67e8f9, alpha: 0.78 * alphaMult });
      bd.moveTo(packX - facing * 3 * scale, packY).lineTo(packX - facing * 6 * scale, packY - 12 * scale)
        .stroke({ width: 1.8 * scale, color: 0x94a3b8, alpha: 0.95 * alphaMult, cap: 'round' });
      gl.circle(packX - facing * 6 * scale, packY - 12.5 * scale, 1.9 * scale)
        .fill({ color: 0x67e8f9, alpha: 0.95 * alphaMult });
    }

    // Layered Special-Ops Tactical Shirt & Plate Carrier Vest (NO pure-black torso!)
    const vestTopL = { x: joints.neck.x - tnx * 10.2 * scale - tux * 2 * scale, y: joints.neck.y - tny * 10.2 * scale - tuy * 2 * scale };
    const vestTopR = { x: joints.neck.x + tnx * 10.2 * scale - tux * 2 * scale, y: joints.neck.y + tny * 10.2 * scale - tuy * 2 * scale };
    const vestBotR = { x: hipX + tnx * 8.2 * scale + tux * 1.5 * scale, y: hipY + tny * 8.2 * scale + tuy * 1.5 * scale };
    const vestBotL = { x: hipX - tnx * 8.2 * scale + tux * 1.5 * scale, y: hipY - tny * 8.2 * scale + tuy * 1.5 * scale };
    const vestPts = [vestTopL.x, vestTopL.y, vestTopR.x, vestTopR.y, vestBotR.x, vestBotR.y, vestBotL.x, vestBotL.y];
    bd.poly(vestPts).fill({ color: 0x0e7490, alpha: 0.99 * alphaMult });
    // Dark tactical ballistic plate overlay across chest
    bd.poly([
      vestTopL.x + tnx * 2.2 * scale - tux * 2.2 * scale, vestTopL.y + tny * 2.2 * scale - tuy * 2.2 * scale,
      vestTopR.x - tnx * 2.2 * scale - tux * 2.2 * scale, vestTopR.y - tny * 2.2 * scale - tuy * 2.2 * scale,
      vestBotR.x - tnx * 1.8 * scale + tux * 4.5 * scale, vestBotR.y - tny * 1.8 * scale + tuy * 4.5 * scale,
      vestBotL.x + tnx * 1.8 * scale + tux * 4.5 * scale, vestBotL.y + tny * 1.8 * scale + tuy * 4.5 * scale,
    ]).fill({ color: 0x164e63, alpha: 0.98 * alphaMult });
    bd.poly(vestPts).stroke({ width: 1.5 * scale, color: 0x67e8f9, alpha: 0.88 * alphaMult, join: 'round' });
    // Glowing chest energy strip + utility harness pouches
    gl.moveTo(cx - tnx * 6.5 * scale, cy + 1.5 * scale).lineTo(cx + tnx * 6.5 * scale, cy + 1.5 * scale)
      .stroke({ width: 2.3 * scale, color: sniper ? 0x67e8f9 : 0xa5f3fc, alpha: 0.95 * alphaMult, cap: 'round' });
    gl.circle(cx + facing * 3.8 * scale, cy - 3.5 * scale, 2.2 * scale)
      .fill({ color: sniper ? 0xef4444 : 0x22d3ee, alpha: 0.95 * alphaMult });
    // Tactical utility belt with cyan buckles
    bd.moveTo(vestBotL.x - tnx * 1.0 * scale, vestBotL.y - tny * 1.0 * scale)
      .lineTo(vestBotR.x + tnx * 1.0 * scale, vestBotR.y + tny * 1.0 * scale)
      .stroke({ width: 4.2 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult, cap: 'round' });
    gl.rect(hipX - 5 * scale, hipY - 2 * scale, 4 * scale, 3.8 * scale).fill({ color: 0x0891b2, alpha: 0.95 * alphaMult });
    gl.rect(hipX + 1 * scale, hipY - 2 * scale, 4 * scale, 3.8 * scale).fill({ color: 0x22d3ee, alpha: 0.95 * alphaMult });

    // Sleeves, Shoulder Pads & Forearm Tactical Bracers
    for (const [shP, elP, haP, back] of [
      [joints.shoulderL, joints.elbowL, joints.handL, true],
      [joints.shoulderR, joints.elbowR, joints.handR, false],
    ] as const) {
      bd.moveTo(shP.x, shP.y).lineTo(elP.x, elP.y)
        .stroke({ width: 8.4 * scale, color: back ? 0x0f3b4c : 0x0e7490, alpha: 0.99 * alphaMult, cap: 'round' });
      bd.moveTo(elP.x, elP.y).lineTo(haP.x, haP.y)
        .stroke({ width: 6.8 * scale, color: back ? 0x164e63 : 0x155e75, alpha: 0.99 * alphaMult, cap: 'round' });
      // Shoulder armor pad
      bd.ellipse(shP.x, shP.y - 1.5 * scale, 6.2 * scale, 4.0 * scale)
        .fill({ color: 0x0f172a, alpha: 0.98 * alphaMult });
      gl.ellipse(shP.x, shP.y - 1.5 * scale, 6.2 * scale, 4.0 * scale)
        .stroke({ width: 1.3 * scale, color: 0x22d3ee, alpha: 0.88 * alphaMult });
      // Cyan wrist cuff + gloved hand
      gl.circle(haP.x, haP.y, 4.0 * scale).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.circle(haP.x, haP.y, 4.0 * scale).stroke({ width: 1.2 * scale, color: 0x67e8f9, alpha: 0.85 * alphaMult });
    }

    // Head: crisp slate-cyan tactical hair/helmet cap (no flat black sphere!)
    {
      const a0 = Math.PI * 0.98;
      const a1 = Math.PI * 2.02;
      const rCap = 10.6 * scale;
      bd.moveTo(hx + Math.cos(a0) * rCap, hy - 1.0 * scale + Math.sin(a0) * rCap)
        .arc(hx, hy - 1.0 * scale, rCap, a0, a1)
        .fill({ color: 0x155e75, alpha: 0.99 * alphaMult });
      const h0 = Math.PI * 1.15;
      const h1 = Math.PI * 1.85;
      const rHi = 8.6 * scale;
      const hiCx = hx + facing * 1.2 * scale;
      gl.moveTo(hiCx + Math.cos(h0) * rHi, hy - 2.0 * scale + Math.sin(h0) * rHi)
        .arc(hiCx, hy - 2.0 * scale, rHi, h0, h1)
        .stroke({ width: 2.0 * scale, color: 0x67e8f9, alpha: 0.82 * alphaMult, cap: 'round' });
    }

    if (!sniper) {
      // Sleek black tactical sunglasses with specular cyan visor glint
      bd.roundRect(hx - 2.2 * scale + facing * 3.0 * scale, hy - 4.6 * scale, 11.8 * scale, 5.4 * scale, 1.8 * scale)
        .fill({ color: 0x020617, alpha: 0.99 * alphaMult });
      bd.roundRect(hx - 2.2 * scale + facing * 3.0 * scale, hy - 4.6 * scale, 11.8 * scale, 5.4 * scale, 1.8 * scale)
        .stroke({ width: 1.2 * scale, color: 0x22d3ee, alpha: 0.88 * alphaMult });
      gl.moveTo(hx - 0.8 * scale + facing * 3.4 * scale, hy - 2.2 * scale)
        .lineTo(hx + 8.0 * scale + facing * 3.4 * scale, hy - 2.2 * scale)
        .stroke({ width: 1.6 * scale, color: 0x67e8f9, alpha: 0.92 * alphaMult, cap: 'round' });
    } else {
      // Single-eye glowing cyan Scouter visor with red optic reticle & scanline
      const sx = hx + facing * 7.8 * scale;
      const sy = hy - 2.0 * scale;
      bd.moveTo(hx - facing * 8.5 * scale, sy).lineTo(sx, sy)
        .stroke({ width: 2.8 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.roundRect(sx - 5.4 * scale, sy - 4.6 * scale, 10.8 * scale, 9.2 * scale, 2.2 * scale)
        .fill({ color: 0x06b6d4, alpha: 0.58 * alphaMult });
      gl.roundRect(sx - 5.4 * scale, sy - 4.6 * scale, 10.8 * scale, 9.2 * scale, 2.2 * scale)
        .stroke({ width: 1.9 * scale, color: 0xa5f3fc, alpha: 0.98 * alphaMult });
      gl.circle(sx + facing * 0.5 * scale, sy, 2.4 * scale).fill({ color: 0xef4444, alpha: 0.98 * alphaMult });
      gl.circle(sx + facing * 0.5 * scale, sy, 4.4 * scale).stroke({ width: 1.0 * scale, color: 0xfca5a5, alpha: 0.72 * alphaMult });
    }

    // Weapon anchored tightly in Right Hand, aligned precisely to aimAngle!
    const hr = joints.handR;
    const er = joints.elbowR;
    const aimA =
      typeof opts.enaderAimAngle === 'number' && Number.isFinite(opts.enaderAimAngle)
        ? opts.enaderAimAngle
        : Math.atan2(hr.y - er.y, hr.x - er.x);
    const dx = Math.cos(aimA);
    const dy = Math.sin(aimA);
    // Perpendicular "up" relative to gun barrel direction so grip always hangs downward naturally!
    const flipY = dx >= 0 ? -1 : 1;
    const ux = -dy * flipY;
    const uy = dx * flipY;
    const pt = (fwd: number, up: number) => ({
      x: hr.x + (dx * fwd + ux * up) * scale,
      y: hr.y + (dy * fwd + uy * up) * scale,
    });

    if (!sniper) {
      // PROPER ARTICULATED TACTICAL PISTOL (grip in handR, trigger guard, machined slide, sights, under-rail cyan strip & muzzle!)
      const g1 = pt(-3.5, 1.5);
      const g2 = pt(4.2, 1.5);
      const g3 = pt(1.5, -10.5);
      const g4 = pt(-6.5, -10.0);
      bd.poly([g1.x, g1.y, g2.x, g2.y, g3.x, g3.y, g4.x, g4.y])
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      // Trigger guard loop under barrel
      const tg1 = pt(4.5, -1.8);
      const tg2 = pt(9.8, -1.8);
      const tg3 = pt(10.6, 2.2);
      const tg4 = pt(3.5, 2.2);
      bd.moveTo(tg1.x, tg1.y).lineTo(tg2.x, tg2.y).lineTo(tg3.x, tg3.y).lineTo(tg4.x, tg4.y)
        .stroke({ width: 1.5 * scale, color: 0x334155, alpha: 0.98 * alphaMult, join: 'round' });
      // Lower frame + cyan energy under-rail
      const f1 = pt(-3.0, 2.2);
      const f2 = pt(24.0, 2.2);
      const f3 = pt(24.0, 5.2);
      const f4 = pt(-4.5, 5.2);
      bd.poly([f1.x, f1.y, f2.x, f2.y, f3.x, f3.y, f4.x, f4.y])
        .fill({ color: 0x1e293b, alpha: 0.99 * alphaMult });
      const rl1 = pt(8.5, 1.8);
      const rl2 = pt(21.5, 1.8);
      gl.moveTo(rl1.x, rl1.y).lineTo(rl2.x, rl2.y)
        .stroke({ width: 2.0 * scale, color: 0x22d3ee, alpha: 0.96 * alphaMult, cap: 'round' });
      // Upper machined gunmetal slide + steel top highlight + rear sight + ejection port
      const s1 = pt(-5.2, 5.2);
      const s2 = pt(26.5, 5.2);
      const s3 = pt(26.5, 10.6);
      const s4 = pt(-4.6, 10.6);
      bd.poly([s1.x, s1.y, s2.x, s2.y, s3.x, s3.y, s4.x, s4.y])
        .fill({ color: 0x475569, alpha: 0.99 * alphaMult });
      bd.poly([s1.x, s1.y, s2.x, s2.y, s3.x, s3.y, s4.x, s4.y])
        .stroke({ width: 1.1 * scale, color: 0x0f172a, alpha: 0.95 * alphaMult, join: 'round' });
      // Top specular slide ridge
      const hi1 = pt(-3.5, 9.5);
      const hi2 = pt(25.0, 9.5);
      gl.moveTo(hi1.x, hi1.y).lineTo(hi2.x, hi2.y)
        .stroke({ width: 1.6 * scale, color: 0xe0f2fe, alpha: 0.9 * alphaMult, cap: 'round' });
      // Rear sight notch + front fiber-cyan sight dot
      const rs = pt(-3.0, 12.2);
      const fs = pt(24.5, 12.0);
      bd.circle(rs.x, rs.y, 1.8 * scale).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.circle(fs.x, fs.y, 1.5 * scale).fill({ color: 0x67e8f9, alpha: 0.99 * alphaMult });
      // Ejection port cutout
      const ep1 = pt(7.0, 7.6);
      const ep2 = pt(13.5, 7.6);
      bd.moveTo(ep1.x, ep1.y).lineTo(ep2.x, ep2.y)
        .stroke({ width: 2.2 * scale, color: 0x020617, alpha: 0.92 * alphaMult });
      // Crisp dark muzzle bore + subtle cyan ready glow
      const mz = pt(28.5, 7.5);
      bd.circle(mz.x, mz.y, 2.2 * scale).fill({ color: 0x020617, alpha: 0.95 * alphaMult });
      gl.circle(mz.x, mz.y, 3.0 * scale).fill({ color: 0x22d3ee, alpha: 0.42 * alphaMult });
    } else {
      // PROPER SCOUTER RAIL-SNIPER RIFLE (buttstock, receiver, split magnetic accelerator rails, tactical scope, muzzle brake + red laser diode!)
      const st1 = pt(-26, 2.0);
      const st2 = pt(-8, 4.0);
      const st3 = pt(-8, 9.5);
      const st4 = pt(-26, 8.8);
      bd.poly([st1.x, st1.y, st2.x, st2.y, st3.x, st3.y, st4.x, st4.y])
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      // Pistol grip under receiver
      const rg1 = pt(-3, 2.0);
      const rg2 = pt(3.5, 2.0);
      const rg3 = pt(0.5, -10.0);
      const rg4 = pt(-5.5, -9.5);
      bd.poly([rg1.x, rg1.y, rg2.x, rg2.y, rg3.x, rg3.y, rg4.x, rg4.y])
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      // Machined receiver body
      const rc1 = pt(-9, 3.0);
      const rc2 = pt(24, 3.0);
      const rc3 = pt(24, 11.2);
      const rc4 = pt(-9, 11.2);
      bd.poly([rc1.x, rc1.y, rc2.x, rc2.y, rc3.x, rc3.y, rc4.x, rc4.y])
        .fill({ color: 0x1e293b, alpha: 0.99 * alphaMult });
      bd.poly([rc1.x, rc1.y, rc2.x, rc2.y, rc3.x, rc3.y, rc4.x, rc4.y])
        .stroke({ width: 1.2 * scale, color: 0x22d3ee, alpha: 0.9 * alphaMult });
      // Split glowing magnetic accelerator rails
      const rTopA = pt(20, 9.2);
      const rTopB = pt(72, 8.6);
      const rBotA = pt(20, 4.6);
      const rBotB = pt(72, 5.2);
      bd.moveTo(rTopA.x, rTopA.y).lineTo(rTopB.x, rTopB.y)
        .moveTo(rBotA.x, rBotA.y).lineTo(rBotB.x, rBotB.y)
        .stroke({ width: 3.6 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult, cap: 'round' });
      gl.moveTo(rTopA.x, rTopA.y).lineTo(rTopB.x, rTopB.y)
        .moveTo(rBotA.x, rBotA.y).lineTo(rBotB.x, rBotB.y)
        .stroke({ width: 1.9 * scale, color: 0x22d3ee, alpha: 0.98 * alphaMult, cap: 'round' });
      // Glowing cyan plasma channel between rails
      const cA = pt(22, 6.9);
      const cB = pt(70, 6.9);
      gl.moveTo(cA.x, cA.y).lineTo(cB.x, cB.y)
        .stroke({ width: 2.2 * scale, color: 0xe0f2fe, alpha: 0.9 * alphaMult, cap: 'round' });
      // Mounted tactical scope with glowing red optic lens
      const sc1 = pt(2, 12.2);
      const sc2 = pt(21, 12.2);
      const sc3 = pt(23, 18.2);
      const sc4 = pt(1, 18.2);
      bd.poly([sc1.x, sc1.y, sc2.x, sc2.y, sc3.x, sc3.y, sc4.x, sc4.y])
        .fill({ color: 0x0891b2, alpha: 0.98 * alphaMult });
      bd.poly([sc1.x, sc1.y, sc2.x, sc2.y, sc3.x, sc3.y, sc4.x, sc4.y])
        .stroke({ width: 1.1 * scale, color: 0xa5f3fc, alpha: 0.95 * alphaMult });
      const lens = pt(22.5, 15.2);
      gl.circle(lens.x, lens.y, 2.4 * scale).fill({ color: 0xef4444, alpha: 0.98 * alphaMult });
      // Heavy muzzle brake & red laser diode emitter
      const mz = pt(75, 6.9);
      bd.circle(mz.x, mz.y, 4.2 * scale).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.circle(mz.x, mz.y, 4.0 * scale).fill({ color: 0xef4444, alpha: 0.6 * alphaMult });
      gl.circle(mz.x, mz.y, 2.1 * scale).fill({ color: 0xfecaca, alpha: 0.99 * alphaMult });
    }
  }
}

