import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMatchSummaryLabels,
  computeEffectiveArmorValue,
  computeEffectiveMagicArmorValue,
  computeLedgeKnockbackScale,
  evaluateDenraiCoinZone,
  mitigateArmorDamageBonus,
  shortSkillLabel,
} from '../src/game/features/engineCombatMath.ts';
import {
  buildPvpVisualMeta,
  collectPvpLiveFxSnapshot,
} from '../src/game/features/pvpFxSnapshot.ts';

test('shortSkillLabel and buildMatchSummaryLabels produce concise Vietnamese labels', () => {
  assert.equal(shortSkillLabel('Ngự Phong Bộ (6s) — Lướt chém gió', 'Kỹ năng'), 'Ngự Phong Bộ');
  assert.equal(shortSkillLabel('Combo 4 nhát kiếm gió nhanh liên tiếp', 'Đánh thường'), 'Đánh thường');
  assert.equal(shortSkillLabel(undefined, 'Chiêu cuối'), 'Chiêu cuối');

  const labels = buildMatchSummaryLabels({
    basic: 'Combo 4 nhát kiếm gió nhanh',
    skillE: 'Ngự Phong Bộ (6s) — Lướt chém',
    skillQ: 'Cuồng Phong — Triệu hồi lốc xoáy',
    passive: 'Phong Ý — Tích gió tăng tốc',
  });
  assert.equal(labels.basic, 'Đánh thường');
  assert.equal(labels.skillE, '[E] Ngự Phong Bộ');
  assert.equal(labels.skillQ, '[Q] Cuồng Phong');
  assert.equal(labels.passiveProc, 'Nội tại · Phong Ý');
});

test('armor, magic armor, and bonus armor mitigation compute accurately', () => {
  const armor = computeEffectiveArmorValue({
    baseArmor: 20,
    relicBonusArmor: 10,
    heroBonusArmor: 20,
    tfBonusPct: 0.2,
    corrosionActive: true,
    corrosionMult: 0.75,
    inToxicCloud: true,
    toxicDefPenalty: 0.2,
  });
  // base=50, tfBonus=10 => 60 * 0.75 * 0.8 = 36
  assert.equal(armor, 36);

  const mArmor = computeEffectiveMagicArmorValue({
    baseMagicArmor: 20,
    relicBonusMagicArmor: 10,
    heroBonusMagicArmor: 10,
    corrosionActive: true,
    corrosionMult: 0.5,
  });
  assert.equal(mArmor, 20);

  assert.equal(mitigateArmorDamageBonus(100, 0, 100), 50);
  assert.equal(mitigateArmorDamageBonus(100, 50, 0), 100);
  assert.equal(mitigateArmorDamageBonus(0, 50, 50), 0);
});

test('computeLedgeKnockbackScale dampens knockback near elevated edges only', () => {
  assert.deepEqual(computeLedgeKnockbackScale(300, -200, false, 10, false), { vx: 300, vy: -200 });
  assert.deepEqual(computeLedgeKnockbackScale(300, -200, true, 120, false), { vx: 300, vy: -200 });

  const rim = computeLedgeKnockbackScale(100, -100, true, 0, true);
  assert.equal(rim.vx, 36);
  assert.equal(rim.vy, -52);
});

test('evaluateDenraiCoinZone classifies perfect, danger, and deflect zones', () => {
  const perfect = evaluateDenraiCoinZone({
    spinAngle: Math.PI / 2, // 90 deg
    coinX: 100,
    coinY: 300,
    playerX: 50,
    playerY: 400,
    playerFacing: 1,
    nearestEnemyPos: { x: 200, y: 348 },
  });
  assert.equal(perfect.zone, 'perfect');
  assert.equal(Math.round(perfect.reflectDirX), 1);
  assert.equal(Math.round(perfect.reflectDirY), 0);

  const danger = evaluateDenraiCoinZone({
    spinAngle: 0.05,
    coinX: 150,
    coinY: 300,
    playerX: 50,
    playerY: 350,
    playerFacing: 1,
    nearestEnemyPos: null,
  });
  assert.equal(danger.zone, 'danger');
  assert.ok(danger.reflectDirX < 0);

  const deflect = evaluateDenraiCoinZone({
    spinAngle: Math.PI / 4, // 45 deg
    coinX: 100,
    coinY: 300,
    playerX: 50,
    playerY: 400,
    playerFacing: 1,
    nearestEnemyPos: null,
  });
  assert.equal(deflect.zone, 'deflect');
});

test('buildPvpVisualMeta prioritizes active statusTag and gates hero fields cleanly', () => {
  const meta = buildPvpVisualMeta({
    characterId: 'chronos',
    playerState: 'idle',
    chindAberration: false,
    sakuraPetalCount: 0,
    alkoneBloodRageTimer: 0,
    aetherStormTimer: 0,
    denraiStealthTimer: 0,
    juraenForm: 'lance',
    juraenHasLance: true,
    tfuneonStance: 'melee',
    tfuneonFortifying: false,
    kenseiParryActive: false,
    kenseiDomainActive: false,
    chronosTimeStopped: true,
    takayoRobotActive: false,
    zhimingDrunk: false,
    enaderCityActive: false,
    enaderSniperActive: false,
    enaderAimAngle: 0,
    kohanoUltTimer: 0,
    kohanoLastSilencedTimer: 0,
    centonePylon: null,
    takiiroRBuffTimer: 0,
    takiiroPulling: false,
    takiiroMeteorActive: false,
  });
  assert.equal(meta.statusTag, 'THỜI KHÔNG');
  assert.equal(meta.juraenForm, undefined);
  assert.equal(meta.chindSwordMode, false);
});

test('collectPvpLiveFxSnapshot serializes domain slows and hero FX without mutating inputs', () => {
  const snap = collectPvpLiveFxSnapshot({
    characterId: 'chronos',
    clock: 1.5,
    player: { x: 200, y: 400, facing: 1, state: 'idle' },
    flyingSwords: [{ x: 10.4, y: 20.6, angle: 1.2345 }],
    fireWaves: [],
    thrownDaggers: [],
    triangleDaggers: [],
    bullets: [],
    tossedCoins: [],
    chindFireChainTimer: 0,
    chindFireEndX: 0,
    chindFireEndY: 0,
    sakuraPetals: Array.from({ length: 40 }, (_, i) => ({ x: i * 10, y: 300 })),
    magicPouches: [],
    aetherBeamTimer: 0,
    aetherBeamAngle: 0,
    stormStrikes: [],
    chronosFx: {
      timeStopped: true,
      bolts: [{ x: 320.2, y: 380.8 }],
    },
  });
  assert.equal(snap.domainSlow, 0.28);
  assert.equal(snap.domainColor, 0xfbbf24);
  assert.equal(snap.fx[0].k, 'sword');
  assert.ok(snap.fx.some((item) => item.k === 'domain' && item.clock));
  assert.ok(snap.fx.some((item) => item.k === 'bullet'));
  const petalCount = snap.fx.filter((item) => item.k === 'petal').length;
  assert.equal(petalCount, 20);
});
