import type { Graphics } from 'pixi.js';
import type { SkeletonJoints, Vec2 } from '../types';

/**
 * Clean, sharp Classic Anime Gundam transformation visual for Takayo [Q].
 * Drawn with crisp geometric mecha armor (no rough stone bevels or dark stickman bleed),
 * ceramic pearl-white plating, royal cobalt torso, vivid red trim, recessed gold louver
 * vents, twin beam-saber backpack hilts, classic Gundam shield, razor-sharp golden V-fin,
 * emerald/cyan twin optical eyes, and sleek unstoppable golden orbit arcs.
 */
export function drawTakayoRobot(
  body: Graphics,
  glow: Graphics,
  j: SkeletonJoints,
  facing: 1 | -1,
  s: number,
  alpha: number,
  clock: number,
  progress?: number,
): void {
  const pulse = 0.72 + Math.sin(clock * 5.2) * 0.14;
  const white = 0xf8fafc;
  const whiteShade = 0xdbeafe;
  const blue = 0x2563eb;
  const red = 0xef4444;
  const redDark = 0xb91c1c;
  const gold = 0xfde047;
  const goldDeep = 0xeab308;
  const frame = 0x334155;
  const jointDark = 0x1e293b;
  const line = 0x475569;

  // Clean chamfered armor panel with crisp thin mecha panel-line stroke
  const panel = (pts: number[], color: number, rim = line, lw = 1.05) => {
    body.poly(pts)
      .fill({ color, alpha })
      .stroke({ color: rim, width: lw * s, alpha: alpha * 0.92, join: 'miter' });
  };

  // Straight geometric mecha limb casing (sleek rectangular armor with chamfered tips)
  const armorBox = (a: Vec2, b: Vec2, wTop: number, wBot: number, color: number, rim = line) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    const nx = -uy;
    const ny = ux;
    const pt = (t: number, off: number): [number, number] => [
      a.x + ux * t * len + nx * off * s,
      a.y + uy * t * len + ny * off * s,
    ];
    panel(
      [
        ...pt(0.06, -wTop),
        ...pt(0.06, wTop),
        ...pt(0.94, wBot),
        ...pt(0.94, -wBot),
      ],
      color,
      rim,
      1.05
    );
    // Crisp specular edge strip on facing side
    body.moveTo(...pt(0.16, -wTop * 0.56 * facing))
      .lineTo(...pt(0.84, -wBot * 0.56 * facing))
      .stroke({ color: 0xffffff, width: 1.2 * s, alpha: alpha * 0.65 });
  };

  const x = (u: number) => j.chest.x + u * facing * s;
  const y = (v: number) => j.chest.y + v * s;
  const hx = (u: number) => j.head.x + u * facing * s;
  const hy = (v: number) => j.head.y + v * s;

  // 0. Sleek backing light aura (kept subtle so enemy Gold/Red telegraphs stay dominant)
  glow.ellipse(j.chest.x, j.chest.y + 4 * s, 46 * s, 68 * s)
    .fill({ color: 0x38bdf8, alpha: alpha * 0.08 * pulse });

  // 1. Inner dark-titanium mechanical frame (neck + spine + joint sockets)
  body.moveTo(j.neck.x, j.neck.y - 2 * s)
    .lineTo(j.head.x, j.head.y + 6 * s)
    .stroke({ width: 7.5 * s, color: frame, alpha, cap: 'butt' });
  body.moveTo(j.chest.x, j.chest.y + 4 * s)
    .lineTo(j.hip.x, j.hip.y - 4 * s)
    .stroke({ width: 13 * s, color: frame, alpha, cap: 'butt' });
  for (const jt of [j.shoulderL, j.shoulderR, j.elbowL, j.elbowR, j.kneeL, j.kneeR]) {
    body.circle(jt.x, jt.y, 4.8 * s)
      .fill({ color: jointDark, alpha })
      .stroke({ width: 1.0 * s, color: 0x94a3b8, alpha: alpha * 0.7 });
  }

  // 2. Classic Gundam Backpack + Twin Wing Binders + Twin Beam-Saber Hilts
  // Twin angled beam-saber handles rising sharply over shoulders
  for (const sx of [-19, -11]) {
    panel(
      [x(sx - 2.5), y(-14), x(sx + 2.5), y(-14), x(sx - 5.5), y(-38), x(sx - 10.5), y(-36)],
      white,
      line,
      0.95
    );
    // Glowing saber emitter cap tip
    body.circle(x(sx - 8), y(-37), 1.8 * s).fill({ color: 0xf43f5e, alpha });
  }
  // Swept backpack aero stabilizer wing
  panel([x(-18), y(-12), x(-44), y(-28), x(-40), y(-18), x(-22), y(-4)], white, line, 1.0);
  panel([x(-20), y(-9), x(-40), y(-21), x(-38), y(-16), x(-21), y(-5)], blue, line, 0.85);
  // Core thruster pod
  panel([x(-30), y(-13), x(-12), y(-13), x(-11), y(10), x(-28), y(12), x(-32), y(2)], frame, line, 1.0);
  // Crisp cyan vernier jets
  for (const ty of [3, 10]) {
    const jet = 11 + Math.sin(clock * 44 + ty) * 3.5;
    glow.poly([x(-29), y(ty - 1.6), x(-29 - jet), y(ty + 4.5), x(-24), y(ty + 4.2)])
      .fill({ color: 0x38bdf8, alpha: alpha * 0.78 });
    body.poly([x(-29), y(ty - 2.2), x(-25), y(ty - 2.2), x(-25), y(ty + 2.6), x(-29), y(ty + 2.6)])
      .fill({ color: jointDark, alpha })
      .stroke({ width: 0.9 * s, color: gold, alpha });
  }

  // 3. Back Arm (L) + Iconic Classic Gundam Shield (Red frame, White face, Gold cross!)
  armorBox(j.shoulderL, j.elbowL, 6.4, 5.6, whiteShade);
  armorBox(j.elbowL, j.handL, 6.2, 5.4, white);
  panel(
    [
      j.elbowL.x - 10 * s, j.elbowL.y - 6 * s,
      j.elbowL.x + 10 * s, j.elbowL.y - 6 * s,
      j.handL.x + 8 * s, j.handL.y + 8 * s,
      j.handL.x - 8 * s, j.handL.y + 8 * s,
    ],
    red,
    line,
    1.1
  );
  panel(
    [
      j.elbowL.x - 6.8 * s, j.elbowL.y - 2.5 * s,
      j.elbowL.x + 6.8 * s, j.elbowL.y - 2.5 * s,
      j.handL.x + 5.2 * s, j.handL.y + 4.5 * s,
      j.handL.x - 5.2 * s, j.handL.y + 4.5 * s,
    ],
    white,
    line,
    0.8
  );
  // Classic golden shield cross emblem
  const shMidX = (j.elbowL.x + j.handL.x) * 0.5;
  const shMidY = (j.elbowL.y + j.handL.y) * 0.5;
  body.rect(shMidX - 1.4 * s, shMidY - 5 * s, 2.8 * s, 10 * s).fill({ color: gold, alpha });
  body.rect(shMidX - 4.2 * s, shMidY - 1.4 * s, 8.4 * s, 2.8 * s).fill({ color: gold, alpha });

  // 4. Sleek White Gundam Legs, Crimson Knee Caps & Sharp Angled Red Feet
  const drawLeg = (knee: Vec2, foot: Vec2, back: boolean) => {
    const thighCol = back ? whiteShade : white;
    const shinCol = back ? whiteShade : white;
    armorBox(j.hip, knee, 7.6, 6.4, thighCol);
    // Knee mechanical hinge
    body.circle(knee.x, knee.y, 4.8 * s).fill({ color: frame, alpha });
    armorBox(knee, foot, 7.4, 8.6, shinCol);
    // Side cobalt ankle accent strip
    body.moveTo(knee.x + facing * 3 * s, knee.y + 6 * s)
      .lineTo(foot.x + facing * 3 * s, foot.y - 8 * s)
      .stroke({ width: 1.4 * s, color: blue, alpha: alpha * 0.75 });
    // Sleek crimson trapezoid knee guard
    panel(
      [
        knee.x - 5 * s, knee.y - 6.2 * s,
        knee.x + 5 * s, knee.y - 6.2 * s,
        knee.x + 4 * s, knee.y + 4.5 * s,
        knee.x - 4 * s, knee.y + 4.5 * s,
      ],
      back ? redDark : red,
      line,
      0.95
    );
    // White ankle collar guard
    panel(
      [
        foot.x - 8 * s, foot.y - 10 * s,
        foot.x + 9 * s, foot.y - 10 * s,
        foot.x + 11 * s, foot.y - 4.5 * s,
        foot.x - 9 * s, foot.y - 4.5 * s,
      ],
      white,
      line,
      0.9
    );
    // Sharp iconic Gundam red mecha boot (pointed forward toe!)
    panel(
      [
        foot.x - 10 * facing * s, foot.y - 5.5 * s,
        foot.x + 12 * facing * s, foot.y - 5.5 * s,
        foot.x + 19 * facing * s, foot.y + 1.5 * s,
        foot.x + 18 * facing * s, foot.y + 4.2 * s,
        foot.x - 11 * facing * s, foot.y + 4.2 * s,
      ],
      back ? redDark : red,
      line,
      1.05
    );
  };
  drawLeg(j.kneeL, j.footL, true);
  drawLeg(j.kneeR, j.footR, false);

  // 5. Crisp White Skirt Armor Plates, Gold Waist Squares & Crimson Center Block
  panel(
    [x(-19), j.hip.y - 9 * s, x(19), j.hip.y - 9 * s, x(22), j.hip.y + 10 * s, x(-22), j.hip.y + 10 * s],
    white,
    line,
    1.05
  );
  // Subtle skirt panel divider lines
  body.moveTo(x(-10), j.hip.y - 8 * s).lineTo(x(-11), j.hip.y + 9 * s)
    .moveTo(x(10), j.hip.y - 8 * s).lineTo(x(11), j.hip.y + 9 * s)
    .stroke({ width: 0.9 * s, color: line, alpha: alpha * 0.7 });
  // Twin classic Gundam yellow waist squares
  for (const wx of [-15.5, 9.5]) {
    body.rect(x(wx) - (facing < 0 ? 5.5 * s : 0), j.hip.y - 3 * s, 5.5 * s, 5.5 * s)
      .fill({ color: gold, alpha })
      .stroke({ width: 0.85 * s, color: line, alpha });
  }
  // Crimson waist center block + gold V-chevron
  panel(
    [x(-6.5), j.hip.y - 9 * s, x(6.5), j.hip.y - 9 * s, x(5), j.hip.y + 12 * s, x(-5), j.hip.y + 12 * s],
    red,
    line,
    1.05
  );
  body.poly([x(-3.5), j.hip.y - 3 * s, x(0), j.hip.y + 2.5 * s, x(3.5), j.hip.y - 3 * s])
    .fill({ color: gold, alpha });

  // 6. Iconic Royal-Blue RX-78 Torso, Red Waist Core, Yellow Louver Vents & Cyan Cockpit Gem
  // Narrow red armored abdominal core block
  panel(
    [x(-14), y(4), x(14), y(4), x(15), j.hip.y - 8 * s, x(-15), j.hip.y - 8 * s],
    red,
    line,
    1.0
  );
  // Main bold royal-blue chest chassis
  panel(
    [
      x(-24), y(-15),
      x(-16), y(-21),
      x(16), y(-21),
      x(25), y(-13),
      x(21), y(6),
      x(-21), y(6),
    ],
    blue,
    line,
    1.1
  );
  // Sharp chest upper specular facet
  body.poly([x(-18), y(-18), x(18), y(-18), x(21), y(-11), x(-20), y(-11)])
    .fill({ color: 0x3b82f6, alpha: alpha * 0.55 });
  // White collar neck shield
  panel([x(-13), y(-23), x(13), y(-23), x(11), y(-16), x(-11), y(-16)], white, line, 0.95);
  // Twin iconic recessed yellow chest louver vents with dark slat lines
  for (const vx of [-18, 7.5]) {
    const leftX = facing > 0 ? x(vx) : x(vx + 10);
    body.rect(leftX, y(-10.5), 10 * s, 9 * s)
      .fill({ color: goldDeep, alpha })
      .stroke({ width: 0.95 * s, color: line, alpha });
    body.moveTo(leftX + 1.2 * s, y(-7.5)).lineTo(leftX + 8.8 * s, y(-7.5))
      .moveTo(leftX + 1.2 * s, y(-4.2)).lineTo(leftX + 8.8 * s, y(-4.2))
      .stroke({ width: 1.0 * s, color: jointDark, alpha: 0.85 });
  }
  // Center white cockpit hatch stripe + glowing cyan core crystal
  panel([x(-4.5), y(-16), x(4.5), y(-16), x(3.5), y(6), x(-3.5), y(6)], red, line, 0.9);
  glow.poly([x(0), y(-11), x(3.5), y(-5.5), x(0), y(0), x(-3.5), y(-5.5)])
    .fill({ color: 0x22d3ee, alpha: alpha * (0.88 + Math.sin(clock * 9) * 0.12) });

  // 7. Front Right Arm + Crisp Angled White Gundam Shoulder Pauldrons
  for (const sh of [j.shoulderL, j.shoulderR]) {
    // Clean RX-78 chamfered shoulder box
    panel(
      [
        sh.x - 15 * s, sh.y - 12 * s,
        sh.x + 15 * s, sh.y - 12 * s,
        sh.x + 18 * s, sh.y + 4 * s,
        sh.x - 18 * s, sh.y + 4 * s,
      ],
      white,
      line,
      1.1
    );
    // Vivid red shoulder trim band
    body.moveTo(sh.x - 14.5 * s, sh.y - 5.5 * s)
      .lineTo(sh.x + 14.5 * s, sh.y - 5.5 * s)
      .stroke({ width: 2.6 * s, color: red, alpha });
    // Small royal-blue outer corner sensor
    body.rect(sh.x + facing * 7 * s - 2 * s, sh.y - 10 * s, 4 * s, 3 * s)
      .fill({ color: blue, alpha });
  }
  armorBox(j.shoulderR, j.elbowR, 6.4, 5.6, white);
  armorBox(j.elbowR, j.handR, 7.6, 6.6, white);
  // Blue wrist cuff + sleek titanium mecha fist
  panel(
    [
      j.handR.x - 7 * s, j.handR.y - 6.5 * s,
      j.handR.x + 7 * s, j.handR.y - 6.5 * s,
      j.handR.x + 6 * s, j.handR.y - 0.5 * s,
      j.handR.x - 6 * s, j.handR.y - 0.5 * s,
    ],
    blue,
    line,
    0.9
  );
  body.poly([
    j.handR.x - 5.8 * s, j.handR.y - 1.5 * s,
    j.handR.x + 5.8 * s, j.handR.y - 1.5 * s,
    j.handR.x + 5 * s, j.handR.y + 6 * s,
    j.handR.x - 5 * s, j.handR.y + 6 * s,
  ])
    .fill({ color: frame, alpha })
    .stroke({ width: 1.0 * s, color: line, alpha });

  // 8. Sharp Iconic Gundam Helmet, Cheek Vents, Crimson Camera Crest & Sweeping Golden V-Fin!
  panel(
    [
      hx(-13), hy(6),
      hx(-15), hy(-10),
      hx(-7), hy(-18),
      hx(7), hy(-18),
      hx(14), hy(-10),
      hx(16), hy(3),
      hx(10), hy(12),
      hx(-9), hy(11),
    ],
    white,
    line,
    1.1
  );
  // Subtle crisp faceplate shadow & twin cheek vents
  body.moveTo(hx(1), hy(5.5)).lineTo(hx(9), hy(5.5))
    .moveTo(hx(1.5), hy(8.2)).lineTo(hx(8), hy(8.2))
    .stroke({ width: 1.0 * s, color: line, alpha: 0.8 });
  // Central crimson forehead crest & glowing emerald head camera sensor
  panel([hx(-3.5), hy(-10), hx(-2), hy(-24), hx(4.5), hy(-23), hx(3.5), hy(-10)], red, line, 0.95);
  glow.rect(facing > 0 ? hx(-1) : hx(3.5), hy(-21), 4.5 * s, 3.2 * s).fill({ color: 0x34d399, alpha });
  // Razor-sharp sweeping golden V-fin antenna
  body.poly([
    hx(0), hy(-9.5),
    hx(-28), hy(-23),
    hx(-25), hy(-19),
    hx(0), hy(-5.5),
    hx(27), hy(-19),
    hx(30), hy(-23),
  ])
    .fill({ color: gold, alpha })
    .stroke({ width: 1.0 * s, color: goldDeep, alpha, join: 'miter' });
  // Dark recessed visor slit + crisp twin optical Gundam eyes
  body.poly([hx(-7), hy(-4.5), hx(14), hy(-4.5), hx(12), hy(2.2), hx(-6), hy(2.2)])
    .fill({ color: jointDark, alpha });
  glow.poly([hx(-2.5), hy(-2.4), hx(3), hy(-2.4), hx(2), hy(0.9), hx(-1.5), hy(0.9)])
    .fill({ color: 0x34d399, alpha });
  glow.poly([hx(6), hy(-2.4), hx(12.2), hy(-2.4), hx(11), hy(0.9), hx(7), hy(0.9)])
    .fill({ color: 0x22d3ee, alpha });
  // Classic crisp crimson chin guard
  panel([hx(2.5), hy(7), hx(9.5), hy(7), hx(8), hy(12.5), hx(4), hy(12.5)], red, line, 0.85);

  // 9. Clean Unstoppable Golden Orbit Arcs (signals CC immunity without muddying white armor)
  const auraCx = j.chest.x;
  const auraCy = (j.chest.y + j.hip.y) * 0.5 - 4 * s;
  for (let i = 0; i < 3; i++) {
    const startA = clock * 2.1 + (i * Math.PI * 2) / 3;
    const rx = 56 * s;
    const ry = 66 * s;
    glow.moveTo(auraCx + Math.cos(startA) * rx, auraCy + Math.sin(startA) * ry);
    for (let k = 1; k <= 6; k++) {
      const a = startA + k * 0.13;
      glow.lineTo(auraCx + Math.cos(a) * rx, auraCy + Math.sin(a) * ry);
    }
    glow.stroke({
      color: i % 2 === 0 ? 0xfef08a : 0xfbbf24,
      width: 2.0 * s,
      alpha: alpha * 0.72 * pulse,
      cap: 'round',
    });
  }

  // 10. Elbow Rocket-Punch Jet Thrusters during [E]
  if (progress === undefined || progress < 0.13 || progress >= 0.86) return;
  const elbow = j.elbowR;
  const hand = j.handR;
  const length = Math.hypot(hand.x - elbow.x, hand.y - elbow.y) || 1;
  const ux = (hand.x - elbow.x) / length;
  const uy = (hand.y - elbow.y) / length;
  const p = (a: number, n: number): [number, number] => [
    elbow.x + (ux * a - uy * n) * s,
    elbow.y + (uy * a + ux * n) * s,
  ];
  const thrust = Math.max(0, Math.min(1, (progress - 0.26) / 0.1, (0.84 - progress) / 0.22));
  const jet = (22 + 60 * thrust + Math.sin(clock * 62) * 6) * thrust;
  for (const side of [-1, 1]) {
    const port = 6 * side;
    glow.circle(...p(-5, port), (2 + thrust * 2) * s).fill({ color: 0xffe7ac, alpha });
    if (jet <= 0) continue;
    glow.poly([
      ...p(-3, port - 5),
      ...p(-jet * 0.64, port - 7),
      ...p(-jet, port - 2 * side),
      ...p(-jet * 0.45, port + 6),
      ...p(-3, port + 4),
    ]).fill({ color: 0xff672b, alpha: alpha * thrust * 0.72 });
    glow.poly([...p(-3, port - 2), ...p(-jet * 0.72, port), ...p(-3, port + 3)])
      .fill({ color: 0xfff1be, alpha: alpha * thrust });
    glow.moveTo(...p(36 + thrust * 4, side * 10))
      .quadraticCurveTo(...p(50, side * 19), ...p(-28, side * 28))
      .stroke({ color: 0xc6efff, width: 2.3 * s, alpha: alpha * thrust * 0.66 });
  }
}
