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
  // Kohano (Multi-Color Street Hoodie Assassin — angled hood dome, drawstrings, reflective glasses, iron bat)
  hasKohanoGear?: boolean;
  fighterState?: string;
  state?: string;
  // Enader (Tactical Recon Marksman — slate-indigo coat, cyan seams, white harness, amber scouter)
  hasEnaderGear?: boolean;
  enaderSniperMode?: boolean;
  enaderAimAngle?: number;
  // Takii-ro (Gravity Lord — tattered midnight-indigo/emerald hooded cloak + 4 orbiting obsidian rock shards)
  hasTakiiroGear?: boolean;
  takiiroSpatialActive?: boolean;
  takiiroPulling?: boolean;
  takiiroUltActive?: boolean;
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

  // 1. KENSEI — Abyssal Moonlight Ronin (Ánh Trăng Vực Thẳm: Midnight Haori, Crescent Kasa, Luminous Nodachi)
  if (opts.hasNodachiParry) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const domain = Boolean(opts.kenseiDomainActive);
    const wave = Math.sin(clock * 6.5) * 4.5 * scale;
    const wave2 = Math.cos(clock * 5.2) * 3.5 * scale;

    // Subtle floating Abyssal Crescent Moonlight halo behind shoulders
    const moonX = joints.chest.x - facing * 14 * scale;
    const moonY = joints.chest.y - 12 * scale + Math.sin(clock * 2.8) * 2.2 * scale;
    const moonR = (domain ? 21 : 16) * scale;
    gl.circle(moonX, moonY, moonR * 1.18).fill({ color: 0x312e81, alpha: (domain ? 0.24 : 0.14) * alphaMult });
    gl.moveTo(moonX + Math.cos(-Math.PI * 0.72) * moonR, moonY + Math.sin(-Math.PI * 0.72) * moonR)
      .arc(moonX, moonY, moonR, -Math.PI * 0.72, Math.PI * 0.78)
      .stroke({ width: (domain ? 3.8 : 2.8) * scale, color: 0x7dd3fc, alpha: (domain ? 0.92 : 0.74) * alphaMult, cap: 'round' });
    gl.moveTo(moonX + facing * 1.8 * scale + Math.cos(-Math.PI * 0.65) * moonR * 0.88, moonY + Math.sin(-Math.PI * 0.65) * moonR * 0.88)
      .arc(moonX + facing * 1.8 * scale, moonY, moonR * 0.88, -Math.PI * 0.65, Math.PI * 0.7)
      .stroke({ width: 1.4 * scale, color: 0xf0f9ff, alpha: 0.88 * alphaMult, cap: 'round' });

    // Layered Abyssal-Indigo Sleeveless Haori & Flowing Moon-Trim Sash Ribbons
    const backTail = [
      joints.chest.x - facing * 6 * scale, joints.chest.y - 3 * scale,
      joints.chest.x + facing * 6 * scale, joints.chest.y - 2 * scale,
      joints.hip.x + facing * 11 * scale, joints.hip.y + 18 * scale,
      joints.hip.x - facing * (24 + wave * 0.45) * scale, joints.hip.y + 24 * scale,
      joints.hip.x - facing * (30 + wave2 * 0.4) * scale, joints.hip.y + 11 * scale,
      joints.hip.x - facing * 16 * scale, joints.hip.y + 2 * scale,
    ];
    bd.poly(backTail).fill({ color: 0x0b1026, alpha: 0.96 * alphaMult });
    gl.poly(backTail).stroke({
      width: 1.9 * scale,
      color: domain ? 0x7dd3fc : 0x6366f1,
      alpha: 0.92 * alphaMult,
      join: 'round',
    });
    // Inner glowing moonlight wave trim along bottom hem
    gl.moveTo(joints.hip.x + facing * 10 * scale, joints.hip.y + 16 * scale)
      .quadraticCurveTo(
        joints.hip.x - facing * 8 * scale,
        joints.hip.y + 22 * scale + wave * 0.25,
        joints.hip.x - facing * (24 + wave * 0.45) * scale,
        joints.hip.y + 22 * scale
      )
      .stroke({ width: 1.8 * scale, color: 0xe0f2fe, alpha: 0.82 * alphaMult, cap: 'round' });
    // Flowing moon-silver waist ribbon
    gl.moveTo(joints.hip.x - facing * 4 * scale, joints.hip.y + 1 * scale)
      .quadraticCurveTo(
        joints.hip.x - facing * 24 * scale,
        joints.hip.y + 9 * scale + wave,
        joints.hip.x - facing * 42 * scale,
        joints.hip.y + 18 * scale + wave2
      )
      .stroke({ width: 3.2 * scale, color: 0x818cf8, alpha: 0.78 * alphaMult, cap: 'round' });
    gl.moveTo(joints.hip.x - facing * 4 * scale, joints.hip.y + 1 * scale)
      .quadraticCurveTo(
        joints.hip.x - facing * 24 * scale,
        joints.hip.y + 9 * scale + wave,
        joints.hip.x - facing * 42 * scale,
        joints.hip.y + 18 * scale + wave2
      )
      .stroke({ width: 1.2 * scale, color: 0xf0f9ff, alpha: 0.92 * alphaMult, cap: 'round' });

    // Refined Woven Ronin Kasa Hat with Silver Crescent Moon Crest
    const brimY = hy - headR * 0.46;
    const hatPts = [
      hx - 30 * scale, brimY + 6 * scale,
      hx - 15 * scale, brimY - 5 * scale,
      hx, brimY - 16 * scale,
      hx + 15 * scale, brimY - 5 * scale,
      hx + 30 * scale, brimY + 6 * scale,
      hx + 12 * scale, brimY + 2.5 * scale,
      hx - 12 * scale, brimY + 2.5 * scale,
    ];
    bd.poly(hatPts).fill({ color: 0x0f172a, alpha: 0.98 * alphaMult });
    // Subtle woven bamboo radial ribs
    for (const rx of [-12, -5, 5, 12]) {
      bd.moveTo(hx, brimY - 15 * scale)
        .lineTo(hx + rx * 1.9 * scale, brimY + 4 * scale)
        .stroke({ width: 0.9 * scale, color: 0x334155, alpha: 0.78 * alphaMult });
    }
    gl.poly(hatPts).stroke({
      width: 2.0 * scale,
      color: domain ? 0xe0f2fe : 0x7dd3fc,
      alpha: 0.95 * alphaMult,
      join: 'round',
    });
    // Silver crescent moon crest perched on the front slope of the kasa hat
    const crX = hx + facing * 7.5 * scale;
    const crY = brimY - 4.5 * scale;
    gl.moveTo(crX + Math.cos(-Math.PI * 0.75) * 4.2 * scale, crY + Math.sin(-Math.PI * 0.75) * 4.2 * scale)
      .arc(crX, crY, 4.2 * scale, -Math.PI * 0.75, Math.PI * 0.75)
      .stroke({ width: 1.9 * scale, color: 0xf0f9ff, alpha: 0.98 * alphaMult, cap: 'round' });

    // Drifting abyssal moonlight star motes
    for (let m = 0; m < 3; m++) {
      const ph = (clock * 1.5 + m * 0.33) % 1;
      const mx = joints.hip.x - facing * (12 + m * 10 + Math.sin(clock * 2.5 + m) * 5) * scale;
      const my = joints.hip.y + 12 * scale - ph * 48 * scale;
      gl.circle(mx, my, (1.8 + (m % 2) * 0.8) * scale).fill({
        color: m === 1 ? 0xc4b5fd : 0x7dd3fc,
        alpha: (1 - ph) * 0.78 * alphaMult,
      });
    }

    // Long Curved Abyssal Moonlight Nodachi held in Right Hand!
    const h = joints.handR;
    const el = joints.elbowR;
    const ang = Math.atan2(h.y - el.y, h.x - el.x);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const nx = -dy;
    const ny = dx;

    const hiltTailX = h.x - dx * 24 * scale;
    const hiltTailY = h.y - dy * 24 * scale;
    const tipX = h.x + dx * 96 * scale;
    const tipY = h.y + dy * 96 * scale;
    const midX = h.x + dx * 50 * scale + nx * 6.5 * scale;
    const midY = h.y + dy * 50 * scale + ny * 6.5 * scale;

    // Midnight-violet wrapped hilt & crescent moonlight tsuba guard
    bd.moveTo(hiltTailX, hiltTailY).lineTo(h.x + dx * 4 * scale, h.y + dy * 4 * scale)
      .stroke({ width: 4.5 * scale, color: 0x1e1b4b, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.circle(h.x + dx * 2 * scale, h.y + dy * 2 * scale, 5.5 * scale)
      .stroke({ width: 2.0 * scale, color: 0x7dd3fc, alpha: 0.95 * alphaMult });
    gl.moveTo(h.x + nx * 9 * scale, h.y + ny * 9 * scale)
      .lineTo(h.x - nx * 9 * scale, h.y - ny * 9 * scale)
      .stroke({ width: 2.8 * scale, color: 0xc4b5fd, alpha: 0.98 * alphaMult, cap: 'round' });

    // Glowing Abyssal Indigo-Cyan Aura + Pale Moon-Silver Nodachi Blade!
    gl.moveTo(h.x, h.y).quadraticCurveTo(midX, midY, tipX, tipY)
      .stroke({ width: (domain ? 10.5 : 6.8) * scale, color: 0x4338ca, alpha: 0.44 * alphaMult, cap: 'round' });
    gl.moveTo(h.x, h.y).quadraticCurveTo(midX, midY, tipX, tipY)
      .stroke({ width: (domain ? 6.0 : 4.2) * scale, color: 0x38bdf8, alpha: 0.68 * alphaMult, cap: 'round' });
    gl.moveTo(h.x, h.y).quadraticCurveTo(midX, midY, tipX, tipY)
      .stroke({ width: 2.4 * scale, color: 0xf0f9ff, alpha: 0.99 * alphaMult, cap: 'round' });
  }

  // 2. CHRONOS — Celestial Time-Lord (Astrolabe Mantle, Multi-Ring Clockwork Halo, Gilded Crown & Hourglass Staff!)
  if (opts.hasChronoClock) {
    const frozen = Boolean(opts.chronosTimeStopActive);
    const cx = joints.chest.x - facing * 6 * scale;
    const cy = joints.chest.y - 4 * scale;
    const gearR = (frozen ? 38 : 34) * scale;
    const rot = clock * (frozen ? 0.08 : 0.95);
    const counterRot = -clock * (frozen ? 0.05 : 1.45);
    const wave = Math.sin(clock * 4.5) * 4.5 * scale;

    // Flowing Deep-Indigo & Royal-Gold Astrolabe Mantle behind Chronos
    const mantlePts = [
      joints.neck.x - facing * 6 * scale, joints.neck.y + 1 * scale,
      joints.neck.x + facing * 6 * scale, joints.neck.y + 2 * scale,
      joints.hip.x + facing * 8 * scale, joints.hip.y + 18 * scale,
      joints.hip.x - facing * 12 * scale, joints.hip.y + 26 * scale + wave * 0.4,
      joints.hip.x - facing * (26 + wave * 0.5) * scale, joints.hip.y + 20 * scale,
      joints.hip.x - facing * (34 - wave * 0.35) * scale, joints.hip.y + 8 * scale,
      joints.chest.x - facing * 14 * scale, joints.chest.y + 2 * scale,
    ];
    bd.poly(mantlePts).fill({ color: 0x0f172a, alpha: 0.95 * alphaMult });
    gl.poly(mantlePts).stroke({ width: 2.0 * scale, color: 0xfbbf24, alpha: 0.92 * alphaMult, join: 'round' });
    // High gilded mantle collar
    gl.moveTo(joints.neck.x - facing * 10 * scale, joints.neck.y - 2 * scale)
      .lineTo(joints.neck.x + facing * 2 * scale, joints.neck.y + 4 * scale)
      .lineTo(joints.neck.x + facing * 10 * scale, joints.neck.y - 1 * scale)
      .stroke({ width: 2.8 * scale, color: 0xfde047, alpha: 0.95 * alphaMult, join: 'round' });

    // Multi-Ring Celestial Clockwork Halo behind back
    gl.circle(cx, cy, gearR).fill({ color: 0x0c4a6e, alpha: (frozen ? 0.16 : 0.08) * alphaMult });
    gl.circle(cx, cy, gearR).stroke({ width: 2.6 * scale, color: 0xfbbf24, alpha: 0.9 * alphaMult });
    gl.circle(cx, cy, gearR * 0.82).stroke({ width: 1.4 * scale, color: 0xfef08a, alpha: 0.65 * alphaMult });
    gl.circle(cx, cy, gearR * 0.62).stroke({ width: 1.8 * scale, color: 0x38bdf8, alpha: 0.86 * alphaMult });
    // 12 precision clock ticks (cardinals emphasized)
    for (let t = 0; t < 12; t++) {
      const a = rot + (t / 12) * Math.PI * 2;
      const major = t % 3 === 0;
      gl.moveTo(cx + Math.cos(a) * gearR * (major ? 0.72 : 0.86), cy + Math.sin(a) * gearR * (major ? 0.72 : 0.86))
        .lineTo(cx + Math.cos(a) * gearR * (major ? 1.24 : 1.08), cy + Math.sin(a) * gearR * (major ? 1.24 : 1.08))
        .stroke({ width: (major ? 3.2 : 1.7) * scale, color: major ? 0xfde047 : 0xfbbf24, alpha: 0.9 * alphaMult, cap: 'round' });
    }
    // 3 Orbiting Cyan Chrono-Rune Shards around outer halo
    for (let r = 0; r < 3; r++) {
      const a = counterRot + (r * Math.PI * 2) / 3;
      const rx = cx + Math.cos(a) * (gearR * 1.18);
      const ry = cy + Math.sin(a) * (gearR * 1.18);
      gl.poly([rx, ry - 4.2 * scale, rx + 2.8 * scale, ry, rx, ry + 4.2 * scale, rx - 2.8 * scale, ry])
        .fill({ color: r === 0 ? 0xfef08a : 0x38bdf8, alpha: 0.95 * alphaMult });
    }
    // Twin ornate clock hands inside halo
    gl.moveTo(cx, cy)
      .lineTo(cx + Math.cos(rot * 2.2) * gearR * 0.74, cy + Math.sin(rot * 2.2) * gearR * 0.74)
      .stroke({ width: 2.2 * scale, color: 0xfef9c3, alpha: 0.96 * alphaMult, cap: 'round' });
    gl.moveTo(cx, cy)
      .lineTo(cx + Math.cos(counterRot * 0.6) * gearR * 0.48, cy + Math.sin(counterRot * 0.6) * gearR * 0.48)
      .stroke({ width: 2.8 * scale, color: 0x38bdf8, alpha: 0.94 * alphaMult, cap: 'round' });

    // Gilded Time-Lord Crown / Brow Crest
    const hx = joints.head.x;
    const hy = joints.head.y;
    bd.poly([
      hx - 11 * scale, hy - headR * 0.62,
      hx - 6 * scale, hy - headR * 1.38,
      hx, hy - headR * 0.95,
      hx + 6 * scale, hy - headR * 1.52,
      hx + 11 * scale, hy - headR * 0.62,
    ]).fill({ color: 0x1e293b, alpha: 0.96 * alphaMult })
      .stroke({ width: 1.6 * scale, color: 0xfbbf24, alpha: 0.96 * alphaMult, join: 'round' });
    gl.circle(hx + facing * 2 * scale, hy - headR * 1.05, 2.2 * scale).fill({ color: 0x38bdf8, alpha: 0.98 * alphaMult });

    // Detailed Twin-Bulb Aethelgard Hourglass Staff held in Right Hand!
    const h = joints.handR;
    const el = joints.elbowR;
    const ang = Math.atan2(h.y - el.y, h.x - el.x);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const nx = -dy;
    const ny = dx;

    const tailX = h.x - dx * 38 * scale;
    const tailY = h.y - dy * 38 * scale;
    const topX = h.x + dx * 48 * scale;
    const topY = h.y + dy * 48 * scale;
    bd.moveTo(tailX, tailY).lineTo(topX, topY)
      .stroke({ width: 4.8 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(tailX, tailY).lineTo(topX, topY)
      .stroke({ width: 2.0 * scale, color: 0xfbbf24, alpha: 0.95 * alphaMult, cap: 'round' });
    // Bottom brass counterbalance finial spike
    gl.poly([
      tailX - dx * 8 * scale, tailY - dy * 8 * scale,
      tailX + nx * 4 * scale, tailY + ny * 4 * scale,
      tailX - nx * 4 * scale, tailY - ny * 4 * scale,
    ]).fill({ color: 0xfbbf24, alpha: 0.92 * alphaMult });

    // Filigree Astrolabe Frame + Glowing Twin-Bulb Hourglass Head
    const orbX = topX + dx * 12 * scale;
    const orbY = topY + dy * 12 * scale;
    gl.circle(orbX, orbY, 13.5 * scale).stroke({ width: 2.2 * scale, color: 0xfbbf24, alpha: 0.95 * alphaMult });
    gl.circle(orbX, orbY, 10 * scale).stroke({ width: 1.2 * scale, color: 0x38bdf8, alpha: 0.78 * alphaMult });
    // Hourglass twin bulbs
    gl.poly([
      orbX - nx * 6 * scale - dx * 7.5 * scale, orbY - ny * 6 * scale - dy * 7.5 * scale,
      orbX + nx * 6 * scale - dx * 7.5 * scale, orbY + ny * 6 * scale - dy * 7.5 * scale,
      orbX, orbY,
      orbX - nx * 6 * scale + dx * 7.5 * scale, orbY - ny * 6 * scale + dy * 7.5 * scale,
      orbX + nx * 6 * scale + dx * 7.5 * scale, orbY + ny * 6 * scale + dy * 7.5 * scale,
    ]).fill({ color: 0x38bdf8, alpha: 0.9 * alphaMult });
    // Golden time-sand glow core in waist
    gl.circle(orbX, orbY, 2.8 * scale).fill({ color: 0xfef08a, alpha: 0.98 * alphaMult });
    // Gold end caps of hourglass
    for (const sgn of [-1, 1]) {
      const capX = orbX + dx * 7.8 * sgn * scale;
      const capY = orbY + dy * 7.8 * sgn * scale;
      gl.moveTo(capX - nx * 7.5 * scale, capY - ny * 7.5 * scale)
        .lineTo(capX + nx * 7.5 * scale, capY + ny * 7.5 * scale)
        .stroke({ width: 2.4 * scale, color: 0xfde047, alpha: 0.96 * alphaMult, cap: 'round' });
    }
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
    // Diagonal tactical ammo bandolier across kevlar vest
    bd.moveTo(cx - 8 * scale, cy - 1 * scale)
      .lineTo(hipX + 7 * scale, hipY - 3 * scale)
      .stroke({ width: 3.2 * scale, color: 0x020617, alpha: 0.95 * alphaMult });
    for (let p = 0; p < 3; p++) {
      const t = 0.22 + p * 0.26;
      const px = cx - 8 * scale + (hipX - cx + 15 * scale) * t;
      const py = cy - 1 * scale + (hipY - cy - 2 * scale) * t;
      bd.rect(px - 1.5 * scale, py - 2.4 * scale, 3 * scale, 4.6 * scale).fill({
        color: brightCol,
        alpha: 0.9 * alphaMult,
      });
    }

    // Top NVG / Tactical Rail ridge + folded NVG mount on helmet
    gl.moveTo(hx - facing * headR * 0.2, hy - headR * 1.36)
      .lineTo(hx + facing * headR * 0.65, hy - headR * 1.32)
      .stroke({ width: 2.8 * scale, color: brightCol, alpha: 0.95 * alphaMult, cap: 'round' });
    bd.roundRect(hx + facing * headR * 0.42 - 3 * scale, hy - headR * 1.62, 6.5 * scale, 5.2 * scale, 1.4 * scale)
      .fill({ color: 0x0f172a, alpha: 0.98 * alphaMult })
      .stroke({ width: 1.4 * scale, color: accentCol, alpha: 0.95 * alphaMult });
    gl.circle(hx + facing * headR * 0.56, hy - headR * 1.36, 1.6 * scale).fill({
      color: emp ? 0xfacc15 : 0x38bdf8,
      alpha: 0.98 * alphaMult,
    });
    // Glowing Tactical Ballistic Visor Goggles + diagonal glass sheen
    const visorX = facing === 1 ? hx + headR * 0.05 : hx - headR * 1.28;
    bd.roundRect(visorX, hy - headR * 0.48, headR * 1.24, headR * 0.56, 2.5 * scale)
      .fill({ color: 0x0c4a6e, alpha: 0.96 * alphaMult });
    gl.roundRect(visorX, hy - headR * 0.48, headR * 1.24, headR * 0.56, 2.5 * scale)
      .stroke({ width: 2.0 * scale, color: emp ? 0xfacc15 : 0x38bdf8, alpha: 0.98 * alphaMult });
    gl.moveTo(visorX + 2 * scale, hy - headR * 0.22)
      .lineTo(visorX + headR * 1.1, hy - headR * 0.22)
      .stroke({ width: 2.2 * scale, color: emp ? 0xfef08a : 0xe0f2fe, alpha: 0.95 * alphaMult, cap: 'round' });
    gl.moveTo(visorX + 3 * scale, hy - headR * 0.42)
      .lineTo(visorX + 7.5 * scale, hy - headR * 0.06)
      .stroke({ width: 1.5 * scale, color: 0xffffff, alpha: 0.55 * alphaMult, cap: 'round' });
    // Short helmet comms earpiece antenna
    gl.moveTo(hx - facing * headR * 0.95, hy - headR * 0.72)
      .lineTo(hx - facing * headR * 1.15, hy - headR * 1.52)
      .stroke({ width: 1.8 * scale, color: brightCol, alpha: 0.9 * alphaMult, cap: 'round' });

    // Empowered Suppression Rage Aura
    if (emp) {
      const pulse = 0.88 + Math.sin(clock * 16) * 0.12;
      gl.circle(cx, cy, 40 * scale * pulse).stroke({ width: 2.8 * scale, color: 0xfacc15, alpha: 0.82 * alphaMult });
    }

    // 6c. Iconic SWAT Ballistic Riot Shield (translucent polycarbonate feel + viewport glare)
    const shX = joints.handL.x + facing * (fort ? 12 : 8) * scale;
    const shY = joints.handL.y + (fort ? 4 : 0) * scale;
    const shW = (fort ? 18 : 14) * scale;
    const shH = (fort ? 66 : 50) * scale;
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
    bd.poly(shPts).fill({ color: 0x0f172a, alpha: 0.82 * alphaMult });
    // Subtle inner arm grip bar visible behind polycarbonate face
    bd.moveTo(shX - facing * 2 * scale, shY - 8 * scale)
      .lineTo(shX - facing * 2 * scale, shY + 10 * scale)
      .stroke({ width: 3.0 * scale, color: 0x334155, alpha: 0.65 * alphaMult, cap: 'round' });
    gl.poly(shPts).stroke({
      width: (fort ? 3.2 : 2.4) * scale,
      color: accentCol,
      alpha: 0.96 * alphaMult,
      join: 'round',
    });
    // Ballistic Viewport Slit + crisp diagonal glare streak
    gl.roundRect(shX - shW * 0.36, shY - shH * 0.32, shW * 0.72, 7.5 * scale, 1.5 * scale).fill({
      color: brightCol,
      alpha: 0.9 * alphaMult,
    });
    gl.moveTo(shX - shW * 0.34, shY - shH * 0.14)
      .lineTo(shX + shW * 0.36, shY - shH * 0.24)
      .stroke({ width: 1.6 * scale, color: 0xffffff, alpha: 0.62 * alphaMult, cap: 'round' });
    gl.moveTo(shX - shW * 0.36, shY + shH * 0.14)
      .lineTo(shX + shW * 0.36, shY + shH * 0.14)
      .stroke({ width: 2.2 * scale, color: accentCol, alpha: 0.85 * alphaMult, cap: 'round' });

    // 6d. Right-Hand Tactical Weapon (Steel Baton / Electric Stun Baton / Assault Rifle / SMG)
    const hr = joints.handR;
    const er = joints.elbowR;
    const wMode = opts.tfuneonWeaponMode ?? (opts.tfuneonStance === 'melee' ? 'steel_baton' : 'rifle');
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
        const sparkOff = Math.sin(clock * 48) * 5 * scale;
        gl.circle(tipX, tipY, (6.5 + Math.sin(clock * 45) * 2) * scale).fill({ color: 0xe0f2fe, alpha: 0.92 });
        gl.moveTo(hr.x + dx * 18 * scale + nx * 3 * scale, hr.y + dy * 18 * scale + ny * 3 * scale)
          .lineTo(hr.x + dx * 29 * scale - nx * sparkOff, hr.y + dy * 29 * scale - ny * sparkOff)
          .lineTo(tipX, tipY)
          .stroke({ width: 1.8 * scale, color: 0x7dd3fc, alpha: 0.95 * alphaMult, cap: 'round' });
      }
    } else if (wMode === 'smg') {
      const heat = (opts.tfuneonSmgHeat ?? 0) / 100;
      const barrelCol = heat > 0.65 ? 0xef4444 : 0xfacc15;
      const tipX = hr.x + dx * 32 * scale;
      const tipY = hr.y + dy * 32 * scale;
      bd.moveTo(hr.x - dx * 9 * scale, hr.y - dy * 9 * scale)
        .lineTo(tipX, tipY)
        .stroke({ width: 7.0 * scale, color: 0x1e293b, alpha: 0.98 * alphaMult, cap: 'round' });
      bd.moveTo(hr.x + dx * 10 * scale, hr.y + dy * 10 * scale)
        .lineTo(hr.x + dx * 12 * scale - nx * 12 * scale * facing, hr.y + dy * 12 * scale - ny * 12 * scale * facing)
        .stroke({ width: 3.6 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
      gl.moveTo(hr.x + dx * 4 * scale, hr.y + dy * 4 * scale)
        .lineTo(tipX, tipY)
        .stroke({ width: 3.2 * scale, color: barrelCol, alpha: 0.96 * alphaMult, cap: 'round' });
      if (heat > 0.35) {
        gl.circle(tipX, tipY, (4 + heat * 6) * scale).fill({ color: heat > 0.7 ? 0xef4444 : 0xf97316, alpha: 0.45 * heat * alphaMult });
      }
    } else {
      const tipX = hr.x + dx * 46 * scale;
      const tipY = hr.y + dy * 46 * scale;
      bd.moveTo(hr.x - dx * 15 * scale, hr.y - dy * 15 * scale)
        .lineTo(tipX, tipY)
        .stroke({ width: 5.8 * scale, color: 0x1e293b, alpha: 0.98 * alphaMult, cap: 'round' });
      bd.moveTo(hr.x + dx * 13 * scale, hr.y + dy * 13 * scale)
        .lineTo(hr.x + dx * 16 * scale - nx * 11 * scale * facing, hr.y + dy * 16 * scale - ny * 11 * scale * facing)
        .stroke({ width: 3.4 * scale, color: 0x0f172a, alpha: 0.98 * alphaMult, cap: 'round' });
      gl.moveTo(hr.x + dx * 4 * scale, hr.y + dy * 4 * scale)
        .lineTo(tipX, tipY)
        .stroke({ width: 2.4 * scale, color: 0x60a5fa, alpha: 0.96 * alphaMult, cap: 'round' });
      // Holographic sight + subtle forward laser dot
      gl.circle(hr.x + dx * 10 * scale + nx * 5 * scale * facing, hr.y + dy * 10 * scale + ny * 5 * scale * facing, 2.8 * scale)
        .fill({ color: 0xfacc15, alpha: 0.96 });
      gl.moveTo(tipX, tipY)
        .lineTo(tipX + dx * 38 * scale, tipY + dy * 38 * scale)
        .stroke({ width: 1.2 * scale, color: 0x38bdf8, alpha: 0.34 * alphaMult });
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

  // 8. KOHANO — Multi-Color Street Hoodie Assassin (Oversized Navy/Cobalt Hoodie, Angled Hood Dome, Physics Drawstrings, Rolled Cuffs, Reflective Glasses & Diagonal Shoulder-Slung Iron Bat)
  if (opts.hasKohanoGear) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const cx = joints.chest.x;
    const cy = joints.chest.y;
    const hipX = joints.hip.x;
    const hipY = joints.hip.y;
    const fState = opts.fighterState ?? opts.state;
    const isIdle = fState === 'idle' || fState === undefined;
    const isFlip = fState === 'kohanoSkillE' || fState === 'kohanoEscapeR' || fState === 'dodge';

    // Torso axis vectors for crisp multi-tone color-blocked hoodie polygons
    const tdx = joints.neck.x - hipX;
    const tdy = joints.neck.y - hipY;
    const tlen = Math.hypot(tdx, tdy) || 1;
    const tux = tdx / tlen;
    const tuy = tdy / tlen;
    const tnx = -tuy;
    const tny = tux;

    // 8a. Street Joggers (deep midnight navy + cobalt panel + cyan piping) & High-Top Sneakers (violet/magenta highlights)
    for (const [hipP, kneeP, footP, back] of [
      [hipX, joints.kneeL, joints.footL, true],
      [hipX, joints.kneeR, joints.footR, false],
    ] as const) {
      const pantBase = back ? 0x0b1224 : 0x0f172a;
      const panelCol = back ? 0x1e3a8a : 0x1d4ed8;
      const pipeCol = back ? 0x2563eb : 0x38bdf8;
      const shoeAccent = back ? 0xa855f7 : 0xf43f5e;
      // Relaxed tapered street joggers
      bd.moveTo(hipP, hipY).lineTo(kneeP.x, kneeP.y)
        .stroke({ width: 10.6 * scale, color: pantBase, alpha: 0.99 * alphaMult, cap: 'round', join: 'round' });
      bd.moveTo(kneeP.x, kneeP.y).lineTo(footP.x, footP.y - 4 * scale)
        .stroke({ width: 8.2 * scale, color: pantBase, alpha: 0.99 * alphaMult, cap: 'round', join: 'round' });
      // Layered cobalt side panel on thigh
      bd.moveTo(hipP + facing * 1.4 * scale, hipY + 3 * scale)
        .lineTo(kneeP.x + facing * 1.6 * scale, kneeP.y)
        .stroke({ width: 4.4 * scale, color: panelCol, alpha: 0.92 * alphaMult, cap: 'round' });
      // Crisp electric cyan side piping
      gl.moveTo(hipP - facing * 2.4 * scale, hipY + 2 * scale)
        .lineTo(kneeP.x - facing * 2.0 * scale, kneeP.y)
        .lineTo(footP.x - facing * 1.6 * scale, footP.y - 6 * scale)
        .stroke({ width: 1.5 * scale, color: pipeCol, alpha: 0.88 * alphaMult, join: 'round' });
      // Jogger ankle cuff
      bd.circle(footP.x, footP.y - 4.2 * scale, 4.4 * scale)
        .fill({ color: 0x1e293b, alpha: 0.99 * alphaMult });
      // Chunky street high-top sneaker (navy upper, crisp white midsole, neon magenta/violet heel accent)
      bd.ellipse(footP.x + facing * 3.4 * scale, footP.y + 0.4 * scale, 8.4 * scale, 4.2 * scale)
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      bd.moveTo(footP.x - 4.2 * scale, footP.y + 2.8 * scale)
        .lineTo(footP.x + facing * 10.2 * scale, footP.y + 2.8 * scale)
        .stroke({ width: 2.2 * scale, color: 0xf0f9ff, alpha: 0.96 * alphaMult, cap: 'round' });
      gl.moveTo(footP.x - facing * 3.5 * scale, footP.y - 1.2 * scale)
        .lineTo(footP.x + facing * 4.5 * scale, footP.y - 1.2 * scale)
        .stroke({ width: 2.1 * scale, color: shoeAccent, alpha: 0.94 * alphaMult, cap: 'round' });
    }

    // 8b. Oversized Hoodie Back Sleeve (L) with Rolled-Up Cuff (when idle, hand tucks into kangaroo pocket!)
    {
      const shL = joints.shoulderL;
      const elL = joints.elbowL;
      const haL = joints.handL;
      const cuffLX = elL.x + (haL.x - elL.x) * 0.34;
      const cuffLY = elL.y + (haL.y - elL.y) * 0.34;
      // Loose upper hoodie sleeve
      bd.moveTo(shL.x, shL.y).lineTo(elL.x, elL.y)
        .stroke({ width: 10.6 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult, cap: 'round' });
      bd.moveTo(shL.x, shL.y).lineTo(elL.x, elL.y)
        .stroke({ width: 5.2 * scale, color: 0x1d4ed8, alpha: 0.86 * alphaMult, cap: 'round' });
      bd.moveTo(elL.x, elL.y).lineTo(cuffLX, cuffLY)
        .stroke({ width: 8.8 * scale, color: 0x1e293b, alpha: 0.99 * alphaMult, cap: 'round' });
      // Rolled-up cuff band with cyan trim
      gl.circle(cuffLX, cuffLY, 4.6 * scale).stroke({ width: 1.5 * scale, color: 0x38bdf8, alpha: 0.85 * alphaMult });
      // Clear forearm & taped wrist/hand (tucked neatly toward pocket when idle)
      if (!isIdle) {
        bd.moveTo(cuffLX, cuffLY).lineTo(haL.x, haL.y)
          .stroke({ width: 5.6 * scale, color: 0x334155, alpha: 0.98 * alphaMult, cap: 'round' });
        bd.circle(haL.x, haL.y, 4.0 * scale).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
        gl.circle(haL.x, haL.y, 4.0 * scale).stroke({ width: 1.2 * scale, color: 0x38bdf8, alpha: 0.84 * alphaMult });
      }
    }

    // 8c. Oversized Multi-Color Street Hoodie Torso (Midnight Navy + Cobalt Geometric Panels + Cyan Piping + Violet/Magenta Pocket Trim)
    const topL = { x: joints.neck.x - tnx * 12.2 * scale - tux * 2.5 * scale, y: joints.neck.y - tny * 12.2 * scale - tuy * 2.5 * scale };
    const topR = { x: joints.neck.x + tnx * 12.2 * scale - tux * 2.5 * scale, y: joints.neck.y + tny * 12.2 * scale - tuy * 2.5 * scale };
    const botR = { x: hipX + tnx * 11.4 * scale + tux * 4.2 * scale, y: hipY + tny * 11.4 * scale + tuy * 4.2 * scale };
    const botL = { x: hipX - tnx * 11.4 * scale + tux * 4.2 * scale, y: hipY - tny * 11.4 * scale + tuy * 4.2 * scale };
    const hoodiePts = [topL.x, topL.y, topR.x, topR.y, botR.x, botR.y, botL.x, botL.y];
    // Primary deep midnight navy body
    bd.poly(hoodiePts).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
    // Geometric cobalt chest & shoulder color-blocking panel
    const midL = { x: topL.x * 0.48 + botL.x * 0.52, y: topL.y * 0.48 + botL.y * 0.52 };
    const midR = { x: topR.x * 0.56 + botR.x * 0.44, y: topR.y * 0.56 + botR.y * 0.44 };
    bd.poly([topL.x, topL.y, topR.x, topR.y, midR.x, midR.y, midL.x, midL.y])
      .fill({ color: 0x1d4ed8, alpha: 0.94 * alphaMult });
    // Lighter cobalt diagonal chest chevron panel for silhouette depth
    bd.poly([
      topL.x + (topR.x - topL.x) * 0.25, topL.y + (topR.y - topL.y) * 0.25,
      topR.x, topR.y,
      midR.x, midR.y,
      cx, cy + 2.5 * scale,
    ]).fill({ color: 0x2563eb, alpha: 0.92 * alphaMult });
    // Crisp electric cyan outer silhouette rim + geometric chest seam piping
    bd.poly(hoodiePts).stroke({ width: 1.6 * scale, color: 0x38bdf8, alpha: 0.92 * alphaMult, join: 'round' });
    gl.moveTo(midL.x, midL.y).lineTo(midR.x, midR.y)
      .stroke({ width: 1.8 * scale, color: 0x38bdf8, alpha: 0.9 * alphaMult, cap: 'round' });
    // Kangaroo front pocket with neon violet/magenta trim
    const pkTopY = cy + 6.5 * scale;
    const pkBotY = hipY + 2.5 * scale;
    const pkHalfW = 7.8 * scale;
    const pkPts = [
      hipX - pkHalfW * 0.78 + facing * 1.4 * scale, pkTopY,
      hipX + pkHalfW * 0.78 + facing * 1.4 * scale, pkTopY,
      hipX + pkHalfW + facing * 1.4 * scale, pkBotY,
      hipX - pkHalfW + facing * 1.4 * scale, pkBotY,
    ];
    bd.poly(pkPts).fill({ color: 0x1e293b, alpha: 0.98 * alphaMult });
    gl.poly(pkPts).stroke({ width: 1.4 * scale, color: 0xa855f7, alpha: 0.92 * alphaMult, join: 'round' });
    // Neon magenta pocket slit highlight (where off-hand rests in idle!)
    gl.moveTo(hipX - pkHalfW * 0.7 + facing * 1.2 * scale, pkTopY + 1.5 * scale)
      .lineTo(hipX - pkHalfW * 0.92 + facing * 1.2 * scale, pkBotY - 1.5 * scale)
      .stroke({ width: 2.0 * scale, color: 0xf43f5e, alpha: 0.95 * alphaMult, cap: 'round' });
    // Ribbed hoodie hem trim
    bd.moveTo(botL.x, botL.y).lineTo(botR.x, botR.y)
      .stroke({ width: 3.4 * scale, color: 0x1e3a8a, alpha: 0.98 * alphaMult, cap: 'round' });

    // 8d. Front Sleeve (R) with Rolled-Up Cuff showing clear forearm swing angle
    {
      const shR = joints.shoulderR;
      const elR = joints.elbowR;
      const haR = joints.handR;
      const cuffRX = elR.x + (haR.x - elR.x) * 0.34;
      const cuffRY = elR.y + (haR.y - elR.y) * 0.34;
      bd.moveTo(shR.x, shR.y).lineTo(elR.x, elR.y)
        .stroke({ width: 10.6 * scale, color: 0x1d4ed8, alpha: 0.99 * alphaMult, cap: 'round' });
      gl.moveTo(shR.x, shR.y).lineTo(elR.x, elR.y)
        .stroke({ width: 1.8 * scale, color: 0x38bdf8, alpha: 0.72 * alphaMult, cap: 'round' });
      bd.moveTo(elR.x, elR.y).lineTo(cuffRX, cuffRY)
        .stroke({ width: 8.8 * scale, color: 0x2563eb, alpha: 0.99 * alphaMult, cap: 'round' });
      // Rolled-up cuff ring with cyan edge
      bd.circle(cuffRX, cuffRY, 4.9 * scale).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.circle(cuffRX, cuffRY, 4.9 * scale).stroke({ width: 1.6 * scale, color: 0x38bdf8, alpha: 0.92 * alphaMult });
      // Exposed agile forearm + athletic wrist tape + fingerless assassin glove
      bd.moveTo(cuffRX, cuffRY).lineTo(haR.x, haR.y)
        .stroke({ width: 5.8 * scale, color: 0x334155, alpha: 0.99 * alphaMult, cap: 'round' });
      const tapeX = cuffRX + (haR.x - cuffRX) * 0.72;
      const tapeY = cuffRY + (haR.y - cuffRY) * 0.72;
      gl.circle(tapeX, tapeY, 3.2 * scale).fill({ color: 0xa855f7, alpha: 0.9 * alphaMult });
      bd.circle(haR.x, haR.y, 4.2 * scale).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.circle(haR.x, haR.y, 4.2 * scale).stroke({ width: 1.3 * scale, color: 0x38bdf8, alpha: 0.9 * alphaMult });
    }

    // 8e. Oversized Pulled-Up Angled Hood Dome + Vibrant Neon Violet/Magenta Inner Hood Lining
    const hoodPts = [
      hx - facing * 13.8 * scale, hy + 10.2 * scale, // back neck drape
      hx - facing * 15.2 * scale, hy - 3.6 * scale,  // angled back hood crown
      hx - facing * 5.8 * scale, hy - 14.8 * scale,  // high angled hood peak
      hx + facing * 9.8 * scale, hy - 12.2 * scale,  // forward hood brim overhang
      hx + facing * 13.2 * scale, hy - 4.4 * scale,  // sharp brim tip
      hx + facing * 7.8 * scale, hy + 9.2 * scale,   // front collar tuck
      hx - facing * 2.5 * scale, hy + 11.4 * scale,  // lower hood collar
    ];
    // Deep midnight navy outer hood dome
    bd.poly(hoodPts).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
    // Cobalt top hood panel highlight
    bd.poly([
      hx - facing * 13.8 * scale, hy - 3.4 * scale,
      hx - facing * 5.4 * scale, hy - 14.2 * scale,
      hx + facing * 9.6 * scale, hy - 11.8 * scale,
      hx + facing * 1.5 * scale, hy - 2.6 * scale,
    ]).fill({ color: 0x1d4ed8, alpha: 0.94 * alphaMult });
    // Vibrant neon violet-to-magenta inner-hood lining framing the face cavity!
    const innerPts = [
      hx + facing * 1.4 * scale, hy - 9.4 * scale,
      hx + facing * 11.0 * scale, hy - 5.2 * scale,
      hx + facing * 8.6 * scale, hy + 7.2 * scale,
      hx - facing * 1.8 * scale, hy + 7.4 * scale,
      hx - facing * 3.8 * scale, hy - 2.0 * scale,
    ];
    bd.poly(innerPts).fill({ color: 0x3b0764, alpha: 0.99 * alphaMult });
    gl.poly(innerPts).stroke({ width: 1.8 * scale, color: 0xa855f7, alpha: 0.94 * alphaMult, join: 'round' });
    // Neon magenta inner-brim rim accent
    gl.moveTo(hx + facing * 11.2 * scale, hy - 5.0 * scale)
      .lineTo(hx + facing * 8.4 * scale, hy + 7.0 * scale)
      .stroke({ width: 2.0 * scale, color: 0xf43f5e, alpha: 0.92 * alphaMult, cap: 'round' });
    // Crisp electric cyan outer hood silhouette outline
    gl.poly(hoodPts).stroke({ width: 1.7 * scale, color: 0x38bdf8, alpha: 0.95 * alphaMult, join: 'round' });

    // 8f. 2 Short Physics-Driven Hoodie Drawstrings (reacting to movement/flips)
    const cordBaseX = joints.neck.x + facing * 5.2 * scale;
    const cordBaseY = joints.neck.y + 2.2 * scale;
    const swingFreq = isFlip ? 20 : 6.2;
    const swingAmp = isFlip ? 8.5 : 2.8;
    const swayA = Math.sin(clock * swingFreq) * swingAmp - facing * (isFlip ? 5 : 1.2);
    const swayB = Math.cos(clock * swingFreq * 1.12 + 0.8) * swingAmp - facing * (isFlip ? 3.5 : 0.6);
    const c1EndX = cordBaseX - facing * 2.2 * scale + swayA * scale;
    const c1EndY = cordBaseY + (isFlip ? 7.5 : 13.5) * scale;
    const c2EndX = cordBaseX + facing * 2.2 * scale + swayB * scale;
    const c2EndY = cordBaseY + (isFlip ? 8.5 : 15.2) * scale;
    gl.moveTo(cordBaseX - facing * 1.6 * scale, cordBaseY)
      .quadraticCurveTo(cordBaseX + swayA * 0.4 * scale, cordBaseY + 6 * scale, c1EndX, c1EndY)
      .stroke({ width: 1.6 * scale, color: 0x38bdf8, alpha: 0.96 * alphaMult, cap: 'round' });
    gl.moveTo(cordBaseX + facing * 1.6 * scale, cordBaseY)
      .quadraticCurveTo(cordBaseX + swayB * 0.4 * scale, cordBaseY + 7 * scale, c2EndX, c2EndY)
      .stroke({ width: 1.6 * scale, color: 0x38bdf8, alpha: 0.96 * alphaMult, cap: 'round' });
    // Bright metallic drawstring aglets
    gl.circle(c1EndX, c1EndY, 1.5 * scale).fill({ color: 0xf0f9ff, alpha: 0.98 * alphaMult });
    gl.circle(c2EndX, c2EndY, 1.5 * scale).fill({ color: 0xf43f5e, alpha: 0.98 * alphaMult });

    // 8g. Signature Focal Point: Sharp Glowing Chromatic Reflective Glasses beneath hood brim
    const gx = hx + facing * 4.4 * scale;
    const gy = hy - 1.6 * scale;
    const glintPulse = 0.85 + Math.sin(clock * 7.5) * 0.15;
    // Soft chromatic outer halo behind glasses
    gl.roundRect(gx - 2.6 * scale, gy - 3.6 * scale, 11.4 * scale, 6.4 * scale, 2.0 * scale)
      .fill({ color: 0x60a5fa, alpha: 0.28 * glintPulse * alphaMult });
    // Left & right sharp rectangular street lenses (#60a5fa core + cyan/magenta sheen)
    const l1x = gx - 1.2 * scale;
    const l2x = gx + facing * 4.8 * scale - 1.2 * scale;
    gl.roundRect(l1x, gy - 2.6 * scale, 4.8 * scale, 4.4 * scale, 1.1 * scale)
      .fill({ color: 0x60a5fa, alpha: 0.95 * alphaMult });
    gl.roundRect(l2x, gy - 2.4 * scale, 4.2 * scale, 4.0 * scale, 1.0 * scale)
      .fill({ color: 0x38bdf8, alpha: 0.92 * alphaMult });
    // Diagonal cyan-to-magenta reflective lens sheen
    gl.moveTo(l1x + 0.8 * scale, gy + 1.0 * scale).lineTo(l1x + 3.8 * scale, gy - 1.9 * scale)
      .stroke({ width: 1.4 * scale, color: 0xf0f9ff, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(l2x + 0.6 * scale, gy + 0.9 * scale).lineTo(l2x + 3.4 * scale, gy - 1.7 * scale)
      .stroke({ width: 1.3 * scale, color: 0xf43f5e, alpha: 0.94 * alphaMult, cap: 'round' });
    // Crisp dark chrome frames + bridge
    bd.roundRect(l1x, gy - 2.6 * scale, 4.8 * scale, 4.4 * scale, 1.1 * scale)
      .stroke({ width: 1.1 * scale, color: 0xe2e8f0, alpha: 0.95 * alphaMult });
    bd.roundRect(l2x, gy - 2.4 * scale, 4.2 * scale, 4.0 * scale, 1.0 * scale)
      .stroke({ width: 1.0 * scale, color: 0xe2e8f0, alpha: 0.92 * alphaMult });

    // 8h. Midnight Iron Bat (Electric Cyan Grip Wrap, Brushed-Steel Barrel & Violet-Cyan Kinetic Sheen)
    // In idle stance, slung diagonally across back shoulder for instant silhouette contrast!
    const h = joints.handR;
    const el = joints.elbowR;
    const ang = isIdle
      ? (facing === 1 ? -2.42 : -0.72)
      : Math.atan2(h.y - el.y, h.x - el.x);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const nx = -dy;
    const ny = dx;
    const knobX = h.x - dx * 9.5 * scale;
    const knobY = h.y - dy * 9.5 * scale;
    const gripEndX = h.x + dx * 18 * scale;
    const gripEndY = h.y + dy * 18 * scale;
    const midX = h.x + dx * 31 * scale;
    const midY = h.y + dy * 31 * scale;
    const tipX = h.x + dx * 62 * scale;
    const tipY = h.y + dy * 62 * scale;
    // Bat knob
    bd.circle(knobX, knobY, 3.5 * scale).fill({ color: 0x1d4ed8, alpha: 0.99 * alphaMult });
    gl.circle(knobX, knobY, 3.5 * scale).stroke({ width: 1.0 * scale, color: 0x38bdf8, alpha: 0.9 * alphaMult });
    // Electric cyan wrapped grip handle
    bd.moveTo(knobX, knobY).lineTo(gripEndX, gripEndY)
      .stroke({ width: 4.8 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult, cap: 'round' });
    gl.moveTo(knobX + dx * 2.5 * scale, knobY + dy * 2.5 * scale).lineTo(gripEndX, gripEndY)
      .stroke({ width: 2.2 * scale, color: 0x38bdf8, alpha: 0.95 * alphaMult, cap: 'round' });
    // Tapered Midnight Iron barrel polygon
    const batPts = [
      gripEndX + nx * 2.5 * scale, gripEndY + ny * 2.5 * scale,
      midX + nx * 4.6 * scale, midY + ny * 4.6 * scale,
      tipX + nx * 5.4 * scale, tipY + ny * 5.4 * scale,
      tipX - nx * 5.4 * scale, tipY - ny * 5.4 * scale,
      midX - nx * 4.6 * scale, midY - ny * 4.6 * scale,
      gripEndX - nx * 2.5 * scale, gripEndY - ny * 2.5 * scale,
    ];
    bd.poly(batPts).fill({ color: 0x334155, alpha: 0.99 * alphaMult });
    bd.poly(batPts).stroke({ width: 1.2 * scale, color: 0x0f172a, alpha: 0.95 * alphaMult, join: 'round' });
    // Bright ice-white specular ridge + chromatic cyan/violet kinetic edge
    gl.moveTo(midX + nx * 1.7 * scale, midY + ny * 1.7 * scale)
      .lineTo(tipX + nx * 1.7 * scale, tipY + ny * 1.7 * scale)
      .stroke({ width: 2.9 * scale, color: 0xf0f9ff, alpha: 0.9 * alphaMult, cap: 'round' });
    gl.moveTo(gripEndX - nx * 1.9 * scale, gripEndY - ny * 1.9 * scale)
      .lineTo(tipX - nx * 3.1 * scale, tipY - ny * 3.1 * scale)
      .stroke({ width: 2.2 * scale, color: 0xa855f7, alpha: 0.88 * alphaMult, cap: 'round' });
    // End-cap disc with cyan ring
    bd.circle(tipX, tipY, 4.9 * scale).fill({ color: 0x94a3b8, alpha: 0.99 * alphaMult });
    gl.circle(tipX, tipY, 4.9 * scale).stroke({ width: 1.2 * scale, color: 0x38bdf8, alpha: 0.9 * alphaMult });
  }

  // 9. ENADER — Multi-Color Core Tactical Recon Marksman (Slate-Indigo Coat, Bright Cyan Tech Seams, Tactical White Harness Straps & Amber-Orange Scouter Optic)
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

    // 9a. Slate-Indigo Recon Trousers + Cyan Tech Seams + White Holster Straps + Tactical Boots
    for (const [kneeP, footP, back] of [
      [joints.kneeL, joints.footL, true],
      [joints.kneeR, joints.footR, false],
    ] as const) {
      const pantCol = back ? 0x1e293b : 0x312e81;
      const seamCol = back ? 0x0891b2 : 0x06b6d4;
      bd.moveTo(hipX, hipY).lineTo(kneeP.x, kneeP.y)
        .stroke({ width: 9.8 * scale, color: pantCol, alpha: 0.99 * alphaMult, cap: 'round', join: 'round' });
      bd.moveTo(kneeP.x, kneeP.y).lineTo(footP.x, footP.y - 3 * scale)
        .stroke({ width: 8.4 * scale, color: 0x1e293b, alpha: 0.99 * alphaMult, cap: 'round', join: 'round' });
      // Armored cyan-rimmed knee pad
      bd.circle(kneeP.x + facing * 1.5 * scale, kneeP.y, 4.5 * scale)
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.circle(kneeP.x + facing * 1.5 * scale, kneeP.y, 4.5 * scale)
        .stroke({ width: 1.4 * scale, color: seamCol, alpha: 0.94 * alphaMult });
      // Crisp tactical white thigh harness strap
      gl.moveTo(hipX + (kneeP.x - hipX) * 0.45 - 4.0 * scale, hipY + (kneeP.y - hipY) * 0.45)
        .lineTo(hipX + (kneeP.x - hipX) * 0.45 + 4.0 * scale, hipY + (kneeP.y - hipY) * 0.45)
        .stroke({ width: 2.0 * scale, color: 0xe2e8f0, alpha: 0.92 * alphaMult });
      // Combat boot with cyan sole seam & amber heel node
      bd.ellipse(footP.x + facing * 3.0 * scale, footP.y + 0.5 * scale, 7.8 * scale, 3.9 * scale)
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.moveTo(footP.x - 2 * scale, footP.y - 1 * scale).lineTo(footP.x + facing * 6.4 * scale, footP.y - 1 * scale)
        .stroke({ width: 1.5 * scale, color: 0x06b6d4, alpha: 0.9 * alphaMult });
      gl.circle(footP.x - facing * 2.5 * scale, footP.y, 1.4 * scale)
        .fill({ color: 0xf59e0b, alpha: 0.92 * alphaMult });
    }

    // 9b. Recon Tactical Backpack (slate-indigo casing, white straps, cyan power cells, amber telemetry beacon — shed during Q Sniper!)
    if (!sniper) {
      const packX = cx - facing * 14 * scale;
      const packY = cy - 4 * scale;
      bd.roundRect(packX - 7.8 * scale, packY, 15.6 * scale, 24 * scale, 4.2 * scale)
        .fill({ color: 0x1e293b, alpha: 0.99 * alphaMult });
      bd.roundRect(packX - 7.8 * scale, packY, 15.6 * scale, 24 * scale, 4.2 * scale)
        .stroke({ width: 1.5 * scale, color: 0x06b6d4, alpha: 0.94 * alphaMult });
      // Crisp white tactical harness buckle across pack
      gl.moveTo(packX - 6.8 * scale, packY + 18 * scale).lineTo(packX + 6.8 * scale, packY + 18 * scale)
        .stroke({ width: 2.2 * scale, color: 0xe2e8f0, alpha: 0.94 * alphaMult });
      // Twin glowing cyan power cells + recon antenna with amber beacon
      gl.roundRect(packX - 4.2 * scale, packY + 4 * scale, 3.4 * scale, 11 * scale, 1.4 * scale)
        .fill({ color: 0x06b6d4, alpha: 0.92 * alphaMult });
      gl.roundRect(packX + 0.8 * scale, packY + 4 * scale, 3.4 * scale, 11 * scale, 1.4 * scale)
        .fill({ color: 0x22d3ee, alpha: 0.84 * alphaMult });
      bd.moveTo(packX - facing * 3 * scale, packY).lineTo(packX - facing * 6 * scale, packY - 12.5 * scale)
        .stroke({ width: 1.8 * scale, color: 0xe2e8f0, alpha: 0.96 * alphaMult, cap: 'round' });
      gl.circle(packX - facing * 6 * scale, packY - 13 * scale, 2.1 * scale)
        .fill({ color: 0xf59e0b, alpha: 0.98 * alphaMult });
    }

    // 9c. Layered Slate-Indigo Tactical Coat & White Cross-Harness Straps
    const vestTopL = { x: joints.neck.x - tnx * 10.6 * scale - tux * 2 * scale, y: joints.neck.y - tny * 10.6 * scale - tuy * 2 * scale };
    const vestTopR = { x: joints.neck.x + tnx * 10.6 * scale - tux * 2 * scale, y: joints.neck.y + tny * 10.6 * scale - tuy * 2 * scale };
    const vestBotR = { x: hipX + tnx * 8.6 * scale + tux * 2.2 * scale, y: hipY + tny * 8.6 * scale + tuy * 2.2 * scale };
    const vestBotL = { x: hipX - tnx * 8.6 * scale + tux * 2.2 * scale, y: hipY - tny * 8.6 * scale + tuy * 2.2 * scale };
    const vestPts = [vestTopL.x, vestTopL.y, vestTopR.x, vestTopR.y, vestBotR.x, vestBotR.y, vestBotL.x, vestBotL.y];
    // Primary slate-indigo coat fill
    bd.poly(vestPts).fill({ color: 0x1e293b, alpha: 0.99 * alphaMult });
    // Layered indigo ballistic chest panel
    bd.poly([
      vestTopL.x + tnx * 2.0 * scale - tux * 2.0 * scale, vestTopL.y + tny * 2.0 * scale - tuy * 2.0 * scale,
      vestTopR.x - tnx * 2.0 * scale - tux * 2.0 * scale, vestTopR.y - tny * 2.0 * scale - tuy * 2.0 * scale,
      vestBotR.x - tnx * 1.6 * scale + tux * 4.5 * scale, vestBotR.y - tny * 1.6 * scale + tuy * 4.5 * scale,
      vestBotL.x + tnx * 1.6 * scale + tux * 4.5 * scale, vestBotL.y + tny * 1.6 * scale + tuy * 4.5 * scale,
    ]).fill({ color: 0x312e81, alpha: 0.96 * alphaMult });
    // Crisp cyan tech seam outline around coat
    bd.poly(vestPts).stroke({ width: 1.6 * scale, color: 0x06b6d4, alpha: 0.94 * alphaMult, join: 'round' });
    // Crisp tactical white harness & backpack shoulder straps (#e2e8f0)
    gl.moveTo(vestTopL.x + tnx * 3.0 * scale, vestTopL.y + 1 * scale)
      .lineTo(vestBotL.x + tnx * 3.2 * scale, vestBotL.y - 1 * scale)
      .moveTo(vestTopR.x - tnx * 3.0 * scale, vestTopR.y + 1 * scale)
      .lineTo(vestBotR.x - tnx * 3.2 * scale, vestBotR.y - 1 * scale)
      .stroke({ width: 2.2 * scale, color: 0xe2e8f0, alpha: 0.92 * alphaMult, cap: 'round' });
    // Glowing cyan chest tech seam + amber recon status core
    gl.moveTo(cx - tnx * 6.8 * scale, cy + 1.6 * scale).lineTo(cx + tnx * 6.8 * scale, cy + 1.6 * scale)
      .stroke({ width: 2.2 * scale, color: 0x06b6d4, alpha: 0.96 * alphaMult, cap: 'round' });
    gl.circle(cx + facing * 3.8 * scale, cy - 3.6 * scale, 2.3 * scale)
      .fill({ color: 0xf59e0b, alpha: 0.98 * alphaMult });
    // Tactical utility belt with white/cyan buckles
    bd.moveTo(vestBotL.x - tnx * 1.0 * scale, vestBotL.y - tny * 1.0 * scale)
      .lineTo(vestBotR.x + tnx * 1.0 * scale, vestBotR.y + tny * 1.0 * scale)
      .stroke({ width: 4.2 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult, cap: 'round' });
    gl.rect(hipX - 5 * scale, hipY - 2 * scale, 4 * scale, 3.8 * scale).fill({ color: 0xe2e8f0, alpha: 0.95 * alphaMult });
    gl.rect(hipX + 1 * scale, hipY - 2 * scale, 4 * scale, 3.8 * scale).fill({ color: 0x06b6d4, alpha: 0.96 * alphaMult });

    // 9d. Slate-Indigo Sleeves, Cyan Tech Trim & Armored Shoulder Pads
    for (const [shP, elP, haP, back] of [
      [joints.shoulderL, joints.elbowL, joints.handL, true],
      [joints.shoulderR, joints.elbowR, joints.handR, false],
    ] as const) {
      bd.moveTo(shP.x, shP.y).lineTo(elP.x, elP.y)
        .stroke({ width: 8.6 * scale, color: back ? 0x1e293b : 0x312e81, alpha: 0.99 * alphaMult, cap: 'round' });
      bd.moveTo(elP.x, elP.y).lineTo(haP.x, haP.y)
        .stroke({ width: 6.8 * scale, color: back ? 0x1e293b : 0x334155, alpha: 0.99 * alphaMult, cap: 'round' });
      // Bright cyan sleeve tech seam
      gl.moveTo(shP.x, shP.y).lineTo(elP.x, elP.y)
        .stroke({ width: 1.5 * scale, color: 0x06b6d4, alpha: 0.78 * alphaMult, cap: 'round' });
      // Shoulder armor pad with crisp white/cyan trim
      bd.ellipse(shP.x, shP.y - 1.5 * scale, 6.2 * scale, 4.0 * scale)
        .fill({ color: 0x1e293b, alpha: 0.99 * alphaMult });
      gl.ellipse(shP.x, shP.y - 1.5 * scale, 6.2 * scale, 4.0 * scale)
        .stroke({ width: 1.4 * scale, color: back ? 0x06b6d4 : 0xe2e8f0, alpha: 0.92 * alphaMult });
      // Gloved hand + cyan wrist cuff
      gl.circle(haP.x, haP.y, 4.0 * scale).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.circle(haP.x, haP.y, 4.0 * scale).stroke({ width: 1.2 * scale, color: 0x06b6d4, alpha: 0.9 * alphaMult });
    }

    // 9e. Head: Layered Slate-Indigo Tactical Recon Cap + Cyan Seam
    {
      const a0 = Math.PI * 0.98;
      const a1 = Math.PI * 2.02;
      const rCap = 10.6 * scale;
      bd.moveTo(hx + Math.cos(a0) * rCap, hy - 1.0 * scale + Math.sin(a0) * rCap)
        .arc(hx, hy - 1.0 * scale, rCap, a0, a1)
        .fill({ color: 0x312e81, alpha: 0.99 * alphaMult });
      const h0 = Math.PI * 1.15;
      const h1 = Math.PI * 1.85;
      const rHi = 8.6 * scale;
      const hiCx = hx + facing * 1.2 * scale;
      gl.moveTo(hiCx + Math.cos(h0) * rHi, hy - 2.0 * scale + Math.sin(h0) * rHi)
        .arc(hiCx, hy - 2.0 * scale, rHi, h0, h1)
        .stroke({ width: 2.0 * scale, color: 0x06b6d4, alpha: 0.9 * alphaMult, cap: 'round' });
    }

    if (!sniper) {
      // Sleek tactical recon visor with amber-orange optic glint + cyan rim
      bd.roundRect(hx - 2.2 * scale + facing * 3.0 * scale, hy - 4.6 * scale, 11.8 * scale, 5.4 * scale, 1.8 * scale)
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      bd.roundRect(hx - 2.2 * scale + facing * 3.0 * scale, hy - 4.6 * scale, 11.8 * scale, 5.4 * scale, 1.8 * scale)
        .stroke({ width: 1.3 * scale, color: 0x06b6d4, alpha: 0.94 * alphaMult });
      gl.moveTo(hx - 0.8 * scale + facing * 3.4 * scale, hy - 2.2 * scale)
        .lineTo(hx + 8.0 * scale + facing * 3.4 * scale, hy - 2.2 * scale)
        .stroke({ width: 1.8 * scale, color: 0xf59e0b, alpha: 0.96 * alphaMult, cap: 'round' });
    } else {
      // Vivid single-eye Amber-Orange Scouter optic with cyan frame & targeting reticle
      const sx = hx + facing * 7.8 * scale;
      const sy = hy - 2.0 * scale;
      bd.moveTo(hx - facing * 8.5 * scale, sy).lineTo(sx, sy)
        .stroke({ width: 2.8 * scale, color: 0xe2e8f0, alpha: 0.96 * alphaMult });
      gl.roundRect(sx - 5.6 * scale, sy - 4.6 * scale, 11.2 * scale, 9.2 * scale, 2.2 * scale)
        .fill({ color: 0xf59e0b, alpha: 0.52 * alphaMult });
      gl.roundRect(sx - 5.6 * scale, sy - 4.6 * scale, 11.2 * scale, 9.2 * scale, 2.2 * scale)
        .stroke({ width: 1.9 * scale, color: 0x06b6d4, alpha: 0.98 * alphaMult });
      gl.circle(sx + facing * 0.5 * scale, sy, 2.5 * scale).fill({ color: 0xf59e0b, alpha: 0.99 * alphaMult });
      gl.circle(sx + facing * 0.5 * scale, sy, 4.5 * scale).stroke({ width: 1.1 * scale, color: 0xfef3c7, alpha: 0.84 * alphaMult });
    }

    // 9f. Weapon anchored tightly in Right Hand, aligned precisely to aimAngle!
    const hr = joints.handR;
    const er = joints.elbowR;
    const aimA =
      typeof opts.enaderAimAngle === 'number' && Number.isFinite(opts.enaderAimAngle)
        ? opts.enaderAimAngle
        : Math.atan2(hr.y - er.y, hr.x - er.x);
    const dx = Math.cos(aimA);
    const dy = Math.sin(aimA);
    const flipY = dx >= 0 ? -1 : 1;
    const ux = -dy * flipY;
    const uy = dx * flipY;
    const pt = (fwd: number, up: number) => ({
      x: hr.x + (dx * fwd + ux * up) * scale,
      y: hr.y + (dy * fwd + uy * up) * scale,
    });

    if (!sniper) {
      // Tactical Recon Pistol (slate-indigo frame, crisp white slide highlight, cyan under-rail & amber front sight)
      const g1 = pt(-3.5, 1.5);
      const g2 = pt(4.2, 1.5);
      const g3 = pt(1.5, -10.5);
      const g4 = pt(-6.5, -10.0);
      bd.poly([g1.x, g1.y, g2.x, g2.y, g3.x, g3.y, g4.x, g4.y])
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      const tg1 = pt(4.5, -1.8);
      const tg2 = pt(9.8, -1.8);
      const tg3 = pt(10.6, 2.2);
      const tg4 = pt(3.5, 2.2);
      bd.moveTo(tg1.x, tg1.y).lineTo(tg2.x, tg2.y).lineTo(tg3.x, tg3.y).lineTo(tg4.x, tg4.y)
        .stroke({ width: 1.5 * scale, color: 0x334155, alpha: 0.98 * alphaMult, join: 'round' });
      const f1 = pt(-3.0, 2.2);
      const f2 = pt(24.0, 2.2);
      const f3 = pt(24.0, 5.2);
      const f4 = pt(-4.5, 5.2);
      bd.poly([f1.x, f1.y, f2.x, f2.y, f3.x, f3.y, f4.x, f4.y])
        .fill({ color: 0x1e293b, alpha: 0.99 * alphaMult });
      const rl1 = pt(8.5, 1.8);
      const rl2 = pt(21.5, 1.8);
      gl.moveTo(rl1.x, rl1.y).lineTo(rl2.x, rl2.y)
        .stroke({ width: 2.0 * scale, color: 0x06b6d4, alpha: 0.96 * alphaMult, cap: 'round' });
      const s1 = pt(-5.2, 5.2);
      const s2 = pt(26.5, 5.2);
      const s3 = pt(26.5, 10.6);
      const s4 = pt(-4.6, 10.6);
      bd.poly([s1.x, s1.y, s2.x, s2.y, s3.x, s3.y, s4.x, s4.y])
        .fill({ color: 0x312e81, alpha: 0.99 * alphaMult });
      bd.poly([s1.x, s1.y, s2.x, s2.y, s3.x, s3.y, s4.x, s4.y])
        .stroke({ width: 1.1 * scale, color: 0x0f172a, alpha: 0.95 * alphaMult, join: 'round' });
      const hi1 = pt(-3.5, 9.5);
      const hi2 = pt(25.0, 9.5);
      gl.moveTo(hi1.x, hi1.y).lineTo(hi2.x, hi2.y)
        .stroke({ width: 1.7 * scale, color: 0xe2e8f0, alpha: 0.94 * alphaMult, cap: 'round' });
      const rs = pt(-3.0, 12.2);
      const fs = pt(24.5, 12.0);
      bd.circle(rs.x, rs.y, 1.8 * scale).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.circle(fs.x, fs.y, 1.6 * scale).fill({ color: 0xf59e0b, alpha: 0.99 * alphaMult });
      const ep1 = pt(7.0, 7.6);
      const ep2 = pt(13.5, 7.6);
      bd.moveTo(ep1.x, ep1.y).lineTo(ep2.x, ep2.y)
        .stroke({ width: 2.2 * scale, color: 0x020617, alpha: 0.92 * alphaMult });
      const mz = pt(28.5, 7.5);
      bd.circle(mz.x, mz.y, 2.2 * scale).fill({ color: 0x020617, alpha: 0.95 * alphaMult });
      gl.circle(mz.x, mz.y, 3.0 * scale).fill({ color: 0x06b6d4, alpha: 0.45 * alphaMult });
    } else {
      // Scouter Rail-Sniper Rifle (slate-indigo chassis, white trim, cyan magnetic rails, amber optic & crimson-amber diode)
      const st1 = pt(-26, 2.0);
      const st2 = pt(-8, 4.0);
      const st3 = pt(-8, 9.5);
      const st4 = pt(-26, 8.8);
      bd.poly([st1.x, st1.y, st2.x, st2.y, st3.x, st3.y, st4.x, st4.y])
        .fill({ color: 0x1e293b, alpha: 0.99 * alphaMult });
      const rg1 = pt(-3, 2.0);
      const rg2 = pt(3.5, 2.0);
      const rg3 = pt(0.5, -10.0);
      const rg4 = pt(-5.5, -9.5);
      bd.poly([rg1.x, rg1.y, rg2.x, rg2.y, rg3.x, rg3.y, rg4.x, rg4.y])
        .fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      const rc1 = pt(-9, 3.0);
      const rc2 = pt(24, 3.0);
      const rc3 = pt(24, 11.2);
      const rc4 = pt(-9, 11.2);
      bd.poly([rc1.x, rc1.y, rc2.x, rc2.y, rc3.x, rc3.y, rc4.x, rc4.y])
        .fill({ color: 0x312e81, alpha: 0.99 * alphaMult });
      bd.poly([rc1.x, rc1.y, rc2.x, rc2.y, rc3.x, rc3.y, rc4.x, rc4.y])
        .stroke({ width: 1.3 * scale, color: 0xe2e8f0, alpha: 0.92 * alphaMult });
      const rTopA = pt(20, 9.2);
      const rTopB = pt(72, 8.6);
      const rBotA = pt(20, 4.6);
      const rBotB = pt(72, 5.2);
      bd.moveTo(rTopA.x, rTopA.y).lineTo(rTopB.x, rTopB.y)
        .moveTo(rBotA.x, rBotA.y).lineTo(rBotB.x, rBotB.y)
        .stroke({ width: 3.6 * scale, color: 0x0f172a, alpha: 0.99 * alphaMult, cap: 'round' });
      gl.moveTo(rTopA.x, rTopA.y).lineTo(rTopB.x, rTopB.y)
        .moveTo(rBotA.x, rBotA.y).lineTo(rBotB.x, rBotB.y)
        .stroke({ width: 2.0 * scale, color: 0x06b6d4, alpha: 0.98 * alphaMult, cap: 'round' });
      const cA = pt(22, 6.9);
      const cB = pt(70, 6.9);
      gl.moveTo(cA.x, cA.y).lineTo(cB.x, cB.y)
        .stroke({ width: 2.2 * scale, color: 0xf8fafc, alpha: 0.92 * alphaMult, cap: 'round' });
      const sc1 = pt(2, 12.2);
      const sc2 = pt(21, 12.2);
      const sc3 = pt(23, 18.2);
      const sc4 = pt(1, 18.2);
      bd.poly([sc1.x, sc1.y, sc2.x, sc2.y, sc3.x, sc3.y, sc4.x, sc4.y])
        .fill({ color: 0x1e293b, alpha: 0.99 * alphaMult });
      bd.poly([sc1.x, sc1.y, sc2.x, sc2.y, sc3.x, sc3.y, sc4.x, sc4.y])
        .stroke({ width: 1.2 * scale, color: 0x06b6d4, alpha: 0.95 * alphaMult });
      const lens = pt(22.5, 15.2);
      gl.circle(lens.x, lens.y, 2.5 * scale).fill({ color: 0xf59e0b, alpha: 0.99 * alphaMult });
      const mz = pt(75, 6.9);
      bd.circle(mz.x, mz.y, 4.2 * scale).fill({ color: 0x0f172a, alpha: 0.99 * alphaMult });
      gl.circle(mz.x, mz.y, 4.2 * scale).fill({ color: 0xf59e0b, alpha: 0.6 * alphaMult });
      gl.circle(mz.x, mz.y, 2.2 * scale).fill({ color: 0xfef2f2, alpha: 0.99 * alphaMult });
    }
  }

  // 8. TAKII-RO — Gravity Lord: Tattered Midnight-Indigo Hooded Cloak, Dark Emerald Inner Lining,
  //    Glowing Emerald Trims & Eyes, and 4 Orbiting Obsidian Rock Shards (emerald + violet veins)!
  if (opts.hasTakiiroGear) {
    const hx = joints.head.x;
    const hy = joints.head.y;
    const cx = joints.chest.x;
    const cy = joints.chest.y;
    const hipX = joints.hip.x;
    const hipY = joints.hip.y;
    const spatial = Boolean(opts.takiiroSpatialActive);
    const ult = Boolean(opts.takiiroUltActive);
    const pulling = Boolean(opts.takiiroPulling);
    const waveA = Math.sin(clock * (spatial ? 9.5 : 4.8)) * 4.5 * scale;
    const waveB = Math.cos(clock * (spatial ? 8.2 : 4.1)) * 3.8 * scale;

    // 8a. Anti-gravity subtle levitation ring underneath floating cloak hem
    const ringY = Math.max(joints.footL.y, joints.footR.y) + 8 * scale;
    gl.ellipse(hipX, ringY, (spatial ? 28 : 22) * scale, 5.5 * scale).stroke({
      width: (spatial ? 2.4 : 1.7) * scale,
      color: 0x22c55e,
      alpha: (spatial ? 0.78 : 0.45) * alphaMult,
    });

    // 8b. Inner Dark Emerald Mantle Layer (#064e3b) billowing beneath outer cloak
    const innerCloak = [
      cx - facing * 9 * scale, cy - 4 * scale,
      cx + facing * 10 * scale, cy - 2 * scale,
      hipX + facing * (14 + waveB * 0.25) * scale, hipY + 34 * scale,
      hipX + facing * 2 * scale, hipY + 41 * scale,
      hipX - facing * (13 - waveA * 0.3) * scale, hipY + 38 * scale,
      hipX - facing * (24 + waveB * 0.4) * scale, hipY + 33 * scale,
      hipX - facing * 15 * scale, hipY + 6 * scale,
    ];
    bd.poly(innerCloak).fill({ color: 0x064e3b, alpha: 0.96 * alphaMult });

    // 8c. Outer Long Tattered Midnight-Indigo Cloak (#0f172a / #1e1b4b) with tattered bottom splits
    const outerCloak = [
      hx - facing * 11 * scale, hy + 5 * scale,
      cx + facing * 11 * scale, cy - 3 * scale,
      hipX + facing * (12 + waveA * 0.2) * scale, hipY + 26 * scale,
      hipX + facing * 6 * scale, hipY + 38 * scale,
      hipX - facing * 1 * scale, hipY + 30 * scale,
      hipX - facing * (10 + waveA * 0.35) * scale, hipY + 42 * scale,
      hipX - facing * (18 + waveB * 0.45) * scale, hipY + 30 * scale,
      hipX - facing * (29 + waveA * 0.55) * scale, hipY + 36 * scale,
      cx - facing * 17 * scale, cy + 12 * scale,
    ];
    bd.poly(outerCloak).fill({ color: 0x0f172a, alpha: 0.98 * alphaMult });
    // Deep indigo folded shoulder panel (#1e1b4b) for multi-tone depth
    const shoulderMantle = [
      hx - facing * 11 * scale, hy + 4 * scale,
      cx + facing * 12 * scale, cy - 3 * scale,
      cx + facing * 10 * scale, cy + 12 * scale,
      cx - facing * 14 * scale, cy + 14 * scale,
    ];
    bd.poly(shoulderMantle).fill({ color: 0x1e1b4b, alpha: 0.96 * alphaMult });

    // Luminous emerald trim lines along front lapels & tattered cloak edge (#22c55e / #4ade80)
    gl.moveTo(cx + facing * 10 * scale, cy - 2 * scale)
      .lineTo(hipX + facing * (11 + waveA * 0.2) * scale, hipY + 25 * scale)
      .lineTo(hipX + facing * 6 * scale, hipY + 37 * scale)
      .stroke({ width: 2.1 * scale, color: spatial ? 0x4ade80 : 0x22c55e, alpha: 0.92 * alphaMult, cap: 'round', join: 'round' });
    gl.moveTo(hipX - facing * (10 + waveA * 0.35) * scale, hipY + 41 * scale)
      .lineTo(hipX - facing * (18 + waveB * 0.45) * scale, hipY + 30 * scale)
      .lineTo(hipX - facing * (29 + waveA * 0.55) * scale, hipY + 35 * scale)
      .stroke({ width: 1.6 * scale, color: 0x22c55e, alpha: 0.72 * alphaMult, cap: 'round', join: 'round' });
    // Central glowing emerald gravity emblem on chest
    gl.poly([
      cx + facing * 3 * scale, cy + 1 * scale,
      cx + facing * 7 * scale, cy + 6 * scale,
      cx + facing * 3 * scale, cy + 11 * scale,
      cx - facing * 1 * scale, cy + 6 * scale,
    ]).stroke({ width: 1.7 * scale, color: 0x4ade80, alpha: 0.92 * alphaMult, join: 'round' });

    // 8d. Deep Pointed Hood over Head (#0f172a + #1e1b4b + emerald rim) & Luminous Green Eyes
    const hoodPts = [
      hx - facing * (headR * 1.45), hy + headR * 0.65,
      hx - facing * (headR * 1.55), hy - headR * 0.45,
      hx - facing * (headR * 0.55), hy - headR * 1.38,
      hx + facing * (headR * 0.95), hy - headR * 1.05,
      hx + facing * (headR * 1.18), hy - headR * 0.12,
      hx + facing * (headR * 0.42), hy + headR * 0.52,
    ];
    bd.poly(hoodPts).fill({ color: 0x1e1b4b, alpha: 0.99 * alphaMult });
    // Shadowed inner face recess inside hood
    bd.circle(hx + facing * 2.2 * scale, hy + 0.4 * scale, headR * 0.74).fill({
      color: 0x050814,
      alpha: 0.98 * alphaMult,
    });
    // Crisp glowing emerald hood brow trim
    gl.moveTo(hx - facing * (headR * 0.55), hy - headR * 1.36)
      .lineTo(hx + facing * (headR * 0.95), hy - headR * 1.04)
      .lineTo(hx + facing * (headR * 1.16), hy - headR * 0.12)
      .stroke({ width: 2.2 * scale, color: 0x22c55e, alpha: 0.94 * alphaMult, cap: 'round', join: 'round' });
    // Piercing twin luminous green eyes peering out of shadowed hood
    const eyeY = hy - 1.2 * scale;
    const eye1X = hx + facing * 3.0 * scale;
    const eye2X = hx + facing * 7.6 * scale;
    gl.circle(eye1X, eyeY, (spatial || ult ? 3.2 : 2.4) * scale).fill({ color: 0x22c55e, alpha: 0.55 * alphaMult });
    gl.circle(eye2X, eyeY, (spatial || ult ? 3.2 : 2.4) * scale).fill({ color: 0x22c55e, alpha: 0.55 * alphaMult });
    gl.poly([
      eye1X - facing * 2.2 * scale, eyeY - 1.2 * scale,
      eye1X + facing * 2.4 * scale, eyeY,
      eye1X - facing * 1.4 * scale, eyeY + 1.4 * scale,
    ]).fill({ color: 0x4ade80, alpha: 0.99 * alphaMult });
    gl.poly([
      eye2X - facing * 2.2 * scale, eyeY - 1.2 * scale,
      eye2X + facing * 2.4 * scale, eyeY,
      eye2X - facing * 1.4 * scale, eyeY + 1.4 * scale,
    ]).fill({ color: 0xdcfce7, alpha: 0.99 * alphaMult });

    // 8e. Active Hand Visuals: Spatial Strike Gauntlets [R] OR Gravity Sigil Ring (Base / [E] / [Q])
    if (spatial) {
      for (const hd of [joints.handL, joints.handR]) {
        const gr = (8.5 + Math.sin(clock * 16) * 1.2) * scale;
        gl.circle(hd.x, hd.y, gr * 1.35).fill({ color: 0x065f46, alpha: 0.35 * alphaMult });
        gl.circle(hd.x, hd.y, gr).stroke({ width: 2.6 * scale, color: 0x4ade80, alpha: 0.95 * alphaMult });
        gl.circle(hd.x, hd.y, gr * 0.55).stroke({ width: 1.5 * scale, color: 0xa855f7, alpha: 0.82 * alphaMult });
      }
    } else if (pulling || ult || opts.fighterState === 'takiiroBeam' || opts.fighterState === 'takiiroAirBeam') {
      const hr = joints.handR;
      const sr = (ult ? 15 : 10.5) * scale;
      gl.circle(hr.x, hr.y, sr).stroke({ width: 2.2 * scale, color: 0x4ade80, alpha: 0.94 * alphaMult });
      gl.circle(hr.x, hr.y, sr * 0.5).fill({ color: 0xdcfce7, alpha: 0.85 * alphaMult });
    }

    // 8f. 4 Orbiting Obsidian-Gray Rock Shards (#1f2937) inlaid with Emerald (#4ade80) & Cosmic Violet (#a855f7) veins
    const orbitSpeed = spatial ? 5.6 : ult ? 4.4 : 2.1;
    const orbitRx = (spatial ? 38 : 31) * scale;
    const orbitRy = (spatial ? 16 : 13) * scale;
    const orbitCy = cy + 3 * scale;
    for (let i = 0; i < 4; i++) {
      const ang = clock * orbitSpeed + (i * Math.PI) / 2;
      const sx = cx + Math.cos(ang) * orbitRx;
      const sy = orbitCy + Math.sin(ang) * orbitRy + Math.sin(clock * 3.5 + i * 1.7) * 4.5 * scale;
      const depthScale = (0.82 + 0.28 * ((Math.sin(ang) + 1) * 0.5)) * scale;
      const r = (spatial ? 6.8 : 5.6) * depthScale;

      // Subtle emerald aura halo behind shard
      gl.circle(sx, sy, r * 1.55).fill({
        color: spatial ? 0x22c55e : 0x065f46,
        alpha: (spatial ? 0.34 : 0.24) * alphaMult,
      });
      // Angular obsidian rock polygon
      const rockPts = [
        sx - r * 1.05, sy - r * 0.35,
        sx - r * 0.2, sy - r * 1.15,
        sx + r * 0.95, sy - r * 0.45,
        sx + r * 0.65, sy + r * 0.85,
        sx - r * 0.55, sy + r * 0.95,
      ];
      bd.poly(rockPts).fill({ color: 0x1f2937, alpha: 0.98 * alphaMult });
      bd.poly(rockPts).stroke({ width: 1.1 * scale, color: 0x0f172a, alpha: 0.92 * alphaMult, join: 'round' });
      // Emerald glowing vein
      gl.moveTo(sx - r * 0.55, sy - r * 0.25)
        .lineTo(sx + r * 0.1, sy + r * 0.1)
        .lineTo(sx + r * 0.62, sy - r * 0.3)
        .stroke({ width: (spatial ? 2.1 : 1.6) * scale, color: 0x4ade80, alpha: 0.96 * alphaMult, cap: 'round' });
      // Cosmic violet fracture accent line
      gl.moveTo(sx + r * 0.08, sy + r * 0.1)
        .lineTo(sx - r * 0.25, sy + r * 0.68)
        .stroke({ width: 1.3 * scale, color: 0xa855f7, alpha: 0.86 * alphaMult, cap: 'round' });
    }
  }
}

