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
import { CHARACTER_LIST } from '../src/game/classes.ts';
import { computeSkeleton, evaluateTargetPose } from '../src/game/rig.ts';
import { sound } from '../src/game/audio.ts';
import { computeAimWorldFromVector } from '../src/game/features/playerCommandDispatch.ts';
import { inpreplayDuelControl } from '../src/game/features/playerInputController.ts';
import { DuelAiController } from '../src/game/features/duelAi.ts';
import { daiSeq_updateActiveHeroSequences } from '../src/game/features/duelAiHeroSequences.ts';
import { daiCast_castSignatureE, daiCast_castSignatureQ } from '../src/game/features/duelAiSignatureCasts.ts';
import { daiRnd_drawCurvedBladeShape, daiRnd_render } from '../src/game/features/duelAiRenderer.ts';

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

test('rig.ts modular dispatcher produces valid finite poses and skeletons across all 34 hero stances', () => {
  const playable = CHARACTER_LIST.filter((c) => c.playable);
  assert.equal(playable.length, 34);
  for (const hero of playable) {
    for (const state of ['idle', 'walk', 'attack1', 'hit', 'death']) {
      const pose = evaluateTargetPose(state, 0.25, 0.5, 1.2, 0, hero.id);
      for (const [k, v] of Object.entries(pose)) {
        if (typeof v === 'number') {
          assert.ok(Number.isFinite(v), `Non-finite pose value ${k}=${v} for ${hero.id}:${state}`);
        }
      }
      const skel = computeSkeleton(300, 500, 1, pose, 1, { hasDualKatanas: true });
      assert.ok(Number.isFinite(skel.head.x) && Number.isFinite(skel.head.y), `Bad head joint for ${hero.id}:${state}`);
      assert.ok(Number.isFinite(skel.footL.x) && Number.isFinite(skel.footR.y), `Bad foot joint for ${hero.id}:${state}`);
    }
  }

  // Verify all 5 dodge styles (roll, slide, hop, vault, matrix) in both directions produce finite, distinct poses
  const dodgeSnapshots = new Set();
  for (const style of ['roll', 'slide', 'hop', 'vault', 'matrix']) {
    for (const dir of [1, -1]) {
      const pose = evaluateTargetPose('dodge', 0.16, 0.32, 0.8, 0, 'ronin', false, false, undefined, dir, style);
      for (const [k, v] of Object.entries(pose)) {
        if (typeof v === 'number') {
          assert.ok(Number.isFinite(v), `Non-finite dodge pose ${k}=${v} for ${style}:${dir}`);
        }
      }
      const skel = computeSkeleton(300, 500, 1, pose, 1, { hasDualKatanas: true });
      assert.ok(Number.isFinite(skel.head.x) && Number.isFinite(skel.head.y));
      assert.ok(Number.isFinite(skel.footL.x) && Number.isFinite(skel.footR.y));
      if (dir === 1) {
        dodgeSnapshots.add(`${pose.hipY.toFixed(2)}:${pose.torso.toFixed(2)}:${pose.upperLegL.toFixed(2)}`);
      }
    }
  }
  assert.equal(dodgeSnapshots.size, 5, 'All 5 dodge styles should produce distinct mid-frame poses');

  // Verify both death styles (classic, kneel_collapse) produce finite, distinct poses
  const classicDeath = evaluateTargetPose('death', 0.3, 0.88, 0.5, 0, 'ronin', false, false, undefined, 1, 'roll', 'classic');
  const kneelDeath = evaluateTargetPose('death', 0.3, 0.88, 0.5, 0, 'ronin', false, false, undefined, 1, 'roll', 'kneel_collapse');
  assert.notEqual(classicDeath.torso, kneelDeath.torso, 'classic and kneel_collapse death styles must be distinct');
  for (const [label, p] of [['classic', classicDeath], ['kneel_collapse', kneelDeath]]) {
    for (const [k, v] of Object.entries(p)) {
      if (typeof v === 'number') assert.ok(Number.isFinite(v), `Non-finite death pose ${k}=${v} for ${label}`);
    }
    const skel = computeSkeleton(300, 500, 1, p, 1, { hasDualKatanas: true });
    assert.ok(Number.isFinite(skel.head.x) && Number.isFinite(skel.footR.y));
  }
});

test('audio.ts modular hero SFX facade dispatches cleanly for all 34 heroes in headless Node', (t) => {
  const prevMuted = sound.muted;
  sound.muted = true;
  t.after(() => {
    sound.muted = prevMuted;
  });
  const playable = CHARACTER_LIST.filter((c) => c.playable);
  assert.equal(playable.length, 34);
  assert.doesNotThrow(() => {
    for (const hero of playable) {
      sound.playHeroBasicAttack(hero.id, false, 1);
      sound.playHeroBurst(hero.id);
    }
    sound.playSkillE();
    sound.playUltimateBlast();
    sound.playKazetsuWindSlash(true);
    sound.playJuraenTransform();
    sound.playOceanorLightning();
    sound.playKenseiParry();
    sound.playChronosTimeStop();
    sound.playSwatRifle(true);
    sound.playWallCrash(true);
    sound.playStyleUp(2);
    sound.playFinisherCut(true);
  });
});

test('playerCommandDispatch computeAimWorldFromVector and playerInputController replayDuelControl preserve parity', () => {
  const fakeEng = {
    player: { x: 1000, y: 500, facing: 1 },
    arena: { arenaLeft: 0, arenaRight: 5000, groundY: 560 },
    juraenAimReach: () => 400,
    findNearestEnemy: () => ({ x: 1320, y: 490 }),
  };

  // Explicit vector aim clamps cleanly and scales by reach
  const aimed = computeAimWorldFromVector(fakeEng, 1, 0);
  assert.equal(aimed.x, 1400);
  assert.equal(aimed.y, 452);

  // Zero vector falls back to nearest enemy torso
  const fallback = computeAimWorldFromVector(fakeEng, 0, 0);
  assert.deepEqual(fallback, { x: 1320, y: 444 });

  // replayDuelControl routes every DuelControl packet into the matching command method
  const calls = [];
  const replayEng = {
    isPlayerTimeFrozen: () => false,
    keys: new Set(),
    phase: 'playing',
    paused: false,
    mode: 'training',
    hitstopTimer: 0,
    tryPlayerAttack: () => calls.push(['attackKey', 'KeyJ']),
    setVirtualMove: (x, y) => calls.push(['move', x, y]),
    setVirtualAim: (x, y, a) => calls.push(['aim', x, y, a]),
    virtualAttack: (x, y) => calls.push(['attack', x, y]),
    virtualJump: () => calls.push(['jump']),
    virtualDeflect: () => calls.push(['deflect']),
    virtualDodge: (x, y) => calls.push(['dodge', x, y]),
    virtualSkillEDown: (x, y) => calls.push(['eDown', x, y]),
    virtualSkillEUp: (x, y) => calls.push(['eUp', x, y]),
    virtualSkillQ: (x, y) => calls.push(['q', x, y]),
    virtualSkillR: () => calls.push(['r']),
    virtualSkillF: () => calls.push(['f']),
  };
  inpreplayDuelControl(replayEng, { kind: 'move', x: 1, y: 0 });
  inpreplayDuelControl(replayEng, { kind: 'attack', x: 0.5, y: 0 });
  inpreplayDuelControl(replayEng, { kind: 'r' });
  inpreplayDuelControl(replayEng, { kind: 'f' });
  inpreplayDuelControl(replayEng, { kind: 'key', code: 'KeyJ', down: true });
  assert.deepEqual(calls, [
    ['move', 1, 0],
    ['attack', 0.5, 0],
    ['r'],
    ['f'],
    ['attackKey', 'KeyJ'],
  ]);
});

test('DuelAiController modular sequence, cast, and renderer modules export cleanly and reset state', () => {
  assert.equal(typeof daiSeq_updateActiveHeroSequences, 'function');
  assert.equal(typeof daiCast_castSignatureE, 'function');
  assert.equal(typeof daiCast_castSignatureQ, 'function');
  assert.equal(typeof daiRnd_drawCurvedBladeShape, 'function');
  assert.equal(typeof daiRnd_render, 'function');

  const ctrl = new DuelAiController();
  assert.doesNotThrow(() => {
    ctrl.resetRoundState('ROUND 1');
    assert.equal(ctrl.isBuffActive('ronin'), false);
    assert.equal(ctrl.isBuffActive('kensei'), false);
    ctrl.clearAll();
  });
});
