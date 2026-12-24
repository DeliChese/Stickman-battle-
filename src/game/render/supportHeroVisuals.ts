import { Graphics } from 'pixi.js';
import type { CharacterId, FighterPalette, FighterState, SkeletonJoints, Vec2 } from '../types';

export interface SupportHeroVisualOptions {
  weaponHero?: CharacterId;
  fighterState?: FighterState;
  attackProgress?: number;
  msCapetankTankActive?: boolean;
  msCapetankShieldCharge?: number;
  msCapetankTurretAngle?: number;
  msCapetankAimAngle?: number;
  msCapetankHatchOpen?: number;
  msCapetankRecoil?: number;
  msCapetankTreadPhase?: number;
  msCapetankIntegrity?: 'normal' | 'damaged' | 'critical';
  msCapetankArmorRatio?: number;
  msCapetankOverload?: boolean;
  msCapetankHullPitch?: number;
  pileraPylonActive?: boolean;
  lortenchaFieldActive?: boolean;
}

// Local coordinate transformer authored facing right, then projected onto a moving bone/pivot.
function localFrame(origin: Vec2, facing: number, scale: number, angle: number) {
  const c = Math.cos(angle) * scale;
  const sn = Math.sin(angle) * scale;
  return (points: number[]) => {
    const out = new Array<number>(points.length);
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i];
      const y = points[i + 1];
      out[i] = origin.x + facing * (x * c - y * sn);
      out[i + 1] = origin.y + x * sn + y * c;
    }
    return out;
  };
}

// World-angle transformer for full 360-degree independent aim/turret rotation.
function worldFrame(origin: Vec2, scale: number, angle: number) {
  const c = Math.cos(angle) * scale;
  const sn = Math.sin(angle) * scale;
  const flipY = Math.cos(angle) < 0 ? -1 : 1;
  return (points: number[]) => {
    const out = new Array<number>(points.length);
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i];
      const y = points[i + 1] * flipY;
      out[i] = origin.x + (x * c - y * sn);
      out[i + 1] = origin.y + (x * sn + y * c);
    }
    return out;
  };
}

export function renderSupportHeroVisuals(
  gl: Graphics,
  bd: Graphics,
  j: SkeletonJoints,
  facing: 1 | -1,
  _palette: FighterPalette,
  s: number,
  alpha: number,
  clock: number,
  opts: SupportHeroVisualOptions
): void {
  if (opts.weaponHero === 'pilera') {
    drawPileraVisuals(gl, bd, j, facing, s, alpha, clock, opts);
  } else if (opts.weaponHero === 'mscapetank') {
    drawMsCapetankVisuals(gl, bd, j, facing, s, alpha, clock, opts);
  } else if (opts.weaponHero === 'lortencha') {
    drawLortenchaVisuals(gl, bd, j, facing, s, alpha, clock, opts);
  }
}

function drawPileraVisuals(
  gl: Graphics,
  bd: Graphics,
  j: SkeletonJoints,
  facing: 1 | -1,
  s: number,
  alpha: number,
  clock: number,
  opts: SupportHeroVisualOptions
): void {
  const pulse = 0.82 + 0.18 * Math.sin(clock * 4.2);
  const hx = j.head.x;
  const hy = j.head.y;
  const torsoAngle = Math.atan2((j.hip.x - j.neck.x) * -facing, j.hip.y - j.neck.y);
  const torso = localFrame(j.neck, facing, s, torsoAngle);

  // Layered emerald-ivory priestess mantle (back drape + gilded outer trim + ivory stole)
  const mantleWave = Math.sin(clock * 3.6) * 5.2;
  const innerWave = Math.sin(clock * 4.3 + 0.9) * 3.4;
  const backMantle = torso([
    -5, 2,
    -24, 18 + mantleWave * 0.3,
    -33 + mantleWave, 42,
    -15 + mantleWave * 0.5, 48,
    5, 34,
    6, 4,
  ]);
  bd.poly(backMantle).fill({ color: 0x052e23, alpha: 0.92 * alpha });
  bd.poly(backMantle).stroke({ width: 1.8 * s, color: 0x10b981, alpha: 0.9 * alpha, join: 'round' });

  const outerMantle = torso([
    -4, 3,
    -18 + innerWave * 0.4, 24,
    -22 + innerWave, 40,
    -4, 36,
    6, 20,
    5, 4,
  ]);
  bd.poly(outerMantle).fill({ color: 0x065f46, alpha: 0.92 * alpha });
  bd.poly(outerMantle).stroke({ width: 1.5 * s, color: 0xfde047, alpha: 0.78 * alpha, join: 'round' });

  // Ivory ceremonial chest stole + emerald brooch
  const stole = torso([-5, 3, 6, 3, 5, 24, 0, 31, -6, 22]);
  bd.poly(stole).fill({ color: 0xfef3c7, alpha: 0.94 * alpha });
  bd.poly(stole).stroke({ width: 1.2 * s, color: 0x10b981, alpha: 0.9 * alpha, join: 'round' });
  const brooch = torso([0, 11]);
  gl.circle(brooch[0], brooch[1], 4.2 * s).fill({ color: 0x34d399, alpha: 0.5 * pulse * alpha });
  bd.poly(torso([0, 7, 3.2, 11, 0, 15, -3.2, 11])).fill({ color: 0x6ee7b7, alpha: 0.98 * alpha });

  // Dual-ring crystalline halo crown behind head
  gl.ellipse(hx - facing * 2 * s, hy - 14 * s, 16 * s, 5 * s).stroke({
    width: 2.0 * s,
    color: 0xfde047,
    alpha: 0.78 * pulse * alpha,
  });
  gl.ellipse(hx - facing * 2 * s, hy - 14 * s, 11.5 * s, 3.2 * s).stroke({
    width: 1.3 * s,
    color: 0x6ee7b7,
    alpha: 0.9 * alpha,
  });
  // Floating side halo shards
  for (const dir of [-1, 1]) {
    const sx = hx + dir * 13 * s;
    const sy = hy - 14 * s + Math.sin(clock * 4.5 + dir) * 1.5 * s;
    bd.poly([sx, sy - 4.5 * s, sx + 2.4 * s, sy, sx, sy + 4.5 * s, sx - 2.4 * s, sy])
      .fill({ color: 0xa7f3d0, alpha: 0.95 * alpha })
      .stroke({ width: 1.0 * s, color: 0xfde047, alpha: 0.9 * alpha });
  }
  bd.poly([
    hx, hy - 25 * s,
    hx + 4.5 * s, hy - 16 * s,
    hx, hy - 10 * s,
    hx - 4.5 * s, hy - 16 * s,
  ])
    .fill({ color: 0x6ee7b7, alpha: 0.98 * alpha })
    .stroke({ width: 1.2 * s, color: 0xfef3c7, alpha: 0.95 * alpha });

  // 3-prong ornate Crystal Pylon Staff held in right hand
  const hand = j.handR;
  const elbow = j.elbowR;
  const ang = Math.atan2(hand.y - elbow.y, hand.x - elbow.x) - facing * 0.45;
  const staff = worldFrame(hand, s, ang);
  bd.poly(staff([-30, -1.8, 36, -1.8, 36, 1.8, -30, 1.8]))
    .fill({ color: 0xfef3c7, alpha: 0.96 * alpha })
    .stroke({ width: 1.2 * s, color: 0x065f46, alpha: 0.9 * alpha });
  // Gold grip collars
  bd.poly(staff([6, -3.2, 11, -3.2, 11, 3.2, 6, 3.2])).fill({ color: 0xf59e0b, alpha: 0.96 * alpha });
  bd.poly(staff([28, -3.5, 34, -3.5, 34, 3.5, 28, 3.5])).fill({ color: 0xfde047, alpha: 0.96 * alpha });
  // Lower pommel gem
  bd.poly(staff([-34, 0, -30, -4, -26, 0, -30, 4])).fill({ color: 0x34d399, alpha: 0.95 * alpha });
  // 3 ornate cradle prongs
  bd.poly(staff([33, -2, 43, -10, 49, -6, 41, -1])).fill({ color: 0xfde047, alpha: 0.96 * alpha });
  bd.poly(staff([33, 2, 43, 10, 49, 6, 41, 1])).fill({ color: 0xfde047, alpha: 0.96 * alpha });
  bd.poly(staff([34, -1.5, 42, -1.5, 42, 1.5, 34, 1.5])).fill({ color: 0x10b981, alpha: 0.95 * alpha });

  // Floating emerald apex diamond oscillating inside the prongs
  const bob = Math.sin(clock * 6.2) * 2.1;
  const orbCenter = staff([49 + bob * 0.4, bob * 0.35]);
  gl.circle(orbCenter[0], orbCenter[1], (12 + (opts.pileraPylonActive ? 5 : 0)) * s).fill({
    color: 0x34d399,
    alpha: 0.3 * pulse * alpha,
  });
  const diamond = staff([49, -8.5 + bob * 0.4, 55.5, bob * 0.4, 49, 8.5 + bob * 0.4, 42.5, bob * 0.4]);
  bd.poly(diamond)
    .fill({ color: 0xa7f3d0, alpha: 0.98 * alpha })
    .stroke({ width: 1.5 * s, color: 0xfde047, alpha: 0.95 * alpha });
  bd.poly(staff([49, -5 + bob * 0.4, 52, bob * 0.4, 49, 5 + bob * 0.4, 46, bob * 0.4])).fill({
    color: 0xffffff,
    alpha: 0.85 * alpha,
  });
}

function drawMsCapetankVisuals(
  gl: Graphics,
  bd: Graphics,
  j: SkeletonJoints,
  facing: 1 | -1,
  s: number,
  alpha: number,
  clock: number,
  opts: SupportHeroVisualOptions
): void {
  const pulse = 0.8 + 0.2 * Math.sin(clock * 5.2);
  const inTank = Boolean(
    opts.msCapetankTankActive ||
      opts.fighterState === 'mscapetankCannon' ||
      opts.fighterState === 'mscapetankTransformQ'
  );

  if (inTank) {
    drawMsCapetankSiegeTank(gl, bd, j, facing, s, alpha, clock, opts, pulse);
    return;
  }

  // ===== NORMAL MODE: Futuristic Armored Military Commander + 6-Plate Hex Cape + Tactical Pistol =====
  const torsoAngle = Math.atan2((j.hip.x - j.neck.x) * -facing, j.hip.y - j.neck.y);
  const torso = localFrame(j.neck, facing, s, torsoAngle);

  // 1. 6-Plate Articulated Hexagonal Energy Cape (2 staggered columns x 3 plates)
  const wave = Math.sin(clock * 4.2) * 3.8;
  for (let row = 0; row < 3; row++) {
    const sway = wave * (0.32 + row * 0.34);
    for (let col = 0; col < 2; col++) {
      const ox = -11 - row * 9.5 + col * 6.5 + sway * 0.65;
      const oy = 6 + row * 12.5 + col * 2.5 + Math.abs(sway) * 0.15;
      const fillCol = col === 0 ? (row % 2 === 0 ? 0x0f172a : 0x1e293b) : 0x334155;
      const rimCol = row === 2 ? 0x38bdf8 : 0xf59e0b;
      const hex = torso([
        ox - 7.2, oy - 3.5,
        ox - 2.2, oy - 7.2,
        ox + 4.8, oy - 5.2,
        ox + 6.5, oy + 1.5,
        ox + 1.6, oy + 6.8,
        ox - 5.8, oy + 4.6,
      ]);
      bd.poly(hex).fill({ color: fillCol, alpha: 0.92 * alpha });
      bd.poly(hex).stroke({ width: 1.5 * s, color: rimCol, alpha: 0.88 * alpha, join: 'round' });
      // Inner hex energy filament
      const core = torso([ox - 2.2, oy - 1.5, ox + 2.2, oy + 1.2]);
      gl.moveTo(core[0], core[1]).lineTo(core[2], core[3]).stroke({
        width: 1.4 * s,
        color: row === 2 ? 0x7dd3fc : 0xfef08a,
        alpha: 0.62 * pulse * alpha,
        cap: 'round',
      });
    }
  }

  // 2. Military Armor Chest Rig, Collar, Bandolier & Belt Pouches
  bd.poly(torso([-8.5, 2, 9.5, 2, 8.2, 26, -7.2, 26]))
    .fill({ color: 0x1e293b, alpha: 0.97 * alpha })
    .stroke({ width: 1.7 * s, color: 0x64748b, alpha: 0.95 * alpha, join: 'round' });
  // Highlighted chest plate + amber tactical chevrons
  bd.poly(torso([-2.5, 5, 8.5, 4, 6.8, 16, -2.5, 17]))
    .fill({ color: 0x334155, alpha: 0.96 * alpha })
    .stroke({ width: 1.3 * s, color: 0xf59e0b, alpha: 0.9 * alpha });
  // Diagonal ammo bandolier across chest
  bd.poly(torso([-7, 5, -4, 3, 7, 22, 4, 24])).fill({ color: 0x0f172a, alpha: 0.95 * alpha });
  for (let b = 0; b < 3; b++) {
    const seg = torso([-4 + b * 3.1, 7 + b * 4.8, -1.2 + b * 3.1, 5.5 + b * 4.8]);
    bd.moveTo(seg[0], seg[1]).lineTo(seg[2], seg[3]).stroke({
      width: 2.2 * s,
      color: 0xfacc15,
      alpha: 0.95 * alpha,
      cap: 'butt',
    });
  }
  // Armored collar + waist utility belt
  bd.poly(torso([-9, 0, 9.5, -1, 6, 6, -6, 6])).fill({ color: 0x0f172a, alpha: 0.98 * alpha });
  bd.poly(torso([-8.5, 24, 8.5, 24, 8.5, 29, -8.5, 29]))
    .fill({ color: 0x0f172a, alpha: 0.98 * alpha })
    .stroke({ width: 1.3 * s, color: 0xf59e0b, alpha: 0.9 * alpha });
  bd.poly(torso([2, 24, 6.5, 24, 6.5, 29, 2, 29])).fill({ color: 0xf59e0b, alpha: 0.95 * alpha });

  // 3. Layered Military Pauldrons (Shoulder Armor)
  for (const sh of [j.shoulderL, j.shoulderR]) {
    const sf = localFrame(sh, facing, s, torsoAngle);
    bd.poly(sf([-7.5, -4, 6.5, -5.5, 9, 1.5, 4.5, 5.5, -6, 4.5]))
      .fill({ color: 0x334155, alpha: 0.98 * alpha })
      .stroke({ width: 1.5 * s, color: 0xf59e0b, alpha: 0.92 * alpha, join: 'round' });
    bd.poly(sf([-3, -2, 5, -2.5])).stroke({ width: 1.4 * s, color: 0x7dd3fc, alpha: 0.85 * alpha });
  }

  // 4. Commander Tactical Helmet & Amber/Cyan Visor
  const head = localFrame(j.head, facing, s, torsoAngle * 0.4);
  bd.poly(head([-10, 1, -11, -7, -6, -12, 6, -11, 11, -5, 10, 3, -6, 5]))
    .fill({ color: 0x1e293b, alpha: 0.99 * alpha })
    .stroke({ width: 1.7 * s, color: 0x94a3b8, alpha: 0.96 * alpha, join: 'round' });
  // Helmet crest ridge + ear comms
  bd.poly(head([-5, -12, 5, -11, 4, -8, -4, -9])).fill({ color: 0x475569, alpha: 0.96 * alpha });
  const ant = head([-9, -4, -12, -16]);
  bd.moveTo(ant[0], ant[1]).lineTo(ant[2], ant[3]).stroke({
    width: 1.5 * s,
    color: 0x94a3b8,
    alpha: 0.9 * alpha,
    cap: 'round',
  });
  gl.circle(ant[2], ant[3], 1.9 * s).fill({ color: 0x38bdf8, alpha: 0.95 * pulse * alpha });
  // Glowing visor slit
  gl.poly(head([-1, -4, 10.5, -4.5, 9.5, 0.2, -1, 0.5])).fill({ color: 0xfef08a, alpha: 0.95 * alpha });
  bd.poly(head([2, -3.4, 8.8, -3.8])).stroke({ width: 1.2 * s, color: 0xffffff, alpha: 0.85 * alpha });

  // 5. Armored Shin Guards / Combat Boots
  for (const [knee, foot] of [
    [j.kneeL, j.footL],
    [j.kneeR, j.footR],
  ]) {
    const bootA = Math.atan2((knee.x - foot.x) * facing, foot.y - knee.y);
    const bf = localFrame(foot, facing, s, bootA);
    bd.poly(bf([-5.2, -15, 5.2, -14, 4.8, -3.5, 10.5, 0, 10.5, 3, -5.2, 3]))
      .fill({ color: 0x0f172a, alpha: 0.97 * alpha })
      .stroke({ width: 1.3 * s, color: 0x64748b, alpha: 0.92 * alpha });
    bd.poly(bf([-3, -12, 4.5, -11.5, 4.5, -8, -3, -8.5])).fill({ color: 0xf59e0b, alpha: 0.9 * alpha });
  }

  // 6. Short-Range Tactical Sidearm Pistol aiming toward mouse cursor
  const aimA =
    opts.msCapetankAimAngle !== undefined
      ? opts.msCapetankAimAngle
      : facing === 1
        ? 0
        : Math.PI;
  const hand = j.handR;
  const pf = worldFrame(hand, s, aimA);
  // Subtle laser sightline (short, clear, kept under enemy telegraphs)
  const lStart = pf([28, -2]);
  const lEnd = pf([135, -2]);
  gl.moveTo(lStart[0], lStart[1]).lineTo(lEnd[0], lEnd[1]).stroke({
    width: 1.2 * s,
    color: 0xf59e0b,
    alpha: 0.28 * pulse * alpha,
    cap: 'round',
  });
  // Pistol grip
  bd.poly(pf([-3, 1, 3.5, 0, 1, 10, -5, 10]))
    .fill({ color: 0x0f172a, alpha: 0.98 * alpha })
    .stroke({ width: 1.0 * s, color: 0x64748b, alpha: 0.92 * alpha });
  // Receiver & suppressor barrel
  bd.poly(pf([-3, -5.5, 22, -5.5, 24, -4, 24, 1, 4, 1, -3, 1]))
    .fill({ color: 0x1e293b, alpha: 0.99 * alpha })
    .stroke({ width: 1.5 * s, color: 0x94a3b8, alpha: 0.96 * alpha, join: 'round' });
  bd.poly(pf([22, -4.5, 30, -4.5, 30, 0.2, 22, 0.2])).fill({ color: 0x475569, alpha: 0.98 * alpha });
  // Amber tactical slide rail & underbarrel light
  gl.moveTo(pf([3, -4])[0], pf([3, -4])[1])
    .lineTo(pf([20, -4])[0], pf([20, -4])[1])
    .stroke({ width: 1.8 * s, color: 0xf59e0b, alpha: 0.92 * alpha });
  gl.circle(pf([19, 2.2])[0], pf([19, 2.2])[1], 1.8 * s).fill({ color: 0x38bdf8, alpha: 0.95 * alpha });
  // Muzzle flash on pistol shot
  if (opts.fighterState?.startsWith('mscapetankHit') && (opts.attackProgress ?? 1) < 0.36) {
    const mz = pf([34, -2.2]);
    gl.circle(mz[0], mz[1], 12 * s).fill({ color: 0xfef08a, alpha: 0.72 * alpha });
    gl.poly(pf([29, -2.2, 46, -6, 40, -2.2, 48, 2, 29, -0.5])).fill({
      color: 0xffffff,
      alpha: 0.88 * alpha,
    });
  }

  // 7. Orbiting Shield Charge pip indicators (up to 3)
  const charges = Math.max(0, Math.min(3, opts.msCapetankShieldCharge ?? 0));
  for (let c = 0; c < charges; c++) {
    const a = clock * 2.8 + (c * Math.PI * 2) / 3;
    const ox = j.hip.x + Math.cos(a) * 24 * s;
    const oy = j.hip.y - 12 * s + Math.sin(a) * 7 * s;
    bd.poly([ox, oy - 4.2 * s, ox + 3.6 * s, oy, ox, oy + 4.2 * s, ox - 3.6 * s, oy])
      .fill({ color: 0xfef08a, alpha: 0.92 * alpha })
      .stroke({ width: 1.1 * s, color: 0xf59e0b, alpha: 0.95 * alpha });
  }
}

function drawMsCapetankSiegeTank(
  gl: Graphics,
  bd: Graphics,
  j: SkeletonJoints,
  facing: 1 | -1,
  s: number,
  alpha: number,
  clock: number,
  opts: SupportHeroVisualOptions,
  pulse: number
): void {
  const cx = j.hip.x;
  const baseY = Math.max(j.footL.y, j.footR.y) + 2 * s;
  const integrity = opts.msCapetankIntegrity ?? 'normal';
  const overload = Boolean(opts.msCapetankOverload);
  const armorRatio = Math.max(0, Math.min(1, opts.msCapetankArmorRatio ?? 1));
  const treadPhase = opts.msCapetankTreadPhase ?? clock * 6;
  const hatch = Math.max(0, Math.min(1, opts.msCapetankHatchOpen ?? 1));
  const recoilPx = (opts.msCapetankRecoil ?? 0) * 16 * s;

  // Color signals integrity state clearly: Blue/Amber (Normal) -> Amber/Orange (Damaged) -> Flashing Red (Critical)
  const flashCrit = overload && Math.sin(clock * 22) > 0;
  const accentCol =
    integrity === 'critical'
      ? flashCrit
        ? 0xffffff
        : 0xef4444
      : integrity === 'damaged'
        ? 0xf97316
        : 0xf59e0b;
  const coreGlowCol =
    integrity === 'critical'
      ? 0xef4444
      : integrity === 'damaged'
        ? 0xfb923c
        : 0x38bdf8;

  // Ground contact shadow & subtle fortress aura ellipse
  gl.ellipse(cx, baseY + 2 * s, 108 * s, 13 * s).fill({ color: 0x020617, alpha: 0.44 * alpha });
  gl.ellipse(cx, baseY, 114 * s, 14 * s).stroke({
    width: (overload ? 3.4 : 2.2) * s,
    color: integrity === 'critical' ? 0xef4444 : accentCol,
    alpha: (overload ? 0.8 : 0.36 * pulse) * alpha,
  });

  // ===== 1. LOW-PROFILE LONG ARMORED TREADS (~198px wide x 24px tall) =====
  const treadW = 198 * s;
  const treadH = 24 * s;
  const treadY = baseY - treadH;
  bd.roundRect(cx - treadW * 0.5, treadY, treadW, treadH, 12 * s)
    .fill({ color: 0x0f172a, alpha: 0.99 * alpha })
    .stroke({ width: 2.8 * s, color: 0x64748b, alpha: 0.96 * alpha });
  // Track cleats animating smoothly with horizontal distance
  const cleatCount = 15;
  for (let i = 0; i < cleatCount; i++) {
    const frac = ((i / cleatCount) + (treadPhase * 0.08)) % 1;
    const norm = frac < 0 ? frac + 1 : frac;
    const tx = cx - treadW * 0.45 + norm * (treadW * 0.9);
    bd.moveTo(tx, treadY + 2 * s).lineTo(tx, treadY + 4.5 * s).stroke({
      width: 2.8 * s,
      color: 0x475569,
      alpha: 0.9 * alpha,
    });
    bd.moveTo(tx, baseY - 4.5 * s).lineTo(tx, baseY - 2 * s).stroke({
      width: 2.8 * s,
      color: 0x475569,
      alpha: 0.9 * alpha,
    });
  }
  // 6 heavy road wheels + drive sprockets rotating via treadPhase
  for (let w = -76; w <= 76; w += 30.4) {
    const wx = cx + w * s;
    const wy = baseY - 12 * s;
    const wr = (Math.abs(w) > 65 ? 8.8 : 7.4) * s;
    bd.circle(wx, wy, wr)
      .fill({ color: 0x1e293b, alpha: alpha })
      .stroke({ width: 1.9 * s, color: 0x94a3b8, alpha: 0.95 * alpha });
    const spokeA = treadPhase * 1.4;
    bd.moveTo(wx - Math.cos(spokeA) * wr * 0.72, wy - Math.sin(spokeA) * wr * 0.72)
      .lineTo(wx + Math.cos(spokeA) * wr * 0.72, wy + Math.sin(spokeA) * wr * 0.72)
      .stroke({ width: 1.8 * s, color: accentCol, alpha: 0.9 * alpha });
    bd.circle(wx, wy, 2.6 * s).fill({ color: accentCol, alpha: 0.96 * alpha });
  }

  // ===== 2. LONGER, FLATTER SLOPED REACTIVE ARMOR HULL (with suspension pitch!) =====
  const hullPitch = opts.msCapetankHullPitch ?? 0;
  const hullBase = treadY + 6 * s;
  const hullTop = hullBase - 32 * s;
  const hull = localFrame({ x: cx, y: hullBase }, facing, s, hullPitch * facing);
  // Dark armored under-skirt
  bd.poly(hull([-94, 4, -92, -13, 94, -13, 96, 4]))
    .fill({ color: 0x1e293b, alpha: 0.98 * alpha })
    .stroke({ width: 2.2 * s, color: 0x475569, alpha: 0.95 * alpha, join: 'round' });
  // Sleek low-profile sloped upper glacis hull
  bd.poly(hull([-90, -12, -78, -32, 56, -32, 98, -14, 92, -8, -90, -8]))
    .fill({ color: 0x334155, alpha: 0.99 * alpha })
    .stroke({ width: 2.4 * s, color: accentCol, alpha: 0.94 * alpha, join: 'round' });
  // Reactive armor bevel plates along elongated side skirt
  for (let p = -72; p <= 60; p += 26) {
    bd.poly(hull([p, -10, p + 21, -10, p + 18, -2, p - 3, -2]))
      .fill({ color: 0x0f172a, alpha: 0.96 * alpha })
      .stroke({ width: 1.4 * s, color: 0x94a3b8, alpha: 0.85 * alpha });
  }
  // Highlight bevel ridge on upper glacis
  bd.poly(hull([-74, -30, 54, -30, 88, -16])).stroke({
    width: 1.9 * s,
    color: 0xe2e8f0,
    alpha: 0.65 * alpha,
  });
  // Glowing reactor cooling vents on rear flank (reflects integrity color)
  for (let v = 0; v < 4; v++) {
    const vx = -72 + v * 12;
    gl.poly(hull([vx, -27, vx + 8, -27, vx + 6, -18, vx - 2, -18])).fill({
      color: coreGlowCol,
      alpha: (0.45 + 0.35 * pulse) * alpha,
    });
    bd.poly(hull([vx, -27, vx + 8, -27, vx + 6, -18, vx - 2, -18])).stroke({
      width: 1.2 * s,
      color: 0x0f172a,
      alpha: 0.9 * alpha,
    });
  }
  // Front tactical LED headlight
  const hlPt = hull([92, -18]);
  gl.circle(hlPt[0], hlPt[1], 7.5 * s).fill({ color: 0xfef08a, alpha: 0.42 * alpha });
  bd.circle(hlPt[0], hlPt[1], 3.0 * s).fill({ color: 0xffffff, alpha: 0.96 * alpha });
  // Compact diegetic hull armor strip etched on chassis side
  const barPts = hull([-20, -22, 42, -22]);
  bd.moveTo(barPts[0], barPts[1]).lineTo(barPts[2], barPts[3]).stroke({
    width: 4.2 * s,
    color: 0x020617,
    alpha: 0.88 * alpha,
    cap: 'round',
  });
  if (armorRatio > 0.01) {
    const fillEnd = hull([-20, -22, -20 + 62 * armorRatio, -22]);
    gl.moveTo(fillEnd[0], fillEnd[1]).lineTo(fillEnd[2], fillEnd[3]).stroke({
      width: 2.8 * s,
      color: integrity === 'critical' ? 0xef4444 : integrity === 'damaged' ? 0xf97316 : 0x38bdf8,
      alpha: 0.95 * alpha,
      cap: 'round',
    });
  }

  // ===== 3. INDEPENDENT 360° LOW-PROFILE TURRET & LONG 128px DIRECT-FIRE RAIL BARREL =====
  const turretPivot = { x: cx, y: hullTop - 12 * s }; // matches MSCAPETANK_CONFIG.turretPivotOffsetY = 62!
  const tAngle =
    opts.msCapetankTurretAngle !== undefined
      ? opts.msCapetankTurretAngle
      : facing === 1
        ? -0.06
        : Math.PI + 0.06;
  const turretFacing = Math.cos(tAngle) >= 0 ? 1 : -1;
  const tf = localFrame({ x: cx, y: hullTop }, turretFacing, s, hullPitch * turretFacing * 0.7);
  const bf = worldFrame(turretPivot, s, tAngle);

  // Extended 128px heavy rifled cannon barrel drawn along true 360° tAngle (with recoil kickback)
  const rOff = recoilPx / s;
  bd.poly(bf([12 - rOff, -7.8, 122 - rOff, -5.0, 122 - rOff, 5.0, 12 - rOff, 7.8]))
    .fill({ color: 0x334155, alpha: 0.99 * alpha })
    .stroke({ width: 2.1 * s, color: 0x0f172a, alpha: 0.98 * alpha, join: 'round' });
  // Upper steel specular highlight along barrel
  bd.poly(bf([14 - rOff, -4.6, 118 - rOff, -3.2])).stroke({
    width: 2.0 * s,
    color: 0xcbd5e1,
    alpha: 0.8 * alpha,
  });
  // Coil-gun energy rails glowing along barrel
  gl.poly(bf([24 - rOff, 0, 116 - rOff, 0])).stroke({
    width: 2.5 * s,
    color: accentCol,
    alpha: 0.9 * pulse * alpha,
  });
  // Bore evacuator sleeve mid-barrel
  bd.poly(bf([54 - rOff, -9.8, 76 - rOff, -9.8, 76 - rOff, 9.8, 54 - rOff, 9.8]))
    .fill({ color: 0x1e293b, alpha: 0.99 * alpha })
    .stroke({ width: 1.7 * s, color: accentCol, alpha: 0.92 * alpha });
  // Heavy perforated muzzle brake ending right at 128px (= exact shell spawn coordinate!)
  bd.poly(bf([118 - rOff, -9.2, 129 - rOff, -9.2, 129 - rOff, 9.2, 118 - rOff, 9.2]))
    .fill({ color: 0x0f172a, alpha: 0.99 * alpha })
    .stroke({ width: 1.9 * s, color: accentCol, alpha: 0.96 * alpha });
  // Crisp directional muzzle blast bloom right at 128px tip
  if (opts.fighterState === 'mscapetankCannon' && (opts.attackProgress ?? 1) < 0.34) {
    const mz = bf([134 - rOff, 0]);
    gl.circle(mz[0], mz[1], 24 * s).fill({ color: 0xfef08a, alpha: 0.72 * alpha });
    gl.poly(bf([128 - rOff, -3.5, 168 - rOff, -13, 152 - rOff, 0, 168 - rOff, 13, 128 - rOff, 3.5])).fill({
      color: 0xffffff,
      alpha: 0.88 * alpha,
    });
  }

  // ===== 4. LOW-PROFILE OPEN TURRET HATCH + SEATED COMMANDER PILOT (tracks turretFacing!) =====
  bd.poly(tf([-48, -1, -42, -24, 34, -24, 48, -10, 44, -1]))
    .fill({ color: 0x1e293b, alpha: 0.99 * alpha })
    .stroke({ width: 2.3 * s, color: 0x94a3b8, alpha: 0.95 * alpha, join: 'round' });
  bd.poly(tf([18, -22, 36, -20, 44, -10, 20, -10]))
    .fill({ color: 0x334155, alpha: 0.99 * alpha })
    .stroke({ width: 1.6 * s, color: accentCol, alpha: 0.94 * alpha });
  gl.poly(tf([28, -18, 39, -17, 40, -12, 29, -12])).fill({ color: coreGlowCol, alpha: 0.96 * alpha });
  const tAnt = tf([-38, -24, -46, -54]);
  bd.moveTo(tAnt[0], tAnt[1]).lineTo(tAnt[2], tAnt[3]).stroke({
    width: 1.6 * s,
    color: 0x94a3b8,
    alpha: 0.92 * alpha,
  });
  gl.circle(tAnt[2], tAnt[3], 2.5 * s).fill({
    color: overload ? 0xef4444 : 0x38bdf8,
    alpha: 0.96 * pulse * alpha,
  });

  // Dark recessed crew cockpit opening on turret roof
  bd.poly(tf([-18, -28, 12, -28, 10, -22, -16, -22])).fill({ color: 0x020617, alpha: 0.98 * alpha });

  // Seated Commander Pilot visible inside open hatch!
  if (hatch > 0.08) {
    const rise = hatch * 16;
    const pHeadX = cx - turretFacing * 2 * s;
    const pHeadY = hullTop - (28 + rise) * s;
    // Pilot shoulders + tactical collar + hex-cape nub
    bd.poly(tf([-12, -26, -11, -26 - rise * 0.72, 8, -26 - rise * 0.72, 9, -26]))
      .fill({ color: 0x334155, alpha: 0.98 * alpha })
      .stroke({ width: 1.5 * s, color: 0xf59e0b, alpha: 0.92 * alpha });
    // Tiny fluttering hex cape collar sticking out behind pilot shoulders
    const cpWave = Math.sin(clock * 6) * 2.5;
    bd.poly(tf([-10, -27 - rise * 0.6, -22, -30 - rise * 0.6 + cpWave, -19, -24 - rise * 0.5 + cpWave, -8, -24]))
      .fill({ color: 0x1e293b, alpha: 0.95 * alpha })
      .stroke({ width: 1.2 * s, color: 0x38bdf8, alpha: 0.88 * alpha });
    // Pilot helmet + glowing visor tracking turret aim direction
    bd.circle(pHeadX, pHeadY, 9.2 * s)
      .fill({ color: 0x1e293b, alpha: 0.99 * alpha })
      .stroke({ width: 1.7 * s, color: 0xe2e8f0, alpha: 0.96 * alpha });
    gl.roundRect(
      pHeadX + (turretFacing === 1 ? 0 : -8.5 * s),
      pHeadY - 3.2 * s,
      8.8 * s,
      4.4 * s,
      1.8 * s
    ).fill({ color: 0xfef08a, alpha: 0.98 * alpha });
  }

  // Open armored hatch lid hinged backward from the cockpit rim
  const lidAngle = -hatch * 2.15;
  const lid = localFrame(
    { x: cx - turretFacing * 18 * s, y: hullTop - 28 * s },
    turretFacing,
    s,
    lidAngle
  );
  bd.poly(lid([0, -2, 28, -2, 26, 3.5, 0, 3.5]))
    .fill({ color: 0x334155, alpha: 0.99 * alpha })
    .stroke({ width: 1.8 * s, color: accentCol, alpha: 0.94 * alpha });
}

function drawLortenchaVisuals(
  gl: Graphics,
  bd: Graphics,
  j: SkeletonJoints,
  facing: 1 | -1,
  s: number,
  alpha: number,
  clock: number,
  opts: SupportHeroVisualOptions
): void {
  const pulse = 0.82 + 0.18 * Math.sin(clock * 4.6);
  const torsoAngle = Math.atan2((j.hip.x - j.neck.x) * -facing, j.hip.y - j.neck.y);
  const torso = localFrame(j.neck, facing, s, torsoAngle);

  // Dual-layered tactician cloak with drifting indigo-cyan spirit ribbons
  const outerSway = Math.sin(clock * 4.0) * 6.5;
  const innerSway = Math.sin(clock * 4.8 + 1.1) * 4.2;
  const outerCloak = torso([
    -5, 2,
    -25 + outerSway * 0.4, 22,
    -35 + outerSway, 46,
    -14 + outerSway * 0.5, 42,
    4, 34,
    6, 4,
  ]);
  bd.poly(outerCloak).fill({ color: 0x1e1b4b, alpha: 0.92 * alpha });
  bd.poly(outerCloak).stroke({ width: 1.8 * s, color: 0xa78bfa, alpha: 0.9 * alpha, join: 'round' });

  const innerRobe = torso([
    -4, 4,
    -14 + innerSway * 0.4, 26,
    -10 + innerSway, 44,
    8, 36,
    6, 5,
  ]);
  bd.poly(innerRobe).fill({ color: 0x312e81, alpha: 0.92 * alpha });
  bd.poly(innerRobe).stroke({ width: 1.3 * s, color: 0x67e8f9, alpha: 0.78 * alpha, join: 'round' });

  // Flowing twin spirit sash ribbons
  const rib = torso([-6, 18, -28 + outerSway * 1.2, 30, -38 + outerSway * 1.4, 22]);
  gl.moveTo(rib[0], rib[1])
    .quadraticCurveTo(rib[2], rib[3], rib[4], rib[5])
    .stroke({ width: 2.2 * s, color: 0x67e8f9, alpha: 0.72 * pulse * alpha, cap: 'round' });

  // Crescent tactician hood with cyan jewel crest
  const head = localFrame(j.head, facing, s, torsoAngle * 0.35);
  bd.poly(head([-12, -3, -8, -14, 2, -19, 12, -11, 13, -3, 2, -7, -6, -4]))
    .fill({ color: 0x4c1d95, alpha: 0.97 * alpha })
    .stroke({ width: 1.6 * s, color: 0xc4b5fd, alpha: 0.92 * alpha, join: 'round' });
  const gem = head([4, -10]);
  gl.circle(gem[0], gem[1], 4.8 * s).fill({ color: 0x67e8f9, alpha: 0.38 * pulse * alpha });
  bd.poly(head([4, -13.5, 6.8, -10, 4, -6.5, 1.2, -10])).fill({ color: 0xa5f3fc, alpha: 0.98 * alpha });

  // Curved Spirit-Censer Staff held in right hand
  const hand = j.handR;
  const elbow = j.elbowR;
  const ang = Math.atan2(hand.y - elbow.y, hand.x - elbow.x) - facing * 0.28;
  const staff = worldFrame(hand, s, ang);
  bd.poly(staff([-26, -1.7, 36, -1.7, 42, -5.5, 45, -2.5, 38, 1.8, -26, 1.8]))
    .fill({ color: 0xc4b5fd, alpha: 0.96 * alpha })
    .stroke({ width: 1.2 * s, color: 0x312e81, alpha: 0.92 * alpha });
  bd.poly(staff([6, -3, 10, -3, 10, 3, 6, 3])).fill({ color: 0x67e8f9, alpha: 0.95 * alpha });
  const crook = staff([43, -4]);

  // Articulated chain + swinging hexagonal spirit lantern with tassel & inner flame
  const swing = Math.sin(clock * 5.2) * 5.0 * s;
  const lanX = crook[0] + facing * 5 * s + swing;
  const lanY = crook[1] + 20 * s;
  // Chain links
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    const lx = crook[0] + (lanX - crook[0]) * t;
    const ly = crook[1] + (lanY - 9 * s - crook[1]) * t;
    bd.circle(lx, ly, 1.9 * s).stroke({ width: 1.2 * s, color: 0x67e8f9, alpha: 0.92 * alpha });
  }
  gl.circle(lanX, lanY, (15 + (opts.lortenchaFieldActive ? 6 : 0)) * s).fill({
    color: 0x8b5cf6,
    alpha: 0.34 * pulse * alpha,
  });
  bd.poly([
    lanX, lanY - 10 * s,
    lanX + 7.5 * s, lanY - 4 * s,
    lanX + 6.5 * s, lanY + 7 * s,
    lanX, lanY + 12 * s,
    lanX - 6.5 * s, lanY + 7 * s,
    lanX - 7.5 * s, lanY - 4 * s,
  ])
    .fill({ color: 0x1e1b4b, alpha: 0.95 * alpha })
    .stroke({ width: 1.8 * s, color: 0x67e8f9, alpha: 0.96 * alpha, join: 'round' });
  // Inner diamond soul flame
  gl.poly([
    lanX, lanY - 4.5 * s,
    lanX + 4.2 * s, lanY + 1 * s,
    lanX, lanY + 6.5 * s,
    lanX - 4.2 * s, lanY + 1 * s,
  ]).fill({ color: 0xa5f3fc, alpha: 0.95 * pulse * alpha });
  // Hanging silk tassel below lantern
  bd.moveTo(lanX, lanY + 12 * s)
    .lineTo(lanX + swing * 0.45, lanY + 23 * s)
    .stroke({ width: 2.2 * s, color: 0xa78bfa, alpha: 0.92 * alpha, cap: 'round' });
}
