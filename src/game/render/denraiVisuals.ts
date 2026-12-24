import type { Graphics } from 'pixi.js';
import type { FighterPalette, Vec2 } from '../types';
import type { denraiMotion } from '../rig/denraiMotion';

type Motion = ReturnType<typeof denraiMotion>;

// Coordinates are authored facing right, then projected onto the moving attachment.
function frame(origin: Vec2, facing: number, scale: number, angle: number) {
  const c = Math.cos(angle) * scale, s = Math.sin(angle) * scale;
  return (points: number[]) => {
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i], y = points[i + 1];
      points[i] = origin.x + facing * (x * c - y * s);
      points[i + 1] = origin.y + x * s + y * c;
    }
    return points;
  };
}

export function drawDenrai(
  bd: Graphics, gl: Graphics, m: Motion, facing: 1 | -1, scale: number,
  p: FighterPalette, alpha: number, rim: number, flash: boolean,
) {
  const j = m.joints;
  const shadow = p.coreShadow ?? p.core, steel = p.coreHighlight ?? p.core;
  const leather = p.scarfPrimary ?? p.bladeHilt, brass = p.slashOuter;
  const fill = (color: number) => ({ color: flash ? p.slashCore : color, alpha });
  const line = (color: number, width: number) => ({ color, width: width * scale, alpha, cap: 'round' as const });
  const angle = Math.atan2((j.hip.x - j.neck.x) * -facing, j.hip.y - j.neck.y);
  const torso = frame(j.neck, facing, scale, angle);
  for (const near of [false, true]) {
    const foot = near ? j.footR : j.footL, knee = near ? j.kneeR : j.kneeL;
    const boot = frame(foot, facing, scale, Math.atan2((knee.x-foot.x)*facing, foot.y-knee.y));
    bd.poly(boot([-5,-15, 5,-14, 4,-4, 10,0, 10,3, -5,3]))
      .fill(fill(shadow)).stroke(line(brass, 1.4));
    bd.poly(boot([-5,-13, 5,-12, 5,-9, -5,-10])).fill(fill(leather));
    bd.poly(boot([-4,-5, 4,-5]), false).stroke(line(rim, 1.5));
  }
  // Split leather duster, petrol breastplate and diagonal cartridge strap.
  bd.poly(torso([-9,4, 6,3, 5,28, -1,39, -21,48, -13,31, -7,19]))
    .fill(fill(shadow)).stroke(line(brass, 1.4));
  bd.poly(torso([-8,6, -3,12, -5,32, -18,44, -10,28])).fill(fill(leather));
  bd.poly(torso([-4,6, 9,4, 7,17, 4,29, -5,28, -7,15])).fill(fill(p.core)).stroke(line(steel, 1.4));
  bd.poly(torso([0,10, 7,5, 5,16, 1,20])).fill(fill(steel));
  bd.poly(torso([-7,10, -5,8, 7,23, 5,26])).fill(fill(leather));
  for (let k = 0; k < 3; k++) {
    const x = k * 2 - 4, y = k * 2.5 + 12;
    bd.poly(torso([x,y, x+3,y-2]), false).stroke(line(p.scarfTrim ?? brass, 1.4));
  }
  bd.poly(torso([-8,26, 7,26, 7,31, -10,32])).fill(fill(leather)).stroke(line(shadow, 1));
  bd.poly(torso([0,26, 5,26, 5,31, 0,31])).stroke(line(rim, 1.5));
  bd.poly(torso([-10,28, -4,30, -8,41, -13,40])).fill(fill(leather)).stroke(line(brass, 1));
  bd.poly(torso([-10,0, 10,-1, 5,10, -6,6])).fill(fill(leather)).stroke(line(rim, 1.25));
  if (m.recovery > 0) {
    const t = m.recovery;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.81 + t * 2;
      const r = (28 + i * 3 + t * 17) * scale;
      const x = j.hip.x + facing * Math.cos(a) * r;
      const y = j.hip.y - 14 * scale + Math.sin(a) * r;
      gl.moveTo(x,y).lineTo(x + facing*Math.sin(a)*scale*11,y - Math.cos(a)*scale*11)
        .stroke({ width: 1.7*scale, color: i % 2 ? rim : p.slashCore, alpha: Math.sin(t*Math.PI)*alpha });
    }
  }
  // Tapered crown and swept brim follow the head through the flip.
  const head = frame(j.head, facing, scale, angle - 0.19 * m.tip);
  bd.poly(head([-10,-7, -9,-17, -5,-19, 2,-16, 8,-18, 11,-7])).fill(fill(shadow)).stroke(line(rim, 1.3));
  bd.poly(head([-8,-16, -5,-17, 1,-15, -2,-11, -8,-11])).fill(fill(steel));
  bd.poly(head([-10,-11, 10,-12, 11,-7, -10,-6])).fill(fill(leather));
  bd.poly(head([-23,-11, -15,-8, 6,-9, 22,-7, 17,-4, -13,-5]))
    .fill(fill(shadow)).stroke(line(rim, 1.6));
  bd.poly(head([-1,-3, 11,-4, 8,0, 4,0])).fill(fill(p.eye));
  bd.poly(head([-9,2, 10,1, 6,8, -1,11, -7,8])).fill(fill(shadow));
  bd.poly(head([4,-12, 7,-10, 5,-8, 2,-10])).fill(fill(p.slashCore));
  if (m.glint) {
    gl.poly(head([7,-7, 15,-8, 17,-14, 18,-8, 25,-7, 18,-6, 17,-2, 15,-6])).fill({ color: p.eye, alpha });
  }
  // Reinstate the near sleeve in front of the vest.
  bd.moveTo(j.shoulderR.x,j.shoulderR.y).lineTo(j.elbowR.x,j.elbowR.y)
    .lineTo(j.handR.x,j.handR.y).stroke(line(p.core, 6));
  bd.moveTo(j.elbowR.x,j.elbowR.y).lineTo(j.handR.x,j.handR.y).stroke(line(steel, 2));
  if (m.tip > 0) bd.circle(j.handL.x,j.handL.y,4*scale).fill(fill(leather)).stroke(line(brass,1));

  function gun(hand: Vec2, a: number, far: boolean) {
    const local = frame(hand, facing, scale, a);
    const metal = far ? brass : steel;
    if (m.dual) {
      const [x,y] = local([23,-2]);
      gl.circle(x,y,8*scale).fill({ color: p.slashMid, alpha: 0.23 * alpha });
      bd.circle(x,y,3*scale).fill(fill(p.slashCore));
    }
    bd.poly(local([-4,0, 3,-1, 0,9, -6,9])).fill(fill(leather)).stroke(line(shadow, 1));
    bd.poly(local([-2,-5, 21,-5, 24,-4, 24,0, 9,1, 5,3, -2,1]))
      .fill(fill(shadow)).stroke(line(metal, 1.5));
    bd.poly(local([9,-4, 23,-4]), false).stroke(line(far ? rim : p.bladeEdge, 1.4));
    bd.poly(local([20,-6, 23,-6, 23,0, 20,0])).fill(fill(brass));
    const [cx,cy] = local([5,-2-5*m.reload]);
    bd.circle(cx,cy,4.3*scale).fill(fill(shadow)).stroke(line(rim, 1.5));
    const rotor = frame({x:cx,y:cy}, facing, scale, m.cylinderAngle + a);
    bd.poly(rotor([-2,0, 2,0]), false).stroke(line(p.slashCore, 1.4));
  }
  if (m.dual) gun(j.handL, m.leftAngle, true);
  gun(j.handR, m.rightAngle, false);
}

// Static preview scenery, built once per non-compact canvas.
export function drawDenraiBackdrop(g: Graphics, w: number, h: number, floor: number, s: number, p: FighterPalette) {
  const x = w * 0.5, y = floor - 60*s;
  const r = Math.min(w * 0.39, 85*s);
  g.rect(0,0,w,h).fill(0x09151f);
  for (let i=0; i<8; i++) {
    g.circle(x,y,r*(1.55-i*0.125)).fill({ color:p.coreHighlight ?? p.core, alpha:0.055 });
  }
  // Engraved cylinder behind a desert sunset.
  g.circle(x,y,r).stroke({ color:p.slashOuter, width:1.5, alpha:0.62 });
  g.circle(x,y,r-6).stroke({ color:p.slashMid, width:1, alpha:0.28 });
  for (let i=0; i<60; i++) {
    const a = i*Math.PI/30, dx = Math.sin(a), dy = Math.cos(a);
    const end = r - (i%10 ? 5 : 15);
    g.moveTo(x+r*dx,y+r*dy).lineTo(x+end*dx,y+end*dy)
      .stroke({ color:p.slashCore, alpha:i%10 ? 0.22 : 0.7, width:i%10 ? 1 : 2 });
  }
  const sunX = x - r*0.33, sunY = floor - r*0.67;
  for (let i=0;i<12;i++) {
    const half = Math.sqrt(1 - ((i-5.5)/6)**2)*r*0.42;
    const top = sunY+(i-6)*0.07*r;
    g.rect(sunX-half,top,2*half,0.065*r-i*0.22).fill({color:p.slashMid,alpha:0.62-i*0.032});
  }
  for (const side of [-1,1]) {
    const cliff = frame({x,y:floor}, side, r, 0);
    const level = side === 1 ? -0.71 : -0.51;
    g.poly(cliff([0,0, 0,-0.18, 0.54,-0.34, 0.64,level, 0.84,level, 0.9,-0.41,
      1.01,-0.45, 1.1,-0.8, 2,-0.96, 2,0])).fill(0x102430);
    g.poly(cliff([0,0, 0,-0.1, 0.83,-0.21, 1.17,-0.43, 2,-0.46, 2,0])).fill(0x0a1824);
  }
  g.rect(0,floor,w,h-floor).fill(0x07121c);
  g.ellipse(x,floor+2,r*0.86,r*0.084).stroke({color:p.slashMid,width:1.3,alpha:0.75});
  g.ellipse(x,floor+3,r*0.98,r*0.13).stroke({color:p.slashOuter,width:1,alpha:0.5});
}
