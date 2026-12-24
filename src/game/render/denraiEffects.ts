import type { Graphics } from 'pixi.js';
import type { BlinkBeam, RenderableLockOn } from '../vfx';

export interface HighNoonTrace {
  index: number;
  scale: number;
  brass: number;
}

export function drawCylinderSight(g: Graphics, sight: RenderableLockOn) {
  const { x, y, progress, shots, palette } = sight;
  const radius = 52 - progress * 19;
  const step = Math.PI / 3;
  const angle = (1 - progress) * step - Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = angle + step * i;
    const dx = Math.cos(a), dy = Math.sin(a);
    const active = shots > 0 && i === (shots - 1) % 6;
    const color = active ? palette.slashCore : palette.slashMid;
    const r = active ? radius + 4 : radius;
    const cx = x + dx * r, cy = y + dy * r;
    g.moveTo(x + Math.cos(a - 0.4) * r, y + Math.sin(a - 0.4) * r)
      .arc(x, y, r, a - 0.4, a + 0.4).stroke({ color, width: active ? 3 : 1.6, alpha: 0.86 });
    g.circle(cx, cy, active ? 4.5 : 3).fill({ color: active ? color : palette.core, alpha: 0.95 })
      .stroke({ color, width: 1.4, alpha: 0.9 });
    g.moveTo(x + dx * (r - 6), y + dy * (r - 6)).lineTo(x + dx * (r - 11), y + dy * (r - 11))
      .stroke({ color: palette.slashCore, alpha: 0.8, width: 1.5 });
  }
}

export function drawHighNoonTrace(g: Graphics, b: BlinkBeam, shot: HighNoonTrace) {
  const { x1: x, y1: y, x2, y2, coreColor, color } = b;
  const t = b.life / b.maxLife;
  const fade = (1 - t) ** 1.5;
  const k = Math.min(1.4, Math.max(0.4, shot.scale));
  const angle = Math.atan2(y2 - y, x2 - x);
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const side = shot.index % 2 ? -1 : 1;
  const nx = -dy * side, ny = dx * side;
  // The whole hitscan line appears immediately. Only the engraved edges travel.
  g.moveTo(x,y).lineTo(x2,y2).stroke({ color: shot.brass, width: 12*k, alpha: fade * 0.29 });
  g.moveTo(x,y).lineTo(x2,y2).stroke({ color, width: 5*k, alpha: fade * 0.73 });
  g.moveTo(x,y).lineTo(x2,y2).stroke({ color: coreColor, width: 2, alpha: 1-t });
  for (let i = 0; i < (k < 0.8 ? 1 : 4); i++) {
    const d = 42 + 170 * i + 260 * t;
    const h = (i % 2 ? -1 : 1) * (4 + 7*t);
    const ax = x + dx*d + nx*h, ay = y + dy*d + ny*h;
    g.moveTo(ax,ay).lineTo(ax + dx*73,ay + dy*73).stroke({ color, width: 1.5, alpha: fade });
  }
  // A foreshortened brass shock front wraps the tracer, perpendicular to its axis.
  if (k >= 0.8) {
    const d = 25 + 72*t;
    const cx = x + d*dx, cy = y + d*dy;
    const radius = (9 + 15*t)*k;
    for (const sign of [-1,1]) {
      g.moveTo(cx+nx*radius*sign,cy+ny*radius*sign)
        .quadraticCurveTo(cx+dx*radius*0.68*sign,cy+dy*radius*0.68*sign,cx-nx*radius*sign,cy-ny*radius*sign)
        .stroke({ color: sign === 1 ? color : coreColor, width: 1.8, alpha: fade*0.95 });
      g.moveTo(cx+nx*radius*sign,cy+ny*radius*sign)
        .lineTo(cx+nx*radius*sign-dx*23,cy+ny*radius*sign-dy*23)
        .stroke({ color, width: 1.2, alpha: fade });
    }
  }
  const size = k * (1-t);
  const point = (u: number, v: number) => [x + (u*dx + v*nx)*size, y + (u*dy + v*ny)*size];
  g.poly([...point(-3,0), ...point(16,-10), ...point(11,-3), ...point(51,0),
    ...point(11,3), ...point(16,10)]).fill({ color: coreColor, alpha: 1-t });
  g.circle(x,y, 6+14*t).stroke({ color, width: 3*size, alpha: fade });
  if (k >= 0.8) {
    const [cx,cy] = point(-8-36*t, -8-28*t);
    g.moveTo(cx,cy).lineTo(cx+5*nx,cy+5*ny).stroke({ color, width: 2.8, alpha: 1-t });
  }
}
