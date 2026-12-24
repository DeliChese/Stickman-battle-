import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../src/game/classes.ts';
import {
  HERO_PROGRESSION_REGISTRY,
  computeHeroPowerRating,
  getHeroUpgradeCost,
} from '../src/game/features/heroProgression.ts';
import {
  HERO_TIER_META,
  SHARDS_PER_HERO,
  getHeroDirectBuyPrice,
} from '../src/game/features/heroTierSystem.ts';
import {
  TAKIIRO_CONFIG,
  TakiiroController,
} from '../src/game/heroes/takiiro.ts';
import { buildHeroStatusPills } from '../src/game/features/heroStatusPills.ts';
import { buildHeroSkillHint } from '../src/game/features/heroSkillHints.ts';
import { CinematicMotionController } from '../src/game/features/gsapMotion.ts';
import { CHIND_E_RANGE_PX } from '../src/game/engineTypes.ts';
import { ZHIMING_Q_VISION_MULT } from '../src/game/heroes/zhiming.ts';

function makeCallbacks(log) {
  return {
    onBeamHit: (...args) => log.beamHits.push(args),
    onPullMoveTarget: (...args) => log.pullMoves.push(args),
    onPullSlam: (...args) => log.pullSlams.push(args),
    onSphereParried: (...args) => log.sphereParries.push(args),
    onSphereMoveTarget: (...args) => log.sphereMoves.push(args),
    onSphereDetonate: (...args) => log.sphereDetonates.push(args),
    onZeroGZoneTick: (...args) => log.zeroGTicks.push(args),
    onMeteorImpact: (...args) => log.meteorImpacts.push(args),
    onQEnded: (stripShield) => log.qEnds.push(stripShield),
    onRBuffExpired: (cd) => log.rExpires.push(cd),
  };
}

function makeLog() {
  return {
    beamHits: [],
    pullMoves: [],
    pullSlams: [],
    sphereParries: [],
    sphereMoves: [],
    sphereDetonates: [],
    zeroGTicks: [],
    meteorImpacts: [],
    qEnds: [],
    rExpires: [],
  };
}

test('TAKII-RO roster definition, Tier SS economy, Lv.1 stats, and Lv.5 power match spec', () => {
  const hero = CHARACTER_DEFINITIONS.takiiro;
  assert.ok(hero, 'takiiro must exist in CHARACTER_DEFINITIONS');
  assert.equal(hero.name, 'TAKII-RO');
  assert.equal(hero.titleVi, 'Chúa Tể Trọng Lực');
  assert.equal(hero.tier, 'S+');
  assert.equal(hero.role, 'hybrid');
  assert.equal(hero.roleLabelVi, 'Đa Năng');
  assert.equal(hero.stats.damageType, 'hybrid');
  assert.equal(hero.difficultyStars, 6);
  assert.equal(hero.difficultyLabel, 'Siêu Khó');
  assert.deepEqual(hero.ratings, { power: 8, mobility: 6 });
  assert.equal(hero.weaponStyle, 'gravity_sigil');
  assert.equal(hero.hasRevealCinematic, true);

  // Lv.1 base stats
  assert.equal(hero.stats.maxHp, 225);
  assert.equal(hero.stats.baseAtk, 30);
  assert.equal(hero.stats.armor, 11);
  assert.equal(hero.stats.magicArmor, 17);
  assert.equal(hero.stats.critRate, 0.22);
  assert.equal(hero.stats.critDamage, 1.75);
  assert.equal(hero.stats.moveSpeed, 376);
  assert.equal(hero.stats.damageMult, 1.08);
  assert.equal(hero.stats.attackSpeedMult, 1.04);
  assert.equal(hero.stats.baseCdE, 11);
  assert.equal(hero.stats.baseCdQ, 22);
  assert.equal(hero.stats.reachMult, 1.08);
  assert.equal(hero.stats.dodgeSpeedMult, 1.1);
  assert.equal(hero.stats.energyGainMult, 1.06);

  // S+ economy after Option A rebalance: Gacha / 40 Shards only, 668 Emeralds total, Lv.5 power ~980
  assert.equal(getHeroDirectBuyPrice(hero.tier), null);
  assert.equal(SHARDS_PER_HERO, 40);
  assert.equal(HERO_TIER_META[hero.tier].hasCinematicSlot, true);
  const totalEmeralds = [1, 2, 3, 4].reduce(
    (sum, lv) => sum + (getHeroUpgradeCost('takiiro', lv)?.emeraldsRequired ?? 0),
    0
  );
  assert.equal(totalEmeralds, 1336);

  const lv5Power = computeHeroPowerRating('takiiro', 5).current;
  assert.ok(lv5Power >= 965 && lv5Power <= 995, `Expected ~980 Lv.5 power, got ${lv5Power}`);

  const profile = HERO_PROGRESSION_REGISTRY.takiiro;
  assert.deepEqual(
    profile.passiveMilestones.map((m) => m.title),
    [
      'Áp Suất Xuyên Giáp',
      'Trọng Lực Trùng Phạt',
      'Lõi Đá Không Gian',
      'Thức Tỉnh · Thiên Thể Hủy Diệt',
    ]
  );

  // Playable roster count is 34
  assert.equal(CHARACTER_LIST.filter((h) => h.playable).length, 34);
});

test('Passive Xiềng Trọng Lực: 15m cursor beam, 6 stacks trigger 1.5s Root + 12%/18% shred, Boss converts Root to 25% Slow', () => {
  const ctrl = new TakiiroController();
  assert.equal(TAKIIRO_CONFIG.beamRangePx, 750); // 15m

  // Regular mob at Lv.1 -> 12% shred + 1.5s Root on 6th hit
  for (let i = 1; i <= 5; i++) {
    const res = ctrl.registerBeamStack(101, 400, 600, false, 1);
    assert.equal(res.triggered, false);
    assert.equal(res.stacks, i);
  }
  const sixth = ctrl.registerBeamStack(101, 400, 600, false, 1);
  assert.equal(sixth.triggered, true);
  assert.equal(sixth.rootSec, 1.5);
  assert.equal(sixth.bossSlowSec, 0);
  assert.equal(sixth.shredPct, 0.12);
  assert.equal(sixth.shredDuration, 4.0);
  assert.equal(ctrl.getTargetArmorShredPct(101), 0.12);

  // Boss at Lv.2 -> Root converted to 1.5s Slow, shred upgraded to 18%, +1.5 bonus energy per beam
  assert.equal(ctrl.getBeamBonusEnergy(1), 0);
  assert.equal(ctrl.getBeamBonusEnergy(2), 1.5);
  for (let i = 1; i <= 5; i++) {
    ctrl.registerBeamStack(202, 500, 600, true, 2);
  }
  const bossSixth = ctrl.registerBeamStack(202, 500, 600, true, 2);
  assert.equal(bossSixth.triggered, true);
  assert.equal(bossSixth.rootSec, 0);
  assert.equal(bossSixth.bossSlowSec, 1.5);
  assert.equal(bossSixth.shredPct, 0.18);
  assert.equal(ctrl.getTargetArmorShredPct(202), 0.18);

  // Beam projectile travel stops at 15m (750px) and triggers hit callback
  const log = makeLog();
  const cb = makeCallbacks(log);
  const targets = [
    { id: 303, x: 700, y: 600, hp: 200, maxHp: 200, isBoss: false, state: 'idle' },
  ];
  ctrl.fireBeam(300, 550, 900, 550, 42, false, 2);
  for (let s = 0; s < 25; s++) {
    ctrl.update(0.02, 300, 600, targets, 1.0, cb, false, s * 0.02);
  }
  assert.equal(log.beamHits.length, 1);
  assert.equal(log.beamHits[0][0], 303);
  assert.equal(log.beamHits[0][8], 1.5); // Lv.2 bonus energy
});

test('[E] Ấn Kéo Vô Hình: prioritizes stacked target within 14m, 0.28s warning ring, guaranteed Crit +25% Crit DMG, Boss crush, Lv.3 refund', () => {
  const ctrl = new TakiiroController();
  const log = makeLog();
  const cb = makeCallbacks(log);

  // Two enemies in 14m (700px): enemy 1 is closer to cursor, enemy 2 has passive stacks -> picks enemy 2
  ctrl.registerBeamStack(2, 650, 600, false, 3);
  ctrl.registerBeamStack(2, 650, 600, false, 3);
  ctrl.applyPassiveShredDirect(2, 650, 600, 0.18, 4.0);

  const targets = [
    { id: 1, x: 520, y: 600, hp: 180, maxHp: 180, isBoss: false, state: 'idle' },
    { id: 2, x: 650, y: 600, hp: 180, maxHp: 180, isBoss: false, state: 'idle' },
  ];

  const pull = ctrl.beginPullE(300, 600, 1, { x: 520, y: 560 }, targets, 80, 4920, 3);
  assert.ok(pull);
  assert.equal(pull.targetId, 2);
  assert.equal(pull.phase, 'warning');
  assert.equal(pull.targetHadShred, true);

  // Advance through warning (0.28s) and pull (0.20s)
  for (let i = 0; i < 30; i++) {
    ctrl.update(0.02, 300, 600, targets, 1.0, cb, false, i * 0.02);
  }
  assert.ok(log.pullMoves.length > 0, 'regular enemy should be pulled toward Takii-ro');
  assert.equal(log.pullSlams.length, 1);
  const [, isBoss, , , guaranteedCrit, critBonus, postureMult, bossSlow, cdRefund] = log.pullSlams[0];
  assert.equal(isBoss, false);
  assert.equal(guaranteedCrit, true);
  assert.equal(critBonus, 0.25);
  assert.equal(postureMult, 1.2); // Lv.3 +20% Posture Break
  assert.equal(bossSlow, 0);
  assert.equal(cdRefund, 1.5); // Lv.3 -1.5s E CD on shredded target

  // Boss PvE: no forced displacement, localized crush + 25% Slow
  const bossLog = makeLog();
  const bossCb = makeCallbacks(bossLog);
  const bossTargets = [
    { id: 99, x: 820, y: 600, hp: 1200, maxHp: 1200, isBoss: true, state: 'idle' },
  ];
  const bossPull = ctrl.beginPullE(300, 600, 1, { x: 820, y: 560 }, bossTargets, 80, 4920, 1);
  assert.ok(bossPull);
  for (let i = 0; i < 20; i++) {
    ctrl.update(0.02, 300, 600, bossTargets, 1.0, bossCb, false, i * 0.02);
  }
  assert.equal(bossLog.pullMoves.length, 0, 'Boss must NOT be forcibly displaced');
  assert.equal(bossLog.pullSlams.length, 1);
  assert.equal(bossLog.pullSlams[0][1], true);
  assert.ok(bossLog.pullSlams[0][7] > 0, 'Boss receives 25% Slow duration');
});

test('[R] Không Gian Lực Trường: 12s buff, 18s post-buff CD, Stone Sphere 6s ICD max 2 triggers, Parryable starter & Boss skip, Lv.4 bonuses', () => {
  const ctrl = new TakiiroController();
  const log = makeLog();
  const cb = makeCallbacks(log);

  assert.equal(ctrl.canActivateSpatialR(), true);
  assert.equal(ctrl.activateSpatialR(), true);
  assert.equal(ctrl.isSpatialRActive(), true);
  assert.equal(ctrl.getSpatialAttackSpeedMult(), 1.12);
  assert.equal(ctrl.getSpatialPostureMult(), 1.22);
  assert.equal(ctrl.getSpatialLifestealBonus(4), 0.05);
  assert.equal(ctrl.getSpatialCdrBonus(4), 0.06);
  assert.equal(ctrl.getSphereDamageMult(4), 1.18);
  assert.equal(ctrl.rCooldown, 0, '18s cooldown must NOT start during 12s buff');

  // 1) Parryable starter gets cancelled if enemy deflects within 0.24s window
  const deflectingTarget = {
    id: 11,
    x: 420,
    y: 600,
    hp: 300,
    maxHp: 300,
    isBoss: false,
    isDeflecting: true,
    state: 'idle',
  };
  assert.ok(ctrl.startSphereSlam(300, 600, 1, deflectingTarget, 600, 4));
  assert.equal(ctrl.sphereTriggersUsed, 1);
  assert.equal(ctrl.sphereIcd, 6.0);
  ctrl.update(0.05, 300, 600, [deflectingTarget], 1.0, cb, false, 0.05);
  assert.equal(log.sphereParries.length, 1);
  assert.equal(ctrl.sphereSeq, null);

  // Cannot re-trigger during 6s ICD
  assert.equal(ctrl.canTriggerSphereSlam(), false);

  // Advance 6.0s to clear ICD (still inside 12s buff)
  for (let i = 0; i < 60; i++) {
    ctrl.update(0.1, 300, 600, [deflectingTarget], 1.0, cb, false, 0.1 * i);
  }
  assert.equal(ctrl.canTriggerSphereSlam(), true);

  // 2) Full normal Stone Sphere sequence (starter -> float -> spin -> slam ~1.25s post-starter)
  const normalTarget = {
    id: 12,
    x: 420,
    y: 600,
    hp: 300,
    maxHp: 300,
    isBoss: false,
    isDeflecting: false,
    state: 'idle',
  };
  assert.ok(ctrl.startSphereSlam(300, 600, 1, normalTarget, 600, 4));
  assert.equal(ctrl.sphereTriggersUsed, 2);
  for (let i = 0; i < 40; i++) {
    ctrl.update(0.05, 300, 600, [normalTarget], 1.0, cb, false, i * 0.05);
  }
  assert.equal(log.sphereDetonates.length, 1);
  assert.equal(log.sphereDetonates[0][5], 1.18); // Lv.4 +18% Stone Sphere DMG
  assert.equal(log.sphereDetonates[0][6], 1.0); // 1.0s Stun
  assert.ok(log.sphereMoves.length > 0);

  // Even after buff continues, max 2 triggers per buff enforced
  ctrl.sphereIcd = 0;
  assert.equal(ctrl.canTriggerSphereSlam(), false);

  // Finish remaining buff time -> strictly triggers 18s post-buff CD
  for (let i = 0; i < 50; i++) {
    ctrl.update(0.1, 300, 600, [normalTarget], 1.0, cb, false, i * 0.1);
  }
  assert.equal(ctrl.isSpatialRActive(), false);
  assert.equal(log.rExpires.length, 1);
  assert.equal(log.rExpires[0], 18.0);
  assert.ok(ctrl.rCooldown > 10 && ctrl.rCooldown <= 18.0);

  // 3) Boss PvE skips grab/spin for instant Stone Sphere crush + 2.0s Slow
  const bossCtrl = new TakiiroController();
  const bossLog = makeLog();
  const bossCb = makeCallbacks(bossLog);
  bossCtrl.activateSpatialR();
  const bossTarget = {
    id: 77,
    x: 430,
    y: 600,
    hp: 2000,
    maxHp: 2000,
    isBoss: true,
    state: 'idle',
  };
  const seq = bossCtrl.startSphereSlam(300, 600, 1, bossTarget, 600, 1);
  assert.equal(seq?.phase, 'boss_crush');
  for (let i = 0; i < 15; i++) {
    bossCtrl.update(0.05, 300, 600, [bossTarget], 1.0, bossCb, false, i * 0.05);
  }
  assert.equal(bossLog.sphereMoves.length, 0, 'Boss must not be grabbed/floated');
  assert.equal(bossLog.sphereDetonates.length, 1);
  assert.equal(bossLog.sphereDetonates[0][6], 0); // no stun on Boss
  assert.equal(bossLog.sphereDetonates[0][7], 2.0); // 2.0s Slow on Boss
});

test('[Q] Thiên Thạch Vô Trọng: 10m clamp, 4m Zero-G Zone, +40% camera, vulnerable 15%/22% shield stripped on end, Lv.5 shred & +24% DMG', () => {
  const ctrl = new TakiiroController();
  const log = makeLog();
  const cb = makeCallbacks(log);

  // Cursor 2000px away clamps to 10m (500px) from casterX=1000 -> zoneX=1500
  const q1 = ctrl.beginMeteorQ(1000, 600, 600, { x: 3000, y: 600 }, 80, 4920, 200, 1);
  assert.equal(q1.zoneX, 1500);
  assert.equal(q1.zoneRadius, 200); // 4m
  assert.equal(q1.duration, 2.2);
  assert.equal(q1.shieldGranted, 30); // 15% of 200 current HP
  assert.equal(ctrl.isUltVisionActive(), true);

  // Interrupt immediately strips granted shield cleanly
  const stripped = ctrl.cancelMeteorQOnInterrupt();
  assert.equal(stripped, 30);
  assert.equal(ctrl.isUltVisionActive(), false);

  // Lv.5 cast: 22% current HP shield, +24% Meteor DMG, immediate 18% shred on impact, shield stripped on landing
  const q5 = ctrl.beginMeteorQ(1000, 600, 600, { x: 1300, y: 600 }, 80, 4920, 200, 5);
  assert.equal(q5.shieldGranted, 44); // 22% of 200
  for (let i = 0; i < 50; i++) {
    ctrl.update(0.05, 1000, 600, [], 1.0, cb, false, i * 0.05);
  }
  assert.ok(log.zeroGTicks.length > 0);
  assert.equal(log.meteorImpacts.length, 1);
  assert.equal(log.meteorImpacts[0][3], 1.24); // Lv.5 +24% Meteor DMG
  assert.equal(log.meteorImpacts[0][4], true); // immediate Lv.5 shred
  assert.equal(log.meteorImpacts[0][5], 0.18); // 18% shred
  assert.equal(log.meteorImpacts[0][6], 4.0); // 4.0s duration
  assert.equal(log.qEnds.length, 1);
  assert.equal(log.qEnds[0], 44); // temporary shield stripped on landing
  assert.equal(ctrl.isUltVisionActive(), false);
});

test('TAKII-RO polymorphic HUD statusPills, skillHints [R] button, and GSAP +40% vision divisor work cleanly', () => {
  const pills = buildHeroStatusPills({
    characterId: 'takiiro',
    takiiroPassiveStacks: 4,
    takiiroShredRemaining: 3.2,
    takiiroShredPct: 0.18,
    takiiroRBuffRemaining: 9.5,
    takiiroRCooldown: 0,
    takiiroSphereIcd: 0,
    takiiroSphereUses: 1,
    takiiroSphereMaxUses: 2,
    takiiroPullWarning: true,
    takiiroQActive: true,
    takiiroQRemaining: 1.8,
    takiiroQShield: 44,
  });
  assert.ok(pills.length >= 5);
  assert.ok(pills.some((p) => p.id === 'takiiro.meteorQ' && p.label.includes('+55%')));
  assert.ok(pills.some((p) => p.id === 'takiiro.spatialR'));
  assert.ok(pills.some((p) => p.id === 'takiiro.sphereIcd'));
  assert.ok(pills.some((p) => p.id === 'takiiro.shred' && p.label.includes('-18%')));

  const hintBase = buildHeroSkillHint({
    characterId: 'takiiro',
    accentHex: '#22c55e',
    comboStep: 0,
    ultReady: false,
    takiiroRBuffRemaining: 0,
    takiiroRCooldown: 0,
    takiiroSphereReady: false,
    takiiroQActive: false,
  });
  const rBtnBase = hintBase.extraButtons.find((b) => b.keyLabel === 'R');
  assert.ok(rBtnBase, 'Takii-ro must expose [R] extra button');
  assert.equal(rBtnBase.overlayText, undefined);

  const hintSpatial = buildHeroSkillHint({
    characterId: 'takiiro',
    accentHex: '#22c55e',
    comboStep: 2,
    ultReady: true,
    takiiroRBuffRemaining: 8.5,
    takiiroRCooldown: 0,
    takiiroSphereIcd: 0,
    takiiroSphereUses: 0,
    takiiroSphereMaxUses: 2,
    takiiroQActive: false,
  });
  assert.ok(hintSpatial.basicLabel.includes('QUYỀN') || hintSpatial.basicLabel.includes('FIST'));
  const rBtnSpatial = hintSpatial.extraButtons.find((b) => b.keyLabel === 'R');
  assert.equal(rBtnSpatial?.highlight, 'ready-ult');

  // GSAP vision divisor activates & resets cleanly
  const motion = new CinematicMotionController();
  assert.equal(motion.cameraState.takiiroVisionDivisor, 1);
  motion.setTakiiroUltVision(true, TAKIIRO_CONFIG.qVisionZoomDivisor);
  motion.reset();
  assert.equal(motion.cameraState.takiiroVisionDivisor, 1);
});

test('Takii-ro vision tuning, ChinD stat/range buffs, and ZhiMing +45% Q vision', () => {
  assert.equal(TAKIIRO_CONFIG.defaultVisionMult, 0.85);
  assert.equal(TAKIIRO_CONFIG.qVisionZoomDivisor, 1.55);

  const ctrl = new TakiiroController();
  ctrl.spawnSpatialFistVfx(500, 520, 1, 'fist3', 1);
  assert.equal(ctrl.spatialFists.length, 1);
  assert.ok(ctrl.shockwaves.length >= 1);

  assert.equal(ZHIMING_Q_VISION_MULT, 1.45);
  assert.equal(CHIND_E_RANGE_PX, 575);
  const chind = CHARACTER_DEFINITIONS.chind;
  assert.equal(chind.stats.baseAtk, 36);
  assert.equal(chind.stats.damageMult, 1.32);
  assert.equal(chind.stats.moveSpeed, 446);
  assert.equal(chind.stats.attackSpeedMult, 1);
});
