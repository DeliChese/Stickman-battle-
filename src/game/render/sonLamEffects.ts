import type { Graphics } from 'pixi.js';
import type { SonLamFx } from '../heroes/sonLam';

const GOLD = 0xf7c468;
const IVORY = 0xfff3cf;

function arrow(g: Graphics, x: number, y: number, angle: number, giant: boolean, clock: number): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const length = giant ? 255 : 54;
  const size = giant ? 4.2 : 1;
  const p = (along: number, across: number): [number, number] =>
    [x + along * cos - across * sin, y + along * sin + across * cos];
  if (giant) {
    for (const sign of [-1, 1]) {
      const flutter = Math.sin(clock * 29 + sign) * 12;
      g.moveTo(...p(-26, sign * 7))
        .bezierCurveTo(...p(-128, sign * 38), ...p(-197, sign * 19 + flutter), ...p(-390, sign * 10 + flutter))
        .stroke({ color: GOLD, width: 8, alpha: 0.24 });
      g.moveTo(...p(-59, sign * 21))
        .quadraticCurveTo(...p(-150, sign * 47), ...p(-280, sign * 53 + flutter))
        .stroke({ color: IVORY, width: 2, alpha: 0.64 });
    }
  }
  g.moveTo(...p(-length, 0)).lineTo(...p(-8 * size, 0))
    .stroke({ color: giant ? 0x4b211d : 0x292021, width: size * 4.2, cap: 'round' })
    .moveTo(...p(-length, -0.7 * size)).lineTo(...p(-11 * size, -0.7 * size))
    .stroke({ color: GOLD, width: size * 1.55 });
  for (const sign of [-1, 1]) {
    const tail = -length + 2 * size;
    g.moveTo(...p(tail, 0))
      .quadraticCurveTo(...p(tail - 5 * size, sign * 10 * size), ...p(tail - 2 * size, sign * 7 * size))
      .quadraticCurveTo(...p(tail + 14 * size, sign * 9 * size), ...p(tail + 22 * size, 0))
      .closePath().fill({ color: sign < 0 ? IVORY : GOLD, alpha: 0.92 });
    for (let i = 0; i < 4; i++) {
      g.moveTo(...p(tail + i * 4 * size, sign * 5 * size))
        .lineTo(...p(tail + (i * 4 + 5) * size, 0))
        .stroke({ color: 0x946139, width: size * 0.65, alpha: 0.7 });
    }
  }
  g.moveTo(...p(6 * size, 0))
    .quadraticCurveTo(...p(-10 * size, -3 * size), ...p(-15 * size, -7 * size))
    .lineTo(...p(-11 * size, 0))
    .lineTo(...p(-15 * size, 7 * size))
    .quadraticCurveTo(...p(-10 * size, 3 * size), ...p(6 * size, 0))
    .closePath().fill({ color: 0xb66f39 }).stroke({ color: IVORY, width: size * 0.9 });
  g.moveTo(...p(-11 * size, 0)).lineTo(...p(6 * size, 0)).stroke({ color: IVORY, width: size * 0.85 });
}

function feathers(g: Graphics, x: number, y: number, hawk: boolean, diving: boolean, angle: number, clock: number): void {
  const hue = hawk ? GOLD : 0xb7a5ff;
  const ink = hawk ? 0x332022 : 0x252338;
  const wingbeat = Math.sin(clock * (diving ? 24 : 9));
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const p = (u: number, v: number): [number, number] =>
    [x + u * cos - v * sin, y + u * sin + v * cos];
  for (const side of [-1, 1]) {
    const lift = wingbeat * 11;
    const wing = (u: number, v: number) => p(u - lift * Math.abs(v) / 43, v * side);
    g.moveTo(...wing(5, 4))
      .bezierCurveTo(...wing(17, 15), ...wing(12, 26), ...wing(-8, 43))
      .quadraticCurveTo(...wing(-6, 31), ...wing(-18, 25))
      .quadraticCurveTo(...wing(-12, 13), ...wing(-8, 5))
      .closePath().fill({ color: ink, alpha: 0.97 }).stroke({ color: hue, width: 1.8 });
    for (let i = 0; i < 6; i++) {
      const v = 12 + i * 4.8;
      g.moveTo(...wing(4 + i * 0.8, v - 3))
        .quadraticCurveTo(...wing(1 - i, v + 5), ...wing(-18 + i * 1.4, v + 3))
        .quadraticCurveTo(...wing(-10, v), ...wing(-4, v - 5))
        .stroke({ color: i % 2 === 0 ? hue : IVORY, width: i > 3 ? 1.3 : 0.9, alpha: 0.78 });
    }
  }
  g.moveTo(...p(-22, -7)).quadraticCurveTo(...p(-14, -4), ...p(-10, -4))
    .quadraticCurveTo(...p(-1, -10), ...p(7, -7)).quadraticCurveTo(...p(15, -7), ...p(17, 0))
    .quadraticCurveTo(...p(13, 7), ...p(6, 7)).quadraticCurveTo(...p(-5, 8), ...p(-10, 4))
    .lineTo(...p(-22, 7)).lineTo(...p(-17, 0)).closePath()
    .fill(ink).stroke({ color: hue, width: 1.55 });
  g.moveTo(...p(13, -3)).quadraticCurveTo(...p(22, -2), ...p(18, 3))
    .lineTo(...p(13, 1)).closePath().fill(IVORY);
  for (const side of [-1, 1]) g.circle(...p(10, side * 3.6), hawk ? 1.1 : 1.75).fill(IVORY);
  if (diving) {
    for (const side of [-1, 1]) {
      g.moveTo(...p(0, side * 15)).bezierCurveTo(...p(-32, side * 23), ...p(-46, side * 4), ...p(-96, side * 14))
        .stroke({ color: hue, width: 2.8, alpha: 0.55 });
    }
  }
}

function wolf(g: Graphics, x: number, y: number, clock: number): void {
  const tail = Math.sin(clock * 4) * 4;
  g.moveTo(x - 7, y + 5)
    .quadraticCurveTo(x - 24, y + 14, x - 36, y - 1 + tail)
    .quadraticCurveTo(x - 24, y + 6, x - 17, y - 4)
    .quadraticCurveTo(x - 10, y - 12, x + 4, y - 8)
    .lineTo(x + 11, y - 21).lineTo(x + 16, y - 12)
    .quadraticCurveTo(x + 24, y - 11, x + 26, y - 6)
    .lineTo(x + 33, y - 4).quadraticCurveTo(x + 32, y + 2, x + 23, y + 1)
    .quadraticCurveTo(x + 19, y + 5, x + 14, y + 6)
    .lineTo(x + 16, y + 16).lineTo(x + 10, y + 17).lineTo(x + 6, y + 7)
    .quadraticCurveTo(x - 1, y + 10, x - 9, y + 5)
    .lineTo(x - 14, y + 17).lineTo(x - 21, y + 17).lineTo(x - 15, y + 4)
    .closePath().fill(0x182a22).stroke({ width: 1.7, color: 0x99d2a0 });
  for (let i = 0; i < 5; i++) {
    g.moveTo(x + 1 + i * 3, y - 8 + i)
      .quadraticCurveTo(x + 9 + i * 2, y - 4 + i, x + 6 + i * 2, y + 5)
      .stroke({ color: 0x609b78, width: 1.1, alpha: 0.8 });
  }
  g.ellipse(x + 22, y - 6, 2.2, 1.1).fill(0xdfffbb);
}

function vine(g: Graphics, x: number, y: number, spread: number, bramble: boolean, clock: number): void {
  for (let i = -3; i <= 3; i++) {
    const dx = i * spread / 3;
    const stem = x + dx;
    const top = y - (bramble ? 100 : 74) + Math.abs(i) * 9;
    const curl = stem + Math.sin(clock * 5 + i) * 7;
    g.moveTo(stem - 10, y + 3).bezierCurveTo(stem + 19, y - 19, stem - 24, top + 22, curl, top)
      .stroke({ color: 0x25452c, width: 8, cap: 'round' })
      .moveTo(stem - 10, y + 3).bezierCurveTo(stem + 19, y - 19, stem - 24, top + 22, curl, top)
      .stroke({ color: 0x9ed96e, width: 2, cap: 'round' });
    for (let j = 1; j <= 3; j++) {
      const leafY = top + j * 17;
      const sign = (i + j) % 2 === 0 ? 1 : -1;
      g.moveTo(stem - 5, leafY).quadraticCurveTo(stem + sign * 5, leafY - 13, stem + sign * 17, leafY - 16)
        .quadraticCurveTo(stem + sign * 16, leafY - 4, stem - 5, leafY).fill({ color: 0x83ba5a, alpha: 0.8 });
    }
  }
}

export function drawSonLamEffect(g: Graphics, effect: SonLamFx, clock: number): void {
  if (effect.shape === 'ridge') return; // The arena draws the deforming ground.
  const { x, y, shape } = effect;
  if (shape === 'mask') {
    for (let i = 0; i < 3; i++) {
      const angle = clock * 2 + i * Math.PI * 2 / 3;
      const mx = x + Math.cos(angle) * 47;
      const my = y + Math.sin(angle) * 22;
      g.ellipse(mx, my, 13, 16).fill(0xfff1cf).stroke({ color: 0xec4899, width: 2 });
      g.circle(mx - 5, my - 3, 2).fill(0x2a1835).circle(mx + 5, my - 3, 2).fill(0x2a1835);
      g.moveTo(mx - 6, my + 4).quadraticCurveTo(mx, my + 12, mx + 6, my + 4).stroke({ color: 0xc02666, width: 2 });
    }
    return;
  }
  if (shape === 'stage') {
    g.ellipse(x, y, 315, 44).fill({ color: 0x45112f, alpha: 0.65 }).stroke({ color: 0xf9a8d4, width: 4 });
    g.moveTo(x - 305, y).lineTo(x - 305, y - 245).lineTo(x + 305, y - 245).lineTo(x + 305, y)
      .stroke({ color: 0xf472b6, width: 5, alpha: 0.8 });
    for (let i = -3; i <= 3; i++) g.circle(x + i * 90, y - 245, 7).fill(0xfde68a);
    return;
  }
  if (shape === 'clown') {
    g.circle(x, y - 94, 20).fill(0xffe4cf).stroke({ color: 0x7e22ce, width: 3 });
    g.circle(x - 7, y - 98, 3).fill(0x111827).circle(x + 7, y - 98, 3).fill(0x111827);
    g.circle(x, y - 91, 5).fill(0xef4444);
    g.moveTo(x - 9, y - 84).quadraticCurveTo(x, y - 75, x + 9, y - 84).stroke({ color: 0xbe123c, width: 3 });
    g.poly([x - 16, y - 110, x, y - 142, x + 16, y - 110]).fill(0xa855f7);
    g.moveTo(x, y - 73).lineTo(x, y - 35).moveTo(x - 26, y - 60).lineTo(x + 26, y - 60)
      .moveTo(x, y - 35).lineTo(x - 18, y - 4).moveTo(x, y - 35).lineTo(x + 18, y - 4)
      .stroke({ color: 0xf0abfc, width: 7, cap: 'round' });
    return;
  }
  if (shape === 'balloon' || shape === 'candy') {
    if (shape === 'balloon') {
      g.ellipse(x, y, 12, 16).fill(0xfb7185).moveTo(x, y + 16).quadraticCurveTo(x + 9, y + 25, x, y + 35)
        .stroke({ color: 0xffe4e6, width: 1 });
    } else {
      g.circle(x, y, 10).fill(0xfde68a).stroke({ color: 0xec4899, width: 4 });
      g.moveTo(x - 8, y).lineTo(x - 19, y - 7).lineTo(x - 19, y + 7).closePath().fill(0xec4899);
      g.moveTo(x + 8, y).lineTo(x + 19, y - 7).lineTo(x + 19, y + 7).closePath().fill(0xec4899);
    }
    return;
  }
  if (shape === 'aim' || shape === 'link') {
    const end = effect.end;
    const dx = end.x - x;
    const dy = end.y - y;
    if (shape === 'aim') {
      const angle = Math.atan2(dy, dx);
      for (let i = 1; i < 47; i++) {
        const t = i / 47;
        const px = x + dx * t;
        const py = y + dy * t;
        g.moveTo(px, py).lineTo(px + Math.cos(angle) * 13, py + Math.sin(angle) * 13)
          .stroke({ color: GOLD, width: i < 5 ? 2.6 : 1.4, alpha: 0.8 - t * 0.56 });
      }
      g.circle(x, y, 17 + Math.sin(clock * 10) * 2).stroke({ color: IVORY, width: 1.4, alpha: 0.75 });
    } else {
      for (let i = -1; i <= 1; i++) {
        const wave = 13 * Math.sin(clock * 12 + i * 1.9);
        g.moveTo(x, y).bezierCurveTo(x + dx / 3, y + dy / 3 + wave, x + dx * 0.67, y + dy * 0.67 - wave, end.x, end.y)
          .stroke({ color: i === 0 ? 0xfcf2ff : 0xb7a5ff, width: i === 0 ? 2.4 : 4.6, alpha: i === 0 ? 0.94 : 0.54 });
      }
      for (let i = 0; i < 7; i++) {
        const t = (clock * 0.8 + i / 7) % 1;
        g.ellipse(x + dx * t, y + dy * t, 5.8, 2.4).fill({ color: 0xf1ccff, alpha: 0.82 });
      }
    }
    return;
  }
  if (shape === 'bramble' || shape === 'roots') {
    vine(g, x, y, effect.radius, shape === 'bramble', clock);
    if (shape === 'bramble') g.rect(x - 23, y - 110, 46 * (effect.hp ?? 1), 3).fill(0xc0f46f);
    return;
  }
  if (shape === 'arrow' || shape === 'piercingArrow') {
    arrow(g, x, y, effect.angle ?? 0, shape === 'piercingArrow', clock);
    return;
  }
  if (shape === 'seed') {
    g.moveTo(x - 10, y + 3).quadraticCurveTo(x - 4, y - 10, x + 7, y - 1)
      .quadraticCurveTo(x + 4, y + 8, x - 10, y + 3).fill(0xc0f46f);
    return;
  }
  if (shape === 'seedMark' || shape === 'huntMark') {
    const color = shape === 'huntMark' ? GOLD : 0xc0f46f;
    g.moveTo(x - 9, y - 3).quadraticCurveTo(x - 2, y - 11, x, y + 7)
      .quadraticCurveTo(x + 2, y - 11, x + 9, y - 3).stroke({ color, width: 1.8 });
    return;
  }
  if (!('hp' in effect)) return;
  if (shape === 'wolf') wolf(g, x, y, clock);
  else feathers(g, x, y, shape !== 'owl', shape === 'hawkDive',
    ('angle' in effect ? effect.angle : undefined) ?? Math.sin(clock * 2) * 0.09, clock);
  const color = shape === 'owl' ? 0xb7a5ff : shape === 'wolf' ? 0x9ecd82 : GOLD;
  g.roundRect(x - 18, y - 29, 36, 3, 1.5).fill(0x39364d);
  g.roundRect(x - 18, y - 29, 36 * (effect.hp ?? 1), 3, 1.5).fill(color);
  if ('selected' in effect && effect.selected) g.circle(x, y - 36, 3).fill(color);
}

