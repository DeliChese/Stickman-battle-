import type { Graphics } from 'pixi.js';
import type { SkeletonJoints, Vec2 } from '../types';

/**
 * Classic White-Blue-Red Mini-Gundam transformation visual for Takayo [Q].
 * Features pearl-white armor plating, royal-blue torso with gold chest vents,
 * crimson waist/knee/collar/foot trim, signature yellow V-fin crest, emerald visor,
 * rear thruster pack, unstoppable golden CC-immunity aura, and elbow rocket jets.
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
  const pulse = 0.65 + Math.sin(clock * 5.2) * 0.14;
  const white = 0xf1f5f9;
  const whiteShade = 0xcbd5e1;
  const blue = 0x1d4ed8;
  const blueDark = 0x1e3a8a;
  const red = 0xdc2626;
  const redDark = 0x991b1b;
  const gold = 0xfacc15;
  const slate = 0x1e293b;
  const outline = 0x0f172a;

  // Subtle golden unstoppable backing glow (under enemy telegraphs)
  glow.ellipse(j.chest.x, j.chest.y + 8 * s, 56 * s, 76 * s)
    .fill({ color: 0xfacc15, alpha: alpha * pulse * 0.13 });
  for (let i = 0; i < 3; i++) {
    const angle = clock * 1.55 + (i * Math.PI * 2) / 3;
    glow.arc(j.chest.x, j.chest.y, 64 * s, angle, angle + 0.85)
      .stroke({ color: 0xfde047, width: 2.2 * s, alpha: alpha * pulse * 0.82 });
  }

  const panel = (points: number[], color: number, rim = outline, lw = 1.6) => {
    body.poly(points).fill({ color, alpha }).stroke({ color: rim, width: lw * s, alpha, join: 'round' });
  };
  const plate = (a: Vec2, b: Vec2, width: number, color: number, rim = outline) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const u = (b.x - a.x) / len;
    const v = (b.y - a.y) / len;
    const q = (t: number, offset: number): [number, number] => [
      a.x + u * t * len - v * offset * s,
      a.y + v * t * len + u * offset * s,
    ];
    panel(
      [
        ...q(-0.1, -width * 0.72),
        ...q(0.18, -width),
        ...q(1.12, -width * 0.76),
        ...q(1.18, width * 0.68),
        ...q(0.2, width),
        ...q(-0.1, width * 0.7),
      ],
      color,
      rim
    );
    body.moveTo(...q(0.2, -width * 0.66))
      .lineTo(...q(0.84, -width * 0.52))
      .stroke({ color: 0xffffff, width: 1.5 * s, alpha: alpha * 0.55 });
  };

  const x = (u: number) => j.chest.x + u * facing * s;
  const y = (v: number) => j.chest.y + v * s;

  // 1. Rear Twin-Thruster Backpack (drawn behind torso)
  panel(
    [x(-32), y(-14), x(-14), y(-14), x(-12), y(10), x(-30), y(12), x(-36), y(0)],
    blueDark,
    outline
  );
  // Twin upward stabilizer wings
  panel([x(-28), y(-14), x(-38), y(-34), x(-24), y(-22), x(-18), y(-12)], white, outline, 1.3);
  // Thruster vernier nozzles + subtle cyan-gold plasma flame
  for (const ty of [4, 11]) {
    const jet = 9 + Math.sin(clock * 40 + ty) * 3.5;
    glow.poly([x(-30), y(ty - 2), x(-30 - jet), y(ty + 4), x(-25), y(ty + 5)])
      .fill({ color: 0x38bdf8, alpha: alpha * 0.65 });
    body.circle(x(-28), y(ty), 3.6 * s).fill({ color: slate, alpha }).stroke({ width: 1.2 * s, color: gold, alpha });
  }

  // 2. Classic Gundam White Legs, Crimson Knees & Red Armored Feet
  for (const [knee, foot] of [[j.kneeL, j.footL], [j.kneeR, j.footR]] as const) {
    plate(j.hip, knee, 10.5, white, outline);
    plate(knee, foot, 11.8, whiteShade, outline);
    // Crimson knee guard cap
    body.poly([
      knee.x - 6 * s, knee.y - 6 * s,
      knee.x + 6 * s, knee.y - 6 * s,
      knee.x + 4.5 * s, knee.y + 5 * s,
      knee.x - 4.5 * s, knee.y + 5 * s,
    ]).fill({ color: red, alpha }).stroke({ width: 1.3 * s, color: outline, alpha });
    // Heavy classic red Gundam foot + white ankle collar
    body.roundRect(foot.x - 14 * s, foot.y - 6 * s, 29 * s, 10 * s, 3 * s)
      .fill({ color: red, alpha })
      .stroke({ width: 1.5 * s, color: outline, alpha });
    body.roundRect(foot.x - 9 * s, foot.y - 9.5 * s, 18 * s, 4.5 * s, 2 * s)
      .fill({ color: white, alpha })
      .stroke({ width: 1.1 * s, color: outline, alpha });
  }

  // 3. White Waist Skirt Armor Plates with Crimson Belt & Gold Center V-Buckle
  panel(
    [x(-20), j.hip.y - 8 * s, x(20), j.hip.y - 8 * s, x(23), j.hip.y + 10 * s, x(-23), j.hip.y + 10 * s],
    white,
    outline
  );
  // Center crimson crotch block + gold chevron
  panel(
    [x(-7), j.hip.y - 7 * s, x(7), j.hip.y - 7 * s, x(5), j.hip.y + 11 * s, x(-5), j.hip.y + 11 * s],
    red,
    outline
  );
  body.poly([x(-4), j.hip.y - 2 * s, x(0), j.hip.y + 3 * s, x(4), j.hip.y - 2 * s])
    .fill({ color: gold, alpha });

  // 4. Royal-Blue Gundam Torso Block, Red Collar, Twin Gold Chest Vents & Core Gem
  panel(
    [
      x(-28), y(-10),
      x(-18), y(-20),
      x(18), y(-20),
      x(28), y(-8),
      x(19), j.hip.y - 6 * s,
      x(-19), j.hip.y - 6 * s,
    ],
    blue,
    outline
  );
  // Crimson waist mid-band & collar rim
  panel([x(-16), y(-20), x(16), y(-20), x(13), y(-13), x(-13), y(-13)], red, outline, 1.3);
  panel([x(-16), j.hip.y - 12 * s, x(16), j.hip.y - 12 * s, x(18), j.hip.y - 5 * s, x(-18), j.hip.y - 5 * s], redDark, outline, 1.3);
  // Classic twin yellow chest intake vents
  for (const vx of [-17, 7]) {
    body.roundRect(x(vx) - (facing < 0 ? 10 * s : 0), y(-8), 10 * s, 9 * s, 2 * s)
      .fill({ color: gold, alpha })
      .stroke({ width: 1.3 * s, color: outline, alpha });
  }
  // Center cyan core crystal
  panel([x(-6), y(-9), x(0), y(-13), x(6), y(-9), x(6), y(2), x(0), y(6), x(-6), y(2)], slate, gold, 1.3);
  glow.circle(x(0), y(-3.5), 4.8 * s).fill({
    color: 0x38bdf8,
    alpha: alpha * (0.85 + 0.14 * Math.sin(clock * 9)),
  });

  // 5. White Gundam Shoulders (with red trim stripe) & Hydraulic Rocket Gauntlets
  for (const [shoulder, elbow, hand] of [
    [j.shoulderL, j.elbowL, j.handL],
    [j.shoulderR, j.elbowR, j.handR],
  ] as const) {
    plate(shoulder, elbow, 8.8, whiteShade, outline);
    // Bold angular white Gundam shoulder pauldron
    body.poly([
      shoulder.x - 18 * s, shoulder.y - 13 * s,
      shoulder.x + 18 * s, shoulder.y - 13 * s,
      shoulder.x + 15 * s, shoulder.y + 4 * s,
      shoulder.x - 15 * s, shoulder.y + 4 * s,
    ])
      .fill({ color: white, alpha })
      .stroke({ width: 1.7 * s, color: outline, alpha, join: 'round' });
    // Crimson shoulder trim bar
    body.moveTo(shoulder.x - 13 * s, shoulder.y - 6 * s)
      .lineTo(shoulder.x + 13 * s, shoulder.y - 6 * s)
      .stroke({ width: 3.0 * s, color: red, alpha });

    // Forearm white armor + blue cuff + heavy slate mecha fist
    plate(elbow, hand, 12.2, white, outline);
    plate({ x: hand.x * 0.78 + elbow.x * 0.22, y: hand.y * 0.78 + elbow.y * 0.22 }, hand, 11.4, blue, outline);
    body.circle(elbow.x, elbow.y, 4.8 * s)
      .fill({ color: slate, alpha })
      .stroke({ width: 1.7 * s, color: gold, alpha });
    body.circle(hand.x, hand.y, 6.2 * s)
      .fill({ color: slate, alpha })
      .stroke({ width: 1.4 * s, color: red, alpha });
  }

  // 6. Iconic Classic White Gundam Helmet, Crimson Crest & Golden V-Fin Antenna!
  const hx = (u: number) => j.head.x + u * facing * s;
  const hy = (v: number) => j.head.y + v * s;
  panel(
    [
      hx(-15), hy(5),
      hx(-17), hy(-11),
      hx(-9), hy(-18),
      hx(9), hy(-18),
      hx(16), hy(-10),
      hx(18), hy(2),
      hx(11), hy(12),
      hx(3), hy(14),
      hx(-10), hy(12),
    ],
    white,
    outline,
    1.7
  );
  // Central crimson forehead crest
  panel([hx(-4), hy(-11), hx(-2), hy(-23), hx(5), hy(-22), hx(4), hy(-11)], red, outline, 1.3);
  // Classic signature golden V-fin antenna sweeping symmetrically across brow!
  body.poly([
    hx(0), hy(-10),
    hx(-24), hy(-24),
    hx(-21), hy(-20),
    hx(0), hy(-6),
    hx(23), hy(-20),
    hx(26), hy(-24),
  ])
    .fill({ color: gold, alpha })
    .stroke({ width: 1.4 * s, color: outline, alpha, join: 'round' });
  // Dark recessed visor slit + bright cyan/emerald twin optical eyes
  body.poly([hx(-8), hy(-4), hx(15), hy(-4), hx(13), hy(3), hx(-7), hy(3)])
    .fill({ color: outline, alpha });
  glow.poly([hx(-3), hy(-2.2), hx(3), hy(-2.2), hx(2), hy(1.2), hx(-2), hy(1.2)])
    .fill({ color: 0x34d399, alpha });
  glow.poly([hx(6), hy(-2.2), hx(13), hy(-2.2), hx(12), hy(1.2), hx(7), hy(1.2)])
    .fill({ color: 0x22d3ee, alpha });
  // Red Gundam chin guard
  body.poly([hx(2), hy(7), hx(10), hy(7), hx(8), hy(12.5), hx(4), hy(12.5)])
    .fill({ color: red, alpha });

  // 7. Unstoppable Golden Aura (indicates CC/hitstun immunity throughout Robot form)
  const auraCx = j.chest.x;
  const auraCy = (j.chest.y + j.hip.y) * 0.5 - 6 * s;
  const auraPulse = 0.9 + Math.sin(clock * 8.5) * 0.1;
  glow.ellipse(auraCx, auraCy, 58 * s * auraPulse, 70 * s * auraPulse)
    .fill({ color: 0xfacc15, alpha: alpha * 0.075 })
    .stroke({ color: 0xf59e0b, width: 5.5 * s, alpha: alpha * 0.22 });
  glow.ellipse(auraCx, auraCy, 52 * s, 64 * s)
    .stroke({ color: 0xfef08a, width: 1.8 * s, alpha: alpha * 0.62 });
  for (let i = 0; i < 4; i++) {
    const startA = clock * 2.1 + (i * Math.PI) / 2;
    const rx = 60 * s;
    const ry = 71 * s;
    glow.moveTo(auraCx + Math.cos(startA) * rx, auraCy + Math.sin(startA) * ry);
    for (let k = 1; k <= 6; k++) {
      const a = startA + k * 0.14;
      glow.lineTo(auraCx + Math.cos(a) * rx, auraCy + Math.sin(a) * ry);
    }
    glow.stroke({
      color: i % 2 === 0 ? 0xfef08a : 0xfbbf24,
      width: 2.2 * s,
      alpha: alpha * 0.72,
      cap: 'round',
    });
  }

  // 8. Elbow Rocket-Punch Jet Thrusters during [E]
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
    ]).fill({ color: 0xff672b, alpha: alpha * thrust * 0.7 });
    glow.poly([...p(-3, port - 2), ...p(-jet * 0.72, port), ...p(-3, port + 3)])
      .fill({ color: 0xfff1be, alpha: alpha * thrust });
    glow.moveTo(...p(36 + thrust * 4, side * 10))
      .quadraticCurveTo(...p(50, side * 19), ...p(-28, side * 28))
      .stroke({ color: 0xc6efff, width: 2.3 * s, alpha: alpha * thrust * 0.66 });
    glow.moveTo(...p(26, side * 16))
      .quadraticCurveTo(...p(33, side * 30), ...p(-22, side * 36))
      .stroke({ color: 0x82c9e7, width: 1.2 * s, alpha: alpha * thrust * 0.46 });
  }
}
