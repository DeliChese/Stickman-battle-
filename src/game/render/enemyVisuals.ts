import { Graphics } from 'pixi.js';
import { EnemyArchetype, FighterPalette, SkeletonJoints } from '../types';

export interface EnemyVisualOptions {
  enemyArchetype?: EnemyArchetype;
  enemyFrenzyActive?: boolean; // Berserker <50% HP / Boss Phase 2 enraged visuals!
}

/**
 * Renders distinct high-contrast neon weapons, crests, shields, halberds, lanterns,
 * gravity rings, and Boss crowns/halos so every enemy & boss has an unmistakable silhouette.
 */
export function renderEnemyVisuals(
  gl: Graphics,
  bd: Graphics,
  joints: SkeletonJoints,
  facing: 1 | -1,
  palette: FighterPalette,
  scale: number,
  alphaMult: number,
  clock: number,
  options: EnemyVisualOptions
): void {
  const arch = options.enemyArchetype;
  if (!arch || arch === 'duelist') return;

  const head = joints.head;
  const chest = joints.chest;
  const handR = joints.handR;
  const elbowR = joints.elbowR;
  const handL = joints.handL;
  const elbowL = joints.elbowL;
  const headR = 11.5 * scale;

  // Enraged / Phase 2 pulsing aura for Berserker (<50% HP) & Phase 2 Bosses!
  if (options.enemyFrenzyActive) {
    const pulse = 0.88 + Math.sin(clock * 14) * 0.14;
    gl.ellipse(joints.hip.x, joints.hip.y - 16 * scale, 46 * scale * pulse, 66 * scale * pulse).stroke({
      width: 2.6 * scale,
      color: palette.outline,
      alpha: 0.55 * alphaMult,
    });
    gl.ellipse(joints.hip.x, joints.hip.y - 16 * scale, 34 * scale * pulse, 52 * scale * pulse).fill({
      color: palette.glow,
      alpha: 0.14 * alphaMult,
    });
  }

  switch (arch) {
    case 'slag_guard': {
      const x = handR.x + facing * 9 * scale;
      const y = handR.y + scale * 14;
      bd.moveTo(elbowR.x, elbowR.y).lineTo(x, y)
        .stroke({ color: palette.bladeHilt, width: 6 * scale, alpha: alphaMult });
      const hammer = [x - 17 * scale, y - 12 * scale, x + 12 * scale, y - 15 * scale,
        x + 19 * scale, y + 8 * scale, x - 15 * scale, y + 13 * scale];
      bd.poly(hammer).fill({ color: palette.core, alpha: alphaMult })
        .stroke({ color: palette.outline, width: 2.5 * scale, alpha: alphaMult });
      bd.poly([chest.x - 19 * scale, chest.y - 10 * scale, chest.x + 17 * scale, chest.y - 10 * scale,
        chest.x + 9 * scale, chest.y + 16 * scale, chest.x - 9 * scale, chest.y + 16 * scale])
        .fill({ color: palette.core, alpha: alphaMult })
        .stroke({ color: palette.outline, width: 2 * scale, alpha: alphaMult });
      gl.circle(chest.x, chest.y, 5 * scale).fill({ color: palette.slashMid, alpha: alphaMult });
      bd.moveTo(head.x - headR, head.y + 2 * scale).lineTo(head.x + headR, head.y + 2 * scale)
        .stroke({ color: palette.eye, width: 2.5 * scale, alpha: alphaMult });
      break;
    }
    case 'void_archer': {
      const x = handL.x, y = handL.y;
      const nockX = x - facing * 16 * scale;
      bd.moveTo(nockX, y - 26 * scale).quadraticCurveTo(x + facing * 29 * scale, y, nockX, y + 26 * scale)
        .stroke({ color: palette.outline, width: 4.5 * scale, alpha: alphaMult });
      bd.moveTo(nockX, y - 26 * scale).lineTo(Math.min(25 * scale, Math.abs(handR.x - x)) * -facing + x, y)
        .lineTo(nockX, y + 26 * scale)
        .stroke({ color: palette.eye, width: 1.35 * scale, alpha: alphaMult });
      bd.poly([head.x - headR * 1.15, head.y + headR * 0.65,
        head.x - facing * headR * 0.68, head.y - headR * 1.44,
        head.x + facing * headR * 1.14, head.y - headR * 0.28])
        .fill({ color: palette.core, alpha: alphaMult })
        .stroke({ color: palette.outline, width: 1.5 * scale, alpha: alphaMult });
      break;
    }
    case 'shield': {
      // Heavy Illuminated Tower Shield held on Left Arm + Knight Visor Crest!
      const sx = handL.x + facing * 10 * scale;
      const sy = handL.y + 4 * scale;
      const shW = 14 * scale;
      const shH = 34 * scale;
      const pts = [
        sx - shW * 0.6, sy - shH * 0.9,
        sx + shW * 0.8, sy - shH * 0.72,
        sx + shW * 0.95, sy + shH * 0.25,
        sx + facing * 2 * scale, sy + shH,
        sx - shW * 0.75, sy + shH * 0.42,
      ];
      gl.poly(pts).stroke({ width: 8 * scale, color: palette.glow, alpha: 0.28 * alphaMult, join: 'round' });
      bd.poly(pts).fill({ color: 0x0b1526, alpha: 0.96 * alphaMult });
      bd.poly(pts).stroke({ width: 2.4 * scale, color: palette.outline, alpha: 0.96 * alphaMult, join: 'round' });
      // Central chevron emblem on shield
      gl.moveTo(sx, sy - shH * 0.5)
        .lineTo(sx, sy + shH * 0.55)
        .stroke({ width: 2.6 * scale, color: palette.bladeEdge, alpha: 0.9 * alphaMult, cap: 'round' });
      // Knight helmet crest
      bd.poly([
        head.x - headR * 0.8, head.y - headR * 0.4,
        head.x + facing * headR * 0.4, head.y - headR * 1.45,
        head.x + headR * 0.8, head.y - headR * 0.35,
      ]).fill({ color: palette.outline, alpha: 0.9 * alphaMult });
      break;
    }

    case 'assassin': {
      // Pointed Shadow Hood + Trailing Twin Violet Ribbons!
      bd.poly([
        head.x - facing * headR * 1.35, head.y - headR * 0.1,
        head.x - facing * headR * 0.45, head.y - headR * 1.3,
        head.x + facing * headR * 0.85, head.y - headR * 0.55,
      ]).fill({ color: 0x110722, alpha: 0.95 * alphaMult });
      gl.moveTo(head.x - facing * headR * 1.35, head.y - headR * 0.1)
        .lineTo(head.x - facing * headR * 0.45, head.y - headR * 1.3)
        .stroke({ width: 2.0 * scale, color: palette.outline, alpha: 0.92 * alphaMult });
      const wave = Math.sin(clock * 12) * 7 * scale;
      gl.moveTo(joints.neck.x, joints.neck.y)
        .quadraticCurveTo(
          joints.neck.x - facing * 22 * scale,
          joints.neck.y - 4 * scale + wave,
          joints.neck.x - facing * 42 * scale,
          joints.neck.y + 8 * scale - wave
        )
        .stroke({ width: 3.0 * scale, color: palette.slashMid, alpha: 0.72 * alphaMult, cap: 'round' });
      break;
    }

    case 'ranger': {
      // Floating Emerald Crystal Mantle Ring behind shoulders!
      const orbitR = 20 * scale;
      for (let i = 0; i < 3; i++) {
        const a = clock * 2.8 + (i * Math.PI * 2) / 3;
        const cx = chest.x - facing * 8 * scale + Math.cos(a) * orbitR;
        const cy = chest.y - 10 * scale + Math.sin(a) * (orbitR * 0.45);
        gl.circle(cx, cy, 4.2 * scale).fill({ color: palette.outline, alpha: 0.85 * alphaMult });
        gl.circle(cx, cy, 2.0 * scale).fill({ color: 0xfef08a, alpha: 0.96 * alphaMult });
      }
      break;
    }

    case 'berserker': {
      // Colossal Serrated Molten Cleaver in Right Hand + Jagged Horn Crown!
      const dx = handR.x - elbowR.x;
      const dy = handR.y - elbowR.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy * facing;
      const ny = ux * facing;
      const hiltX = handR.x - ux * 16 * scale;
      const hiltY = handR.y - uy * 16 * scale;
      const tipX = handR.x + ux * 68 * scale;
      const tipY = handR.y + uy * 68 * scale;

      const bladePts = [
        handR.x + ux * 8 * scale - nx * 4 * scale, handR.y + uy * 8 * scale - ny * 4 * scale,
        handR.x + ux * 14 * scale + nx * 16 * scale, handR.y + uy * 14 * scale + ny * 16 * scale,
        tipX + nx * 20 * scale, tipY + ny * 20 * scale,
        tipX + ux * 12 * scale + nx * 4 * scale, tipY + uy * 12 * scale + ny * 4 * scale,
        tipX - nx * 5 * scale, tipY - ny * 5 * scale,
      ];
      gl.poly(bladePts).stroke({ width: 9 * scale, color: palette.glow, alpha: 0.34 * alphaMult, join: 'round' });
      bd.poly(bladePts).fill({ color: 0x220c08, alpha: 0.98 * alphaMult });
      bd.poly(bladePts).stroke({ width: 2.2 * scale, color: palette.outline, alpha: 0.96 * alphaMult, join: 'round' });
      // Molten cutting edge
      gl.moveTo(handR.x + ux * 14 * scale + nx * 16 * scale, handR.y + uy * 14 * scale + ny * 16 * scale)
        .lineTo(tipX + nx * 20 * scale, tipY + ny * 20 * scale)
        .stroke({ width: 3.4 * scale, color: 0xfef08a, alpha: 0.95 * alphaMult, cap: 'round' });
      // Shaft
      bd.moveTo(hiltX, hiltY)
        .lineTo(handR.x + ux * 14 * scale, handR.y + uy * 14 * scale)
        .stroke({ width: 5.2 * scale, color: palette.bladeHilt, alpha: 0.98 * alphaMult, cap: 'round' });
      // Berserker Bull Horns
      bd.moveTo(head.x - 5 * scale, head.y - headR * 0.7)
        .lineTo(head.x - 16 * scale, head.y - headR * 1.75)
        .stroke({ width: 3.4 * scale, color: palette.outline, alpha: 0.95 * alphaMult, cap: 'round' });
      bd.moveTo(head.x + 5 * scale, head.y - headR * 0.7)
        .lineTo(head.x + 16 * scale, head.y - headR * 1.75)
        .stroke({ width: 3.4 * scale, color: palette.outline, alpha: 0.95 * alphaMult, cap: 'round' });
      break;
    }

    case 'cryomancer': {
      // Crystalline Frost Halberd + 3 Orbiting Diamond Ice Shards!
      const dx = handR.x - elbowR.x;
      const dy = handR.y - elbowR.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy * facing;
      const ny = ux * facing;
      const tailX = handR.x - ux * 36 * scale;
      const tailY = handR.y - uy * 36 * scale;
      const tipX = handR.x + ux * 58 * scale;
      const tipY = handR.y + uy * 58 * scale;

      bd.moveTo(tailX, tailY).lineTo(tipX, tipY).stroke({
        width: 3.8 * scale,
        color: 0x0e3a4a,
        alpha: 0.96 * alphaMult,
        cap: 'round',
      });
      gl.moveTo(tailX, tailY).lineTo(tipX, tipY).stroke({
        width: 1.6 * scale,
        color: palette.outline,
        alpha: 0.85 * alphaMult,
      });
      // Frost axe-spear head
      const headPts = [
        tipX + ux * 18 * scale, tipY + uy * 18 * scale,
        tipX - ux * 8 * scale + nx * 16 * scale, tipY - uy * 8 * scale + ny * 16 * scale,
        tipX - ux * 20 * scale + nx * 4 * scale, tipY - uy * 20 * scale + ny * 4 * scale,
        tipX - ux * 10 * scale - nx * 8 * scale, tipY - uy * 10 * scale - ny * 8 * scale,
      ];
      gl.poly(headPts).fill({ color: palette.slashMid, alpha: 0.88 * alphaMult });
      gl.poly(headPts).stroke({ width: 2.0 * scale, color: 0xffffff, alpha: 0.95 * alphaMult, join: 'round' });

      // Orbiting Ice Diamonds around Cryomancer
      for (let i = 0; i < 3; i++) {
        const a = clock * 2.4 + (i * Math.PI * 2) / 3;
        const ix = chest.x + Math.cos(a) * 28 * scale;
        const iy = chest.y - 6 * scale + Math.sin(a) * 14 * scale;
        gl.poly([
          ix, iy - 6.5 * scale,
          ix + 4 * scale, iy,
          ix, iy + 6.5 * scale,
          ix - 4 * scale, iy,
        ]).fill({ color: 0xa5f3fc, alpha: 0.9 * alphaMult });
      }
      break;
    }

    case 'chrono_warden': {
      // Dual Counter-Rotating Void Gravity Rings behind back + Glowing Wrist Orbs!
      const cx = chest.x - facing * 4 * scale;
      const cy = chest.y - 6 * scale;
      const r1 = 30 * scale;
      const r2 = 20 * scale;
      gl.circle(cx, cy, r1).stroke({ width: 2.6 * scale, color: palette.outline, alpha: 0.78 * alphaMult });
      gl.circle(cx, cy, r2).stroke({ width: 1.8 * scale, color: 0xfef08a, alpha: 0.72 * alphaMult });
      for (let i = 0; i < 4; i++) {
        const a = clock * 3.4 + (i * Math.PI) / 2;
        const px = cx + Math.cos(a) * r1;
        const py = cy + Math.sin(a) * r1;
        gl.circle(px, py, 3.6 * scale).fill({ color: 0xfef08a, alpha: 0.96 * alphaMult });
      }
      // Twin gravity orbs in hands
      gl.circle(handL.x, handL.y, 7.5 * scale).fill({ color: palette.glow, alpha: 0.45 * alphaMult });
      gl.circle(handL.x, handL.y, 3.8 * scale).fill({ color: 0xffffff, alpha: 0.95 * alphaMult });
      gl.circle(handR.x, handR.y, 7.5 * scale).fill({ color: palette.glow, alpha: 0.45 * alphaMult });
      gl.circle(handR.x, handR.y, 3.8 * scale).fill({ color: 0xffffff, alpha: 0.95 * alphaMult });
      break;
    }

    case 'necro_summoner': {
      // Glowing Spectral Soul Lantern swinging from Right Hand + Orbiting Wraith Wisps!
      const lx = handR.x + facing * 12 * scale;
      const ly = handR.y + 14 * scale + Math.sin(clock * 6) * 2.5 * scale;
      bd.moveTo(handR.x, handR.y).lineTo(lx, ly - 8 * scale).stroke({
        width: 2.4 * scale,
        color: palette.bladeHilt,
        alpha: 0.95 * alphaMult,
      });
      // Lantern glow + cage
      gl.circle(lx, ly, 16 * scale).fill({ color: palette.glow, alpha: 0.28 * alphaMult });
      gl.circle(lx, ly, 7.5 * scale).fill({ color: 0xbef264, alpha: 0.95 * alphaMult });
      bd.poly([
        lx, ly - 10 * scale,
        lx + 7.5 * scale, ly,
        lx, ly + 10 * scale,
        lx - 7.5 * scale, ly,
      ]).stroke({ width: 2.2 * scale, color: palette.outline, alpha: 0.96 * alphaMult });

      // Two ghostly wisps trailing around back
      for (let i = 0; i < 2; i++) {
        const a = clock * 3.1 + i * Math.PI;
        const wx = chest.x - facing * 16 * scale + Math.cos(a) * 18 * scale;
        const wy = chest.y - 16 * scale + Math.sin(a * 1.4) * 14 * scale;
        gl.circle(wx, wy, 5.2 * scale).fill({ color: 0x4ade80, alpha: 0.65 * alphaMult });
        gl.circle(wx, wy, 2.4 * scale).fill({ color: 0xf0fdf4, alpha: 0.95 * alphaMult });
      }
      break;
    }

    case 'boss_kurogane': {
      // Shogun Samurai Horned Kabuto Crest + Blazing Shoulder Guards!
      const hx = head.x;
      const hy = head.y - headR * 0.55;
      bd.poly([
        hx - headR * 1.1, hy + 2 * scale,
        hx, hy - headR * 0.85,
        hx + headR * 1.1, hy + 2 * scale,
      ]).fill({ color: 0x26080d, alpha: 0.98 * alphaMult });
      // Golden crescent Maedate horns
      gl.moveTo(hx - 2 * scale, hy - 2 * scale)
        .lineTo(hx - 17 * scale, hy - 18 * scale)
        .stroke({ width: 3.4 * scale, color: 0xfef08a, alpha: 0.96 * alphaMult, cap: 'round' });
      gl.moveTo(hx + 2 * scale, hy - 2 * scale)
        .lineTo(hx + 17 * scale, hy - 18 * scale)
        .stroke({ width: 3.4 * scale, color: 0xfef08a, alpha: 0.96 * alphaMult, cap: 'round' });
      // Spiked shoulder armor
      bd.circle(joints.shoulderL.x - facing * 4 * scale, joints.shoulderL.y, 7.5 * scale).fill({
        color: 0x2a090d,
        alpha: 0.95 * alphaMult,
      });
      bd.circle(joints.shoulderR.x + facing * 4 * scale, joints.shoulderR.y, 7.5 * scale).stroke({
        width: 2.2 * scale,
        color: palette.outline,
        alpha: 0.92 * alphaMult,
      });
      break;
    }

    case 'boss_vexa': {
      // Blood-Moon Halo Crown + 4 Orbiting Crimson Blood Orbs!
      const hx = head.x - facing * 4 * scale;
      const hy = head.y - headR * 0.4;
      gl.circle(hx, hy, headR * 1.7).stroke({ width: 2.6 * scale, color: palette.outline, alpha: 0.85 * alphaMult });
      for (let i = 0; i < 4; i++) {
        const a = clock * 2.5 + (i * Math.PI) / 2;
        const bx = chest.x + Math.cos(a) * 34 * scale;
        const by = chest.y - 10 * scale + Math.sin(a) * 18 * scale;
        gl.circle(bx, by, 6.2 * scale).fill({ color: 0xe11d48, alpha: 0.6 * alphaMult });
        gl.circle(bx, by, 2.8 * scale).fill({ color: 0xffe4e6, alpha: 0.96 * alphaMult });
      }
      break;
    }

    case 'boss_raiden': {
      // Raijin Floating Thunder Drum Ring behind back (5 crackling lightning nodes!)
      const rx = chest.x - facing * 6 * scale;
      const ry = chest.y - 10 * scale;
      const r = 34 * scale;
      gl.circle(rx, ry, r).stroke({ width: 2.2 * scale, color: 0x38bdf8, alpha: 0.65 * alphaMult });
      for (let i = 0; i < 5; i++) {
        const a = clock * 2.2 + (i * Math.PI * 2) / 5;
        const dx = rx + Math.cos(a) * r;
        const dy = ry + Math.sin(a) * r;
        bd.circle(dx, dy, 6.2 * scale).fill({ color: 0x082f49, alpha: 0.95 * alphaMult });
        gl.circle(dx, dy, 6.2 * scale).stroke({ width: 2.2 * scale, color: 0x7dd3fc, alpha: 0.95 * alphaMult });
        gl.circle(dx, dy, 2.4 * scale).fill({ color: 0xfef08a, alpha: 0.98 * alphaMult });
      }
      break;
    }

    case 'boss_ignis': {
      // Colossal Molten Anvil-Hammer + Glowing Furnace Chest Core!
      const dx = handR.x - elbowR.x;
      const dy = handR.y - elbowR.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;
      const handleTailX = handR.x - ux * 26 * scale;
      const handleTailY = handR.y - uy * 26 * scale;
      const headCenterX = handR.x + ux * 58 * scale;
      const headCenterY = handR.y + uy * 58 * scale;

      // Hammer handle
      bd.moveTo(handleTailX, handleTailY).lineTo(headCenterX, headCenterY).stroke({
        width: 6.2 * scale,
        color: 0x3b1206,
        alpha: 0.98 * alphaMult,
        cap: 'round',
      });
      // Giant Anvil Hammer Head
      const hw = 16 * scale;
      const hh = 24 * scale;
      const hPts = [
        headCenterX - ux * hw - nx * hh, headCenterY - uy * hw - ny * hh,
        headCenterX + ux * hw - nx * hh, headCenterY + uy * hw - ny * hh,
        headCenterX + ux * hw + nx * hh, headCenterY + uy * hw + ny * hh,
        headCenterX - ux * hw + nx * hh, headCenterY - uy * hw + ny * hh,
      ];
      gl.poly(hPts).stroke({ width: 12 * scale, color: 0xf97316, alpha: 0.36 * alphaMult, join: 'round' });
      bd.poly(hPts).fill({ color: 0x260c05, alpha: 0.98 * alphaMult });
      bd.poly(hPts).stroke({ width: 2.8 * scale, color: 0xfef08a, alpha: 0.96 * alphaMult, join: 'round' });
      // Furnace core on chest
      gl.circle(chest.x, chest.y + 4 * scale, 10 * scale).fill({ color: 0xf97316, alpha: 0.55 * alphaMult });
      gl.circle(chest.x, chest.y + 4 * scale, 5.2 * scale).fill({ color: 0xfef08a, alpha: 0.98 * alphaMult });
      break;
    }

    case 'boss_eclipse': {
      // Sovereign Dual Solar-Eclipse Halo + 6 Orbiting Violet-Gold Star Shards!
      const ex = chest.x - facing * 4 * scale;
      const ey = chest.y - 12 * scale;
      const r = 40 * scale;
      gl.circle(ex, ey, r).stroke({ width: 3.4 * scale, color: 0xfacc15, alpha: 0.88 * alphaMult });
      gl.circle(ex, ey, r * 0.78).stroke({ width: 2.4 * scale, color: 0xc084fc, alpha: 0.78 * alphaMult });
      // Dark eclipse inner disc behind head
      bd.circle(head.x, head.y - headR * 0.25, headR * 1.45).stroke({
        width: 2.4 * scale,
        color: 0xfde047,
        alpha: 0.95 * alphaMult,
      });
      for (let i = 0; i < 6; i++) {
        const a = clock * 2.1 + (i * Math.PI) / 3;
        const sx = ex + Math.cos(a) * (r + 10 * scale);
        const sy = ey + Math.sin(a) * (r + 10 * scale);
        gl.poly([
          sx, sy - 6 * scale,
          sx + 4.5 * scale, sy,
          sx, sy + 6 * scale,
          sx - 4.5 * scale, sy,
        ]).fill({ color: i % 2 === 0 ? 0xfef08a : 0xe879f9, alpha: 0.95 * alphaMult });
      }
      break;
    }

    case 'sky_stalker': {
      // Void Nightwing: animated swept razor-feathered neon wings + horned avian visor + twin talons!
      const torsoLean = Math.abs(chest.x - joints.hip.x) / Math.max(0.5, scale);
      const isDiving = torsoLean > 20;
      const flap = isDiving ? -0.55 : Math.sin(clock * 11.5);
      const wingLift = flap * 24 * scale;
      const wingSpan = (isDiving ? 42 : 56) * scale;
      const backDir = -facing;

      // Upper & lower articulated razor wings extending from chest/shoulders
      const wx = chest.x + backDir * 4 * scale;
      const wy = chest.y - 4 * scale;

      // Primary swept wing (front/outer silhouette)
      const primaryWing = [
        wx, wy,
        wx + backDir * (wingSpan * 0.45), wy - (28 * scale + wingLift * 0.7),
        wx + backDir * wingSpan, wy - (18 * scale + wingLift),
        wx + backDir * (wingSpan * 0.72), wy + (6 * scale - wingLift * 0.25),
        wx + backDir * (wingSpan * 0.34), wy + (12 * scale - wingLift * 0.15),
      ];
      gl.poly(primaryWing).stroke({
        width: 8 * scale,
        color: isDiving ? 0xf43f5e : 0x7c3aed,
        alpha: 0.34 * alphaMult,
        join: 'round',
      });
      bd.poly(primaryWing).fill({ color: 0x111533, alpha: 0.94 * alphaMult });
      bd.poly(primaryWing).stroke({
        width: 2.2 * scale,
        color: isDiving ? 0xfb7185 : 0x38bdf8,
        alpha: 0.95 * alphaMult,
        join: 'round',
      });

      // Secondary offset back-wing for crisp 3D flapping depth
      const secondaryWing = [
        wx, wy + 2 * scale,
        wx + backDir * (wingSpan * 0.32) + facing * 8 * scale, wy - (34 * scale - wingLift * 0.55),
        wx + backDir * (wingSpan * 0.82) + facing * 10 * scale, wy - (26 * scale - wingLift * 0.75),
        wx + backDir * (wingSpan * 0.52) + facing * 4 * scale, wy - (4 * scale - wingLift * 0.2),
      ];
      bd.poly(secondaryWing).fill({ color: 0x0b0e24, alpha: 0.82 * alphaMult });
      bd.poly(secondaryWing).stroke({
        width: 1.6 * scale,
        color: 0xa855f7,
        alpha: 0.78 * alphaMult,
        join: 'round',
      });

      // Sleek horned avian-wraith crest on head
      const crestPts = [
        head.x + facing * headR * 0.9, head.y - headR * 0.1,
        head.x - facing * headR * 1.45, head.y - headR * 1.35,
        head.x - facing * headR * 0.65, head.y - headR * 0.35,
      ];
      bd.poly(crestPts).fill({ color: 0x1e1b4b, alpha: 0.96 * alphaMult });
      bd.poly(crestPts).stroke({ width: 1.6 * scale, color: 0x38bdf8, alpha: 0.9 * alphaMult });

      // Glowing crimson hunter eye visor + chest diamond core
      gl.circle(head.x + facing * headR * 0.42, head.y - headR * 0.08, 3.2 * scale).fill({
        color: 0xfb7185,
        alpha: 0.96 * alphaMult,
      });
      gl.poly([
        chest.x, chest.y - 6 * scale,
        chest.x + 4 * scale, chest.y,
        chest.x, chest.y + 6 * scale,
        chest.x - 4 * scale, chest.y,
      ]).fill({ color: isDiving ? 0xfb7185 : 0x38bdf8, alpha: 0.92 * alphaMult });

      // Razor energy talons extending from both hands
      for (const [hand, elbow] of [
        [handR, elbowR],
        [handL, elbowL],
      ] as const) {
        const dx = hand.x - elbow.x;
        const dy = hand.y - elbow.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const tipX = hand.x + ux * 20 * scale;
        const tipY = hand.y + uy * 20 * scale;
        gl.moveTo(hand.x, hand.y).lineTo(tipX, tipY).stroke({
          width: 6 * scale,
          color: isDiving ? 0xf43f5e : 0x38bdf8,
          alpha: 0.45 * alphaMult,
          cap: 'round',
        });
        bd.moveTo(hand.x, hand.y).lineTo(tipX, tipY).stroke({
          width: 2.4 * scale,
          color: 0xf0f9ff,
          alpha: 0.96 * alphaMult,
          cap: 'round',
        });
      }
      break;
    }
  }
}
