import { Graphics } from 'pixi.js';
import type { CharacterId, FighterPalette, FighterState, SkeletonJoints } from '../types';
import { signatureTiming } from '../rig/signaturePose';
import { renderSupportHeroVisuals, type SupportHeroVisualOptions } from './supportHeroVisuals';
import { isLegendaryVisualHero, renderLegendaryHeroVisuals } from './legendaryHeroVisuals';

export interface SignatureHeroVisualOptions extends SupportHeroVisualOptions {
  weaponHero?: CharacterId;
  legendaryCast?: import('../heroes/legendaryArts').ArtZone;
  legendaryAimAngle?: number;
  ruanguangLeapF?: boolean;
  attackProgress?: number;
  boeshokoCharged?: boolean;
  centoneHarmonicStacks?: number;
  centoneOverdriveActive?: boolean;
  centoneAimAngle?: number;
  fighterState?: FighterState;
}

export function renderSignatureHeroVisuals(
  gl: Graphics,
  bd: Graphics,
  joints: SkeletonJoints,
  facing: 1 | -1,
  palette: FighterPalette,
  scale: number,
  alphaMult: number,
  clock: number,
  opts: SignatureHeroVisualOptions
): void {
  if (opts.weaponHero === 'pilera' || opts.weaponHero === 'mscapetank' || opts.weaponHero === 'lortencha') {
    renderSupportHeroVisuals(gl, bd, joints, facing, palette, scale, alphaMult, clock, opts);
    return;
  }
  if (isLegendaryVisualHero(opts.weaponHero)) {
    renderLegendaryHeroVisuals(
      gl,
      bd,
      joints,
      facing,
      palette,
      scale,
      alphaMult,
      clock,
      opts.weaponHero,
      opts.fighterState,
      opts.legendaryCast,
      opts.attackProgress,
      opts.legendaryAimAngle,
      opts.ruanguangLeapF
    );
    return;
  }
  if (opts.weaponHero !== 'centone' && opts.weaponHero !== 'boeshoko') return;

  const motion = opts.fighterState ? signatureTiming(opts.fighterState, opts.attackProgress ?? 0) : undefined;
  if (opts.weaponHero === 'centone') {
    drawCentoneVisuals(gl, bd, joints, facing, palette, scale, alphaMult, clock, motion, opts);
  } else {
    drawBoeshokoVisuals(gl, bd, joints, facing, palette, scale, alphaMult, clock, motion, opts);
  }
}

function drawCentoneVisuals(
  gl: Graphics,
  bd: Graphics,
  j: SkeletonJoints,
  facing: 1 | -1,
  _palette: FighterPalette,
  s: number,
  alpha: number,
  clock: number,
  motion: ReturnType<typeof signatureTiming>,
  opts: SignatureHeroVisualOptions
): void {
  const state = opts.fighterState;
  const headR = 11.5 * s;
  const hx = j.head.x;
  const hy = j.head.y;
  const strike = motion?.strike ?? 0;
  const wind = motion?.wind ?? 0;
  const ult = state === 'centoneSkillQ';
  const heavy = Boolean(motion?.spec.heavy);

  // 1. Torso & Asymmetric Conductor Coat + Twin Swaying Coattails
  const tdx = j.neck.x - j.hip.x;
  const tdy = j.neck.y - j.hip.y;
  const tlen = Math.hypot(tdx, tdy) || 1;
  const tux = tdx / tlen;
  const tuy = tdy / tlen;
  const tnx = -tuy;
  const tny = tux;
  const swayA = Math.sin(clock * 6.2) * 5.2 * s;
  const swayB = Math.cos(clock * 5.5) * 4.4 * s;

  // Twin short coattails behind hip
  const tail1 = [
    j.hip.x - facing * 5 * s, j.hip.y - 2 * s,
    j.hip.x + facing * 3 * s, j.hip.y + 1 * s,
    j.hip.x - facing * (12 + swayA * 0.45) * s, j.hip.y + 24 * s,
    j.hip.x - facing * (20 + swayA * 0.65) * s, j.hip.y + 20 * s,
  ];
  const tail2 = [
    j.hip.x - facing * 9 * s, j.hip.y - 1 * s,
    j.hip.x - facing * 1 * s, j.hip.y + 1 * s,
    j.hip.x - facing * (18 + swayB * 0.5) * s, j.hip.y + 29 * s,
    j.hip.x - facing * (26 + swayB * 0.7) * s, j.hip.y + 24 * s,
  ];
  bd.poly(tail2).fill({ color: 0x1e1336, alpha: 0.94 * alpha });
  gl.poly(tail2).stroke({ width: 1.4 * s, color: 0xc084fc, alpha: 0.62 * alpha, join: 'round' });
  bd.poly(tail1).fill({ color: 0x26173d, alpha: 0.97 * alpha });
  gl.moveTo(j.hip.x - facing * 12 * s - swayA * 0.45 * s, j.hip.y + 24 * s)
    .lineTo(j.hip.x - facing * 20 * s - swayA * 0.65 * s, j.hip.y + 20 * s)
    .stroke({ width: 1.6 * s, color: 0x78fff4, alpha: 0.78 * alpha, cap: 'round' });

  // Fitted dark-amethyst cropped conductor coat
  const topW = 9.6 * s;
  const botW = 7.4 * s;
  const coatPts = [
    j.neck.x - tnx * topW - tux * 1.5 * s, j.neck.y - tny * topW - tuy * 1.5 * s,
    j.neck.x + tnx * topW - tux * 1.5 * s, j.neck.y + tny * topW - tuy * 1.5 * s,
    j.hip.x + tnx * botW + tux * 1.5 * s, j.hip.y + tny * botW + tuy * 1.5 * s,
    j.hip.x - tnx * botW + tux * 1.5 * s, j.hip.y - tny * botW + tuy * 1.5 * s,
  ];
  bd.poly(coatPts).fill({ color: 0x1e1336, alpha: 0.98 * alpha });
  bd.poly(coatPts).stroke({ width: 1.4 * s, color: 0xe2baff, alpha: 0.85 * alpha, join: 'round' });

  // High structured collar / lapel
  const collarPts = [
    j.neck.x - facing * 10 * s, j.neck.y - 4 * s,
    j.neck.x - facing * 13 * s, j.neck.y - 10 * s,
    j.neck.x + facing * 4 * s, j.neck.y - 2 * s,
    j.neck.x + facing * 8 * s, j.neck.y + 5 * s,
    j.neck.x - facing * 6 * s, j.neck.y + 4 * s,
  ];
  bd.poly(collarPts).fill({ color: 0x342249, alpha: 0.99 * alpha });
  gl.moveTo(j.neck.x - facing * 13 * s, j.neck.y - 10 * s)
    .lineTo(j.neck.x + facing * 4 * s, j.neck.y - 2 * s)
    .lineTo(j.neck.x + facing * 8 * s, j.neck.y + 5 * s)
    .stroke({ width: 1.8 * s, color: 0xe2baff, alpha: 0.92 * alpha, cap: 'round', join: 'round' });

  // Vertical glowing frequency bar emblem on chest
  const barPulse = 0.65 + 0.35 * Math.abs(Math.sin(clock * (ult ? 14 : 6.5)));
  for (let i = -1; i <= 1; i++) {
    const bx = j.chest.x + facing * (2 + i * 3.1) * s;
    const bh = (i === 0 ? 7.5 : 4.5) * s * (0.7 + barPulse * 0.45);
    gl.moveTo(bx, j.chest.y + 2 * s - bh * 0.5)
      .lineTo(bx, j.chest.y + 2 * s + bh * 0.5)
      .stroke({ width: 1.8 * s, color: i === 0 ? 0xfdf4ff : 0x78fff4, alpha: 0.9 * alpha, cap: 'round' });
  }

  // 2. Headpiece: Acoustic Twin-Fin Crest & Visor (high-contrast grayscale silhouette)
  const fin1 = [
    hx - facing * 4 * s, hy - headR * 0.72,
    hx - facing * 21 * s, hy - headR * 1.68,
    hx - facing * 17 * s, hy - headR * 0.92,
    hx - facing * 9 * s, hy - headR * 0.32,
  ];
  const fin2 = [
    hx - facing * 8 * s, hy - headR * 0.12,
    hx - facing * 25 * s, hy - headR * 0.65,
    hx - facing * 20 * s, hy - headR * 0.08,
    hx - facing * 10 * s, hy + headR * 0.18,
  ];
  bd.poly(fin2).fill({ color: 0x26173d, alpha: 0.98 * alpha });
  gl.poly(fin2).stroke({ width: 1.5 * s, color: 0xc084fc, alpha: 0.88 * alpha, join: 'round' });
  bd.poly(fin1).fill({ color: 0x26173d, alpha: 0.99 * alpha });
  gl.poly(fin1).stroke({ width: 1.7 * s, color: 0xe2baff, alpha: 0.95 * alpha, join: 'round' });

  // Sleek temple acoustic housing & emitter node
  bd.ellipse(hx - facing * 2.5 * s, hy - 1.5 * s, 5.4 * s, 6.2 * s).fill({ color: 0x26173d, alpha: 0.99 * alpha });
  bd.ellipse(hx - facing * 2.5 * s, hy - 1.5 * s, 5.4 * s, 6.2 * s).stroke({ width: 1.4 * s, color: 0xe2baff, alpha: 0.92 * alpha });
  gl.circle(hx - facing * 1.8 * s, hy - 1.5 * s, (2.2 + strike * 0.9) * s).fill({ color: 0x78fff4, alpha: 0.96 * alpha });
  gl.circle(hx - facing * 1.8 * s, hy - 1.5 * s, 4.4 * s).fill({ color: 0x78fff4, alpha: 0.28 * alpha });

  // Sleek acoustic eye visor rim
  gl.moveTo(hx + facing * 1.5 * s, hy - 3.2 * s)
    .lineTo(hx + facing * 9.5 * s, hy - 2.2 * s)
    .stroke({ width: 2.0 * s, color: 0x78fff4, alpha: 0.92 * alpha, cap: 'round' });

  // 3. Weapon: Âm Thoa Tử Tinh (Resonance Fork) in handR
  const hand = j.handR;
  const elbow = j.elbowR;
  const armAngle = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
  const aimTarget =
    state?.startsWith('centone') && typeof opts.centoneAimAngle === 'number' && Number.isFinite(opts.centoneAimAngle)
      ? opts.centoneAimAngle
      : facing === 1
      ? 0
      : Math.PI;
  const blend = motion ? 0.68 + 0.3 * Math.min(1, wind + strike) : 0.35;
  const delta = Math.atan2(Math.sin(aimTarget - armAngle), Math.cos(aimTarget - armAngle));
  const ang = armAngle + delta * blend;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const nx = -dy;
  const ny = dx;

  const pt = (fwd: number, off: number) => ({
    x: hand.x + (dx * fwd + nx * off) * s,
    y: hand.y + (dy * fwd + ny * off) * s,
  });

  // Slight prong flare while winding/striking
  const sep = (10.5 + (wind * 1.6 + strike * 2.8) * (ult ? 1.45 : 1)) * 0.5;
  const reach = ult ? 52 : 46;

  // Stem behind hand + faceted crystal pommel
  const pommel = pt(-20, 0);
  const neckPt = pt(12, 0);
  bd.moveTo(pommel.x, pommel.y).lineTo(neckPt.x, neckPt.y)
    .stroke({ width: 5.0 * s, color: 0x342249, alpha: 0.99 * alpha, cap: 'round' });
  gl.moveTo(pommel.x, pommel.y).lineTo(neckPt.x, neckPt.y)
    .stroke({ width: 1.6 * s, color: 0xe2baff, alpha: 0.8 * alpha, cap: 'round' });
  const cTop = pt(-23, -4.5);
  const cTip = pt(-28, 0);
  const cBot = pt(-23, 4.5);
  const cIn = pt(-18, 0);
  bd.poly([cIn.x, cIn.y, cTop.x, cTop.y, cTip.x, cTip.y, cBot.x, cBot.y])
    .fill({ color: 0xc084fc, alpha: 0.96 * alpha });
  gl.poly([cIn.x, cIn.y, cTop.x, cTop.y, cTip.x, cTip.y, cBot.x, cBot.y])
    .stroke({ width: 1.3 * s, color: 0xfdf4ff, alpha: 0.9 * alpha, join: 'round' });

  // Sculpted U-shaped twin prongs
  const shoulderTop = pt(17, -sep);
  const shoulderBot = pt(17, sep);
  const midTop = pt(30, -sep * 1.05);
  const midBot = pt(30, sep * 1.05);
  const tipTop = pt(reach, -sep * 0.96);
  const tipBot = pt(reach, sep * 0.96);
  const bridge = pt(11, 0);

  // Subtle glow aura along prongs
  gl.moveTo(tipTop.x, tipTop.y).lineTo(midTop.x, midTop.y).quadraticCurveTo(shoulderTop.x, shoulderTop.y, bridge.x, bridge.y)
    .quadraticCurveTo(shoulderBot.x, shoulderBot.y, midBot.x, midBot.y).lineTo(tipBot.x, tipBot.y)
    .stroke({ width: (heavy ? 10 : 7) * s, color: 0xc084fc, alpha: (0.24 + strike * 0.22) * alpha, cap: 'round', join: 'round' });

  // Dark plum structural body
  bd.moveTo(tipTop.x, tipTop.y).lineTo(midTop.x, midTop.y).quadraticCurveTo(shoulderTop.x, shoulderTop.y, bridge.x, bridge.y)
    .quadraticCurveTo(shoulderBot.x, shoulderBot.y, midBot.x, midBot.y).lineTo(tipBot.x, tipBot.y)
    .stroke({ width: 5.2 * s, color: 0x1e1336, alpha: 0.99 * alpha, cap: 'round', join: 'round' });

  // Lavender outer outline rim
  bd.moveTo(tipTop.x, tipTop.y).lineTo(midTop.x, midTop.y).quadraticCurveTo(shoulderTop.x, shoulderTop.y, bridge.x, bridge.y)
    .quadraticCurveTo(shoulderBot.x, shoulderBot.y, midBot.x, midBot.y).lineTo(tipBot.x, tipBot.y)
    .stroke({ width: 2.0 * s, color: 0xe2baff, alpha: 0.96 * alpha, cap: 'round', join: 'round' });

  // Cyan-mint inner resonance cutting edges
  const inTopA = pt(20, -sep * 0.72);
  const inTopB = pt(reach - 1, -sep * 0.72);
  const inBotA = pt(20, sep * 0.72);
  const inBotB = pt(reach - 1, sep * 0.72);
  gl.moveTo(inTopA.x, inTopA.y).lineTo(inTopB.x, inTopB.y)
    .moveTo(inBotA.x, inBotA.y).lineTo(inBotB.x, inBotB.y)
    .stroke({ width: (1.7 + strike * 1.1) * s, color: 0x78fff4, alpha: 0.94 * alpha, cap: 'round' });

  // Collar cross-node
  const nodeA = pt(12, -sep * 0.85);
  const nodeB = pt(12, sep * 0.85);
  bd.moveTo(nodeA.x, nodeA.y).lineTo(nodeB.x, nodeB.y)
    .stroke({ width: 3.4 * s, color: 0x342249, alpha: 0.99 * alpha, cap: 'round' });
  gl.circle(neckPt.x, neckPt.y, 2.4 * s).fill({ color: 0x78fff4, alpha: 0.95 * alpha });

  // Floating harmonic core & vibrating standing wave between prongs
  const corePos = pt(29 + strike * 5, 0);
  const vib = Math.sin(clock * 28) * (1.8 + wind * 2.2 + strike * 3.0);
  const wA = pt(19, 0);
  const wMid = pt(29, vib);
  const wB = pt(reach - 2, 0);
  gl.moveTo(wA.x, wA.y).quadraticCurveTo(wMid.x, wMid.y, wB.x, wB.y)
    .stroke({ width: (1.5 + strike * 0.9) * s, color: 0x78fff4, alpha: (0.72 + strike * 0.25) * alpha, cap: 'round' });
  gl.circle(corePos.x, corePos.y, (5.5 + strike * 2.5) * s).fill({ color: 0x78fff4, alpha: 0.25 * alpha });
  gl.circle(corePos.x, corePos.y, (2.6 + strike * 1.1) * s).fill({ color: 0xfdf4ff, alpha: 0.96 * alpha });

  // 4. Orbiting S+ Harmonic Crystal Tuning Shards around Centone's coat
  const shardCount = 3;
  const stacks = opts.centoneHarmonicStacks ?? 0;
  const overdriveOn = Boolean(opts.centoneOverdriveActive);
  for (let i = 0; i < shardCount; i++) {
    const lit = i < stacks || overdriveOn || ult;
    const ang = clock * (ult || overdriveOn ? 4.4 : 2.1) + (i * Math.PI * 2) / shardCount;
    const ox = j.chest.x + Math.cos(ang) * (ult || overdriveOn ? 30 : 25) * s;
    const oy = j.chest.y + 4 * s + Math.sin(ang) * 11 * s;
    gl.poly([ox, oy - 5.5 * s, ox + 3.6 * s, oy, ox, oy + 5.5 * s, ox - 3.6 * s, oy]).fill({
      color: lit ? 0x78fff4 : 0xc084fc,
      alpha: (lit ? 0.92 : 0.45) * alpha,
    });
    if (lit) {
      gl.circle(ox, oy, 7.2 * s).fill({ color: 0x78fff4, alpha: 0.24 * alpha });
    }
  }

  // 5. Skill Q / Heavy Wind-up Focus Rings & Active Sonic Pulse Arcs
  const mouth = pt(reach + 4, 0);
  if (motion && !motion.active && (ult || heavy)) {
    const ringCount = ult ? 3 : 2;
    for (let i = 0; i < ringCount; i++) {
      const phase = Math.max(0, Math.min(1, motion.wind - i * 0.16));
      const r = (ult ? 30 : 22) * (1 - phase * 0.62) * s;
      gl.ellipse(mouth.x, mouth.y, r * 0.42, r)
        .stroke({
          width: (i === 0 ? 2.2 : 1.5) * s,
          color: i % 2 === 0 ? 0x78fff4 : 0xc084fc,
          alpha: (0.35 + phase * 0.45) * alpha,
        });
    }
  } else if (strike > 0.15) {
    const arcCount = ult ? 3 : heavy ? 2 : 1;
    for (let i = 0; i < arcCount; i++) {
      const dist = (14 + i * 20 + strike * (ult ? 32 : 18)) * s;
      const cx = mouth.x + dx * dist;
      const cy = mouth.y + dy * dist;
      const r = (14 + i * 9 + strike * (ult ? 18 : 9)) * s;
      const aSpan = 0.85;
      gl.moveTo(cx + Math.cos(ang - aSpan) * r, cy + Math.sin(ang - aSpan) * r)
        .arc(cx, cy, r, ang - aSpan, ang + aSpan)
        .stroke({
          width: (i === 0 ? 3.0 : 2.0) * s,
          color: i === 0 ? 0xfdf4ff : 0x78fff4,
          alpha: (0.72 - i * 0.18) * strike * alpha,
          cap: 'round',
        });
    }
  }
}

function drawBoeshokoVisuals(
  gl: Graphics,
  bd: Graphics,
  j: SkeletonJoints,
  facing: 1 | -1,
  _palette: FighterPalette,
  s: number,
  alpha: number,
  clock: number,
  motion: ReturnType<typeof signatureTiming>,
  opts: SignatureHeroVisualOptions
): void {
  const headR = 11.5 * s;
  const hx = j.head.x;
  const hy = j.head.y;
  const charged = Boolean(opts.boeshokoCharged);
  const strike = motion?.strike ?? 0;
  const state = opts.fighterState;

  // 1. Torso & Martial Protector Gear (dark-jade gi, shoulder pads, ember-coral sash & tassets)
  const tdx = j.neck.x - j.hip.x;
  const tdy = j.neck.y - j.hip.y;
  const tlen = Math.hypot(tdx, tdy) || 1;
  const tux = tdx / tlen;
  const tuy = tdy / tlen;
  const tnx = -tuy;
  const tny = tux;

  // Sleeveless dark-jade protector gi/vest
  const topW = 10.2 * s;
  const botW = 8.0 * s;
  const giPts = [
    j.neck.x - tnx * topW - tux * 1.2 * s, j.neck.y - tny * topW - tuy * 1.2 * s,
    j.neck.x + tnx * topW - tux * 1.2 * s, j.neck.y + tny * topW - tuy * 1.2 * s,
    j.hip.x + tnx * botW + tux * 1.8 * s, j.hip.y + tny * botW + tuy * 1.8 * s,
    j.hip.x - tnx * botW + tux * 1.8 * s, j.hip.y - tny * botW + tuy * 1.8 * s,
  ];
  bd.poly(giPts).fill({ color: 0x18261e, alpha: 0.98 * alpha });

  // Inner chest plate with angular bamboo-lime trim
  const chestPlate = [
    j.neck.x - tnx * 6.5 * s + tux * 1.5 * s, j.neck.y - tny * 6.5 * s + tuy * 1.5 * s,
    j.neck.x + tnx * 6.5 * s + tux * 1.5 * s, j.neck.y + tny * 6.5 * s + tuy * 1.5 * s,
    j.hip.x + tnx * 5.2 * s - tux * 4.5 * s, j.hip.y + tny * 5.2 * s - tuy * 4.5 * s,
    j.hip.x - tnx * 5.2 * s - tux * 4.5 * s, j.hip.y - tny * 5.2 * s - tuy * 4.5 * s,
  ];
  bd.poly(chestPlate).fill({ color: 0x263b2d, alpha: 0.96 * alpha });
  bd.poly(giPts).stroke({ width: 1.5 * s, color: 0xcdff74, alpha: 0.84 * alpha, join: 'round' });

  // Angular cross-wrap gi seam
  gl.moveTo(j.chest.x - facing * 5.5 * s, j.chest.y - 6.5 * s)
    .lineTo(j.chest.x + facing * 4.5 * s, j.chest.y + 4.5 * s)
    .stroke({ width: 1.7 * s, color: 0xcdff74, alpha: 0.88 * alpha, cap: 'round' });

  // Bamboo-segmented shoulder pads
  for (const sh of [j.shoulderL, j.shoulderR]) {
    bd.ellipse(sh.x, sh.y - 1.5 * s, 7.6 * s, 4.6 * s).fill({ color: 0x263b2d, alpha: 0.98 * alpha });
    bd.ellipse(sh.x, sh.y - 1.5 * s, 7.6 * s, 4.6 * s).stroke({ width: 1.5 * s, color: 0xcdff74, alpha: 0.92 * alpha });
    gl.moveTo(sh.x - 4.5 * s, sh.y - 1.5 * s).lineTo(sh.x + 4.5 * s, sh.y - 1.5 * s)
      .stroke({ width: 1.1 * s, color: charged ? 0xff7952 : 0xa3e635, alpha: 0.8 * alpha });
  }

  // Dark forearm wraps
  for (const [el, hd] of [
    [j.elbowL, j.handL],
    [j.elbowR, j.handR],
  ] as const) {
    const ux = el.x + (hd.x - el.x) * 0.42;
    const uy = el.y + (hd.y - el.y) * 0.42;
    bd.moveTo(ux, uy).lineTo(hd.x, hd.y)
      .stroke({ width: 7.4 * s, color: 0x1c2a21, alpha: 0.98 * alpha, cap: 'round' });
    gl.moveTo(ux, uy).lineTo(hd.x, hd.y)
      .stroke({ width: 1.5 * s, color: charged ? 0xff7952 : 0xcdff74, alpha: 0.72 * alpha, cap: 'round' });
  }

  // Ember-coral waist sash & hanging martial tasset flaps
  const flapWave = Math.sin(clock * 7.2) * 3.2 * s;
  const tassetBack = [
    j.hip.x - facing * 8 * s, j.hip.y + 1 * s,
    j.hip.x - facing * 1 * s, j.hip.y + 2 * s,
    j.hip.x - facing * (6 + flapWave * 0.5) * s, j.hip.y + 17 * s,
    j.hip.x - facing * (13 + flapWave * 0.5) * s, j.hip.y + 14 * s,
  ];
  const tassetFront = [
    j.hip.x + facing * 1 * s, j.hip.y + 2 * s,
    j.hip.x + facing * 8 * s, j.hip.y + 1 * s,
    j.hip.x + facing * (10 - flapWave * 0.3) * s, j.hip.y + 15 * s,
    j.hip.x + facing * (3 - flapWave * 0.3) * s, j.hip.y + 17 * s,
  ];
  bd.poly(tassetBack).fill({ color: 0x18261e, alpha: 0.96 * alpha });
  bd.poly(tassetBack).stroke({ width: 1.2 * s, color: 0xcdff74, alpha: 0.8 * alpha, join: 'round' });
  bd.poly(tassetFront).fill({ color: 0x263b2d, alpha: 0.96 * alpha });
  bd.poly(tassetFront).stroke({ width: 1.2 * s, color: 0xcdff74, alpha: 0.8 * alpha, join: 'round' });

  bd.moveTo(j.hip.x - 9.2 * s, j.hip.y).lineTo(j.hip.x + 9.2 * s, j.hip.y)
    .stroke({ width: 4.4 * s, color: 0xff7952, alpha: 0.98 * alpha, cap: 'round' });
  gl.circle(j.hip.x + facing * 2.5 * s, j.hip.y, 2.3 * s).fill({ color: 0xffffdd, alpha: 0.92 * alpha });

  // 2. Headpiece: Guardian Bamboo-Slate Forehead Band, Ember Crest & Twin Fluttering Ribbons
  const bandY = hy - headR * 0.36;
  const w1 = Math.sin(clock * 9.2) * 5.2 * s;
  const w2 = Math.cos(clock * 8.1) * 4.5 * s;
  // Twin trailing headband ribbons
  bd.moveTo(hx - facing * headR * 0.9, bandY)
    .quadraticCurveTo(hx - facing * 24 * s, bandY + 1 * s + w1 * 0.5, hx - facing * 42 * s, bandY + 9 * s + w1)
    .stroke({ width: 4.2 * s, color: 0x1c2a21, alpha: 0.96 * alpha, cap: 'round' });
  gl.moveTo(hx - facing * headR * 0.9, bandY)
    .quadraticCurveTo(hx - facing * 24 * s, bandY + 1 * s + w1 * 0.5, hx - facing * 42 * s, bandY + 9 * s + w1)
    .stroke({ width: 1.6 * s, color: 0xcdff74, alpha: 0.92 * alpha, cap: 'round' });

  bd.moveTo(hx - facing * headR * 0.9, bandY + 2 * s)
    .quadraticCurveTo(hx - facing * 20 * s, bandY + 9 * s + w2 * 0.6, hx - facing * 34 * s, bandY + 20 * s + w2)
    .stroke({ width: 3.4 * s, color: 0x1c2a21, alpha: 0.94 * alpha, cap: 'round' });
  gl.moveTo(hx - facing * headR * 0.9, bandY + 2 * s)
    .quadraticCurveTo(hx - facing * 20 * s, bandY + 9 * s + w2 * 0.6, hx - facing * 34 * s, bandY + 20 * s + w2)
    .stroke({ width: 1.4 * s, color: charged ? 0xff7952 : 0xa3e635, alpha: 0.88 * alpha, cap: 'round' });

  // Headband wrap + ember crest knot
  bd.moveTo(hx - (headR + 1.2 * s), bandY).lineTo(hx + (headR + 1.2 * s), bandY)
    .stroke({ width: 4.6 * s, color: 0x1c2a21, alpha: 0.99 * alpha, cap: 'round' });
  gl.moveTo(hx - (headR + 0.8 * s), bandY).lineTo(hx + (headR + 0.8 * s), bandY)
    .stroke({ width: 1.6 * s, color: 0xcdff74, alpha: 0.92 * alpha, cap: 'round' });
  gl.poly([
    hx + facing * 4.5 * s, bandY - 3.6 * s,
    hx + facing * 7.8 * s, bandY,
    hx + facing * 4.5 * s, bandY + 3.6 * s,
    hx + facing * 1.2 * s, bandY,
  ]).fill({ color: 0xff7952, alpha: 0.98 * alpha });

  // 3. Tá Lực subtle counter-orbiting dual ember ring when charged
  if (charged) {
    const orbitCx = j.chest.x;
    const orbitCy = j.chest.y + 4 * s;
    const rX = 32 * s;
    const rY = 14 * s;
    for (let i = 0; i < 2; i++) {
      const a0 = clock * (i === 0 ? 3.8 : -3.4) + i * Math.PI;
      const ox = orbitCx + Math.cos(a0) * rX;
      const oy = orbitCy + Math.sin(a0) * rY;
      gl.ellipse(orbitCx, orbitCy, rX, rY).stroke({
        width: 1.5 * s,
        color: i === 0 ? 0xff7952 : 0xa3e635,
        alpha: 0.34 * alpha,
      });
      gl.circle(ox, oy, 5.2 * s).fill({ color: 0xff7952, alpha: 0.32 * alpha });
      gl.circle(ox, oy, 2.5 * s).fill({ color: 0xffffdd, alpha: 0.92 * alpha });
    }
  }

  // 4. Weapons: Song Côn Trúc Hỏa (Twin Tonfa) on BOTH arms
  const isHeavyStrike =
    state === 'boeshokoAttack3' || state === 'boeshokoSkillE' || state === 'boeshokoSkillQ';
  const swingOffset = isHeavyStrike ? strike * 0.85 * facing : 0;

  drawTonfa(gl, bd, j.elbowL, j.handL, facing, s, alpha, charged, -swingOffset * 0.65);
  drawTonfa(gl, bd, j.elbowR, j.handR, facing, s, alpha, charged, swingOffset);

  // 5. Q Spin Twin-Arc Fire-Lime Wheel Flourish
  if (state === 'boeshokoSkillQ' && strike > 0.15) {
    const cx = j.chest.x;
    const cy = j.chest.y + 4 * s;
    const wheelR = 54 * s;
    const baseA = clock * 16 * facing;
    for (let i = 0; i < 2; i++) {
      const start = baseA + i * Math.PI;
      const end = start + 1.85;
      gl.moveTo(cx + Math.cos(start) * wheelR, cy + Math.sin(start) * wheelR)
        .arc(cx, cy, wheelR, start, end)
        .stroke({ width: 9 * s, color: 0xa3e635, alpha: 0.3 * strike * alpha, cap: 'round' });
      gl.moveTo(cx + Math.cos(start) * wheelR, cy + Math.sin(start) * wheelR)
        .arc(cx, cy, wheelR, start, end)
        .stroke({ width: 3.4 * s, color: 0xff7952, alpha: 0.72 * strike * alpha, cap: 'round' });
      gl.moveTo(cx + Math.cos(start) * (wheelR - 2 * s), cy + Math.sin(start) * (wheelR - 2 * s))
        .arc(cx, cy, wheelR - 2 * s, start, end)
        .stroke({ width: 1.6 * s, color: 0xffffdd, alpha: 0.88 * strike * alpha, cap: 'round' });
    }
  }
}

function drawTonfa(
  gl: Graphics,
  bd: Graphics,
  elbow: { x: number; y: number },
  hand: { x: number; y: number },
  facing: 1 | -1,
  s: number,
  alpha: number,
  charged: boolean,
  swingOffset: number
): void {
  const baseAng = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
  const ang = baseAng + swingOffset;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const nx = -dy * facing;
  const ny = dx * facing;

  // Main shaft offset slightly outside the forearm, connected by perpendicular side grip
  const gripLen = 6.2 * s;
  const sx = hand.x + nx * gripLen;
  const sy = hand.y + ny * gripLen;
  const backPt = { x: sx - dx * 34 * s, y: sy - dy * 34 * s };
  const frontPt = { x: sx + dx * 21 * s, y: sy + dy * 21 * s };

  // Side grip held in hand
  bd.moveTo(hand.x, hand.y).lineTo(sx, sy)
    .stroke({ width: 4.2 * s, color: 0x333923, alpha: 0.99 * alpha, cap: 'round' });

  // Heated Tá Lực aura along shaft
  if (charged) {
    gl.moveTo(backPt.x, backPt.y).lineTo(frontPt.x, frontPt.y)
      .stroke({ width: 11.5 * s, color: 0xff7952, alpha: 0.34 * alpha, cap: 'round' });
    gl.moveTo(backPt.x, backPt.y).lineTo(frontPt.x, frontPt.y)
      .stroke({ width: 3.0 * s, color: 0xffffdd, alpha: 0.72 * alpha, cap: 'round' });
  } else {
    gl.moveTo(backPt.x, backPt.y).lineTo(frontPt.x, frontPt.y)
      .stroke({ width: 7.2 * s, color: 0xa3e635, alpha: 0.18 * alpha, cap: 'round' });
  }

  // Bamboo-steel shaft body & lime outline
  bd.moveTo(backPt.x, backPt.y).lineTo(frontPt.x, frontPt.y)
    .stroke({ width: 6.0 * s, color: 0x293320, alpha: 0.99 * alpha, cap: 'round' });
  bd.moveTo(backPt.x, backPt.y).lineTo(frontPt.x, frontPt.y)
    .stroke({ width: 1.8 * s, color: charged ? 0xffffdd : 0xcdff74, alpha: 0.94 * alpha, cap: 'round' });

  // 3 Bamboo node rings along the shaft
  for (const t of [-22, -9, 9]) {
    const cx = sx + dx * t * s;
    const cy = sy + dy * t * s;
    bd.moveTo(cx - nx * 4.2 * s, cy - ny * 4.2 * s)
      .lineTo(cx + nx * 4.2 * s, cy + ny * 4.2 * s)
      .stroke({ width: 2.0 * s, color: 0xcdff74, alpha: 0.92 * alpha, cap: 'round' });
  }

  // Blazing ember-coral iron ferrules at both tips
  for (const tip of [backPt, frontPt]) {
    gl.circle(tip.x, tip.y, (charged ? 5.6 : 4.2) * s).fill({ color: 0xff7952, alpha: (charged ? 0.55 : 0.35) * alpha });
    bd.circle(tip.x, tip.y, 3.6 * s).fill({ color: 0xff7952, alpha: 0.98 * alpha });
    gl.circle(tip.x, tip.y, 1.7 * s).fill({ color: 0xffffdd, alpha: 0.96 * alpha });
  }
}
