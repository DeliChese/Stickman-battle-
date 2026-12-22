import { Graphics } from 'pixi.js';
import type { SkeletonJoints, Vec2 } from '../types';

export interface ChindVisualOpts {
  scarfNodes?: Vec2[];
  aberrationActive?: boolean;
  scabbardEmpty?: boolean;
}

export interface MujinkafuVisualOpts {
  mujinkafuDrawingQ?: boolean;
  mujinkafuBladeFlash?: boolean;
}

/**
 * Cold SS-tier back cloak for ChinD: sleek angular obsidian nobleman trench-cloak
 * constructed from tapered polygons with swallowtail splits and cold edge piping.
 */
export function drawChindBackCloak(
  gl: Graphics,
  bd: Graphics,
  joints: SkeletonJoints,
  facing: 1 | -1,
  scale: number,
  alphaMult: number,
  clock: number,
  opts: ChindVisualOpts
): void {
  const n = opts.scarfNodes;
  if (!n || n.length < 2) return;
  const aberr = Boolean(opts.aberrationActive);
  const trimCol = aberr ? 0x38bdf8 : 0xc084fc;
  const deepTrim = aberr ? 0x0ea5e9 : 0x6b21a8;
  const swayA = Math.sin(clock * 5.2) * 3.8 * scale;
  const swayB = Math.cos(clock * 4.4) * 3.2 * scale;

  // Build crisp angular mantle silhouette along scarfNodes
  const topEdge: number[] = [];
  const botEdge: number[] = [];
  for (let i = 0; i < n.length; i++) {
    const p = n[i];
    const t = i / Math.max(1, n.length - 1);
    const halfSpan = (5.5 + t * 14.5) * scale;
    const drop = (t * 20 + (i === n.length - 1 ? swayA : 0)) * scale * 0.45;
    topEdge.push(p.x, p.y - halfSpan * 0.25 + drop * 0.35);
    botEdge.unshift(p.x - facing * (2 + t * 8) * scale, p.y + halfSpan + drop);
  }
  const cloakPoly = [...topEdge, ...botEdge];
  bd.poly(cloakPoly).fill({ color: 0x06050c, alpha: 0.96 * alphaMult });
  bd.poly(cloakPoly).stroke({ width: 1.5 * scale, color: deepTrim, alpha: 0.72 * alphaMult, join: 'round' });

  // Inner deep-indigo lining fold from shoulders down behind hip
  const innerPoly = [
    joints.neck.x - facing * 4 * scale, joints.neck.y + 1 * scale,
    joints.hip.x + facing * 2 * scale, joints.hip.y + 6 * scale,
    joints.hip.x - facing * (18 + swayB * 0.4) * scale, joints.hip.y + 38 * scale,
    joints.hip.x - facing * (32 + swayA * 0.65) * scale, joints.hip.y + 31 * scale,
    joints.neck.x - facing * 13 * scale, joints.neck.y + 9 * scale,
  ];
  bd.poly(innerPoly).fill({ color: aberr ? 0x081826 : 0x130d24, alpha: 0.94 * alphaMult });

  // Razor-sharp swallowtail hems sweeping behind legs
  const tail1 = [
    joints.hip.x - facing * 6 * scale, joints.hip.y + 2 * scale,
    joints.hip.x + facing * 4 * scale, joints.hip.y + 4 * scale,
    joints.hip.x - facing * (10 - swayB * 0.3) * scale, joints.hip.y + 44 * scale,
    joints.hip.x - facing * (19 + swayA * 0.45) * scale, joints.hip.y + 34 * scale,
  ];
  const tail2 = [
    joints.hip.x - facing * 10 * scale, joints.hip.y + 1 * scale,
    joints.hip.x - facing * 2 * scale, joints.hip.y + 3 * scale,
    joints.hip.x - facing * (26 + swayA * 0.6) * scale, joints.hip.y + 48 * scale,
    joints.hip.x - facing * (36 + swayB * 0.7) * scale, joints.hip.y + 36 * scale,
  ];
  bd.poly(tail2).fill({ color: 0x05040a, alpha: 0.97 * alphaMult });
  gl.moveTo(joints.hip.x - facing * (26 + swayA * 0.6) * scale, joints.hip.y + 48 * scale)
    .lineTo(joints.hip.x - facing * (36 + swayB * 0.7) * scale, joints.hip.y + 36 * scale)
    .lineTo(joints.hip.x - facing * 10 * scale, joints.hip.y + 1 * scale)
    .stroke({ width: 1.5 * scale, color: trimCol, alpha: 0.8 * alphaMult, join: 'round', cap: 'round' });
  bd.poly(tail1).fill({ color: 0x0a0714, alpha: 0.98 * alphaMult });
  gl.moveTo(joints.hip.x + facing * 4 * scale, joints.hip.y + 4 * scale)
    .lineTo(joints.hip.x - facing * (10 - swayB * 0.3) * scale, joints.hip.y + 44 * scale)
    .stroke({ width: 1.7 * scale, color: aberr ? 0xbae6fd : 0xf472b6, alpha: 0.78 * alphaMult, cap: 'round' });

  // Crisp glowing upper ridge piping following cape flow
  const last = n[n.length - 1];
  gl.moveTo(n[0].x, n[0].y)
    .lineTo(n[Math.floor(n.length / 2)].x, n[Math.floor(n.length / 2)].y)
    .lineTo(last.x, last.y)
    .stroke({ width: 1.7 * scale, color: trimCol, alpha: 0.72 * alphaMult, cap: 'round', join: 'round' });

  // 3 subtle drifting dark-sakura / frost shadow embers near cloak hem
  for (let i = 0; i < 3; i++) {
    const phase = (clock * 1.1 + i * 0.37) % 1;
    const ex = joints.hip.x - facing * (20 + phase * 26 + i * 6) * scale;
    const ey = joints.hip.y + (22 + Math.sin(clock * 3.8 + i * 2.1) * 10 - phase * 18) * scale;
    const ea = Math.sin(phase * Math.PI) * 0.72 * alphaMult;
    gl.poly([ex, ey - 2.6 * scale, ex + 4 * scale, ey, ex, ey + 2.6 * scale, ex - 2.5 * scale, ey])
      .fill({ color: aberr ? 0x38bdf8 : i === 0 ? 0xf472b6 : 0xc084fc, alpha: ea });
  }
}

/**
 * Cold SS-tier body armor, angular obsidian mask with slanted cold eyes,
 * ornate sakura-lotus katana scabbard, and refined Aberration Kasa hat for ChinD.
 */
export function drawChindCharacterOverlay(
  gl: Graphics,
  bd: Graphics,
  joints: SkeletonJoints,
  facing: 1 | -1,
  headR: number,
  scale: number,
  alphaMult: number,
  clock: number,
  opts: ChindVisualOpts
): void {
  const aberr = Boolean(opts.aberrationActive);
  const rimCol = aberr ? 0x38bdf8 : 0xc084fc;
  const accentCol = aberr ? 0xe0f2fe : 0xf472b6;
  const eyeCol = aberr ? 0x38bdf8 : 0xf8fafc;

  // 1. Tailored Obsidian Aristocrat-Assassin Coat & Leg Guards
  const tdx = joints.neck.x - joints.hip.x;
  const tdy = joints.neck.y - joints.hip.y;
  const tlen = Math.hypot(tdx, tdy) || 1;
  const tux = tdx / tlen;
  const tuy = tdy / tlen;
  const tnx = -tuy;
  const tny = tux;

  // Sleek armored boots & shin guards
  for (const [kneeP, footP] of [
    [joints.kneeL, joints.footL],
    [joints.kneeR, joints.footR],
  ] as const) {
    bd.moveTo(kneeP.x, kneeP.y).lineTo(footP.x, footP.y)
      .stroke({ width: 7.4 * scale, color: 0x0b0812, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(kneeP.x + facing * 1.4 * scale, kneeP.y).lineTo(footP.x + facing * 1.4 * scale, footP.y - 2 * scale)
      .stroke({ width: 1.3 * scale, color: rimCol, alpha: 0.65 * alphaMult, cap: 'round' });
  }

  // Sharp fitted obsidian high-collar coat
  const topW = 9.8 * scale;
  const botW = 7.2 * scale;
  const vestPts = [
    joints.neck.x - tnx * topW - tux * 1.2 * scale, joints.neck.y - tny * topW - tuy * 1.2 * scale,
    joints.neck.x + tnx * topW - tux * 1.2 * scale, joints.neck.y + tny * topW - tuy * 1.2 * scale,
    joints.hip.x + tnx * botW + tux * 1.6 * scale, joints.hip.y + tny * botW + tuy * 1.6 * scale,
    joints.hip.x - tnx * botW + tux * 1.6 * scale, joints.hip.y - tny * botW + tuy * 1.6 * scale,
  ];
  bd.poly(vestPts).fill({ color: 0x0c0916, alpha: 0.99 * alphaMult });
  bd.poly(vestPts).stroke({ width: 1.35 * scale, color: rimCol, alpha: 0.85 * alphaMult, join: 'round' });

  // Diagonal silver-amethyst aristocrat clasp & crimson-violet waist sash
  gl.moveTo(joints.neck.x - facing * 4.5 * scale, joints.neck.y + 1 * scale)
    .lineTo(joints.hip.x + facing * 4.5 * scale, joints.hip.y - 3 * scale)
    .stroke({ width: 1.6 * scale, color: accentCol, alpha: 0.78 * alphaMult, cap: 'round' });
  bd.moveTo(joints.hip.x - 8.8 * scale, joints.hip.y)
    .lineTo(joints.hip.x + 8.8 * scale, joints.hip.y)
    .stroke({ width: 3.6 * scale, color: aberr ? 0x0c4a6e : 0x3b0764, alpha: 0.98 * alphaMult, cap: 'round' });
  gl.circle(joints.hip.x + facing * 2.5 * scale, joints.hip.y, 2.2 * scale)
    .fill({ color: eyeCol, alpha: 0.94 * alphaMult });

  // Dark wrapped forearms with cold chain-link metallic gleam
  for (const [elP, haP] of [
    [joints.elbowL, joints.handL],
    [joints.elbowR, joints.handR],
  ] as const) {
    const midX = elP.x + (haP.x - elP.x) * 0.48;
    const midY = elP.y + (haP.y - elP.y) * 0.48;
    bd.moveTo(midX, midY).lineTo(haP.x, haP.y)
      .stroke({ width: 6.4 * scale, color: 0x100b1a, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(midX, midY).lineTo(haP.x, haP.y)
      .stroke({ width: 1.3 * scale, color: 0xe2e8f0, alpha: 0.6 * alphaMult, cap: 'round' });
  }

  // Sharp high upturned nobleman collar
  const collarPts = [
    joints.neck.x - facing * 12 * scale, joints.neck.y - 1 * scale,
    joints.neck.x - facing * 14 * scale, joints.neck.y - 9.5 * scale,
    joints.neck.x + facing * 5 * scale, joints.neck.y - 3 * scale,
    joints.neck.x + facing * 10 * scale, joints.neck.y + 4 * scale,
    joints.neck.x - facing * 8 * scale, joints.neck.y + 5 * scale,
  ];
  bd.poly(collarPts).fill({ color: 0x07060d, alpha: 0.99 * alphaMult });
  gl.moveTo(joints.neck.x - facing * 14 * scale, joints.neck.y - 9.5 * scale)
    .lineTo(joints.neck.x + facing * 5 * scale, joints.neck.y - 3 * scale)
    .lineTo(joints.neck.x + facing * 10 * scale, joints.neck.y + 4 * scale)
    .stroke({ width: 1.8 * scale, color: rimCol, alpha: 0.92 * alphaMult, cap: 'round', join: 'round' });

  // 2. Angular Cold Obsidian-Porcelain Mask & Slanted Razor-Sharp Eyes
  const hx = joints.head.x;
  const hy = joints.head.y;
  const maskPts = [
    hx - facing * (headR * 0.95), hy - headR * 0.65,
    hx + facing * (headR * 0.35), hy - headR * 1.05,
    hx + facing * (headR * 1.15), hy - headR * 0.35,
    hx + facing * (headR * 0.92), hy + headR * 0.72,
    hx + facing * (headR * 0.15), hy + headR * 1.08,
    hx - facing * (headR * 0.98), hy + headR * 0.55,
  ];
  bd.poly(maskPts).fill({ color: 0x05050a, alpha: 0.99 * alphaMult });
  bd.poly(maskPts).stroke({ width: 1.5 * scale, color: aberr ? 0x38bdf8 : 0x64748b, alpha: 0.92 * alphaMult, join: 'round' });
  // Sharp silver-violet chin/brow crease
  gl.moveTo(hx - facing * 2 * scale, hy + headR * 0.68)
    .lineTo(hx + facing * headR * 0.84, hy + headR * 0.62)
    .stroke({ width: 1.1 * scale, color: rimCol, alpha: 0.58 * alphaMult, cap: 'round' });

  // Piercing slanted cold eyes (icy white normal -> cryo-cyan in Aberration <20% HP)
  const eyeY = hy - headR * 0.16;
  const e1x = hx + facing * 0.8 * scale;
  const e2x = hx + facing * 6.8 * scale;
  gl.poly([
    e1x - facing * 2.8 * scale, eyeY - 1.5 * scale,
    e1x + facing * 2.4 * scale, eyeY - 0.1 * scale,
    e1x + facing * 1.4 * scale, eyeY + 1.2 * scale,
    e1x - facing * 2.0 * scale, eyeY + 0.5 * scale,
  ]).fill({ color: eyeCol, alpha: 0.99 * alphaMult });
  gl.poly([
    e2x - facing * 2.8 * scale, eyeY - 0.8 * scale,
    e2x + facing * 3.0 * scale, eyeY - 1.9 * scale,
    e2x + facing * 2.2 * scale, eyeY + 0.4 * scale,
    e2x - facing * 2.1 * scale, eyeY + 1.2 * scale,
  ]).fill({ color: eyeCol, alpha: 0.99 * alphaMult });
  // Subtle cold ocular glint streak
  const glint = 0.65 + 0.35 * Math.sin(clock * 4.2);
  gl.circle(e2x + facing * 0.6 * scale, eyeY - 0.4 * scale, 5.2 * scale).fill({ color: eyeCol, alpha: 0.22 * glint });
  gl.moveTo(e2x - facing * 5 * scale, eyeY - 0.3 * scale)
    .lineTo(e2x + facing * 8 * scale, eyeY - 1.2 * scale)
    .stroke({ width: 1.1 * scale, color: eyeCol, alpha: 0.65 * glint, cap: 'round' });

  // 3. Curved Ornate Katana Scabbard at Left Hip
  const sx = joints.hip.x - facing * 3 * scale;
  const sy = joints.hip.y + 1.5 * scale;
  const midScX = sx - facing * 19 * scale;
  const midScY = sy + 9 * scale;
  const tailX = sx - facing * 38 * scale;
  const tailY = sy + 16 * scale;
  const hiltX = sx + facing * 14 * scale;
  const hiltY = sy - 7.5 * scale;
  bd.moveTo(tailX, tailY).quadraticCurveTo(midScX, midScY, sx, sy)
    .stroke({ width: 5.2 * scale, color: 0x0b0815, alpha: 0.99 * alphaMult, cap: 'round' });
  gl.moveTo(tailX, tailY).quadraticCurveTo(midScX, midScY, sx, sy)
    .stroke({ width: 1.6 * scale, color: rimCol, alpha: 0.8 * alphaMult, cap: 'round' });
  // Silver chape (kojiri) & sageo knot
  gl.circle(tailX, tailY, 2.2 * scale).fill({ color: 0xe2e8f0, alpha: 0.88 * alphaMult });
  gl.moveTo(sx - facing * 8 * scale, sy + 4 * scale)
    .lineTo(sx - facing * 12 * scale, sy + 8.5 * scale)
    .stroke({ width: 2.0 * scale, color: accentCol, alpha: 0.85 * alphaMult, cap: 'round' });
  if (!opts.scabbardEmpty) {
    bd.moveTo(sx, sy).lineTo(hiltX, hiltY)
      .stroke({ width: 4.0 * scale, color: 0x1e1b4b, alpha: 0.99 * alphaMult, cap: 'round' });
    gl.moveTo(sx - facing * 2 * scale, sy - 4.5 * scale)
      .lineTo(sx + facing * 2 * scale, sy + 4.5 * scale)
      .stroke({ width: 2.6 * scale, color: 0xe2e8f0, alpha: 0.95 * alphaMult, cap: 'round' });
    gl.circle(hiltX, hiltY, 1.9 * scale).fill({ color: accentCol, alpha: 0.92 * alphaMult });
  }

  // 4. Refined Aberration Form (<20% HP): Wide Curved Obsidian Kasa Hat with Cryo-Cyan Razor Rim
  if (aberr) {
    const kx = hx;
    const ky = hy - headR * 0.5;
    const brimW = headR * 2.95;
    const peakH = headR * 1.32;
    // Silk chin ties hanging down coldly
    const tieWave = Math.sin(clock * 6.5) * 2.5 * scale;
    gl.moveTo(kx - facing * 8 * scale, ky + 3 * scale)
      .lineTo(kx - facing * 11 * scale + tieWave, ky + 19 * scale)
      .moveTo(kx + facing * 6 * scale, ky + 3 * scale)
      .lineTo(kx + facing * 5 * scale + tieWave * 0.5, ky + 17 * scale)
      .stroke({ width: 1.4 * scale, color: 0x38bdf8, alpha: 0.72 * alphaMult, cap: 'round' });
    // Deep shadow underside ellipse
    bd.ellipse(kx, ky + 4.5 * scale, brimW * 0.94, 4.8 * scale).fill({ color: 0x050814, alpha: 0.96 });
    // Sculpted curved conical dome
    const kasaPts = [
      kx - brimW, ky + 5.5 * scale,
      kx - brimW * 0.48, ky - peakH * 0.42,
      kx, ky - peakH,
      kx + brimW * 0.48, ky - peakH * 0.42,
      kx + brimW, ky + 5.5 * scale,
    ];
    bd.poly(kasaPts).fill({ color: 0x070a14, alpha: 0.99 });
    bd.poly(kasaPts).stroke({ width: 1.5 * scale, color: 0x1e293b, alpha: 0.95, join: 'round' });
    // Woven radial ridge lines
    for (const f of [-0.52, 0, 0.52]) {
      gl.moveTo(kx, ky - peakH)
        .lineTo(kx + brimW * f, ky + 5.0 * scale)
        .stroke({ width: 1.0 * scale, color: 0x0ea5e9, alpha: 0.38, cap: 'round' });
    }
    // Crisp glowing cryo-cyan outer razor rim
    gl.moveTo(kx - brimW, ky + 5.5 * scale)
      .lineTo(kx - brimW * 0.48, ky - peakH * 0.42)
      .lineTo(kx, ky - peakH)
      .lineTo(kx + brimW * 0.48, ky - peakH * 0.42)
      .lineTo(kx + brimW, ky + 5.5 * scale)
      .stroke({ width: 2.3 * scale, color: 0x38bdf8, alpha: 0.88, join: 'round', cap: 'round' });
  }
}

/**
 * Cold SS-tier monochrome void sword saint visuals for Mujinkafu:
 * layered ink-black asymmetric haori, split hakama panels, stoic headband + single cold eye slit,
 * ornate hollow void scabbard with rotating moonlight ring, and iaijutsu spatial tear flash.
 */
export function drawMujinkafuCharacterOverlay(
  gl: Graphics,
  bd: Graphics,
  joints: SkeletonJoints,
  facing: 1 | -1,
  headR: number,
  scale: number,
  alphaMult: number,
  clock: number,
  opts: MujinkafuVisualOpts
): void {
  const hx = joints.head.x;
  const hy = joints.head.y;
  const cx = joints.chest.x;
  const cy = joints.chest.y;
  const hipX = joints.hip.x;
  const hipY = joints.hip.y;
  const drawingQ = Boolean(opts.mujinkafuDrawingQ);
  const rimCol = drawingQ ? 0xfda4af : 0xf8fafc;
  const sway = Math.sin(clock * 4.8) * 4.2 * scale;
  const swayB = Math.cos(clock * 4.2) * 3.4 * scale;

  // 1. Flowing Split Hakama / Coat Tail Panels (layered ink-black with razor silver piping)
  const panelBack = [
    hipX - facing * 9 * scale, hipY - 1 * scale,
    hipX + facing * 1 * scale, hipY + 1 * scale,
    hipX - facing * (20 + sway * 0.55) * scale, hipY + 34 * scale,
    hipX - facing * (31 + swayB * 0.6) * scale, hipY + 28 * scale,
  ];
  const panelFront = [
    hipX - facing * 4 * scale, hipY + 1 * scale,
    hipX + facing * 10 * scale, hipY + 2 * scale,
    hipX + facing * (12 - swayB * 0.3) * scale, hipY + 24 * scale,
    hipX - facing * (8 + sway * 0.35) * scale, hipY + 28 * scale,
  ];
  bd.poly(panelBack).fill({ color: 0x05060b, alpha: 0.96 * alphaMult });
  gl.moveTo(hipX - facing * (20 + sway * 0.55) * scale, hipY + 34 * scale)
    .lineTo(hipX - facing * (31 + swayB * 0.6) * scale, hipY + 28 * scale)
    .lineTo(hipX - facing * 9 * scale, hipY - 1 * scale)
    .stroke({ width: 1.5 * scale, color: 0x94a3b8, alpha: 0.78 * alphaMult, join: 'round' });
  bd.poly(panelFront).fill({ color: 0x0b0e17, alpha: 0.98 * alphaMult });
  gl.poly(panelFront).stroke({ width: 1.6 * scale, color: rimCol, alpha: 0.85 * alphaMult, join: 'round' });

  // 2. Layered Asymmetric Samurai Haori + Sharp Cold Shoulders + Tight Obi Sash
  const haoriOuter = [
    cx - facing * 11 * scale, cy - 8 * scale,
    cx + facing * 9.5 * scale, cy - 6.5 * scale,
    hipX + facing * 10.5 * scale, hipY + 9 * scale,
    hipX - facing * 14 * scale, hipY + 7 * scale,
  ];
  const innerLapel = [
    cx - facing * 2 * scale, cy - 7 * scale,
    cx + facing * 9 * scale, cy - 6 * scale,
    hipX + facing * 4 * scale, hipY + 2 * scale,
    cx - facing * 4 * scale, cy + 4 * scale,
  ];
  bd.poly(haoriOuter).fill({ color: 0x06070c, alpha: 0.99 * alphaMult });
  bd.poly(innerLapel).fill({ color: 0x111622, alpha: 0.97 * alphaMult });
  gl.poly(haoriOuter).stroke({ width: 1.7 * scale, color: rimCol, alpha: 0.88 * alphaMult, join: 'round' });
  // Crisp crossed katana-collar lapel line
  gl.moveTo(cx + facing * 8 * scale, cy - 6 * scale)
    .lineTo(hipX - facing * 4 * scale, hipY - 1 * scale)
    .stroke({ width: 1.8 * scale, color: 0xe2e8f0, alpha: 0.92 * alphaMult, cap: 'round' });

  // Structured sharp cold shoulder caps
  for (const sh of [joints.shoulderL, joints.shoulderR]) {
    const capPts = [
      sh.x - facing * 8 * scale, sh.y + 1 * scale,
      sh.x - facing * 2 * scale, sh.y - 5.5 * scale,
      sh.x + facing * 8 * scale, sh.y - 1.5 * scale,
      sh.x + facing * 5 * scale, sh.y + 3.5 * scale,
    ];
    bd.poly(capPts).fill({ color: 0x090b12, alpha: 0.99 * alphaMult });
    gl.moveTo(sh.x - facing * 8 * scale, sh.y + 1 * scale)
      .lineTo(sh.x - facing * 2 * scale, sh.y - 5.5 * scale)
      .lineTo(sh.x + facing * 8 * scale, sh.y - 1.5 * scale)
      .stroke({ width: 1.4 * scale, color: rimCol, alpha: 0.84 * alphaMult, join: 'round' });
  }

  // Tight obsidian obi sash + moon-silver knot
  bd.moveTo(hipX - 9.5 * scale, hipY).lineTo(hipX + 9.5 * scale, hipY)
    .stroke({ width: 4.0 * scale, color: 0x111827, alpha: 0.99 * alphaMult, cap: 'round' });
  gl.circle(hipX + facing * 3 * scale, hipY, 2.3 * scale).fill({ color: rimCol, alpha: 0.96 * alphaMult });

  // Dark wrapped wrist guards
  for (const [elP, haP] of [
    [joints.elbowL, joints.handL],
    [joints.elbowR, joints.handR],
  ] as const) {
    const mx = elP.x + (haP.x - elP.x) * 0.52;
    const my = elP.y + (haP.y - elP.y) * 0.52;
    bd.moveTo(mx, my).lineTo(haP.x, haP.y)
      .stroke({ width: 6.2 * scale, color: 0x0b0e17, alpha: 0.98 * alphaMult, cap: 'round' });
    gl.moveTo(mx, my).lineTo(haP.x, haP.y)
      .stroke({ width: 1.2 * scale, color: 0xf8fafc, alpha: 0.72 * alphaMult, cap: 'round' });
  }

  // 3. Stoic Cold Face, Angled Silver-White Headband & Twin Sharp Wind-Cut Ribbons
  const bandY = hy - headR * 0.34;
  // Half-shadowed upper head crown for mysterious stoic presence
  bd.ellipse(hx, hy - headR * 0.25, headR * 0.98, headR * 0.62).fill({ color: 0x05060a, alpha: 0.96 * alphaMult });
  // Angled sharp silver headband
  bd.moveTo(hx - headR * 1.08, bandY + 1 * scale)
    .lineTo(hx + headR * 1.08, bandY - 2 * scale)
    .stroke({ width: 3.4 * scale, color: 0x1e293b, alpha: 0.98 * alphaMult, cap: 'round' });
  gl.moveTo(hx - headR * 1.08, bandY + 1 * scale)
    .lineTo(hx + headR * 1.08, bandY - 2 * scale)
    .stroke({ width: 2.2 * scale, color: rimCol, alpha: 0.98 * alphaMult, cap: 'round' });

  // Single calm cold narrow frost-white eye slit
  const ex = hx + facing * 4.8 * scale;
  const ey = hy - 0.5 * scale;
  gl.moveTo(ex - facing * 3.8 * scale, ey + 0.5 * scale)
    .lineTo(ex + facing * 3.8 * scale, ey - 1.1 * scale)
    .stroke({ width: 2.2 * scale, color: drawingQ ? 0xfda4af : 0xffffff, alpha: 0.99 * alphaMult, cap: 'round' });
  gl.circle(ex + facing * 1.0 * scale, ey - 0.4 * scale, 4.2 * scale).fill({
    color: drawingQ ? 0xf43f5e : 0xe2e8f0,
    alpha: 0.28 * alphaMult,
  });

  // Twin razor-sharp wind-cut trailing headband ribbons
  const tailStart = hx - facing * headR * 0.98;
  const f1 = Math.sin(clock * 11.5) * 6.5 * scale;
  const f2 = Math.cos(clock * 9.8 + 1.1) * 5.2 * scale;
  gl.moveTo(tailStart, bandY)
    .quadraticCurveTo(tailStart - facing * 18 * scale, bandY - 3 * scale, tailStart - facing * 42 * scale, bandY + 4 * scale + f1)
    .stroke({ width: 2.8 * scale, color: rimCol, alpha: 0.94 * alphaMult, cap: 'round' });
  gl.moveTo(tailStart, bandY + 2 * scale)
    .quadraticCurveTo(tailStart - facing * 14 * scale, bandY + 5 * scale, tailStart - facing * 30 * scale, bandY + 11 * scale + f2)
    .stroke({ width: 1.9 * scale, color: 0x94a3b8, alpha: 0.86 * alphaMult, cap: 'round' });

  // 4. Ornate Hollow Void Scabbard (EMPTY — moonlight void ring + drifting ink/frost motes)
  const scStartX = hipX + facing * 9 * scale;
  const scStartY = hipY - 5 * scale;
  const scMidX = hipX - facing * 14 * scale;
  const scMidY = hipY + 7 * scale;
  const scEndX = hipX - facing * 39 * scale;
  const scEndY = hipY + 15 * scale;
  bd.moveTo(scStartX, scStartY).quadraticCurveTo(scMidX, scMidY, scEndX, scEndY)
    .stroke({ width: 5.4 * scale, color: 0x05060b, alpha: 0.99 * alphaMult, cap: 'round' });
  gl.moveTo(scStartX, scStartY).quadraticCurveTo(scMidX, scMidY, scEndX, scEndY)
    .stroke({ width: 1.9 * scale, color: 0xe2e8f0, alpha: 0.92 * alphaMult, cap: 'round' });
  // Metallic chape cap (kojiri)
  gl.circle(scEndX, scEndY, 2.3 * scale).fill({ color: 0xf8fafc, alpha: 0.9 * alphaMult });
  // Rotating hollow moonlight void ring at empty scabbard mouth (koiguchi)
  const ringR = (4.6 + Math.sin(clock * 6) * 0.7) * scale;
  gl.circle(scStartX, scStartY, ringR * 1.45).fill({ color: drawingQ ? 0xf43f5e : 0x94a3b8, alpha: 0.24 * alphaMult });
  gl.circle(scStartX, scStartY, ringR).stroke({
    width: 1.9 * scale,
    color: drawingQ ? 0xf43f5e : 0xffffff,
    alpha: 0.96 * alphaMult,
  });
  for (let i = 0; i < 3; i++) {
    const p = (clock * 1.3 + i * 0.34) % 1;
    const mx = scStartX + Math.cos(clock * 3.5 + i * 2.1) * (5 + p * 8) * scale;
    const my = scStartY - p * 18 * scale;
    gl.circle(mx, my, 1.6 * scale).fill({ color: rimCol, alpha: Math.sin(p * Math.PI) * 0.78 * alphaMult });
  }

  // 5. Multi-Layered Iaijutsu Spatial Tear Crescent Flash ONLY during active swing frames!
  if (opts.mujinkafuBladeFlash) {
    const hR = joints.handR;
    const eR = joints.elbowR;
    const ang = Math.atan2(hR.y - eR.y, hR.x - eR.x);
    const bx = hR.x + Math.cos(ang) * 78 * scale;
    const by = hR.y + Math.sin(ang) * 78 * scale;
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const midX = hR.x + Math.cos(ang) * 42 * scale + nx * 12 * facing * scale;
    const midY = hR.y + Math.sin(ang) * 42 * scale + ny * 12 * facing * scale;
    gl.moveTo(hR.x, hR.y).quadraticCurveTo(midX, midY, bx, by)
      .stroke({ width: 9.5 * scale, color: 0x94a3b8, alpha: 0.38, cap: 'round' });
    gl.moveTo(hR.x, hR.y).quadraticCurveTo(midX, midY, bx, by)
      .stroke({ width: 3.8 * scale, color: drawingQ ? 0xfda4af : 0xe2e8f0, alpha: 0.9, cap: 'round' });
    gl.moveTo(hR.x, hR.y).lineTo(bx, by)
      .stroke({ width: 1.8 * scale, color: 0xffffff, alpha: 0.99, cap: 'round' });
  }
}
