import { Graphics } from 'pixi.js';
import type { CharacterId, FighterPalette, FighterState, SkeletonJoints } from '../types';

export interface SupportHeroVisualOptions {
  weaponHero?: CharacterId;
  fighterState?: FighterState;
  attackProgress?: number;
  msCapetankTankActive?: boolean;
  msCapetankShieldCharge?: number;
  pileraPylonActive?: boolean;
  lortenchaFieldActive?: boolean;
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
  const pulse = 0.8 + 0.2 * Math.sin(clock * 4.2);
  const hx = j.head.x;
  const hy = j.head.y;

  // Flowing emerald-ivory priestess mantle
  const mantleWave = Math.sin(clock * 3.8) * 5 * s;
  const mantlePts = [
    j.neck.x - facing * 4 * s,
    j.neck.y + 2 * s,
    j.neck.x - facing * 22 * s,
    j.hip.y + 10 * s + mantleWave * 0.4,
    j.hip.x - facing * 30 * s + mantleWave,
    j.hip.y + 28 * s,
    j.hip.x + facing * 6 * s,
    j.hip.y + 20 * s,
    j.neck.x + facing * 5 * s,
    j.neck.y + 4 * s,
  ];
  bd.poly(mantlePts).fill({ color: 0x064e3b, alpha: 0.88 * alpha });
  bd.poly(mantlePts).stroke({ width: 1.8 * s, color: 0x34d399, alpha: 0.9 * alpha });

  // Crystalline golden-emerald halo crown floating behind head
  gl.ellipse(hx - facing * 2 * s, hy - 14 * s, 14 * s, 4.5 * s).stroke({
    width: 2.2 * s,
    color: 0xfde047,
    alpha: 0.72 * pulse * alpha,
  });
  bd.poly([
    hx,
    hy - 22 * s,
    hx + 4 * s,
    hy - 15 * s,
    hx,
    hy - 11 * s,
    hx - 4 * s,
    hy - 15 * s,
  ]).fill({ color: 0x6ee7b7, alpha: 0.95 * alpha });

  // Ornate Crystal Pylon Staff held in right hand
  const hand = j.handR;
  const elbow = j.elbowR;
  const dx = hand.x - elbow.x;
  const dy = hand.y - elbow.y;
  const ang = Math.atan2(dy, dx) - facing * 0.48;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const tailX = hand.x - ca * 28 * s;
  const tailY = hand.y - sa * 28 * s;
  const topX = hand.x + ca * 44 * s;
  const topY = hand.y + sa * 44 * s;

  bd.moveTo(tailX, tailY).lineTo(topX, topY).stroke({
    width: 3.6 * s,
    color: 0xfef3c7,
    alpha: 0.95 * alpha,
    cap: 'round',
  });
  bd.moveTo(tailX, tailY).lineTo(topX, topY).stroke({
    width: 1.6 * s,
    color: 0x10b981,
    alpha: 0.9 * alpha,
    cap: 'round',
  });

  // Floating emerald apex crystal at tip of staff
  const orbX = topX + ca * 8 * s;
  const orbY = topY + sa * 8 * s + Math.sin(clock * 6) * 1.8 * s;
  gl.circle(orbX, orbY, (11 + (opts.pileraPylonActive ? 4 : 0)) * s).fill({
    color: 0x34d399,
    alpha: 0.28 * pulse * alpha,
  });
  bd.poly([
    orbX,
    orbY - 8 * s,
    orbX + 5.5 * s,
    orbY,
    orbX,
    orbY + 8 * s,
    orbX - 5.5 * s,
    orbY,
  ]).fill({ color: 0xa7f3d0, alpha: 0.96 * alpha });
  bd.poly([
    orbX,
    orbY - 8 * s,
    orbX + 5.5 * s,
    orbY,
    orbX,
    orbY + 8 * s,
    orbX - 5.5 * s,
    orbY,
  ]).stroke({ width: 1.4 * s, color: 0xfde047, alpha: 0.92 * alpha });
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
    // FULL SIEGE TANK TRANSFORMATION!
    const cx = j.hip.x;
    const baseY = Math.max(j.footL.y, j.footR.y);
    const hullY = baseY - 22 * s;
    const recoil =
      opts.fighterState === 'mscapetankCannon'
        ? Math.sin(Math.min(1, opts.attackProgress ?? 0) * Math.PI) * 10 * s
        : 0;

    // 1. Armored dual treads / hover-thruster undercarriage
    bd.roundRect(cx - 42 * s, baseY - 17 * s, 84 * s, 17 * s, 8 * s).fill({
      color: 0x1e293b,
      alpha: 0.96 * alpha,
    });
    bd.roundRect(cx - 42 * s, baseY - 17 * s, 84 * s, 17 * s, 8 * s).stroke({
      width: 2.4 * s,
      color: 0x94a3b8,
      alpha: 0.95 * alpha,
    });
    for (let w = -28; w <= 28; w += 14) {
      const spin = (clock * 8 * facing) % (Math.PI * 2);
      bd.circle(cx + w * s, baseY - 8.5 * s, 5.2 * s).fill({ color: 0x334155, alpha: alpha });
      bd.circle(cx + w * s, baseY - 8.5 * s, 2.2 * s).fill({
        color: 0xf59e0b,
        alpha: (0.7 + 0.25 * Math.sin(spin + w)) * alpha,
      });
    }

    // 2. Heavy angled hex-plated Tank Chassis Hull
    const hullPts = [
      cx - 38 * s,
      hullY + 8 * s,
      cx - 32 * s,
      hullY - 22 * s,
      cx + 26 * s,
      hullY - 22 * s,
      cx + 42 * s,
      hullY - 4 * s,
      cx + 38 * s,
      hullY + 8 * s,
    ];
    bd.poly(hullPts).fill({ color: 0x334155, alpha: 0.97 * alpha });
    bd.poly(hullPts).stroke({ width: 2.6 * s, color: 0xf59e0b, alpha: 0.92 * alpha });

    // Glowing amber energy reactor grille on flank
    gl.roundRect(cx - 18 * s, hullY - 12 * s, 26 * s, 10 * s, 3 * s).fill({
      color: 0xf59e0b,
      alpha: 0.45 * pulse * alpha,
    });
    bd.roundRect(cx - 16 * s, hullY - 10 * s, 22 * s, 6 * s, 2 * s).fill({
      color: 0xfef08a,
      alpha: 0.92 * alpha,
    });

    // 3. Upper Armored Turret + Amber Visor Command Dome
    const turretY = hullY - 34 * s;
    bd.roundRect(cx - 24 * s, turretY, 46 * s, 20 * s, 6 * s).fill({
      color: 0x1e293b,
      alpha: 0.97 * alpha,
    });
    bd.roundRect(cx - 24 * s, turretY, 46 * s, 20 * s, 6 * s).stroke({
      width: 2.2 * s,
      color: 0xe2e8f0,
      alpha: 0.92 * alpha,
    });
    // Visor slit
    gl.roundRect(cx + facing * 4 * s - 9 * s, turretY + 5 * s, 18 * s, 5 * s, 2 * s).fill({
      color: 0xfef08a,
      alpha: 0.95 * alpha,
    });

    // 4. Heavy Rifled Siege Artillery Barrel (with recoil + muzzle glow)
    const barrelStartX = cx + facing * (14 * s - recoil);
    const barrelEndX = cx + facing * (66 * s - recoil);
    const barrelY = turretY + 10 * s;
    bd.moveTo(barrelStartX, barrelY).lineTo(barrelEndX, barrelY).stroke({
      width: 10.5 * s,
      color: 0x475569,
      alpha: 0.98 * alpha,
      cap: 'butt',
    });
    bd.moveTo(barrelStartX, barrelY).lineTo(barrelEndX, barrelY).stroke({
      width: 3.2 * s,
      color: 0xf59e0b,
      alpha: 0.85 * alpha,
      cap: 'butt',
    });
    // Muzzle brake
    bd.roundRect(barrelEndX - 5 * s, barrelY - 7 * s, 10 * s, 14 * s, 2 * s).fill({
      color: 0xf59e0b,
      alpha: 0.95 * alpha,
    });
    if (opts.fighterState === 'mscapetankCannon' && (opts.attackProgress ?? 0) < 0.35) {
      gl.circle(barrelEndX + facing * 12 * s, barrelY, 18 * s).fill({
        color: 0xfef08a,
        alpha: 0.72 * alpha,
      });
    }
    // Protective amber tank aura ring
    gl.ellipse(cx, baseY - 2 * s, 54 * s, 11 * s).stroke({
      width: 2.4 * s,
      color: 0xf59e0b,
      alpha: 0.42 * pulse * alpha,
    });
    return;
  }

  // CAPE FORM: 6-Plate Articulated Hex-Cape + Shoulder Pauldrons + Shock Baton
  const wave = Math.sin(clock * 4.4) * 4 * s;
  for (let i = 0; i < 3; i++) {
    const px = j.neck.x - facing * (10 + i * 9) * s;
    const py = j.neck.y + (6 + i * 11) * s + wave * (0.3 + i * 0.25);
    const platePts = [
      px - facing * 8 * s,
      py - 6 * s,
      px + facing * 6 * s,
      py - 3 * s,
      px + facing * 4 * s,
      py + 10 * s,
      px - facing * 12 * s,
      py + 12 * s,
    ];
    bd.poly(platePts).fill({ color: i % 2 === 0 ? 0x1e293b : 0x334155, alpha: 0.92 * alpha });
    bd.poly(platePts).stroke({ width: 1.6 * s, color: 0xf59e0b, alpha: 0.86 * alpha });
  }

  // Broad vanguard visor & shoulder pauldron
  bd.roundRect(j.head.x + facing * 2 * s - 7 * s, j.head.y - 3 * s, 14 * s, 4.5 * s, 2 * s).fill({
    color: 0xfef08a,
    alpha: 0.94 * alpha,
  });
  bd.circle(j.neck.x + facing * 3 * s, j.neck.y + 3 * s, 6.2 * s).fill({
    color: 0x475569,
    alpha: 0.95 * alpha,
  });
  bd.circle(j.neck.x + facing * 3 * s, j.neck.y + 3 * s, 6.2 * s).stroke({
    width: 1.6 * s,
    color: 0xf59e0b,
    alpha: 0.9 * alpha,
  });

  // Energy Shield-Baton in right hand
  const hand = j.handR;
  const elbow = j.elbowR;
  const ang = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
  const bx2 = hand.x + Math.cos(ang) * 34 * s;
  const by2 = hand.y + Math.sin(ang) * 34 * s;
  bd.moveTo(hand.x - Math.cos(ang) * 8 * s, hand.y - Math.sin(ang) * 8 * s)
    .lineTo(bx2, by2)
    .stroke({ width: 4.5 * s, color: 0x94a3b8, alpha: 0.96 * alpha, cap: 'round' });
  gl.moveTo(hand.x + Math.cos(ang) * 10 * s, hand.y + Math.sin(ang) * 10 * s)
    .lineTo(bx2, by2)
    .stroke({ width: 3.4 * s, color: 0xf59e0b, alpha: 0.85 * pulse * alpha, cap: 'round' });

  // Orbiting Shield Charge pip indicators (up to 3)
  const charges = Math.max(0, Math.min(3, opts.msCapetankShieldCharge ?? 0));
  for (let c = 0; c < charges; c++) {
    const a = clock * 2.8 + (c * Math.PI * 2) / 3;
    const ox = j.hip.x + Math.cos(a) * 22 * s;
    const oy = j.hip.y - 10 * s + Math.sin(a) * 7 * s;
    gl.circle(ox, oy, 3.6 * s).fill({ color: 0xfef08a, alpha: 0.88 * alpha });
  }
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
  const pulse = 0.8 + 0.2 * Math.sin(clock * 4.6);

  // Flowing tactician robe & twin indigo-cyan spirit ribbons
  const ribbonSway = Math.sin(clock * 4.2) * 7 * s;
  const cloakPts = [
    j.neck.x - facing * 4 * s,
    j.neck.y + 2 * s,
    j.hip.x - facing * 28 * s + ribbonSway,
    j.hip.y + 30 * s,
    j.hip.x - facing * 8 * s,
    j.hip.y + 24 * s,
    j.hip.x + facing * 8 * s,
    j.hip.y + 22 * s,
    j.neck.x + facing * 5 * s,
    j.neck.y + 4 * s,
  ];
  bd.poly(cloakPts).fill({ color: 0x312e81, alpha: 0.88 * alpha });
  bd.poly(cloakPts).stroke({ width: 1.7 * s, color: 0xa78bfa, alpha: 0.9 * alpha });

  // Tactician crescent hood/crest on head
  bd.poly([
    j.head.x - facing * 10 * s,
    j.head.y - 6 * s,
    j.head.x + facing * 2 * s,
    j.head.y - 17 * s,
    j.head.x + facing * 11 * s,
    j.head.y - 5 * s,
  ]).fill({ color: 0x4c1d95, alpha: 0.94 * alpha });
  bd.circle(j.head.x + facing * 3 * s, j.head.y - 8 * s, 2.4 * s).fill({
    color: 0x67e8f9,
    alpha: 0.95 * alpha,
  });

  // Curved Censer Staff in right hand + Hanging Spirit Lantern
  const hand = j.handR;
  const elbow = j.elbowR;
  const ang = Math.atan2(hand.y - elbow.y, hand.x - elbow.x) - facing * 0.28;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const tailX = hand.x - ca * 24 * s;
  const tailY = hand.y - sa * 24 * s;
  const crookX = hand.x + ca * 42 * s;
  const crookY = hand.y + sa * 42 * s;

  bd.moveTo(tailX, tailY).lineTo(crookX, crookY).stroke({
    width: 3.2 * s,
    color: 0xc4b5fd,
    alpha: 0.94 * alpha,
    cap: 'round',
  });

  // Hanging chain & swinging hexagonal Spirit Lantern
  const swing = Math.sin(clock * 5.2) * 4 * s;
  const lanX = crookX + facing * 6 * s + swing;
  const lanY = crookY + 18 * s;
  bd.moveTo(crookX, crookY).lineTo(lanX, lanY - 8 * s).stroke({
    width: 1.4 * s,
    color: 0x67e8f9,
    alpha: 0.88 * alpha,
  });
  gl.circle(lanX, lanY, (13 + (opts.lortenchaFieldActive ? 5 : 0)) * s).fill({
    color: 0x8b5cf6,
    alpha: 0.34 * pulse * alpha,
  });
  bd.poly([
    lanX,
    lanY - 9 * s,
    lanX + 7 * s,
    lanY - 3 * s,
    lanX + 6 * s,
    lanY + 7 * s,
    lanX,
    lanY + 11 * s,
    lanX - 6 * s,
    lanY + 7 * s,
    lanX - 7 * s,
    lanY - 3 * s,
  ]).fill({ color: 0x1e1b4b, alpha: 0.94 * alpha });
  bd.poly([
    lanX,
    lanY - 9 * s,
    lanX + 7 * s,
    lanY - 3 * s,
    lanX + 6 * s,
    lanY + 7 * s,
    lanX,
    lanY + 11 * s,
    lanX - 6 * s,
    lanY + 7 * s,
    lanX - 7 * s,
    lanY - 3 * s,
  ]).stroke({ width: 1.8 * s, color: 0x67e8f9, alpha: 0.95 * alpha });
  gl.circle(lanX, lanY + 1 * s, 4.2 * s).fill({
    color: 0xa5f3fc,
    alpha: 0.92 * pulse * alpha,
  });
}
