import type { Graphics } from 'pixi.js';

export type LegendaryArrowTheme = 'solar' | 'eclipse';

export interface LegendaryArrowFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  angle: number;
  dist: number;
  theme: LegendaryArrowTheme;
  giant: boolean;
  life: number;
  maxLife: number;
}

export type LegendaryBurstKind =
  | 'solar_corona'
  | 'solar_overhead_slam'
  | 'solar_sphere_nova'
  | 'rising_sun_domain'
  | 'eclipse_convergence'
  | 'dimensional_rift'
  | 'astral_singularity'
  | 'supernova_implosion';

export interface LegendaryBurstFx {
  kind: LegendaryBurstKind;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  scale: number;
  life: number;
  maxLife: number;
  seed: number;
}

const ARROW_PALETTE: Record<LegendaryArrowTheme, {
  shaft: number;
  rim: number;
  core: number;
  glow: number;
  tip: number;
  feather: number;
}> = {
  solar: {
    shaft: 0x5c1f08,
    rim: 0xfbbf24,
    core: 0xfef9c3,
    glow: 0xf97316,
    tip: 0xea580c,
    feather: 0xfde047,
  },
  eclipse: {
    shaft: 0x0c2c4d,
    rim: 0x38bdf8,
    core: 0xf0f9ff,
    glow: 0x0284c7,
    tip: 0x7dd3fc,
    feather: 0xbae6fd,
  },
};

function drawFlyingArrow(g: Graphics, a: LegendaryArrowFx): void {
  const t = Math.min(1, a.life / a.maxLife);
  // Arrow flies swiftly across the trajectory over the first 62% of life, then streak fades cleanly.
  const travelT = Math.min(1, t / 0.62);
  const fade = t < 0.55 ? 1 : Math.max(0, 1 - (t - 0.55) / 0.45);
  const easeTravel = 1 - Math.pow(1 - travelT, 2);
  const headDist = a.dist * easeTravel;
  const hx = a.x1 + Math.cos(a.angle) * headDist;
  const hy = a.y1 + Math.sin(a.angle) * headDist;
  const cos = Math.cos(a.angle);
  const sin = Math.sin(a.angle);
  const pal = ARROW_PALETTE[a.theme];
  const size = a.giant ? 2.4 : 1.15;
  const len = a.giant ? 132 : 66;
  const pt = (along: number, across: number): [number, number] => [
    hx + along * cos - across * sin,
    hy + along * sin + across * cos,
  ];

  // Dynamic slipstream trail behind flying arrow (tapered ribbon fading from origin)
  const tailDist = Math.max(0, headDist - (a.giant ? 380 : 210));
  const tx = a.x1 + cos * tailDist;
  const ty = a.y1 + sin * tailDist;
  g.moveTo(tx, ty).lineTo(hx, hy).stroke({
    width: (a.giant ? 12 : 6) * fade,
    color: pal.glow,
    alpha: fade * 0.34,
    cap: 'round',
  });
  g.moveTo(tx, ty).lineTo(hx, hy).stroke({
    width: (a.giant ? 4.2 : 2.1) * fade,
    color: pal.core,
    alpha: fade * 0.85,
    cap: 'round',
  });

  // Fluttering twin wind ribbons (inspired by Achiko's feathered arrow flight)
  for (const sign of [-1, 1]) {
    const wave = Math.sin(a.life * 34 + sign * 1.4) * (a.giant ? 9 : 4.5);
    g.moveTo(...pt(-14 * size, sign * 3 * size))
      .quadraticCurveTo(
        ...pt(-len * 0.55, sign * (a.giant ? 16 : 8) + wave),
        ...pt(-len * 1.25, sign * (a.giant ? 10 : 5) - wave * 0.6)
      )
      .stroke({ width: (a.giant ? 2.8 : 1.4) * fade, color: pal.rim, alpha: fade * 0.72 });
  }

  // Arrow shaft
  g.moveTo(...pt(-len, 0)).lineTo(...pt(-6 * size, 0))
    .stroke({ width: 3.4 * size, color: pal.shaft, alpha: fade * 0.96, cap: 'round' });
  g.moveTo(...pt(-len, -0.7 * size)).lineTo(...pt(-8 * size, -0.7 * size))
    .stroke({ width: 1.4 * size, color: pal.core, alpha: fade * 0.92, cap: 'round' });

  // Feathered fletching vanes at tail
  for (const sign of [-1, 1]) {
    const tail = -len + 2 * size;
    g.moveTo(...pt(tail, 0))
      .quadraticCurveTo(...pt(tail - 4 * size, sign * 9 * size), ...pt(tail + 10 * size, sign * 8 * size))
      .lineTo(...pt(tail + 20 * size, 0))
      .closePath()
      .fill({ color: sign < 0 ? pal.core : pal.feather, alpha: fade * 0.94 });
  }

  // Sharp barbed arrowhead
  g.moveTo(...pt(9 * size, 0))
    .lineTo(...pt(-12 * size, -6.5 * size))
    .lineTo(...pt(-7.5 * size, 0))
    .lineTo(...pt(-12 * size, 6.5 * size))
    .closePath()
    .fill({ color: pal.tip, alpha: fade })
    .stroke({ width: 1.2 * size, color: pal.core, alpha: fade });
  g.circle(hx, hy, (a.giant ? 11 : 5.5) * fade).fill({ color: pal.rim, alpha: fade * 0.42 });
}

function drawSolarCorona(bg: Graphics, g: Graphics, fx: LegendaryBurstFx, t: number): void {
  const ease = 1 - Math.pow(1 - t, 3);
  const fade = Math.pow(1 - t, 1.35);
  const r = fx.radius * (0.28 + ease * 0.92);
  // Expanding fiery ground-level solar flare disc (NO vertical sky pillar!)
  g.ellipse(fx.x, fx.y, r * 0.95, r * 0.34).fill({ color: 0xf97316, alpha: fade * 0.28 });
  g.ellipse(fx.x, fx.y, r * 1.12, r * 0.38).stroke({ width: 4.5 * fx.scale * fade, color: 0xfef08a, alpha: fade * 0.9 });
  g.ellipse(fx.x, fx.y, r * 0.72, r * 0.25).stroke({ width: 3.0 * fx.scale * fade, color: 0xdc2626, alpha: fade * 0.78 });
  // 12 outward horizontal-radial solar flame petals
  for (let i = 0; i < 12; i++) {
    const a = fx.seed + (i / 12) * Math.PI * 2 + t * 0.9;
    const len = r * (i % 2 === 0 ? 1.18 : 0.82);
    const nx = -Math.sin(a) * (10 + 6 * fade) * fx.scale;
    const ny = Math.cos(a) * (5 + 3 * fade) * fx.scale;
    const ex = fx.x + Math.cos(a) * len;
    const ey = fx.y + Math.sin(a) * len * 0.42;
    g.poly([fx.x + nx * 0.4, fx.y + ny * 0.4, ex, ey, fx.x - nx * 0.4, fx.y - ny * 0.4])
      .fill({ color: i % 2 === 0 ? 0xfbbf24 : 0xea580c, alpha: fade * 0.72 });
  }
  bg.circle(fx.x, fx.y - 12 * fx.scale, r * 0.32).fill({ color: 0xfff7ed, alpha: fade * 0.45 });
}

function drawRisingSunDomain(bg: Graphics, g: Graphics, fx: LegendaryBurstFx, t: number): void {
  const rise = Math.min(1, t / 0.28);
  const easeRise = 1 - Math.pow(1 - rise, 3);
  const fade = t < 0.65 ? 1 : Math.max(0, 1 - (t - 0.65) / 0.35);
  const sunR = fx.radius * (0.42 + easeRise * 0.24);
  const sunY = fx.y + 40 - easeRise * (fx.radius * 0.58);
  // Warm crimson-amber rising sun disc directly behind Ruanguang
  bg.circle(fx.x, sunY, sunR * 1.15).fill({ color: 0xdc2626, alpha: fade * 0.22 });
  bg.circle(fx.x, sunY, sunR * 0.88).fill({ color: 0xf59e0b, alpha: fade * 0.34 });
  g.circle(fx.x, sunY, sunR * 0.66).fill({ color: 0xfef3c7, alpha: fade * 0.48 });
  g.circle(fx.x, sunY, sunR * 0.92).stroke({ width: 3.5 * fx.scale, color: 0xfde047, alpha: fade * 0.88 });
  // Rotating 16-ray solar crest (radiates from the rising sun, never from the sky down!)
  for (let i = 0; i < 16; i++) {
    const a = fx.seed + (i / 16) * Math.PI * 2 + t * 1.4;
    const r0 = sunR * 0.94;
    const r1 = sunR * (i % 2 === 0 ? 1.55 : 1.28);
    g.moveTo(fx.x + Math.cos(a) * r0, sunY + Math.sin(a) * r0)
      .lineTo(fx.x + Math.cos(a) * r1, sunY + Math.sin(a) * r1)
      .stroke({ width: (i % 2 === 0 ? 5.2 : 2.8) * fx.scale * fade, color: i % 2 === 0 ? 0xfef08a : 0xf97316, alpha: fade * 0.84, cap: 'round' });
  }
  // Sweeping ground horizon rings radiating outward from Ruanguang
  for (let k = 0; k < 2; k++) {
    const rr = fx.radius * (0.45 + Math.min(1, t * 1.3 - k * 0.2) * 0.95);
    if (rr > 0) {
      g.ellipse(fx.x, fx.y, rr, rr * 0.2).stroke({ width: 4.0 * fade, color: k === 0 ? 0xfef08a : 0xf97316, alpha: fade * 0.8 });
    }
  }
}

function drawEclipseConvergence(bg: Graphics, g: Graphics, fx: LegendaryBurstFx, t: number): void {
  const ease = 1 - Math.pow(1 - t, 3);
  const fade = Math.pow(1 - t, 1.2);
  const ringR = fx.radius * (0.55 + ease * 0.65);
  // Dark lunar core framed by icy azure crescent sigil
  bg.circle(fx.x, fx.y, ringR * 0.42 * (1 - t * 0.4)).fill({ color: 0x081426, alpha: fade * 0.65 });
  g.circle(fx.x, fx.y, ringR * 0.56).stroke({ width: 3.4 * fx.scale * fade, color: 0x38bdf8, alpha: fade * 0.92 });
  g.circle(fx.x + 8 * fx.scale, fx.y, ringR * 0.48).stroke({ width: 2.0 * fx.scale * fade, color: 0xf0f9ff, alpha: fade * 0.85 });
  // 6 shattering frost-crystal diamond shards flying diagonally outward
  for (let i = 0; i < 6; i++) {
    const a = fx.seed + (i / 6) * Math.PI * 2 + t * 0.5;
    const d = ringR * (0.35 + ease * 0.95);
    const sx = fx.x + Math.cos(a) * d;
    const sy = fx.y + Math.sin(a) * d;
    const ux = Math.cos(a) * 18 * fx.scale;
    const uy = Math.sin(a) * 18 * fx.scale;
    const nx = -Math.sin(a) * 5.5 * fx.scale;
    const ny = Math.cos(a) * 5.5 * fx.scale;
    g.poly([sx + ux, sy + uy, sx + nx, sy + ny, sx - ux * 0.6, sy - uy * 0.6, sx - nx, sy - ny])
      .fill({ color: i % 2 === 0 ? 0xe0f2fe : 0x38bdf8, alpha: fade * 0.92 });
  }
}

function drawDimensionalRift(bg: Graphics, g: Graphics, fx: LegendaryBurstFx, t: number): void {
  const x2 = fx.x2 ?? fx.x + fx.radius;
  const y2 = fx.y2 ?? fx.y;
  const dx = x2 - fx.x;
  const dy = y2 - fx.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  // Snaps open fast, lingers menacingly as a dark void-crimson slash scar, then pinches shut!
  const open = t < 0.14 ? t / 0.14 : t < 0.68 ? 1 : Math.max(0, 1 - (t - 0.68) / 0.32);
  const w = fx.radius * open * 0.42;
  const fade = t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
  const midX = (fx.x + x2) * 0.5;
  const midY = (fx.y + y2) * 0.5;
  const pts = [
    fx.x, fx.y,
    midX + nx * w, midY + ny * w,
    x2, y2,
    midX - nx * w, midY - ny * w,
  ];
  bg.poly(pts).fill({ color: 0x090108, alpha: fade * 0.92 });
  g.poly(pts).stroke({ width: 3.4 * fx.scale * fade, color: 0xf43f5e, alpha: fade * 0.95 });
  g.moveTo(fx.x, fx.y).lineTo(x2, y2).stroke({ width: 2.2 * fx.scale * open, color: 0xfff1f2, alpha: fade * 0.98, cap: 'round' });
  // Small sharp tear-ticks radiating along the spatial wound
  for (let i = 1; i <= 3; i++) {
    const u = i / 4;
    const rx = fx.x + dx * u;
    const ry = fx.y + dy * u;
    const s = (i === 2 ? 14 : 9) * fx.scale * open;
    g.moveTo(rx - nx * s, ry - ny * s).lineTo(rx + nx * s, ry + ny * s)
      .stroke({ width: 1.6 * fade, color: 0xfda4af, alpha: fade * 0.85 });
  }
}

function drawAstralSingularity(bg: Graphics, g: Graphics, fx: LegendaryBurstFx, t: number): void {
  // Swirls INWARD like a real black hole gravity well (opposite of Ruanguang's outward Sun)!
  const contract = 1 - Math.pow(t, 1.4);
  const fade = Math.pow(1 - t, 0.95);
  const outerR = fx.radius * (0.28 + contract * 0.88);
  bg.circle(fx.x, fx.y, fx.radius * 0.36 * (0.7 + contract * 0.4)).fill({ color: 0x090214, alpha: fade * 0.86 });
  g.circle(fx.x, fx.y, fx.radius * 0.36).stroke({ width: 3.2 * fx.scale * fade, color: 0xc084fc, alpha: fade * 0.9 });
  // Tilted accretion disk ellipse
  g.ellipse(fx.x, fx.y, outerR * 1.15, outerR * 0.34).stroke({ width: 4.5 * fx.scale * fade, color: 0xf97316, alpha: fade * 0.88 });
  g.ellipse(fx.x, fx.y, outerR * 0.85, outerR * 0.25).stroke({ width: 2.2 * fx.scale * fade, color: 0xfef08a, alpha: fade * 0.92 });
  // 5 spiral gravity arms drawing sparks inward
  for (let i = 0; i < 5; i++) {
    const baseA = fx.seed + (i / 5) * Math.PI * 2 - t * 4.5;
    const x0 = fx.x + Math.cos(baseA) * outerR * 1.05;
    const y0 = fx.y + Math.sin(baseA) * outerR * 0.6;
    const cx = fx.x + Math.cos(baseA + 0.9) * outerR * 0.55;
    const cy = fx.y + Math.sin(baseA + 0.9) * outerR * 0.32;
    g.moveTo(x0, y0).quadraticCurveTo(cx, cy, fx.x, fx.y)
      .stroke({ width: 2.6 * fx.scale * fade, color: i % 2 === 0 ? 0xf97316 : 0xc084fc, alpha: fade * 0.78 });
  }
}

function drawSupernovaImplosion(bg: Graphics, g: Graphics, fx: LegendaryBurstFx, t: number): void {
  // Phase 1 (0..0.34): Astrolabe runes collapse inward into a dark point.
  // Phase 2 (0.34..1.0): 360° spherical supernova erupts outward with orbiting star-fragments!
  if (t < 0.34) {
    const p = t / 0.34;
    const r = fx.radius * (1.2 - p * 0.95);
    bg.circle(fx.x, fx.y, r * 0.35).fill({ color: 0x0b021a, alpha: 0.75 });
    g.circle(fx.x, fx.y, r).stroke({ width: 3.4 * fx.scale, color: 0xc084fc, alpha: 0.85 });
    g.ellipse(fx.x, fx.y, r * 1.12, r * 0.32).stroke({ width: 2.6 * fx.scale, color: 0xfde047, alpha: 0.9 });
    // Inscribed diamond rune rotating as it contracts
    const rot = fx.seed + p * 2.2;
    const pts: number[] = [];
    for (let i = 0; i < 4; i++) {
      const a = rot + (i * Math.PI) / 2;
      pts.push(fx.x + Math.cos(a) * r, fx.y + Math.sin(a) * r);
    }
    g.poly(pts).stroke({ width: 2.2 * fx.scale, color: 0xf97316, alpha: 0.85 });
    return;
  }
  const p = (t - 0.34) / 0.66;
  const ease = 1 - Math.pow(1 - p, 3);
  const fade = Math.pow(1 - p, 1.3);
  const r = fx.radius * (0.25 + ease * 1.35);
  bg.circle(fx.x, fx.y, r * 0.55).fill({ color: 0x4c1d95, alpha: fade * 0.3 });
  g.circle(fx.x, fx.y, r).stroke({ width: 5.0 * fx.scale * fade, color: 0xf97316, alpha: fade * 0.92 });
  g.circle(fx.x, fx.y, r * 0.74).stroke({ width: 3.2 * fx.scale * fade, color: 0xc084fc, alpha: fade * 0.86 });
  g.circle(fx.x, fx.y, r * 0.38).fill({ color: 0xfef9c3, alpha: fade * 0.65 });
  // 8 orbiting cosmic star-diamonds exploding radially
  for (let i = 0; i < 8; i++) {
    const a = fx.seed + (i / 8) * Math.PI * 2 + p * 1.1;
    const sx = fx.x + Math.cos(a) * r * 0.92;
    const sy = fx.y + Math.sin(a) * r * 0.92;
    const sz = (10 + 6 * fade) * fx.scale;
    g.poly([sx, sy - sz, sx + sz * 0.55, sy, sx, sy + sz, sx - sz * 0.55, sy])
      .fill({ color: i % 2 === 0 ? 0xfef08a : 0xc084fc, alpha: fade * 0.95 });
  }
}

function drawSolarOverheadSlam(bg: Graphics, g: Graphics, fx: LegendaryBurstFx, t: number): void {
  const ease = 1 - Math.pow(1 - t, 3);
  const fade = Math.pow(1 - t, 1.35);
  const r = fx.radius * (0.55 + ease * 0.55);
  const dir = (fx.x2 ?? fx.x + 1) >= fx.x ? 1 : -1;
  // Sweeping overhead vertical crescent descending straight onto the target
  const startA = -Math.PI * 0.65;
  const endA = Math.PI * 0.12;
  const sweepEnd = startA + (endA - startA) * Math.min(1, t * 2.4);
  const cx = fx.x - dir * 18 * fx.scale;
  const cy = fx.y - 38 * fx.scale;
  const steps = 14;
  for (let pass = 0; pass < 3; pass++) {
    const color = pass === 0 ? 0xdc2626 : pass === 1 ? 0xfbbf24 : 0xfefce8;
    const width = (pass === 0 ? 28 : pass === 1 ? 16 : 6) * fx.scale * fade;
    const rad = r * (pass === 0 ? 1.02 : pass === 1 ? 0.94 : 0.88);
    g.moveTo(cx + dir * Math.cos(startA) * rad, cy + Math.sin(startA) * rad);
    for (let i = 1; i <= steps; i++) {
      const a = startA + (sweepEnd - startA) * (i / steps);
      g.lineTo(cx + dir * Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    g.stroke({ width, color, alpha: fade * (pass === 0 ? 0.55 : pass === 1 ? 0.88 : 0.98), cap: 'round' });
  }
  // Impact fissure flare directly beneath the slam head
  const impX = fx.x + dir * fx.radius * 0.72;
  const impY = fx.y;
  bg.circle(impX, impY - 10 * fx.scale, r * 0.34 * fade).fill({ color: 0xf97316, alpha: fade * 0.42 });
  g.ellipse(impX, impY, r * 0.85 * ease, r * 0.22 * ease).stroke({ width: 4 * fx.scale * fade, color: 0xfef08a, alpha: fade * 0.92 });
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.9 + (i / 5) * Math.PI * 0.8;
    const len = r * (0.45 + (i % 2) * 0.28) * ease;
    g.moveTo(impX, impY)
      .lineTo(impX + Math.cos(a) * len, impY + Math.sin(a) * len * 0.75)
      .stroke({ width: 3.2 * fx.scale * fade, color: i % 2 === 0 ? 0xfef08a : 0xea580c, alpha: fade * 0.85, cap: 'round' });
  }
}

function drawSolarSphereNova(bg: Graphics, g: Graphics, fx: LegendaryBurstFx, t: number): void {
  // True 5m (250px radius) spherical blazing solar detonation for RuanGuang Skill F!
  const expand = 1 - Math.pow(1 - Math.min(1, t / 0.38), 3);
  const fade = t < 0.32 ? 1 : Math.max(0, 1 - (t - 0.32) / 0.68);
  const sphereR = fx.radius * (0.18 + expand * 0.82);

  // Volumetric incandescent sphere layers
  bg.circle(fx.x, fx.y, sphereR * 1.04).fill({ color: 0xb91c1c, alpha: fade * 0.22 });
  bg.circle(fx.x, fx.y, sphereR * 0.88).fill({ color: 0xf97316, alpha: fade * 0.34 });
  bg.circle(fx.x, fx.y, sphereR * 0.62).fill({ color: 0xfbbf24, alpha: fade * 0.42 });
  g.circle(fx.x, fx.y, sphereR * 0.36).fill({ color: 0xfef9c3, alpha: fade * (0.85 - t * 0.3) });

  // Outer spherical shockwave rim + secondary thermal wave
  g.circle(fx.x, fx.y, sphereR).stroke({ width: 8 * fx.scale * fade, color: 0xfef08a, alpha: fade * 0.94 });
  g.circle(fx.x, fx.y, sphereR * 0.92).stroke({ width: 4.5 * fx.scale * fade, color: 0xea580c, alpha: fade * 0.88 });
  g.ellipse(fx.x, fx.y, sphereR * 1.06, sphereR * 0.32).stroke({ width: 5 * fx.scale * fade, color: 0xfde047, alpha: fade * 0.85 });
  g.ellipse(fx.x, fx.y, sphereR * 0.82, sphereR * 0.72).stroke({ width: 2.6 * fx.scale * fade, color: 0xfff7ed, alpha: fade * 0.55 });

  // 16 radiant solar flame spears bursting outward to the sphere perimeter
  for (let i = 0; i < 16; i++) {
    const a = fx.seed + (i / 16) * Math.PI * 2 + t * 0.45;
    const len = sphereR * (i % 2 === 0 ? 1.08 : 0.86);
    const nx = -Math.sin(a) * (10 + 10 * fade) * fx.scale;
    const ny = Math.cos(a) * (10 + 10 * fade) * fx.scale;
    const r0 = sphereR * 0.34;
    g.poly([
      fx.x + Math.cos(a) * r0 + nx * 0.35, fx.y + Math.sin(a) * r0 + ny * 0.35,
      fx.x + Math.cos(a) * len, fx.y + Math.sin(a) * len,
      fx.x + Math.cos(a) * r0 - nx * 0.35, fx.y + Math.sin(a) * r0 - ny * 0.35,
    ]).fill({ color: i % 2 === 0 ? 0xfef08a : 0xf97316, alpha: fade * 0.76 });
  }
}

export function renderLegendarySignatureVfx(
  bg: Graphics,
  g: Graphics,
  arrows: readonly LegendaryArrowFx[],
  bursts: readonly LegendaryBurstFx[]
): void {
  for (const fx of bursts) {
    const t = Math.min(1, fx.life / fx.maxLife);
    switch (fx.kind) {
      case 'solar_corona':
        drawSolarCorona(bg, g, fx, t);
        break;
      case 'solar_overhead_slam':
        drawSolarOverheadSlam(bg, g, fx, t);
        break;
      case 'solar_sphere_nova':
        drawSolarSphereNova(bg, g, fx, t);
        break;
      case 'rising_sun_domain':
        drawRisingSunDomain(bg, g, fx, t);
        break;
      case 'eclipse_convergence':
        drawEclipseConvergence(bg, g, fx, t);
        break;
      case 'dimensional_rift':
        drawDimensionalRift(bg, g, fx, t);
        break;
      case 'astral_singularity':
        drawAstralSingularity(bg, g, fx, t);
        break;
      case 'supernova_implosion':
        drawSupernovaImplosion(bg, g, fx, t);
        break;
    }
  }
  for (const arrow of arrows) {
    drawFlyingArrow(g, arrow);
  }
}
