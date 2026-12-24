import type { Graphics } from 'pixi.js';
import type { ExpansionMapId } from '../../types/mapExpansion';
import { createSeededRng } from '../features/terrainGenerator';

export const EXPANSION_PALETTES = {
  map6: { sky: [0x030c21, 0x164865, 0x57969e], mist: 0x7dd3fc, dark: 0x081c32, stone: 0x143652, light: 0x8bf7eb, particleStyle: 'snow' },
  map7: { sky: [0x140f23, 0x633039, 0xc5643e], mist: 0xc97051, dark: 0x1d101e, stone: 0x391d2b, light: 0xff9257, particleStyle: 'ash' },
  map8: { sky: [0x060821, 0x302654, 0x704689], mist: 0x9674db, dark: 0x100e29, stone: 0x231b43, light: 0xd8afff, particleStyle: 'star' },
  map9: { sky: [0x1b0b07, 0x5c2312, 0xb8581f], mist: 0xf59e0b, dark: 0x1c0d08, stone: 0x3b1b0f, light: 0xfde047, particleStyle: 'ash' },
  map10: { sky: [0x051426, 0x183f5e, 0x4b7f9e], mist: 0x67e8f9, dark: 0x091a2e, stone: 0x18344c, light: 0xe0f2fe, particleStyle: 'snow' },
  map11: { sky: [0x15040d, 0x450b24, 0x881337], mist: 0xf43f5e, dark: 0x1a0610, stone: 0x340c1f, light: 0xfda4af, particleStyle: 'star' },
  map12: { sky: [0x030308, 0x121324, 0x2a2b4a], mist: 0xcbd5e1, dark: 0x06060e, stone: 0x17182b, light: 0xf8fafc, particleStyle: 'star' },
} as const;

// Coordinates are local to each scrolling plane. Overdraw covers both ends of
// the 176 m stage even during the wide camera used by ultimates.
export function drawExpansionBackdrop(id: ExpansionMapId, seed: number, ground: number,
  far: Graphics, mid: Graphics, near: Graphics): void {
  const rng = createSeededRng(seed);
  const { mist, dark, stone, light } = EXPANSION_PALETTES[id];
  const ice = id === 'map6' || id === 'map10';
  const shrine = id === 'map8' || id === 'map11' || id === 'map12';
  const horizon = ground - 160;
  const orb = ground - 418;
  const cx = 210 + rng() * 96;
  for (let i = 0; i < 240; i++) {
    far.circle(rng() * 4200 - 2100, rng() * 770 - 450, rng() * 1.6 + 0.4)
      .fill({ color: light, alpha: rng() * 0.45 + 0.1 });
  }
  for (let r = 240; r > 58; r -= 17) far.circle(cx, orb, r).fill({ color: light, alpha: 0.024 });
  if (ice) {
    // Cascading aurora curtains, cut-glass peaks and stepped ice citadels.
    for (let x = -2000; x < 2000; x += 12) {
      const y = orb + 45 * Math.sin(x / 201) + 22 * Math.cos(x / 83);
      const a = rng() * 0.06;
      const h = 120 + 60 * Math.sin(x / 130);
      far.moveTo(x, y).lineTo(x + 35, y - h).stroke({ color: light, alpha: 0.06 + a, width: 13 });
      far.moveTo(x, y).lineTo(x + 8, y - h * 0.22).stroke({ color: light, alpha: 0.09, width: 13 });
    }
    far.circle(cx, orb, 57).fill({ color: 0xd6ffff, alpha: 0.56 });
    far.circle(cx + 19, orb - 9, 52).fill(0x265774);
  } else if (shrine) {
    // Eclipsed star and suspended armillary rings.
    far.circle(cx, orb, 68).fill(0x100d2b).stroke({ color: light, width: 3, alpha: 0.78 });
    for (const r of [84, 98, 126]) far.circle(cx, orb, r).stroke({ width: 1.5, color: light, alpha: 0.36 });
    far.ellipse(cx, orb, 187, 22).stroke({ color: light, width: 2, alpha: 0.5 });
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * i / 6;
      far.rect(cx + Math.cos(a) * 98 - 3, orb + Math.sin(a) * 98 - 3, 6, 6).fill(light);
    }
  } else {
    far.circle(cx, orb, 79).fill({ color: 0xffb567, alpha: 0.58 });
    for (let i = 0; i < 45; i++) {
      far.ellipse(rng() * 3600 - 1800, orb - 165 + rng() * 295, 80 + rng() * 260, 4 + rng() * 15)
        .fill({ color: stone, alpha: 0.36 });
    }
  }
  for (let x = -3000; x < 3300; x += 192) {
    const y = horizon - 40 - rng() * 180;
    if (shrine) {
      const w = 20 + rng() * 80;
      far.poly([x-w,y,x+w,y,x+w*0.4,y+28,x-12,y+85,x-30,y+26]).fill({ color: stone, alpha: 0.63 });
      far.moveTo(x-w,y).lineTo(x+w,y).stroke({ color: light, alpha: 0.42, width: 2 });
    } else {
      far.poly([x-330,ground,x-67,y+65,x,y,x+85,y+115,x+108,y+107,x+340,ground]).fill(stone);
      far.poly([x,y,x+85,y+115,x+40,y+84,x+31,y+99]).fill({ color: light, alpha: ice ? 0.38 : 0.17 });
    }
  }
  for (let x = -3700; x < 4250; x += 320) {
    const y = horizon - 30 - rng() * 174;
    if (ice) {
      mid.rect(x-4,y+94,330,540).fill(stone);
      for (let i = 0; i < 5; i++) {
        const tx = x + i * 50;
        const top = y + (i % 2 ? 74 : 0) - rng() * 65;
        mid.rect(tx, top, 46, 535).fill(stone);
        mid.poly([tx-6,top,tx+23,top-83,tx+52,top]).fill(dark);
        mid.poly([tx+23,top-83,tx+52,top,tx+33,top]).fill({ color: mist, alpha: 0.46 });
        mid.rect(tx+19,top+16,6,28).fill({ color: light, alpha: 0.6 });
        mid.rect(tx-4,top,54,3).rect(tx-1,top+52,48,3).fill({ color: mist, alpha: 0.45 });
        for (let j=0; j<3; j++) {
          const wx = tx + 7 + j * 11;
          mid.poly([wx,top+76,wx+3,top+68,wx+6,top+76,wx+6,top+89,wx,top+89])
            .fill({color: light, alpha: 0.12 + rng() * 0.36});
        }
        mid.rect(tx+37,top,9,460).fill({ color: dark, alpha: 0.58 });
      }
    } else if (shrine) {
      const top = y + 35;
      mid.rect(x-30, top-16, 261, 2).fill({ color: light, alpha: 0.36 });
      mid.rect(x,top,37,520).rect(x+168,top,37,520).fill(stone);
      mid.rect(x-18,top,241,16).rect(x-5,top+35,215,7).fill(dark);
      mid.poly([x-47,top-30,x+98,top-16,x+252,top-30,x+223,top,x-20,top]).fill(stone);
      mid.circle(x+102,top+87,27).stroke({ width: 2, color: light, alpha: 0.38 });
      mid.moveTo(x+102,top+4).lineTo(x+102,top+139).stroke({ color: light, alpha: 0.4, width: 2 });
    } else {
      const summit = x + 20 + rng() * 90;
      const rim = 40 + rng() * 95;
      const fault = summit + rim * 0.54;
      mid.poly([x-110,ground,x-21,y+125,summit,y,summit+rim,y+8,x+240,y+120+rng()*90,x+340,ground]).fill(stone);
      mid.poly([summit,y,summit+rim,y+8,fault+4,y+16,fault+16,y+55,fault-28,y+108,fault+7,y+53,fault-6,y+18])
        .fill({ color: light, alpha: 0.69 });
      mid.poly([summit,y,summit-25,y+101,x-60,ground,x-21,y+125]).fill({color: dark,alpha: 0.52});
      if (rng() > 0.38) {
        for (let i=0; i<9; i++) {
          mid.ellipse(fault+i*17,y-14*i,22+i*14,15+i*4).fill({ color: stone, alpha: 0.14 });
        }
        for (let j=0; j<18; j++) mid.circle(fault+rng()*70-28,y-rng()*65,0.6+rng()*1.7)
          .fill({ color: light, alpha: rng()*0.7 });
      }
    }
  }
  near.rect(-4600,ground-35,10400,620).fill(dark);
  let previousPost = ground - 85;
  for (let x = -4600; x < 5800; x += 157) {
    const top = ground - 50 - rng() * 126;
    if (shrine) {
      near.rect(x,top,32,253).rect(x-7,top,46,12).fill(dark);
      near.moveTo(x-141,previousPost+8).quadraticCurveTo(x-60,ground+20,x+16,top+8).stroke({ color: dark, width: 4 });
      previousPost = top;
    } else {
      near.poly([x-60,ground,x+23,top,x+58,top+16,x+196,ground]).fill(dark);
      near.poly([x+23,top,x+58,top+16,x+82,ground-24]).fill({color: mist, alpha: 0.09});
    }
  }
}
