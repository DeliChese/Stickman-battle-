import assert from 'node:assert/strict';
import test from 'node:test';
import { SonLamController } from '../src/game/heroes/sonLam.ts';
import { ACHIKO_Q } from '../src/game/heroes/achiko.ts';
import { AODAWA_E, AODAWA_Q, aodawaBlocksBlink, aodawaGroundProfile, aodawaLeapPoint, aodawaRidgeSteps, aodawaWallLimit } from '../src/game/heroes/aodawa.ts';
import { boxHitsHead, segmentHitsHead } from '../src/game/features/hurtboxes.ts';

function fixture(targets = []) {
  const hits = [];
  const context = {
    player: { x: 100, y: 560, facing: 1 },
    targets,
    clampX: (x) => Math.min(1000, Math.max(0, x)),
    surfaceY: () => 560,
    hit: (target, hit) => { hits.push({ id: target.id, ...hit }); return true; },
    energy: () => {},
    recoil: () => {},
    cue: () => {},
    disruptSummons: () => {},
  };
  return { context, hits };
}

test('Thạch Trấn hits around the landing point, grants one stack and adds 30% burst', () => {
  const targets = [
    { id: 1, x: 180, y: 560, isBoss: false },
    { id: 2, x: 210, y: 560, isBoss: true },
    { id: 3, x: 180, y: 400, isBoss: false },
    { id: 4, x: 535, y: 560, isBoss: false },
  ];
  const { context, hits } = fixture(targets);
  const controller = new SonLamController();
  controller.activate('aodawaSkillE', context);
  assert.deepEqual(hits.map(({ id, aodawa, power }) => [id, aodawa, power]),
    [[1, 'slam', 1.8 * 1.3], [2, 'slam', 1.8 * 1.3]]);
  assert.equal(controller.hud('aodawa').value, '1/3');
  assert.equal(AODAWA_E.slowSeconds, 3);
  assert.equal(AODAWA_E.slowMultiplier, 0.8);
  assert.ok(aodawaLeapPoint(context.player, { x: 600, y: 560 }, 0.5).y < 420);
  assert.deepEqual(aodawaLeapPoint(context.player, { x: 600, y: 560 }, 1), { x: 600, y: 560 });
});

test('Each Địa Mạch Phá placement raises one column at its own click position', () => {
  const targets = [
    { id: 1, x: 205, y: 560, isBoss: false },
    { id: 2, x: 375, y: 495, isBoss: true },
    { id: 3, x: 1310, y: 295, isBoss: false },
    { id: 4, x: 1370, y: 560, isBoss: false },
    { id: 5, x: 80, y: 560, isBoss: false },
  ];
  const { context, hits } = fixture(targets);
  context.clampX = (x) => x;
  const controller = new SonLamController();
  controller.onMeleeHit('aodawaCleave', targets[0], context);
  controller.plantAodawaColumn(205, 0);
  controller.update('aodawa', 0.1, context);
  assert.deepEqual(hits.map(({ id }) => id), [1]);
  controller.update('aodawa', 0.17, context);
  assert.deepEqual(hits.map(({ id }) => id), [1]);
  assert.equal(controller.visuals('aodawa', targets).filter(({ shape }) => shape === 'ridge').length, 1);
  controller.plantAodawaColumn(375, 1);
  controller.update('aodawa', 0.2, context);
  assert.deepEqual(hits.map(({ id, aodawa, flatAttack }) => [id, aodawa, flatAttack]), [[1, 'ridge', 25], [2, 'ridge', 25]]);
  assert.equal(hits[1].power, AODAWA_Q.power + AODAWA_Q.stackPower * 0.7);
  const adjacent = controller.visuals('aodawa', targets).flatMap((effect) =>
    effect.shape === 'ridge' ? aodawaRidgeSteps(effect.ridge) : []);
  assert.equal(adjacent.length, 2);
  assert.equal((adjacent[0].left + adjacent[0].right) / 2, 205);
  assert.equal((adjacent[1].left + adjacent[1].right) / 2, 375);
  assert.ok(adjacent[0].right < adjacent[1].left);
  assert.equal(aodawaWallLimit(100, 300, 560, 560, adjacent), 154.9);
  assert.equal(aodawaWallLimit(430, 340, 310, 560, adjacent), 340);
  const columns = Array.from({ length: 7 }, (_, i) => aodawaRidgeSteps({ x: 205 + i * 155, index: i, age: 0.18 })[0]);
  assert.deepEqual(columns.map((column) => column.index), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(Math.max(...columns.map((column) => column.height)), 250);
  assert.ok(aodawaGroundProfile(0, 1400, columns, () => 560).some(({ y }) => Math.abs(y - 310) < 0.001));
  assert.ok(!aodawaRidgeSteps({ x: 205, index: 0, age: 3 }).length);
  controller.update('aodawa', 3, context);
  assert.equal(hits.length, 2);
  assert.equal(controller.visuals('aodawa', targets).some(({ shape }) => shape === 'ridge'), false);
  assert.equal(controller.hud('aodawa').value, '0/3');
});

test('Columns have independent lifetimes and stop blinks through the solid rock', () => {
  const { context } = fixture();
  const controller = new SonLamController();
  controller.plantAodawaColumn(205, 0);
  controller.update('aodawa', 1.5, context);
  controller.plantAodawaColumn(375, 1);
  controller.update('aodawa', 0.2, context);
  const ridges = () => controller.visuals('aodawa', []).filter(({ shape }) => shape === 'ridge');
  assert.deepEqual(ridges().map(({ ridge }) => ridge.x), [205, 375]);
  const steps = ridges().flatMap(({ ridge }) => aodawaRidgeSteps(ridge));
  assert.ok(aodawaBlocksBlink({ x: 100, y: 560 }, { x: 500, y: 560 }, steps, () => 560));
  assert.ok(aodawaBlocksBlink({ x: 500, y: 560 }, { x: 100, y: 560 }, steps, () => 560));
  assert.ok(aodawaBlocksBlink({ x: 100, y: 560 }, { x: 205, y: 490 }, steps, () => 560));
  assert.equal(aodawaBlocksBlink({ x: 100, y: 300 }, { x: 500, y: 300 }, steps, () => 560), false);
  assert.equal(aodawaBlocksBlink({ x: 275, y: 560 }, { x: 295, y: 560 }, steps, () => 560), false);
  controller.update('aodawa', 1.4, context);
  assert.deepEqual(ridges().map(({ ridge }) => ridge.x), [375]);
});

test('Bramble intercepts only shots crossing its height and breaks after absorbing 110 damage', () => {
  const { context } = fixture();
  const controller = new SonLamController();
  controller.activate('futugoSkillE', context);
  const high = { from: { x: 275, y: 440 }, to: { x: 100, y: 440 } };
  const through = { from: { x: 275, y: 512 }, to: { x: 100, y: 512 } };
  assert.equal(controller.blockShot(high, 80), false);
  assert.equal(controller.blockShot(through, 55), true);
  assert.equal(controller.blockShot(through, 55), true);
  assert.equal(controller.blockShot(through, 5), false);
  controller.activate('futugoSkillE', context);
  controller.update('futugo', 5, context);
  assert.equal(controller.blockShot(through, 5), false);
});

test('Aodawa keeps every placed column during Q and collapses them together afterward', () => {
  const { context } = fixture();
  const controller = new SonLamController();
  const columns = () => controller.visuals('aodawa', []).filter(({ shape }) => shape === 'ridge');
  controller.plantAodawaColumn(180, 0, true);
  controller.update('aodawa', 2.8, context);
  controller.plantAodawaColumn(350, 1, true);
  controller.update('aodawa', 1, context);
  assert.deepEqual(columns().map(({ ridge }) => aodawaRidgeSteps(ridge).length), [1, 1]);
  controller.finishAodawaColumns();
  controller.update('aodawa', 2.9, context);
  assert.equal(columns().length, 2);
  controller.update('aodawa', 0.11, context);
  assert.equal(columns().length, 0);
});

test('Moutte sends laughing masks to the selected target for eight seconds', () => {
  const target = { id: 8, x: 400, y: 560, isBoss: false, invincibleTimer: 0 };
  const { context } = fixture([target]);
  const mocked = [];
  context.mock = (selected) => { mocked.push(selected.id); return true; };
  const controller = new SonLamController();
  controller.update('moutte', 0, context);
  controller.prepare({ x: 400, y: 512 });
  controller.activate('moutteSkillE', context);
  assert.deepEqual(mocked, [8]);
  assert.equal(controller.visuals('moutte', [target]).filter((fx) => fx.shape === 'mask').length, 1);
  controller.update('moutte', 8, context);
  assert.equal(controller.visuals('moutte', [target]).some((fx) => fx.shape === 'mask'), false);
});

test('Moutte stage fires balloons and candy for ten seconds at the chosen target', () => {
  const target = { id: 8, x: 400, y: 560, isBoss: false, invincibleTimer: 0 };
  const { context, hits } = fixture([target]);
  const controller = new SonLamController();
  controller.prepare({ x: 400, y: 512 });
  controller.activate('moutteSkillQ', context);
  assert.equal(controller.performing, true);
  for (let i = 0; i < 570; i++) controller.update('moutte', 1 / 60, context);
  assert.ok(hits.some(({ power }) => power === 1.15));
  assert.ok(hits.some(({ power }) => power === 1.55));
  assert.equal(controller.visuals('moutte', [target]).some((fx) => fx.shape === 'stage'), true);
  for (let i = 0; i < 32; i++) controller.update('moutte', 1 / 60, context);
  assert.equal(controller.performing, false);
});

test('Melee and projectiles detect the visible head independently of the body', () => {
  const head = { x: 240, y: 420, radius: 14 };
  assert.equal(boxHitsHead(head, 207, 409, 23, 5), true);
  assert.equal(boxHitsHead(head, 200, 390, 23, 5), false);
  assert.equal(segmentHitsHead(head, { x: 210, y: 410 }, { x: 260, y: 410 }), true);
  assert.equal(segmentHitsHead(head, { x: 210, y: 403 }, { x: 260, y: 403 }), false);
});

test('Hunt mark follows a target ID after relocation and disappears on expiry', () => {
  const target = { id: 7, x: 270, y: 560, isBoss: false };
  const { context } = fixture([target]);
  const controller = new SonLamController();
  controller.prepare({ x: target.x, y: target.y - 48 });
  controller.activate('achikoShot', context);
  controller.update('achiko', 0.13, context);
  target.x = 420;
  assert.equal(controller.visuals('achiko', [target]).find((effect) => effect.shape === 'huntMark')?.x, 420);
  controller.update('achiko', 5, context);
  assert.ok(controller.visuals('achiko', [target]).every((effect) => effect.shape !== 'huntMark'));
});

test('Moutte loses the link when an opponent defeats one spirit and can link after it returns', () => {
  const { context } = fixture();
  const controller = new SonLamController();
  controller.update('moutte', 0, context);
  assert.equal(controller.canLink(), true);
  const wolf = controller.visuals('moutte', []).find((effect) => effect.shape === 'wolf');
  assert.equal(controller.strikeSpirits(wolf, wolf, 20, 62), true);
  assert.equal(controller.canLink(), false);
  controller.update('moutte', 4.51, context);
  assert.equal(controller.canLink(), true);
});

test('Achiko releases one straight piercing arrow and hits multiple targets once', () => {
  const controller = new SonLamController();
  const targets = [
    { id: 1, x: 560, y: 514, isBoss: false, invincibleTimer: 0 },
    { id: 2, x: 1120, y: 458, isBoss: true, invincibleTimer: 0 },
    { id: 3, x: 530, y: 601, isBoss: false, invincibleTimer: 0 },
  ];
  const { context, hits } = fixture(targets);
  controller.prepare({ x: 600, y: 462 });
  controller.activate('achikoSkillQ', context);
  assert.equal(controller.visuals('achiko', targets).filter((effect) => effect.shape === 'piercingArrow').length, 1);
  assert.equal(controller.shootingSpeed, ACHIKO_Q.shotSpeedMultiplier);
  for (let i = 0; i < 36; i++) controller.update('achiko', 1 / 60, context);
  assert.deepEqual(hits.map(({ id, piercing, stun, shot }) => [id, piercing, stun, shot]), [
    [1, true, 2, undefined], [2, true, 2, undefined],
  ]);
  controller.update('achiko', ACHIKO_Q.buffSeconds, context);
  assert.equal(controller.shootingSpeed, 1);
});

test('Ưng Truy crosses multiple targets and applies a single bleed to each', () => {
  const controller = new SonLamController();
  const targets = [
    { id: 1, x: 185, y: 497, isBoss: false, invincibleTimer: 0 },
    { id: 2, x: 370, y: 497, isBoss: false, invincibleTimer: 0 },
    { id: 3, x: 280, y: 625, isBoss: false, invincibleTimer: 0 },
  ];
  const { context, hits } = fixture(targets);
  controller.update('achiko', 0, context);
  controller.prepare({ x: 500, y: 449 });
  controller.activate('achikoSkillE', context);
  for (let i = 0; i < 40; i++) controller.update('achiko', 1 / 60, context);
  assert.deepEqual(hits.map(({ id, bleed }) => [id, bleed?.seconds]), [[1, 3], [2, 3]]);
});

test('Achiko previews the same 650px hawk path that E uses on release', () => {
  const controller = new SonLamController();
  const { context, hits } = fixture([{ id: 1, x: 675, y: 497, isBoss: false, invincibleTimer: 0 }]);
  controller.update('achiko', 0, context);
  controller.prepare({ x: 975, y: 449 });
  const path = controller.previewHawkPath(context);
  assert.deepEqual(path, { shape: 'aim', x: 55, y: 449, end: { x: 705, y: 449 } });
  assert.equal(controller.visuals('achiko', context.targets).some((effect) => effect.shape === 'hawkDive'), false);
  controller.activate('achikoSkillE', context);
  for (let i = 0; i < 40; i++) controller.update('achiko', 1 / 60, context);
  assert.deepEqual(hits.map(({ id }) => id), [1]);
});

test('The third arrow on the same Hunt Mark triggers a bonus and starts a new sequence', () => {
  const controller = new SonLamController();
  const target = { id: 1, x: 240, y: 560, isBoss: false, invincibleTimer: 0 };
  const { context, hits } = fixture([target]);
  for (let i = 0; i < 4; i++) {
    controller.prepare({ x: target.x, y: target.y - 48 });
    controller.activate('achikoShot', context);
    controller.update('achiko', 0.12, context);
  }
  assert.equal(hits.length, 4);
  assert.equal(hits[0].power, hits[1].power);
  assert.ok(hits[2].power > hits[1].power);
  assert.equal(hits[0].power, hits[3].power);
});
