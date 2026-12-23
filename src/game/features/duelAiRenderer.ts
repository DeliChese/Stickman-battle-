import type { DuelAiController, DuelUpdateContext } from './duelAi';
import { Graphics } from 'pixi.js';

export function daiRnd_drawCurvedBladeShape(ctrl: DuelAiController, g: Graphics, x: number, y: number, angle: number, len: number, outer: number, core: number) : void {

  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const nx = -uy;
  const ny = ux;
  const hiltX = x - ux * (len * 0.35);
  const hiltY = y - uy * (len * 0.35);
  const tipX = x + ux * (len * 0.65);
  const tipY = y + uy * (len * 0.65);
  const midX = x + ux * (len * 0.18) + nx * 6;
  const midY = y + uy * (len * 0.18) + ny * 6;
  g.moveTo(hiltX, hiltY).quadraticCurveTo(midX, midY, tipX, tipY).stroke({ width: 9, color: outer, alpha: 0.42, cap: 'round' });
  g.moveTo(hiltX, hiltY).quadraticCurveTo(midX, midY, tipX, tipY).stroke({ width: 3.2, color: core, alpha: 0.96, cap: 'round' });
  // Handguard (Tsuba)
  const gx = x - ux * (len * 0.12);
  const gy = y - uy * (len * 0.12);
  g.moveTo(gx - nx * 7, gy - ny * 7).lineTo(gx + nx * 7, gy + ny * 7).stroke({ width: 2.8, color: 0xfef08a, alpha: 0.95 });
}

export function daiRnd_render(ctrl: DuelAiController, ctx: DuelUpdateContext) : void {

  const g = ctrl.gfx;
  g.clear();
  const clock = ctx.clock;
  const { ai, player } = ctx;

  // 1. RONIN Q: 10 Curved Flaming Hovering Swords fanned overhead!
  if (ctrl.roninQ.active && ctrl.roninQ.hoverSwords.length > 0) {
    for (const sw of ctrl.roninQ.hoverSwords) {
      if (sw.launched) continue;
      const sx = ai.x + sw.offsetX;
      const sy = ai.y + sw.offsetY;
      const ang = Math.atan2(player.y - 45 - sy, player.x - sx);
      daiRnd_drawCurvedBladeShape(ctrl, g, sx, sy, ang, 54, 0xf97316, 0xfef08a);
    }
  }

  // 2. KAZETSU Q: Multi-Ring Spinning Funnel Tornado!
  if (ctrl.kazetsuQ.active) {
    const cx = ctrl.kazetsuQ.cx;
    const gy = ctx.groundY;
    for (let r = 0; r < 8; r++) {
      const frac = r / 7;
      const ry = gy - 16 - frac * 220;
      const rx = 55 + frac * 115 + Math.sin(clock * 20 + r * 1.1) * 14;
      const sway = Math.cos(clock * 14 + r) * 18 * frac;
      g.ellipse(cx + sway, ry, rx, 13 + frac * 10).stroke({
        width: 3.4 - frac * 1.2,
        color: r % 2 === 0 ? 0xbef264 : 0xecfccb,
        alpha: 0.78 - frac * 0.25,
      });
    }
  }

  // 3. AETHER E: Sweeping Jagged Lightning Beam + Q Storm Clouds & Branching Thunderbolts!
  if (ctrl.aetherBeam.active) {
    const ox = ai.x + ctrl.aetherBeam.dir * 24;
    const oy = ai.y - 54;
    const ux = Math.cos(ctrl.aetherBeam.angle);
    const uy = Math.sin(ctrl.aetherBeam.angle);
    const nx = -uy;
    const ny = ux;
    const segs = 12;
    let px = ox;
    let py = oy;
    for (let s = 1; s <= segs; s++) {
      const f = s / segs;
      const jitter = s === segs ? 0 : Math.sin(clock * 45 + s * 2.7) * 14;
      const nxPt = ox + ux * (460 * f) + nx * jitter;
      const nyPt = oy + uy * (460 * f) + ny * jitter;
      g.moveTo(px, py).lineTo(nxPt, nyPt).stroke({ width: 16, color: 0x38bdf8, alpha: 0.35, cap: 'round' });
      g.moveTo(px, py).lineTo(nxPt, nyPt).stroke({ width: 4.2, color: 0xffffff, alpha: 0.96, cap: 'round' });
      px = nxPt;
      py = nyPt;
    }
  }

  for (const ls of ctrl.lightningStrikes) {
    if (ls.delay > 0) {
      const prog = 1 - ls.delay / Math.max(0.05, ls.maxDelay);
      g.ellipse(ls.x, ctx.groundY - 4, 64 * (0.6 + 0.4 * prog), 12).stroke({ width: 2.8, color: 0x38bdf8, alpha: 0.85 });
      g.ellipse(ls.x, ctx.groundY - 380, 68, 22).fill({ color: 0x1e3a8a, alpha: 0.55 });
    } else {
      // Jagged branching lightning bolt from storm cloud to floor!
      let bx = ls.x;
      let by = ctx.groundY - 390;
      for (let s = 1; s <= 10; s++) {
        const ny = ctx.groundY - 390 + (390 * s) / 10;
        const nx = ls.x + (s === 10 ? 0 : Math.sin(ls.seed + s * 3.1) * 26);
        g.moveTo(bx, by).lineTo(nx, ny).stroke({ width: 16, color: 0x38bdf8, alpha: 0.42, cap: 'round' });
        g.moveTo(bx, by).lineTo(nx, ny).stroke({ width: 4.5, color: 0xffffff, alpha: 0.98, cap: 'round' });
        bx = nx;
        by = ny;
      }
    }
  }

  // 4. DENRAI Coin & Ricochet Laser Bounce!
  if (ctrl.denraiCoin.active) {
    const spinW = Math.max(2.5, Math.abs(Math.cos(clock * 22)) * 9);
    g.ellipse(ctrl.denraiCoin.x, ctrl.denraiCoin.y, spinW, 9).fill({ color: 0xfacc15, alpha: 0.98 });
    g.circle(ctrl.denraiCoin.x, ctrl.denraiCoin.y, 16).stroke({ width: 1.8, color: 0x4ade80, alpha: 0.72 });
  }
  if (ctrl.denraiCoin.ricochetBeam) {
    const rb = ctrl.denraiCoin.ricochetBeam;
    const a = Math.max(0, rb.life / 0.34);
    g.moveTo(rb.x1, rb.y1).lineTo(rb.cx, rb.cy).stroke({ width: 4 * a, color: 0xfef08a, alpha: 0.95 * a });
    g.moveTo(rb.cx, rb.cy).lineTo(rb.x2, rb.y2).stroke({ width: 8 * a, color: 0x22c55e, alpha: 0.75 * a });
  }

  // 5. ALKONE Ground Stuck Daggers
  for (const dg of ctrl.alkoneDaggers) {
    const ux = Math.cos(dg.angle);
    const uy = Math.sin(dg.angle);
    g.moveTo(dg.x - ux * 24, dg.y - uy * 24 - 16).lineTo(dg.x, dg.y - 2).stroke({ width: 3.5, color: 0xf43f5e, alpha: 0.95 });
    g.circle(dg.x, dg.y - 6, 12).stroke({ width: 1.5, color: 0xfef08a, alpha: 0.6 });
  }

  // 6. CHIND E Conical Radar + Wavy Interlocking Fire Chain-Spear & Q Sakura Petals!
  if (ctrl.chindE.active) {
    const ox = ai.x + ctrl.chindE.facing * 18;
    const oy = ai.y - 52;
    const ex = ox + Math.cos(ctrl.chindE.angle) * 500;
    const ey = oy + Math.sin(ctrl.chindE.angle) * 500;
    g.moveTo(ox, oy).lineTo(ex, ey).stroke({ width: 6, color: 0xc084fc, alpha: 0.35 });
    g.moveTo(ox, oy).lineTo(ex, ey).stroke({ width: 2, color: 0xfef08a, alpha: 0.92 });
  }
  if (ctrl.chindE.firedChain) {
    const ch = ctrl.chindE.firedChain;
    const a = Math.max(0, ch.life / 0.42);
    const segs = 14;
    let px = ch.x1;
    let py = ch.y1;
    for (let s = 1; s <= segs; s++) {
      const f = s / segs;
      const nx = ch.x1 + (ch.x2 - ch.x1) * f;
      const ny = ch.y1 + (ch.y2 - ch.y1) * f + Math.sin(clock * 35 + s * 1.4) * 11 * a * (1 - f * 0.5);
      g.moveTo(px, py).lineTo(nx, ny).stroke({ width: 8 * a, color: 0xf97316, alpha: 0.55 * a });
      g.moveTo(px, py).lineTo(nx, ny).stroke({ width: 2.8 * a, color: 0xfef08a, alpha: 0.96 * a });
      px = nx;
      py = ny;
    }
    g.circle(ch.x2, ch.y2, 10 * a).fill({ color: 0xfef08a, alpha: 0.95 * a });
  }
  for (const pt of ctrl.chindQ.petals) {
    g.ellipse(pt.x, pt.y, 7, 3.6).fill({ color: 0xf472b6, alpha: 0.88 });
  }

  // 7. G-NYX Full Marionette Puppet + Taut Puppeteer Threads + Stage Q Tethers!
  if (ctrl.opponentId === 'gnyx' && ai.state !== 'death' && ctrl.gnyxPuppetX > 0) {
    const px = ctrl.gnyxPuppetX;
    const py = ctrl.gnyxPuppetY;
    const ox = ai.x;
    const oy = ai.y - 52;
    for (let t = -1.5; t <= 1.5; t += 1) {
      g.moveTo(ox, oy + t * 5)
        .quadraticCurveTo((ox + px) * 0.5, (oy + py) * 0.5 + 14 + t * 4, px + t * 5, py - 6 + t * 4)
        .stroke({ width: 1.6, color: 0xf0abfc, alpha: 0.65 });
    }
    if (ctrl.gnyxStageTimer > 0) {
      g.moveTo(ox, oy).lineTo(player.x, player.y - 48).stroke({ width: 2.5, color: 0xd946ef, alpha: 0.8 });
      g.moveTo(px, py).lineTo(player.x, player.y - 48).stroke({ width: 2.5, color: 0xfef08a, alpha: 0.8 });
    }
    g.poly([px - 10, py - 4, px + 10, py - 4, px + 17, py + 26, px - 17, py + 26]).fill({ color: 0x1e0726, alpha: 0.94 });
    g.poly([px - 10, py - 4, px + 10, py - 4, px + 17, py + 26, px - 17, py + 26]).stroke({ width: 2.2, color: 0xd946ef, alpha: 0.95 });
    g.circle(px, py - 15, 10.5).fill({ color: 0x1e0726, alpha: 0.96 });
    g.circle(px, py - 15, 10.5).stroke({ width: 2.2, color: 0xf0abfc, alpha: 0.95 });
    g.circle(px - 3.5, py - 16, 2.2).fill({ color: 0xfef08a, alpha: 0.96 });
    g.circle(px + 3.5, py - 16, 2.2).fill({ color: 0xfef08a, alpha: 0.96 });
  }

  // 8. JURAEN Leap Parabolic Preview, Cannon Hook Chain, & Q Radar Laser!
  if (ctrl.aiLeap.active) {
    const pulse = 0.72 + Math.sin(clock * 22) * 0.28;
    g.ellipse(ctrl.aiLeap.targetX, ctx.groundY - 4, 155, 20).fill({ color: 0xef4444, alpha: 0.16 * pulse });
    g.ellipse(ctrl.aiLeap.targetX, ctx.groundY - 4, 155, 20).stroke({ width: 3, color: 0xfacc15, alpha: 0.92 * pulse });
  }
  if (ctrl.juraenHook.active) {
    g.moveTo(ai.x + ai.facing * 18, ai.y - 48).lineTo(ctrl.juraenHook.tipX, ctrl.juraenHook.tipY).stroke({ width: 4, color: 0x2dd4bf, alpha: 0.92 });
    g.circle(ctrl.juraenHook.tipX, ctrl.juraenHook.tipY, 8).stroke({ width: 2.5, color: 0xfef08a, alpha: 0.95 });
  }
  if (ctrl.juraenQWindup.active) {
    const ox = ai.x + ctrl.juraenQWindup.facing * 24;
    const oy = ai.y - 54;
    const ex = ox + Math.cos(ctrl.juraenQWindup.radarAngle) * 1050;
    const ey = oy + Math.sin(ctrl.juraenQWindup.radarAngle) * 1050;
    g.moveTo(ox, oy).lineTo(ex, ey).stroke({ width: 5, color: 0xef4444, alpha: 0.42 });
    g.moveTo(ox, oy).lineTo(ex, ey).stroke({ width: 1.8, color: 0xfef08a, alpha: 0.95 });
  }

  // 9. MUJINKAFU Afterimage & Q Monochrome Intersecting Strokes!
  if (ctrl.mujinkafuAfterimage) {
    const img = ctrl.mujinkafuAfterimage;
    g.circle(img.x, img.y - 72, 11).stroke({ width: 2.2, color: 0xf8fafc, alpha: 0.82 });
    g.moveTo(img.x, img.y - 60).lineTo(img.x, img.y - 16).stroke({ width: 3.5, color: 0xffffff, alpha: 0.65 });
  }
  if (ctrl.mujinkafuQ.active) {
    for (const st of ctrl.mujinkafuQ.strokes) {
      g.moveTo(st.x1, st.y1).lineTo(st.x2, st.y2).stroke({
        width: st.replayed ? 8 : 2.2,
        color: st.replayed ? 0xffffff : 0xe2e8f0,
        alpha: st.replayed ? 0.95 : 0.72,
      });
    }
    for (const pt of ctrl.mujinkafuQ.intersections) {
      g.circle(pt.x, pt.y, 12).stroke({ width: 2.4, color: 0xf43f5e, alpha: 0.95 });
    }
  }

  // 10. Crisp Transient Slash Trails
  for (const sl of ctrl.slashes) {
    const a = Math.max(0, sl.life / sl.maxLife);
    g.moveTo(sl.x1, sl.y1).lineTo(sl.x2, sl.y2).stroke({ width: sl.width * a, color: sl.color, alpha: 0.42 * a, cap: 'round' });
    g.moveTo(sl.x1, sl.y1).lineTo(sl.x2, sl.y2).stroke({ width: Math.max(2, sl.width * 0.34 * a), color: 0xffffff, alpha: 0.96 * a, cap: 'round' });
  }

  // 11. Projectiles (Real Curved Swords, Daggers, Javelin Spear, Wind Cyclones, Pouches, Bullets!)
  for (const p of ctrl.projectiles) {
    if (p.trail.length >= 2) {
      const tail = p.trail[0];
      g.moveTo(tail.x, tail.y).lineTo(p.x, p.y).stroke({ width: p.radius * 0.95, color: p.color, alpha: 0.36, cap: 'round' });
    }
    if (p.kind === 'sword') {
      daiRnd_drawCurvedBladeShape(ctrl, g, p.x, p.y, p.angle, 56, p.color, p.coreColor);
    } else if (p.kind === 'spear') {
      const ux = Math.cos(p.angle);
      const uy = Math.sin(p.angle);
      const nx = -uy;
      const ny = ux;
      g.moveTo(p.x - ux * 58, p.y - uy * 58).lineTo(p.x + ux * 36, p.y + uy * 36).stroke({ width: 4.5, color: 0xffffff, alpha: 0.98, cap: 'round' });
      g.poly([p.x + ux * 48, p.y + uy * 48, p.x + ux * 14 + nx * 10, p.y + uy * 14 + ny * 10, p.x + ux * 14 - nx * 10, p.y + uy * 14 - ny * 10]).fill({ color: 0xfef08a, alpha: 0.96 });
    } else if (p.kind === 'dagger') {
      const ux = Math.cos(p.angle);
      const uy = Math.sin(p.angle);
      g.moveTo(p.x - ux * 18, p.y - uy * 18).lineTo(p.x + ux * 18, p.y + uy * 18).stroke({ width: 4, color: p.coreColor, alpha: 0.96, cap: 'round' });
    } else if (p.kind === 'cyclone') {
      for (let c = 0; c < 4; c++) {
        g.ellipse(p.x, p.y - 35 + c * 22, 14 + c * 8, 6).stroke({ width: 2.5, color: 0xbef264, alpha: 0.88 });
      }
    } else {
      g.circle(p.x, p.y, p.radius * 0.72).fill({ color: p.coreColor, alpha: 0.96 });
      g.circle(p.x, p.y, p.radius).stroke({ width: 2, color: p.color, alpha: 0.85 });
    }
  }
  ctrl.newHeroes.render(g);
  ctrl.wave2Heroes.render(g, ctx.ai.x, ctx.ai.y, ctx.clock);
}
