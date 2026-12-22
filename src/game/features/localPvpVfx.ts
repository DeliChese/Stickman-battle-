import { Container, Graphics } from 'pixi.js';
import { PvpLiveFxItem } from './localPvpTypes';
import { drawSonLamEffect } from '../render/sonLamEffects';
import { drawKohanoLockoutRing } from '../heroes/kohano';

/**
 * 1-to-1 Real-Time World-Entity VFX Mirror for Local PvP!
 * Renders the opponent's ACTUAL live projectiles, Kazetsu tornadoes/cyclones,
 * ZhiMing's exact drawn Giant Fire Dragon & flame breath, Ronin's 15 swords,
 * Oceanor's Great White Shark, Aether's 360 beam & storm bolts, ChinD's 10m fire spear & petals,
 * Mujinkafu's drawn slash web, G-Nyx's puppet & strings, Nagozae's clones, etc.
 * Uses a single Graphics object with 'add' blendMode for blazing neon clarity at 60 FPS!
 */
export class LocalPvpVfxRenderer {
  public readonly container = new Container();
  private readonly g = new Graphics();
  private liveFx: PvpLiveFxItem[] = [];
  private emptyGraceTimer = 0;

  constructor() {
    this.g.blendMode = 'add';
    this.container.addChild(this.g);
  }

  public clear(): void {
    this.liveFx = [];
    this.emptyGraceTimer = 0;
    this.g.clear();
  }

  public setLiveFx(items: PvpLiveFxItem[]): void {
    if (items.length > 0) {
      this.liveFx = items;
      this.emptyGraceTimer = 0.09;
    } else if (this.emptyGraceTimer <= 0) {
      this.liveFx = [];
    }
  }

  public update(dt: number, clock: number, groundY: number, draw: boolean): void {
    if (this.emptyGraceTimer > 0) {
      this.emptyGraceTimer = Math.max(0, this.emptyGraceTimer - dt);
    }
    if (!draw) return;
    const g = this.g;
    g.clear();
    if (this.liveFx.length === 0) return;

    for (const item of this.liveFx) {
      switch (item.k) {
        case 'sonLam':
          drawSonLamEffect(g, item.effect, clock);
          break;
        case 'tornado': {
          // Kazetsu Q: Massive swirling lime-green Hurricane Tornado!
          const r = item.r;
          // Ground wind suction vortex
          g.ellipse(item.x, groundY - 4, r * 0.85, 22).fill({ color: 0x65a30d, alpha: 0.22 });
          g.ellipse(item.x, groundY - 4, r * 0.92, 24).stroke({ width: 3, color: 0xbef264, alpha: 0.8 });
          // Tall swirling tornado funnel rings (8 layers!)
          for (let ring = 0; ring < 8; ring++) {
            const frac = ring / 7;
            const ry = groundY - 18 - frac * 285;
            const rw = 34 + frac * (r * 0.72) + Math.sin(clock * 16 + ring * 1.1) * 14;
            const sway = Math.cos(clock * 12 + ring * 0.9) * 16 * frac;
            g.ellipse(item.x + sway, ry, rw, 11 + frac * 7).stroke({
              width: 4.5 - frac * 1.5,
              color: ring % 2 === 0 ? 0xa3e635 : 0xecfccb,
              alpha: 0.78,
            });
          }
          // Swirling wind slash ribbons around the funnel
          for (let s = 0; s < 4; s++) {
            const ang = clock * 8 + s * (Math.PI * 0.5);
            const sx = item.x + Math.cos(ang) * r * 0.55;
            const sy = groundY - 70 - ((s * 60 + clock * 140) % 210);
            g.moveTo(sx - 28, sy - 10)
              .lineTo(sx + 28, sy + 10)
              .stroke({ width: 4, color: 0xecfccb, alpha: 0.88 });
          }
          break;
        }

        case 'cyclone': {
          // Kazetsu Phong Khai / E Traveling Wind Cyclone!
          for (let ring = 0; ring < 4; ring++) {
            const ry = item.y + 22 - ring * 26;
            const rw = 14 + ring * 10 + Math.sin(clock * 22 + ring) * 5;
            g.ellipse(item.x, ry, rw, 7).stroke({
              width: 3.5,
              color: ring % 2 === 0 ? 0xbef264 : 0xffffff,
              alpha: 0.9,
            });
          }
          g.circle(item.x, item.y - 12, item.r * 0.65).stroke({ width: 2, color: 0x84cc16, alpha: 0.5 });
          break;
        }

        case 'drawPath': {
          // ZhiMing Q Phase 1 live drawn golden dragon calligraphy trail!
          const pts = item.pts;
          if (pts.length >= 4) {
            g.moveTo(pts[0], pts[1]);
            for (let i = 2; i < pts.length; i += 2) {
              g.lineTo(pts[i], pts[i + 1]);
            }
            g.stroke({ width: 8, color: item.c, alpha: 0.65 });
            g.moveTo(pts[0], pts[1]);
            for (let i = 2; i < pts.length; i += 2) {
              g.lineTo(pts[i], pts[i + 1]);
            }
            g.stroke({ width: 3, color: 0xfef08a, alpha: 0.95 });
          }
          break;
        }

        case 'dragon': {
          // ZhiMing Q Phase 2: GIANT SINUOUS FIRE DRAGON roaring along exact drawn path!
          const pts = item.pts;
          const numPts = Math.floor(pts.length / 2);
          if (numPts < 2) break;
          const headIdx = Math.min(numPts - 1, Math.max(1, Math.floor(item.prog * (numPts - 1))));
          const tailIdx = Math.max(0, headIdx - 10);

          // Glowing fiery dragon spine & aura along path
          g.moveTo(pts[tailIdx * 2], pts[tailIdx * 2 + 1]);
          for (let i = tailIdx + 1; i <= headIdx; i++) {
            g.lineTo(pts[i * 2], pts[i * 2 + 1]);
          }
          g.stroke({ width: 42, color: 0xea580c, alpha: 0.42 });

          g.moveTo(pts[tailIdx * 2], pts[tailIdx * 2 + 1]);
          for (let i = tailIdx + 1; i <= headIdx; i++) {
            g.lineTo(pts[i * 2], pts[i * 2 + 1]);
          }
          g.stroke({ width: 22, color: 0xf97316, alpha: 0.85 });

          g.moveTo(pts[tailIdx * 2], pts[tailIdx * 2 + 1]);
          for (let i = tailIdx + 1; i <= headIdx; i++) {
            g.lineTo(pts[i * 2], pts[i * 2 + 1]);
          }
          g.stroke({ width: 8, color: 0xfef08a, alpha: 0.98 });

          // Glowing golden dragon scales / fiery rings along body
          for (let i = tailIdx; i <= headIdx; i++) {
            const frac = (i - tailIdx) / Math.max(1, headIdx - tailIdx);
            const sx = pts[i * 2];
            const sy = pts[i * 2 + 1];
            const sr = 10 + frac * 18;
            g.circle(sx, sy, sr).stroke({ width: 2.5, color: 0xfacc15, alpha: 0.65 * frac + 0.25 });
          }

          // Roaring Dragon Head at headIdx!
          const hx = pts[headIdx * 2];
          const hy = pts[headIdx * 2 + 1];
          const px = pts[Math.max(0, headIdx - 1) * 2];
          const py = pts[Math.max(0, headIdx - 1) * 2 + 1];
          const ang = Math.atan2(hy - py, hx - px);
          const cos = Math.cos(ang);
          const sin = Math.sin(ang);
          // Dragon head flame mane
          g.circle(hx, hy, 34).fill({ color: 0xf97316, alpha: 0.45 });
          g.circle(hx, hy, 22).fill({ color: 0xfacc15, alpha: 0.88 });
          // Horns & snout
          g.moveTo(hx - cos * 10 - sin * 22, hy - sin * 10 + cos * 22)
            .lineTo(hx + cos * 32, hy + sin * 32)
            .lineTo(hx - cos * 10 + sin * 22, hy - sin * 10 - cos * 22)
            .stroke({ width: 5, color: 0xfffbeb, alpha: 0.98 });
          // Glowing dragon eyes
          g.circle(hx + cos * 8 - sin * 8, hy + sin * 8 + cos * 8, 4.5).fill({ color: 0xffffff, alpha: 1 });
          g.circle(hx + cos * 8 + sin * 8, hy + sin * 8 - cos * 8, 4.5).fill({ color: 0xffffff, alpha: 1 });
          break;
        }

        case 'flame': {
          // ZhiMing Shoulder Mini-Dragon Flame Breath (Normal or Giant Drunken Wine-Flared!)
          const spread = item.emp ? 0.34 : 0.22;
          const len = item.len * (0.85 + 0.15 * Math.sin(clock * 28));
          const x2 = item.x + Math.cos(item.a - spread) * len;
          const y2 = item.y + Math.sin(item.a - spread) * len;
          const x3 = item.x + Math.cos(item.a + spread) * len;
          const y3 = item.y + Math.sin(item.a + spread) * len;
          g.poly([item.x, item.y, x2, y2, x3, y3]).fill({
            color: item.emp ? 0xef4444 : 0xf97316,
            alpha: 0.45,
          });
          g.moveTo(item.x, item.y)
            .lineTo(item.x + Math.cos(item.a) * len, item.y + Math.sin(item.a) * len)
            .stroke({ width: item.emp ? 22 : 13, color: 0xfacc15, alpha: 0.85 });
          g.moveTo(item.x, item.y)
            .lineTo(item.x + Math.cos(item.a) * len * 0.82, item.y + Math.sin(item.a) * len * 0.82)
            .stroke({ width: item.emp ? 9 : 5, color: 0xffffff, alpha: 0.95 });
          break;
        }

        case 'sword': {
          const cos = Math.cos(item.a);
          const sin = Math.sin(item.a);
          g.moveTo(item.x - cos * 22, item.y - sin * 22)
            .lineTo(item.x + cos * 26, item.y + sin * 26)
            .stroke({ width: 6, color: 0xf97316, alpha: 0.9 });
          g.moveTo(item.x - cos * 16, item.y - sin * 16)
            .lineTo(item.x + cos * 26, item.y + sin * 26)
            .stroke({ width: 2.5, color: 0xfffbeb, alpha: 1 });
          break;
        }

        case 'fwave': {
          const startA = item.f === 1 ? -1.15 : Math.PI - 1.15;
          const endA = item.f === 1 ? 1.15 : Math.PI + 1.15;
          g.arc(item.x, item.y, item.r, startA, endA).stroke({ width: 10, color: item.c, alpha: 0.85 });
          g.arc(item.x, item.y, item.r * 0.86, startA + 0.15, endA - 0.15).stroke({ width: 4, color: 0xfffbeb, alpha: 1 });
          break;
        }

        case 'dagger': {
          g.circle(item.x, item.y, 12).stroke({ width: 2, color: 0xf43f5e, alpha: 0.78 });
          g.moveTo(item.x, item.y - 14).lineTo(item.x, item.y + 14).stroke({ width: 3.5, color: 0xfef08a, alpha: 0.95 });
          break;
        }

        case 'bullet': {
          g.circle(item.x, item.y, item.r + 3).fill({ color: item.c, alpha: 0.55 });
          g.circle(item.x, item.y, item.r).fill({ color: 0xffffff, alpha: 0.98 });
          break;
        }

        case 'coin': {
          g.circle(item.x, item.y, 11).stroke({ width: 3, color: 0xfde047, alpha: 0.95 });
          g.circle(item.x, item.y, 6).fill({ color: 0xfef08a, alpha: 0.9 });
          break;
        }

        case 'chain': {
          if (item.jag) {
            const segs = 7;
            g.moveTo(item.x1, item.y1);
            for (let s = 1; s < segs; s++) {
              const t = s / segs;
              const jx = item.x1 + (item.x2 - item.x1) * t + Math.sin(clock * 40 + s * 2.1) * 10;
              const jy = item.y1 + (item.y2 - item.y1) * t + Math.cos(clock * 36 + s * 1.7) * 10;
              g.lineTo(jx, jy);
            }
            g.lineTo(item.x2, item.y2).stroke({ width: item.w, color: item.c, alpha: 0.88 });
          } else {
            g.moveTo(item.x1, item.y1).lineTo(item.x2, item.y2).stroke({ width: item.w, color: item.c, alpha: 0.82 });
          }
          g.moveTo(item.x1, item.y1)
            .lineTo(item.x2, item.y2)
            .stroke({ width: Math.max(2, item.w * 0.35), color: 0xffffff, alpha: 0.95 });
          break;
        }

        case 'petal': {
          g.ellipse(item.x, item.y, 7, 3.5).fill({ color: 0xf472b6, alpha: 0.88 });
          break;
        }

        case 'bolt': {
          if (item.strike) {
            g.moveTo(item.x, groundY - 380).lineTo(item.x, groundY).stroke({ width: 22, color: 0x38bdf8, alpha: 0.78 });
            g.moveTo(item.x, groundY - 380).lineTo(item.x, groundY).stroke({ width: 7, color: 0xffffff, alpha: 1 });
          } else {
            g.moveTo(item.x, groundY - 360).lineTo(item.x, groundY).stroke({ width: 2, color: 0x38bdf8, alpha: 0.45 });
            g.ellipse(item.x, groundY - 2, 34, 9).stroke({ width: 2.5, color: 0x7dd3fc, alpha: 0.75 });
          }
          break;
        }

        case 'puppet': {
          g.moveTo(item.ox, item.oy - 45).lineTo(item.x, item.y - 40).stroke({
            width: item.stg ? 4.5 : 2.5,
            color: 0xd946ef,
            alpha: 0.82,
          });
          g.circle(item.x, item.y - 44, 18).stroke({ width: 3.5, color: 0xf0abfc, alpha: 0.92 });
          g.circle(item.x, item.y - 44, 8).fill({ color: 0xd946ef, alpha: 0.7 });
          break;
        }

        case 'spear': {
          const cos = Math.cos(item.a);
          const sin = Math.sin(item.a);
          g.moveTo(item.x - cos * 42, item.y - sin * 42)
            .lineTo(item.x + cos * 48, item.y + sin * 48)
            .stroke({ width: 8, color: 0x14b8a6, alpha: 0.9 });
          g.moveTo(item.x - cos * 30, item.y - sin * 30)
            .lineTo(item.x + cos * 50, item.y + sin * 50)
            .stroke({ width: 3.5, color: 0xfacc15, alpha: 1 });
          break;
        }

        case 'shark': {
          // Oceanor Q: Giant White Shark!
          g.ellipse(item.x, item.y, 72, 30).fill({ color: 0x06b6d4, alpha: 0.55 });
          g.ellipse(item.x, item.y, 72, 30).stroke({ width: 4, color: 0xe0f2fe, alpha: 0.95 });
          // Dorsal fin
          g.poly([item.x - 10, item.y - 26, item.x - item.f * 26, item.y - 58, item.x + item.f * 16, item.y - 26]).fill({
            color: 0x67e8f9,
            alpha: 0.85,
          });
          break;
        }

        case 'clone': {
          // Nagozae Shadow Clone silhouette
          g.circle(item.x, item.y - 76, 11).stroke({ width: 3, color: 0x7c3aed, alpha: 0.85 });
          g.moveTo(item.x, item.y - 64).lineTo(item.x, item.y - 24).stroke({ width: 5, color: 0x7c3aed, alpha: 0.85 });
          g.circle(item.x, item.y - 48, 28).stroke({ width: 2, color: 0x38bdf8, alpha: 0.5 });
          break;
        }

        case 'domain': {
          g.circle(item.x, item.y, item.r).stroke({ width: 3.5, color: item.c, alpha: 0.72 });
          g.circle(item.x, item.y, item.r * 0.82).stroke({ width: 1.5, color: 0xffffff, alpha: 0.45 });
          if (item.clock) {
            const ang = clock * 1.8;
            g.moveTo(item.x, item.y)
              .lineTo(item.x + Math.cos(ang) * item.r * 0.65, item.y + Math.sin(ang) * item.r * 0.65)
              .stroke({ width: 4, color: 0xfef08a, alpha: 0.92 });
          }
          break;
        }

        case 'enaderBullet': {
          const col = item.crit ? 0xfacc15 : 0x06b6d4;
          const tailX = item.x - item.vx * 0.022;
          const tailY = item.y - item.vy * 0.022;
          g.moveTo(tailX, tailY).lineTo(item.x, item.y)
            .stroke({ width: 7.5, color: col, alpha: 0.3, cap: 'round' });
          g.moveTo(tailX, tailY).lineTo(item.x, item.y)
            .stroke({ width: 3.2, color: col, alpha: 0.9, cap: 'round' });
          g.moveTo(tailX, tailY).lineTo(item.x, item.y)
            .stroke({ width: 1.4, color: 0xf8fafc, alpha: 0.98, cap: 'round' });
          g.circle(item.x, item.y, item.crit ? 8 : 6).fill({ color: col, alpha: 0.35 });
          g.circle(item.x, item.y, item.crit ? 4.2 : 3.0).fill({ color: 0xf8fafc, alpha: 0.99 });
          break;
        }

        case 'enaderLaser': {
          const flicker = 0.8 + Math.sin(clock * 60) * 0.14;
          const pulse = (item.locked ? 0.68 + Math.sin(clock * 54) * 0.32 : 0.72) * flicker;
          g.moveTo(item.x1, item.y1).lineTo(item.x2, item.y2)
            .stroke({ width: item.locked ? 10.5 : 4.8, color: 0xdc2626, alpha: 0.32 * pulse });
          g.moveTo(item.x1, item.y1).lineTo(item.x2, item.y2)
            .stroke({ width: item.locked ? 4.2 : 1.9, color: 0xf59e0b, alpha: 0.88 * pulse });
          g.moveTo(item.x1, item.y1).lineTo(item.x2, item.y2)
            .stroke({ width: item.locked ? 1.6 : 0.85, color: 0xfef2f2, alpha: 0.95 });
          break;
        }

        case 'enaderTrail': {
          const a = Math.max(0, Math.min(1, item.a));
          g.moveTo(item.x1, item.y1).lineTo(item.x2, item.y2)
            .stroke({ width: 24 * a + 4, color: 0x06b6d4, alpha: a * 0.28, cap: 'round' });
          g.moveTo(item.x1, item.y1).lineTo(item.x2, item.y2)
            .stroke({ width: 12 * a + 2, color: 0x22d3ee, alpha: a * 0.6, cap: 'round' });
          g.moveTo(item.x1, item.y1).lineTo(item.x2, item.y2)
            .stroke({ width: 5.8 * a + 1.2, color: 0xf8fafc, alpha: a * 0.98, cap: 'round' });
          break;
        }

        case 'kohanoLockRing': {
          drawKohanoLockoutRing(g, item.x, item.y, clock, item.r);
          break;
        }

        case 'kohanoAfterimage': {
          // Pure visual holographic hoodie afterimage silhouette + cross-slash ribbon (no hitbox/HP)
          g.circle(item.x, item.y - 62, 11).stroke({ width: 2.6, color: item.c, alpha: 0.85 });
          g.moveTo(item.x, item.y - 50).lineTo(item.x, item.y - 18)
            .stroke({ width: 6, color: item.c, alpha: 0.72, cap: 'round' });
          g.moveTo(item.x - item.f * 18, item.y - 58)
            .quadraticCurveTo(item.x + item.f * 18, item.y - 72, item.x + item.f * 42, item.y - 34)
            .stroke({ width: 4.5, color: item.c, alpha: 0.82, cap: 'round' });
          g.moveTo(item.x - item.f * 18, item.y - 58)
            .quadraticCurveTo(item.x + item.f * 18, item.y - 72, item.x + item.f * 42, item.y - 34)
            .stroke({ width: 1.6, color: 0xf0f9ff, alpha: 0.95, cap: 'round' });
          break;
        }

        case 'enaderNpc':
          // Rendered as full articulated FighterRenderer rigs by engine.ts
          break;

        case 'takiiroBeam': {
          const len = Math.hypot(item.vx, item.vy) || 1;
          const ux = item.vx / len;
          const uy = item.vy / len;
          const nx = -uy;
          const ny = ux;
          const tailLen = 80;
          const tx = item.x - ux * tailLen;
          const ty = item.y - uy * tailLen;
          g.moveTo(tx, ty).lineTo(item.x, item.y).stroke({ width: 16, color: 0x065f46, alpha: 0.34, cap: 'round' });
          g.moveTo(tx, ty).lineTo(item.x, item.y).stroke({ width: 8.2, color: 0x22c55e, alpha: 0.92, cap: 'round' });
          for (let strand = -1; strand <= 1; strand += 2) {
            g.moveTo(tx, ty);
            for (let i = 1; i <= 6; i++) {
              const f = i / 6;
              const w = Math.sin(f * Math.PI * 2.4 - clock * 26) * 7 * strand * Math.sin(f * Math.PI);
              g.lineTo(tx + ux * tailLen * f + nx * w, ty + uy * tailLen * f + ny * w);
            }
            g.stroke({ width: 2, color: strand === 1 ? 0xa855f7 : 0x4ade80, alpha: 0.85, cap: 'round' });
          }
          g.moveTo(tx + ux * 18, ty + uy * 18).lineTo(item.x, item.y).stroke({ width: 3.2, color: 0xdcfce7, alpha: 0.99, cap: 'round' });
          g.poly([
            item.x + ux * 8, item.y + uy * 8,
            item.x - ux * 6 + nx * 6, item.y - uy * 6 + ny * 6,
            item.x - ux * 6 - nx * 6, item.y - uy * 6 - ny * 6,
          ]).fill({ color: 0xdcfce7, alpha: 0.96 });
          break;
        }

        case 'takiiroPull': {
          const dx = item.x2 - item.x1;
          const dy = item.y2 - item.y1;
          const d = Math.hypot(dx, dy) || 1;
          const nx = -dy / d;
          const ny = dx / d;
          g.moveTo(item.x1, item.y1).lineTo(item.x2, item.y2).stroke({ width: 13, color: 0x065f46, alpha: 0.32, cap: 'round' });
          g.moveTo(item.x1, item.y1).lineTo(item.x2, item.y2).stroke({ width: 4.6, color: 0x22c55e, alpha: 0.9, cap: 'round' });
          g.moveTo(item.x1, item.y1).lineTo(item.x2, item.y2).stroke({ width: 1.9, color: 0xdcfce7, alpha: 0.96, cap: 'round' });
          for (let strand = -1; strand <= 1; strand += 2) {
            g.moveTo(item.x1, item.y1);
            for (let i = 1; i <= 10; i++) {
              const f = i / 10;
              const w = Math.sin(f * Math.PI * 3 + clock * 24) * Math.sin(f * Math.PI) * 12 * strand;
              g.lineTo(item.x1 + dx * f + nx * w, item.y1 + dy * f + ny * w);
            }
            g.stroke({ width: 2.2, color: strand === 1 ? 0xa855f7 : 0x4ade80, alpha: 0.85, cap: 'round' });
          }
          if (item.warn) {
            g.circle(item.x2, item.y2, 52).stroke({ width: 3.4, color: 0x4ade80, alpha: 0.95 });
            g.circle(item.x2, item.y2, 36).stroke({ width: 2, color: 0xa855f7, alpha: 0.88 });
          }
          break;
        }

        case 'takiiroSphere': {
          if (item.parry) {
            g.circle(item.x, item.y, 38).stroke({ width: 3.6, color: 0xfacc15, alpha: 0.95 });
            g.moveTo(item.x - 24, item.y).lineTo(item.x + 24, item.y).stroke({ width: 3, color: 0xfef08a, alpha: 0.96 });
            g.moveTo(item.x, item.y - 24).lineTo(item.x, item.y + 24).stroke({ width: 3, color: 0xfef08a, alpha: 0.96 });
          } else {
            g.circle(item.x, item.y, item.r + 12).fill({ color: 0x065f46, alpha: 0.32 });
            g.circle(item.x, item.y, item.r + 5).stroke({ width: 2.2, color: 0xa855f7, alpha: 0.65 });
            g.circle(item.x, item.y, item.r).fill({ color: 0x111827, alpha: 0.94 });
            g.circle(item.x, item.y, item.r).stroke({ width: 3.2, color: 0x22c55e, alpha: 0.95 });
            g.moveTo(item.x - item.r * 0.6, item.y - 8)
              .lineTo(item.x, item.y)
              .lineTo(item.x + item.r * 0.58, item.y - 10)
              .stroke({ width: 3, color: 0x4ade80, alpha: 0.96, cap: 'round' });
            g.moveTo(item.x, item.y)
              .lineTo(item.x + item.r * 0.32, item.y + item.r * 0.56)
              .stroke({ width: 2.4, color: 0xa855f7, alpha: 0.92, cap: 'round' });
          }
          break;
        }

        case 'takiiroMeteor': {
          g.ellipse(item.zx, item.zy - 4, item.zr, item.zr * 0.24).fill({ color: 0x064e3b, alpha: 0.32 });
          g.ellipse(item.zx, item.zy - 4, item.zr, item.zr * 0.24).stroke({ width: 4.2, color: 0x22c55e, alpha: 0.9 });
          g.ellipse(item.zx, item.zy - 4, item.zr * 0.72, item.zr * 0.17).stroke({ width: 2.2, color: 0xa855f7, alpha: 0.78 });
          if (!item.imp) {
            g.ellipse(item.zx, item.zy - 4, item.zr * 0.55, item.zr * 0.14).stroke({ width: 3.4, color: 0xef4444, alpha: 0.94 });
            g.moveTo(item.mx - 28, item.my - 140).lineTo(item.mx, item.my)
              .stroke({ width: 64, color: 0x065f46, alpha: 0.36, cap: 'round' });
            g.moveTo(item.mx - 18, item.my - 100).lineTo(item.mx, item.my)
              .stroke({ width: 32, color: 0x22c55e, alpha: 0.72, cap: 'round' });
            g.circle(item.mx, item.my, 68).fill({ color: 0x065f46, alpha: 0.42 });
            g.poly([
              item.mx - 58, item.my - 18, item.mx - 26, item.my - 60, item.mx + 24, item.my - 54,
              item.mx + 62, item.my - 6, item.mx + 44, item.my + 46, item.mx - 10, item.my + 58, item.mx - 52, item.my + 36,
            ]).fill({ color: 0x111827, alpha: 0.98 });
            g.circle(item.mx, item.my, 58).stroke({ width: 4.2, color: 0xef4444, alpha: 0.94 });
            g.moveTo(item.mx - 34, item.my - 18).lineTo(item.mx + 4, item.my + 4).lineTo(item.mx + 36, item.my - 14)
              .stroke({ width: 4, color: 0x4ade80, alpha: 0.96, cap: 'round' });
            g.moveTo(item.mx + 4, item.my + 4).lineTo(item.mx + 22, item.my + 36)
              .stroke({ width: 3, color: 0xa855f7, alpha: 0.92, cap: 'round' });
          }
          break;
        }

        case 'centonePylon': {
          const hover = Math.sin(clock * 4.6) * 5;
          const cy = item.y - 54 + hover;
          g.ellipse(item.x, item.y - 3, item.r, item.r * 0.17).fill({ color: 0x7c3aed, alpha: 0.14 });
          g.ellipse(item.x, item.y - 3, item.r, item.r * 0.17).stroke({ width: 2.6, color: 0xc084fc, alpha: 0.72 });
          g.moveTo(item.x - 11, cy - 28).lineTo(item.x - 11, cy).quadraticCurveTo(item.x - 11, cy + 12, item.x, cy + 12)
            .quadraticCurveTo(item.x + 11, cy + 12, item.x + 11, cy).lineTo(item.x + 11, cy - 28)
            .stroke({ width: 4, color: 0xc084fc, alpha: 0.95, cap: 'round', join: 'round' });
          g.circle(item.x, cy - 14, 5).fill({ color: 0x78fff4, alpha: 0.8 });
          g.roundRect(item.x - 18, cy - 42, 36, 4, 2).fill({ color: 0x140e26, alpha: 0.85 });
          g.roundRect(item.x - 17, cy - 41, 34 * Math.max(0, Math.min(1, item.t)), 2, 1).fill({ color: 0x78fff4, alpha: 0.95 });
          break;
        }
      }
    }
  }
}
