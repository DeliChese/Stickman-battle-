import { Graphics } from 'pixi.js';
import type { CharacterId, FighterPalette, FighterState, SkeletonJoints } from '../types';

export function isLegendaryVisualHero(hero?: CharacterId): hero is 'ruanguang' | 'onukatome' | 'shurunji' | 'mogolle' {
  return hero === 'ruanguang' || hero === 'onukatome' || hero === 'shurunji' || hero === 'mogolle';
}

/**
 * Renders bespoke mythic weapons, celestial halos, and SSS / SSS Max living rune effects
 * for RuanGuang (Solar Halberd), Onu-katome (Eclipse Longbow), Shurunji (Phantom Twinblade),
 * and Mogolle (Astral Codex).
 */
export function renderLegendaryHeroVisuals(
  gl: Graphics,
  bd: Graphics,
  j: SkeletonJoints,
  facing: 1 | -1,
  palette: FighterPalette,
  s: number,
  alpha: number,
  clock: number,
  hero: 'ruanguang' | 'onukatome' | 'shurunji' | 'mogolle',
  _state?: FighterState
): void {
  const pulse = 0.5 + 0.5 * Math.sin(clock * 5.2);

  if (hero === 'ruanguang') {
    // SSS Max Solar Sovereign Halo behind head/shoulders
    const haloX = j.neck.x - facing * 4 * s;
    const haloY = j.neck.y - 10 * s;
    gl.circle(haloX, haloY, (22 + pulse * 3) * s).stroke({ width: 2.2 * s, color: 0xfbbf24, alpha: 0.72 * alpha });
    gl.circle(haloX, haloY, 16 * s).stroke({ width: 1.2 * s, color: 0xfef08a, alpha: 0.55 * alpha });
    // 6 Solar Crown Rays rotating around halo
    for (let i = 0; i < 6; i++) {
      const a = clock * 1.4 + (i * Math.PI) / 3;
      const r1 = 20 * s;
      const r2 = (28 + pulse * 4) * s;
      gl.moveTo(haloX + Math.cos(a) * r1, haloY + Math.sin(a) * r1)
        .lineTo(haloX + Math.cos(a) * r2, haloY + Math.sin(a) * r2)
        .stroke({ width: 2.0 * s, color: i % 2 === 0 ? 0xfde047 : 0xf97316, alpha: 0.8 * alpha });
    }

    // Ornate Solar Halberd held in right hand
    const hx = j.handR.x;
    const hy = j.handR.y;
    const ex = j.elbowR.x;
    const ey = j.elbowR.y;
    const angle = Math.atan2(hy - ey, hx - ex);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const tailX = hx - cos * 34 * s;
    const tailY = hy - sin * 34 * s;
    const tipX = hx + cos * 68 * s;
    const tipY = hy + sin * 68 * s;

    bd.moveTo(tailX, tailY).lineTo(tipX, tipY).stroke({ width: 3.4 * s, color: 0x7c2d12, alpha });
    bd.moveTo(tailX, tailY).lineTo(tipX, tipY).stroke({ width: 1.4 * s, color: 0xfbbf24, alpha: 0.9 * alpha });
    // Halberd Spear Tip & Crescent Solar Axe Blade
    const nx = -sin;
    const ny = cos;
    const bladeBaseX = hx + cos * 44 * s;
    const bladeBaseY = hy + sin * 44 * s;
    gl.poly([
      tipX + cos * 12 * s, tipY + sin * 12 * s,
      bladeBaseX + nx * 16 * s, bladeBaseY + ny * 16 * s,
      bladeBaseX - cos * 8 * s + nx * 8 * s, bladeBaseY - sin * 8 * s + ny * 8 * s,
      bladeBaseX, bladeBaseY,
    ]).fill({ color: 0xf59e0b, alpha: 0.92 * alpha });
    gl.poly([
      tipX + cos * 10 * s, tipY + sin * 10 * s,
      bladeBaseX + nx * 12 * s, bladeBaseY + ny * 12 * s,
      bladeBaseX, bladeBaseY,
    ]).stroke({ width: 1.6 * s, color: 0xfef9c3, alpha });
    return;
  }

  if (hero === 'onukatome') {
    // SSS Lunar-Eclipse Ring behind shoulders
    const cx = j.neck.x - facing * 5 * s;
    const cy = j.neck.y - 6 * s;
    gl.circle(cx, cy, 18 * s).stroke({ width: 1.6 * s, color: 0x38bdf8, alpha: 0.65 * alpha });
    gl.circle(cx + facing * 3 * s, cy, 14 * s).stroke({ width: 1.2 * s, color: 0xe0f2fe, alpha: 0.48 * alpha });

    // Sculpted Silver-Azure Eclipse Longbow on lead hand
    const bx = j.handR.x + facing * 6 * s;
    const by = j.handR.y;
    const topX = bx - facing * 8 * s;
    const topY = by - 36 * s;
    const botX = bx - facing * 8 * s;
    const botY = by + 36 * s;
    const midX = bx + facing * 14 * s;
    const midY = by;

    // Bowstring
    gl.moveTo(topX, topY).lineTo(j.handL.x, j.handL.y).lineTo(botX, botY)
      .stroke({ width: 1.1 * s, color: 0xe0f2fe, alpha: 0.85 * alpha });
    // Bow Limbs
    bd.moveTo(topX, topY).quadraticCurveTo(midX, midY, botX, botY)
      .stroke({ width: 4.2 * s, color: 0x0c4a6e, alpha });
    gl.moveTo(topX, topY).quadraticCurveTo(midX, midY, botX, botY)
      .stroke({ width: 2.0 * s, color: 0x38bdf8, alpha: 0.95 * alpha });
    // Luminous Starlight Arrow nocked
    gl.moveTo(j.handL.x, j.handL.y).lineTo(midX + facing * 22 * s, midY)
      .stroke({ width: 1.8 * s, color: 0xf0f9ff, alpha: (0.75 + pulse * 0.25) * alpha });
    return;
  }

  if (hero === 'shurunji') {
    // SSS Max Crimson-Obsidian Dimensional Shards orbiting character
    const cx = j.neck.x;
    const cy = j.neck.y + 4 * s;
    for (let i = 0; i < 4; i++) {
      const a = clock * 2.8 + (i * Math.PI) / 2;
      const rx = cx + Math.cos(a) * 26 * s;
      const ry = cy + Math.sin(a) * 14 * s;
      gl.poly([rx, ry - 5 * s, rx + 4 * s, ry, rx, ry + 5 * s, rx - 4 * s, ry])
        .fill({ color: i % 2 === 0 ? 0xf43f5e : 0xffe4e6, alpha: 0.82 * alpha });
    }

    // Dual Phantom Twinblades (Right & Left hands)
    const drawTwinBlade = (hx: number, hy: number, ex: number, ey: number) => {
      const angle = Math.atan2(hy - ey, hx - ex);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const tipX = hx + cos * 46 * s;
      const tipY = hy + sin * 46 * s;
      const midX = hx + cos * 24 * s - sin * 6 * s * facing;
      const midY = hy + sin * 24 * s + cos * 6 * s * facing;
      bd.moveTo(hx, hy).quadraticCurveTo(midX, midY, tipX, tipY)
        .stroke({ width: 4.0 * s, color: 0x09030a, alpha });
      gl.moveTo(hx, hy).quadraticCurveTo(midX, midY, tipX, tipY)
        .stroke({ width: 1.8 * s, color: 0xf43f5e, alpha: 0.95 * alpha });
      gl.moveTo(midX, midY).lineTo(tipX, tipY)
        .stroke({ width: 1.0 * s, color: 0xfff1f2, alpha });
    };
    drawTwinBlade(j.handR.x, j.handR.y, j.elbowR.x, j.elbowR.y);
    drawTwinBlade(j.handL.x, j.handL.y, j.elbowL.x, j.elbowL.y);
    return;
  }

  // mogolle — Hovering Astral Codex + Rotating Violet-Gold Celestial Ring
  const bookX = j.handR.x + facing * 14 * s;
  const bookY = j.handR.y - 8 * s + Math.sin(clock * 4.2) * 3.5 * s;

  // Celestial Halo behind Mogolle
  const haloX = j.neck.x - facing * 4 * s;
  const haloY = j.neck.y - 8 * s;
  gl.circle(haloX, haloY, (20 + pulse * 2.5) * s).stroke({ width: 1.8 * s, color: 0xc084fc, alpha: 0.7 * alpha });
  for (let i = 0; i < 3; i++) {
    const a = clock * 2.1 + (i * Math.PI * 2) / 3;
    const ox = haloX + Math.cos(a) * 24 * s;
    const oy = haloY + Math.sin(a) * 24 * s;
    gl.circle(ox, oy, 3.2 * s).fill({ color: 0xfef08a, alpha: 0.9 * alpha });
  }

  // Open Astral Codex book
  bd.poly([
    bookX - 11 * s, bookY - 7 * s,
    bookX, bookY - 4 * s,
    bookX + 11 * s, bookY - 7 * s,
    bookX + 9 * s, bookY + 8 * s,
    bookX, bookY + 10 * s,
    bookX - 9 * s, bookY + 8 * s,
  ]).fill({ color: 0x2e1065, alpha });
  gl.poly([
    bookX - 11 * s, bookY - 7 * s,
    bookX, bookY - 4 * s,
    bookX + 11 * s, bookY - 7 * s,
    bookX + 9 * s, bookY + 8 * s,
    bookX, bookY + 10 * s,
    bookX - 9 * s, bookY + 8 * s,
  ]).stroke({ width: 1.6 * s, color: palette.outline, alpha });
  // Glowing starlight crest above codex
  gl.circle(bookX, bookY - 12 * s, (4.2 + pulse * 1.6) * s).fill({ color: 0xfef08a, alpha: 0.92 * alpha });
  gl.circle(bookX, bookY - 12 * s, (9 + pulse * 3) * s).stroke({ width: 1.2 * s, color: 0xc084fc, alpha: 0.65 * alpha });
}
