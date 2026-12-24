import { LEGENDARY_ART, type ArtZone } from '../heroes/legendaryArts';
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
  state?: FighterState,
  zone?: ArtZone,
  progress = 0
): void {
  if (zone && state === 'skillE') {
    const { x, y, endX, endY, radius } = zone;
    const charge = Math.min(1, progress * (LEGENDARY_ART.windup + LEGENDARY_ART.recovery) / LEGENDARY_ART.windup);
    const a = Math.atan2(endY - y, endX - x);
    const nx = -Math.sin(a) * radius, ny = Math.cos(a) * radius;
    const edge = { width: 2, color: palette.outline, alpha: alpha * (0.46 + charge * 0.44) };
    if (hero === 'mogolle' || hero === 'ruanguang' || (endX === x && endY === y)) {
      gl.circle(x, y, radius).stroke(edge);
      const solar = hero === 'ruanguang';
      const n = solar ? 12 : 5;
      for (let i=0; i<n; i++) {
        const angle = i*Math.PI*2/n + charge*(solar ? 0.26 : -1.25);
        const u=Math.cos(angle), v=Math.sin(angle);
        const far = radius-4, near = far - (solar && i%2 === 0 ? 28 : 12);
        gl.poly([x+u*far,y+v*far, x+u*(far-6)-5*v,y+v*(far-6)+5*u,
          x+u*near,y+v*near, x+u*(far-6)+5*v,y+v*(far-6)-5*u]).fill(edge);
        if (hero === 'mogolle') {
          const r=radius*(1-charge);
          gl.moveTo(x+u*near,y+v*near).quadraticCurveTo(x-v*near,y+u*near,x-v*r,y+u*r)
            .stroke({...edge,alpha:edge.alpha*0.45});
        }
      }
      gl.circle(x, y, radius * (hero === 'mogolle' ? 1 - charge : charge)).stroke({ ...edge, alpha: edge.alpha * 0.48 });
    } else {
      gl.poly([x + nx, y + ny, endX + nx, endY + ny, endX - nx, endY - ny, x - nx, y - ny]).stroke(edge);
      const dx=endX-x, dy=endY-y;
      const cx=x+dx*charge, cy=y+dy*charge;
      if (hero === 'onukatome') {
        // Diamond marks the guaranteed critical distance (6 m).
        const mx=x+dx/2, my=y+dy/2;
        gl.poly([mx-nx,my-ny,mx+dx*0.024,my+dy*0.024,mx+nx,my+ny,mx-dx*0.024,my-dy*0.024]).stroke(edge);
        gl.moveTo(x,y).lineTo(cx,cy).stroke(edge);
        for (let i=0; i<3; i++) {
          const ax=cx-i*dx*0.028, ay=cy-i*dy*0.028;
          gl.moveTo(ax-dx*0.02+nx*0.38,ay-dy*0.02+ny*0.38).lineTo(ax,ay)
            .lineTo(ax-dx*0.02-nx*0.38,ay-dy*0.02-ny*0.38).stroke(edge);
        }
      } else {
        for (const side of [-1,1]) {
          gl.moveTo(x+nx*side,y+ny*side).lineTo(cx+nx*side*(1-2*charge),cy+ny*side*(1-2*charge)).stroke(edge);
          gl.moveTo(cx,cy).lineTo(cx-dx*0.15+nx*side,cy-dy*0.15+ny*side).stroke(edge);
        }
      }
    }
  }

  const pulse = 0.5 + 0.5 * Math.sin(clock * 5.2);

  const flare = state === 'skillQ' ? Math.sin(progress * Math.PI) : 0;
  const { x: hx, y: hy } = j.head;
  const fx = facing * s;
  if (flare > 0) {
    const cx=j.chest.x, cy=j.chest.y, r=(39+32*flare)*s;
    const ink={color:palette.outline,alpha:0.7*flare*alpha};
    const count = {mogolle:3, onukatome:9, ruanguang:12, shurunji:7}[hero];
    if (hero !== 'shurunji') gl.circle(cx,cy,r).stroke({...ink,width:2*s});
    for (let i=0; i<count; i++) {
      const a = Math.PI*2*i/count + progress*1.8;
      const u=Math.cos(a),v=Math.sin(a);
      const px=cx+r*u, py=cy+r*v;
      if (hero === 'shurunji') {
        gl.poly([px,py,px-6*v*s,py+6*u*s,cx+r*v*1.35,cy-r*u*1.35]).fill(ink);
      } else if (hero === 'mogolle') {
        gl.circle(px,py,8*s).fill(ink);
        gl.moveTo(px,py).quadraticCurveTo(cx-u*r,cy-v*r,cx-v*r,cy+u*r).stroke({...ink,width:1.6*s});
      } else if (hero === 'ruanguang') {
        gl.poly([px-5*v*s,py+5*u*s,cx+r*u*1.53,cy+r*v*1.53,
          px+5*v*s,py-5*u*s,cx+r*u*0.82,cy+r*v*0.82]).fill(ink);
      } else {
        gl.poly([px,py+12*s,px-5*s,py,px,py-21*s,px+5*s,py]).fill(ink);
      }
    }
  }
  drawRegalia(bd, j, facing, s, hero, pulse, alpha);
  // A narrow visor gives even the smallest pose a readable facing.
  bd.moveTo(hx + fx * 2, hy + s).lineTo(hx + fx * 9, hy - 2 * s)
    .stroke({ color: 0xffffff, width: 2.4 * s, alpha });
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

    const crownX = j.head.x, crownY = j.head.y - 9 * s;
    bd.poly([crownX - 12*fx, crownY + 4*s, crownX - 16*fx, crownY - 11*s,
      crownX - 5*fx, crownY - 5*s, crownX, crownY - 18*s, crownX + 5*fx, crownY - 5*s,
      crownX + 14*fx, crownY - 10*s, crownX + 10*fx, crownY + 3*s])
      .fill({ color: 0xb44813, alpha }).stroke({ width: 1.6*s, color: 0xffe7a0, alpha });
    bd.circle(crownX, crownY - 4*s, 3*s).fill({ color: 0xfff4be, alpha });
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
    for (const side of [-1, 1]) {
      const points = [82,0, 49,side*14, 33,side*24, 47,side*24, 60,side*17, 58,side*11, 71,side*8];
      for (let i=0;i<points.length;i+=2) {
        const u=points[i], v=points[i+1];
        points[i]=hx+s*(u*cos+v*nx);
        points[i+1]=hy+s*(u*sin+v*ny);
      }
      bd.poly(points).fill({color:0xff8b18,alpha}).stroke({width:1.4*s,color:0xfff5b7,alpha});
    }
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
    bd.poly([tipX + cos*10*s,tipY + sin*10*s,bladeBaseX - nx*20*s,bladeBaseY - ny*20*s,
      bladeBaseX - nx*7*s - cos*14*s,bladeBaseY - ny*7*s - sin*14*s,bladeBaseX,bladeBaseY])
      .fill({ color: 0xc65311, alpha }).stroke({ width: 1.6*s, color: palette.slashCore, alpha });
    bd.circle(bladeBaseX,bladeBaseY,6*s).fill({color:0x971c16,alpha}).stroke({width:2*s,color:0xffcb3c,alpha});
    bd.circle(bladeBaseX,bladeBaseY,3*s).fill({color:0xfff2aa,alpha});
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

    for (const sign of [-1, 1]) {
      const tip = by + sign * 36 * s;
      bd.poly([bx,by, bx+fx*19,by+sign*29*s,bx+fx*8,by+sign*23*s,
        bx+fx*3,by+sign*30*s,topX,tip, bx+fx*4,by+sign*12*s])
        .fill({color:0x127ab0,alpha}).stroke({width:1.4*s,color:0x83faff,alpha});
      bd.poly([topX, tip, topX - fx * 10, tip + sign*9*s,
        topX + fx * 7, tip + sign*4*s, bx + fx * 8, by + sign*12*s])
        .fill({ color: 0x2463a2, alpha }).stroke({ width: 1.4*s, color: 0xb9f6ff, alpha });
    }
    bd.poly([midX+fx*28,midY,midX+fx*17,midY-4*s,midX+fx*17,midY+4*s]).fill({ color: 0xe0faff,alpha });
    bd.moveTo(j.handL.x,j.handL.y).lineTo(midX+fx*22,midY).stroke({width:1.4*s,color:0xa6ffff,alpha});
    bd.poly([bx+fx*4,by-6*s,bx+fx*9,by,bx+fx*4,by+6*s,bx-fx,by])
      .fill({color:0x27bcff,alpha}).stroke({width:1.5*s,color:0xe8ffff,alpha});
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

    bd.poly([hx - fx*13,hy - s*5,hx - fx*19,hy - s*24,hx - fx*3,hy - s*12,
      hx + fx*11,hy - s*20,hx + fx*12,hy - s*6,hx - fx*4,hy - s*2])
      .fill({color:0x4e0726,alpha}).stroke({ color:0xff849d,width:1.4*s,alpha });
    // Dual Phantom Twinblades (Right & Left hands)
    const drawTwinBlade = (hx: number, hy: number, ex: number, ey: number) => {
      const angle = Math.atan2(hy - ey, hx - ex);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const tipX = hx + cos * 56 * s;
      const tipY = hy + sin * 56 * s;
      const midX = hx + cos * 24 * s - sin * 6 * s * facing;
      const midY = hy + sin * 24 * s + cos * 6 * s * facing;
      bd.poly([hx,hy,midX-sin*5*s,midY+cos*5*s,tipX,tipY,midX+sin*3*s,midY-cos*3*s])
        .fill({color:0x5d092d,alpha}).stroke({width:1.5*s,color:0xff4172,alpha});
      bd.moveTo(hx-sin*7*s,hy+cos*7*s).lineTo(hx+sin*7*s,hy-cos*7*s)
        .stroke({width:2.2*s,color:0xff9095,alpha});
      bd.moveTo(hx, hy).quadraticCurveTo(midX, midY, tipX, tipY)
        .stroke({ width: 1.8 * s, color: 0xf43f5e, alpha: 0.95 * alpha });
      bd.moveTo(midX, midY).lineTo(tipX, tipY)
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

  bd.circle(j.handL.x,j.handL.y-8*s,6*s).fill({color:0x55259e,alpha}).stroke({width:1.5*s,color:0xffefaa,alpha});
  bd.ellipse(j.handL.x,j.handL.y-8*s,12*s,3*s).stroke({width:1.3*s,color:palette.outline,alpha});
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
  bd.moveTo(bookX-9*s,bookY-4*s).lineTo(bookX,bookY-s).lineTo(bookX+9*s,bookY-4*s)
    .moveTo(bookX,bookY-s).lineTo(bookX,bookY+9*s).stroke({width:1.5*s,color:0xfde4ae,alpha});
  // Glowing starlight crest above codex
  gl.circle(bookX, bookY - 12 * s, (4.2 + pulse * 1.6) * s).fill({ color: 0xfef08a, alpha: 0.92 * alpha });
  gl.circle(bookX, bookY - 12 * s, (9 + pulse * 3) * s).stroke({ width: 1.2 * s, color: 0xc084fc, alpha: 0.65 * alpha });
}

export function drawLegendaryMantle(
  g: Graphics, j: SkeletonJoints, facing: number, s: number, id: ArtZone['id'],
  clock: number, alpha: number, state?: FighterState
) {
  const { x, y } = j.neck;
  const wave = Math.sin(clock * 3.6) * 3;
  const spread = state === 'skillQ' ? 1.32 : state === 'run' ? 1.16 : 1;
  const facet = (points: number[], color: number, trim: number) => {
    for (let i = 0; i < points.length; i += 2) {
      points[i] = x + facing * points[i] * s * spread;
      points[i + 1] = y + points[i + 1] * s;
    }
    g.poly(points).fill({ color, alpha }).stroke({ width: 1.25*s, color: trim, alpha });
  };
  // Wing roots follow the neck. The outer feathers flex with the cast.
  switch (id) {
    case 'ruanguang': {
      facet([3,1,-15,0,-33,28,-73,53+wave,-43,49,-53,65+wave,-21,57,-11,64,5,28],0x731134,0xff8325);
      facet([-9,7,-40,42,-62,49+wave,-40,35,-25,12],0xe43418,0xff9b31);
      for (let i = 0; i < 4; i++) {
        const tx = -66 + i * 5, ty = -42 + i * 21 + wave;
        facet([-7,5,tx+19,ty+15,tx,ty,tx+10,ty+22,tx+18,ty+19,-20,21],0x9e2e12,0xffab25);
        facet([-13,8,tx+15,ty+16,tx,ty,tx+21,ty+12],0xff9821,0xffefab);
      }
      facet([-9,8,-27,4,-34,-20,-15,-6],0xe95818,0xffdb73);
      break;
    }
    case 'onukatome': {
      for (let i = 4; i >= 0; i--) {
        const tx = -70 + i*7, ty = -37 + i*19 + wave;
        facet([-2,10,tx+23,ty+7,tx,ty,tx+14,ty+23,tx+23,ty+21,-9,20],0x0e397e,0x69deff);
        facet([tx,ty,tx+19,ty+17,-10,12,tx+21,ty+8],0x19adf3,0xabeaff);
        facet([tx+12,ty+9,tx+21,ty+13,tx+30,ty+12],0xebffff,0x83ffff);
      }
      facet([-4,5,-22,-3,-45,-33,-21,-22],0x3570be,0xe3feff);
      break;
    }
    case 'shurunji':
      // Barbed shadow spines frame the two real swords below.
      for (let i=0;i<3;i++) {
        const tx = -56 - i*9, ty = -40 + i*34 + wave;
        facet([-5,0,tx+22,ty+4,tx,ty,tx+20,ty+17,tx+19,ty+11,-8,14],0x300c30,0xff3168);
        facet([tx,ty,tx+26,ty+11,tx+15,ty+10],0xb71651,0xff7581);
      }
      facet([-6,4,-35,-14+wave,-84,-7+wave,-58,1,-32,-4,-10,9],0xa61337,0xff4771);
      facet([1,2,-35,25,-71,34-wave,-44,21,-27,17],0x82072a,0xeb3354);
      break;
    case 'mogolle': {
      facet([-6,0,-18,-14,-15,17,-46,53+wave,-31,49,-34,65,-10,54,2,65,25,49,8,17,13,-11],0x2d145f,0xcb8aff);
      facet([-5,12,-25,51,-29,42,-35,45,-17,21],0x8b3ee4,0xa790ff);
      facet([6,18,19,47,8,40],0x741ac8,0xffc971);
      // A broken, gilded astrolabe, with its own horizon and orbiting gems.
      const cx = x - facing*24*s, cy = y + 10*s;
      g.circle(cx,cy,35*s).stroke({width:1.6*s,color:0xf3b963,alpha:alpha*0.85});
      g.circle(cx,cy,31*s).stroke({width:1.25*s,color:0xb792ff,alpha});
      g.ellipse(cx,cy,43*s,10*s).stroke({width:1.2*s,color:0xfedb9a,alpha});
      for(let i=0;i<6;i++){
        const a=clock*0.6+i*Math.PI/3;
        const px = -24 + Math.cos(a)*35, py = 10 + Math.sin(a)*35;
        const dx = x + facing*s*px, dy = y + s*py;
        g.poly([dx,dy-8*s,dx+4*s,dy,dx,dy+8*s,dx-4*s,dy])
          .fill({color:i%2 ? 0x941cec : 0xffd588,alpha}).stroke({width:s,color:0xfff4dd,alpha});
      }
      break;
    }
  }
}

const REGALIA = {
  onukatome: [0x0b2454,0x158fda,0x87f7ff],
  mogolle: [0x27124a,0x9740fa,0xffdd95],
  shurunji: [0x200920,0xb91647,0xff5368],
  ruanguang: [0x63132a,0xeb6311,0xffdb64],
} as const;

// Anchor plates to the bones, keeping both joints and the eye slit visible.
function drawRegalia(g: Graphics, j: SkeletonJoints, facing: number, s: number,
  id: ArtZone['id'], pulse: number, alpha: number) {
  const [shadow, metal, edge] = REGALIA[id];
  const plate = (origin: typeof j.head, points: number[], color: number = shadow, rim: number = edge) => {
    for (let i=0; i<points.length; i+=2) {
      points[i]=origin.x+points[i]*s*facing;
      points[i+1]=origin.y+points[i+1]*s;
    }
    g.poly(points).fill({color,alpha}).stroke({width:1.15*s,color:rim,alpha});
  };
  const guard = (start: typeof j.head, end: typeof j.head, r: number) => {
    const x=end.x-start.x, y=end.y-start.y;
    const k=s*r/(Math.hypot(x,y)||1);
    const nx=y*k, ny=-x*k;
    const ax=start.x+x*0.16, ay=start.y+y*0.16;
    g.poly([ax+nx,ay+ny, ax+x*0.24,ay+y*0.24, ax-nx,ay-ny,
      end.x-nx*0.42,end.y-ny*0.42,end.x,end.y,end.x+nx*0.42,end.y+ny*0.42])
      .fill({color:shadow,alpha}).stroke({width:s,color:edge,alpha});
    g.moveTo(ax+nx*0.72,ay+ny*0.72).lineTo(end.x,end.y).stroke({width:2*s,color:metal,alpha});
  };
  guard(j.kneeL,j.footL,6);
  guard(j.kneeR,j.footR,6);
  guard(j.elbowR,j.handR,5);
  guard(j.elbowL,j.handL,5);
  plate(j.hip,[-7,-6,7,-6,10,10,1,5,-14,14]);
  plate(j.neck,[-11,3,10,4,5,19,0,24,-8,16]);
  plate(j.neck,[-10,5,0,10,9,5,1,17],metal);
  plate(j.neck,[0,4,4,10,0,15,-4,10],0xfff5cc);
  const h=j.head;
  switch(id) {
    case 'ruanguang':
      plate(j.neck,[-2,0,-17,-9,-29,-11,-24,0,-35,11,-19,9,-15,15,-6,10]);
      plate(j.neck,[-5,1,-18,-4,-29,7,-15,3,-11,8],metal);
      plate(h,[-10,-6,-20,-9,-14,6,-5,11,4,9,-4,4]);
      break;
    case 'onukatome':
      plate(h,[-11,4,-24,2,-17,-3,-31,-14,-18,-13,-26,-24,-3,-14,12,-6,5,-3,-7,-2,-5,9]);
      plate(h,[-15,-7,-28,-25,-9,-12,7,-6,-6,-7],metal);
      plate(h,[-6,-6,1,-16,13,-18,6,-10,2,-4],metal);
      plate(j.neck,[-5,1,-22,-3,-14,5,-24,9,-9,12],metal);
      break;
    case 'shurunji':
      plate(h,[-11,-1,-27,-4,-15,-8,-24,-17,-7,-11,1,-3]);
      plate(h,[-9,3,1,5,11,1,6,10,-3,12,-10,8]);
      plate(h,[-6,4,-2,9,4,6,-1,7],metal);
      plate(j.neck,[-6,2,-27,-6,-20,2,-31,7,-15,7,-10,14]);
      plate(j.neck,[-3,3,-20,2,-13,6],metal);
      break;
    case 'mogolle':
      plate(h,[-12,11,-18,-6,-10,-19,-6,-28,1,-22,12,-16,16,-6,6,-10,-3,-8,-8,0]);
      plate(h,[-20,-19,-9,-13,1,-16,13,-12,21,-21,13,-4,1,-9,-11,-5],metal);
      plate(h,[0,-24,5,-15,0,-6,-5,-15],0xffeda7);
      plate(j.neck,[-4,1,-21,-6,-15,9,-20,15,-6,10],metal);
      break;
  }
  g.circle(j.neck.x,j.neck.y+10*s,(4+pulse*2)*s).fill({color:edge,alpha:0.25*alpha});
}
