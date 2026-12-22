import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../src/game/classes.ts';
import {
  getHeroEffectivePullRatePct,
  pickWeightedHeroFromBucket,
} from '../src/game/features/heroTierSystem.ts';
import {
  HERO_PROGRESSION_REGISTRY,
  computeHeroPowerRating,
  getHeroLevelBonuses,
} from '../src/game/features/heroProgression.ts';
import { buildHeroStatusPills } from '../src/game/features/heroStatusPills.ts';
import {
  KOHANO_CONFIG,
  KohanoController,
  computeKohanoBossBlitzDamage,
  computeKohanoChokeSlamDamage,
} from '../src/game/heroes/kohano.ts';
import { ENADER_CONFIG, EnaderController } from '../src/game/heroes/enader.ts';

test('Enader rebalance: S+ rank, 4★, 200 HP, 350 speed, 0.25 gacha weight, preserved offensive stats', () => {
  const enader = CHARACTER_DEFINITIONS.enader;
  assert.equal(enader.tier, 'S+');
  assert.equal(enader.role, 'marksman');
  assert.equal(enader.difficultyStars, 4);
  assert.equal(enader.difficultyLabel, 'Đột Kích');
  assert.equal(enader.stats.maxHp, 200);
  assert.equal(enader.stats.moveSpeed, 350);
  assert.equal(enader.stats.baseAtk, 28);
  assert.equal(enader.stats.baseCdE, 10);
  assert.equal(enader.stats.baseCdQ, 17);
  assert.equal(enader.gachaWeight, 0.25);

  const otherSPlus = CHARACTER_LIST.find((h) => h.tier === 'S+' && h.id !== 'enader');
  assert.ok(otherSPlus, 'expected at least one standard S+ hero for rate comparison');

  const enaderHeroPct = getHeroEffectivePullRatePct(CHARACTER_LIST, 'enader', 'hero');
  const standardHeroPct = getHeroEffectivePullRatePct(CHARACTER_LIST, otherSPlus.id, 'hero');
  assert.ok(Math.abs(enaderHeroPct * 4 - standardHeroPct) < 1e-6);

  const enaderShardPct = getHeroEffectivePullRatePct(CHARACTER_LIST, 'enader', 'shards');
  const standardShardPct = getHeroEffectivePullRatePct(CHARACTER_LIST, otherSPlus.id, 'shards');
  assert.ok(Math.abs(enaderShardPct * 4 - standardShardPct) < 1e-6);

  const sPlusBucket = CHARACTER_LIST.filter((h) => h.tier === 'S+');
  let enaderPicks = 0;
  const samples = 1000;
  for (let i = 0; i < samples; i++) {
    const picked = pickWeightedHeroFromBucket(sPlusBucket, () => i / samples);
    if (picked.id === 'enader') enaderPicks++;
  }
  const totalWeight = sPlusBucket.reduce((acc, h) => acc + (h.gachaWeight ?? 1), 0);
  const expectedShare = 0.25 / totalWeight;
  assert.ok(Math.abs(enaderPicks / samples - expectedShare) < 0.02);
});

test('Enader E spawns 10 NPCs at 70 HP, grants +40% City Vision ONLY during E (never double-stacked in Q), and resets on end', () => {
  const ctrl = new EnaderController();
  assert.equal(ctrl.canActivateSniper(), false);
  assert.equal(ctrl.isCityVisionActive(), false);
  assert.equal(ctrl.getCameraVisionDivisor(), 1);
  assert.equal(ENADER_CONFIG.npcMaxHp, 70);
  assert.equal(ENADER_CONFIG.cityVisionZoomDivisor, 1.4);
  assert.equal(ENADER_CONFIG.sniperVisionZoomMult, 1.0);
  assert.equal(ENADER_CONFIG.sniperCooldown, 17.0);

  ctrl.activateCityIllusion(2500, 560, 5000);
  assert.equal(ctrl.cityActive, true);
  assert.equal(ctrl.npcs.length, 10);
  assert.ok(ctrl.npcs.every((npc) => npc.maxHp === 70 && npc.hp === 70));
  assert.equal(ctrl.isCityVisionActive(), true);
  assert.equal(ctrl.getCameraVisionDivisor(), 1.4);
  assert.equal(ctrl.canActivateSniper(), true);

  // Activating Q Sniper inherits the +40% City Vision without double-stacking
  assert.equal(ctrl.activateSniper(), true);
  assert.equal(ctrl.sniperActive, true);
  assert.equal(ctrl.getCameraVisionDivisor(), 1.4);

  // Move NPCs near Enader and destroy 9 of them
  ctrl.npcs.forEach((npc) => {
    npc.x = 2500;
    npc.y = 560;
  });
  for (let i = 0; i < 9; i++) {
    const res = ctrl.interceptDamageNear(2500, 516, 70, 120);
    assert.equal(res.intercepted, true);
    assert.equal(res.npcKilled, true);
    assert.equal(res.cityEnded, false);
    assert.equal(ctrl.isCityVisionActive(), true);
  }
  assert.equal(ctrl.npcs.length, 1);

  // Killing the 10th NPC ends City Illusion, ends Sniper, and resets camera vision divisor to 1.0
  const last = ctrl.interceptDamageNear(2500, 516, 70, 120);
  assert.equal(last.cityEnded, true);
  assert.equal(ctrl.cityActive, false);
  assert.equal(ctrl.sniperActive, false);
  assert.equal(ctrl.isCityVisionActive(), false);
  assert.equal(ctrl.getCameraVisionDivisor(), 1);
  assert.equal(ctrl.cityCooldownPending, true);

  // Lv.5 destroyed NPC rewards: 10 NPCs destroyed -> +30 Energy & 1.5s +12% Move Speed buff
  const rewards = ctrl.consumeNpcDeathRewards(5);
  assert.equal(rewards.destroyed, 10);
  assert.equal(rewards.energyGain, 30);
  assert.equal(ctrl.getMoveSpeedMult(5), 1.12);
});

test('Enader custom Lv.2-Lv.5 progression passives and Lv.5 power (~1100)', () => {
  const ctrl = new EnaderController();
  const profile = HERO_PROGRESSION_REGISTRY.enader;
  assert.equal(profile.passiveMilestones.find((m) => m.level === 2)?.title, 'Băng Đạn Chiến Thuật');
  assert.equal(profile.passiveMilestones.find((m) => m.level === 3)?.title, 'Mạng Lưới Ảo Ảnh');
  assert.equal(profile.passiveMilestones.find((m) => m.level === 4)?.title, 'Thấu Kính Scouter');
  assert.equal(profile.passiveMilestones.find((m) => m.level === 5)?.title, 'Thức Tỉnh · Sát Thủ Bóng Đô Thị');

  // Lv.2: rounds 7 & 8 gain +20% DMG & reload drops from 2.0s to 1.7s
  assert.equal(ctrl.getReloadSeconds(1), 2.0);
  assert.ok(Math.abs(ctrl.getReloadSeconds(2) - 1.7) < 1e-6);
  for (let i = 0; i < 6; i++) {
    ctrl.fireDelayTimer = 0;
    ctrl.firePistol(100, 500, 300, 500, 100, false, 2);
  }
  assert.equal(ctrl.bullets[5].damage, 100);
  ctrl.fireDelayTimer = 0;
  ctrl.firePistol(100, 500, 300, 500, 100, false, 2); // Round 7
  assert.equal(ctrl.bullets[6].damage, 120);
  ctrl.fireDelayTimer = 0;
  ctrl.firePistol(100, 500, 300, 500, 100, false, 2); // Round 8 -> triggers Lv.2 reload (1.7s)
  assert.equal(ctrl.bullets[7].damage, 120);
  assert.ok(Math.abs(ctrl.reloadTimer - 1.7) < 1e-6);

  // Lv.2 inside City Illusion: -30% reload (1.7 * 0.7 = 1.19s) & +14% Move Speed
  ctrl.activateCityIllusion(2500, 560, 5000);
  assert.ok(Math.abs(ctrl.getReloadSeconds(1) - 1.4) < 1e-6);
  assert.ok(Math.abs(ctrl.getReloadSeconds(2) - 1.19) < 1e-6);
  assert.ok(Math.abs(ctrl.getMoveSpeedMult(1) - 1.14) < 1e-6);
  // Lv.3: City Illusion active -> +15% Posture Break & +10% Attack Speed
  assert.equal(ctrl.getCityPostureBreakMult(3), 1.15);
  assert.equal(ctrl.getCityAttackSpeedMult(3), 1.1);

  // [R] Pistol <-> Sniper toggle inside City Illusion preserves cooldown & shot decay
  assert.equal(ctrl.toggleWeaponMode(), null); // not unlocked yet
  assert.equal(ctrl.activateSniper(), true);
  assert.equal(ctrl.sniperUnlocked, true);
  assert.equal(ctrl.sniperActive, true);
  ctrl.sniperFireCooldown = 1.25;
  ctrl.sniperShotsFiredThisUlt = 2;
  assert.equal(ctrl.toggleWeaponMode(), 'pistol');
  assert.equal(ctrl.sniperActive, false);
  assert.equal(ctrl.sniperFireCooldown, 1.25);
  assert.equal(ctrl.sniperShotsFiredThisUlt, 2);
  assert.equal(ctrl.toggleWeaponMode(), 'sniper');
  assert.equal(ctrl.sniperActive, true);

  // Lv.4: -6% CDR + first Q sniper shot +15% Crit DMG
  const lv3Bonuses = getHeroLevelBonuses('enader', 3);
  const lv4Bonuses = getHeroLevelBonuses('enader', 4);
  assert.ok(lv4Bonuses.cdrPct - lv3Bonuses.cdrPct >= 0.06);
  ctrl.endCityIllusion();
  ctrl.activateCityIllusion(2500, 560, 5000);
  assert.equal(ctrl.activateSniper(), true);
  assert.equal(ctrl.getFirstSniperCritDmgBonus(4), 0.15);
  assert.equal(ctrl.getFirstSniperCritDmgBonus(3), 0);

  // Lv.5: +20% Q sniper damage + -10%/shot decay; Lv.5 power ~1100
  const shot0Lv1 = ctrl.getSniperDamageScale(1);
  const shot0Lv5 = ctrl.getSniperDamageScale(5);
  assert.ok(Math.abs(shot0Lv5 / shot0Lv1 - 1.2) < 1e-6);
  ctrl.sniperShotsFiredThisUlt = 1;
  assert.ok(Math.abs(ctrl.getSniperDamageScale(1) - 0.9) < 1e-6);

  const lv5Power = computeHeroPowerRating('enader', 5).current;
  assert.ok(lv5Power >= 965 && lv5Power <= 995, `expected Enader Lv.5 power ~980, got ${lv5Power}`);
});

test('Kohano rework: pure S 5★ assassin, 2.8s Q lockout visible to both players, zero clones on Q, 1v1 choke & Boss PvE blitz', () => {
  const kohano = CHARACTER_DEFINITIONS.kohano;
  assert.equal(kohano.tier, 'S');
  assert.equal(kohano.role, 'assassin');
  assert.equal(kohano.secondaryRoles, undefined);
  assert.equal(kohano.difficultyStars, 5);
  assert.equal(kohano.difficultyLabel, 'Săn Lẻ');
  assert.equal(kohano.stats.maxHp, 220);
  assert.equal(kohano.stats.baseAtk, 30);
  assert.equal(kohano.stats.moveSpeed, 412);
  assert.equal(KOHANO_CONFIG.eSilenceDuration, 2.8);

  const ctrl = new KohanoController();
  assert.equal('clones' in ctrl, false, 'Kohano must not have any autonomous clone array');

  // [E] Lockout (2.8s) + [R] escape window
  assert.equal(ctrl.consumeEscapeWindow(3), false);
  ctrl.markEHit(KOHANO_CONFIG.eSilenceDuration, 99, { x: 1400, y: 560 });
  assert.equal(ctrl.lastSilencedTimer, 2.8);
  assert.equal(ctrl.consumeEscapeWindow(3), true);
  assert.equal(ctrl.consumeEscapeWindow(3), false);

  // Lv.3 Shadow Crit armed by [R] escape -> guaranteed Crit + +18% Crit DMG
  const shadow = ctrl.consumeShadowCrit(3);
  assert.equal(shadow.guaranteedCrit, true);
  assert.equal(shadow.critDmgBonus, 0.18);
  assert.equal(ctrl.consumeShadowCrit(3).guaranteedCrit, false);

  // Polymorphic status pills show lockout countdown to BOTH Kohano and the silenced target
  const kohanoPills = buildHeroStatusPills({ characterId: 'kohano', kohanoSilenceRemaining: 2.8 });
  assert.ok(kohanoPills.some((p) => p.id === 'kohano.silence' && p.value.includes('2.8s')));
  const rivalPills = buildHeroStatusPills({ characterId: 'enader', silencedByKohanoRemaining: 2.8 });
  assert.ok(rivalPills.some((p) => p.id === 'debuff.kohanoLockout' && p.value.includes('2.8s')));

  // [F] Blink respects -6% CDR & arms Lv.3 Shadow Crit
  const firstBlink = ctrl.triggerBlink(1000, 560, 1, { x: 1400, y: 560 }, 5000, 0.94, 3);
  assert.ok(firstBlink !== null && firstBlink.x > 1000);
  assert.ok(Math.abs(ctrl.blinkCooldown - KOHANO_CONFIG.fBlinkCooldown * 0.94) < 1e-6);
  assert.equal(ctrl.triggerBlink(1000, 560, 1, { x: 1400, y: 560 }, 5000, 0.94, 3), null);
  assert.equal(ctrl.consumeShadowCrit(3).guaranteedCrit, true);

  // [Q] 1v1 Engage Dash -> locks regular enemy into direct 1v1 chokehold (0 clones)
  const targetEnemy = {
    id: 7,
    name: 'Duelist',
    x: 1040,
    y: 560,
    hp: 300,
    isBoss: false,
    isDummy: false,
    isRemoteHuman: true,
  };
  const engage = ctrl.beginUlt(1000, 560, 1, { x: 1050, y: 520 }, [targetEnemy]);
  assert.equal(engage.dashTargetId, 7);
  ctrl.update(
    0.05,
    1000,
    560,
    560,
    30,
    true,
    [targetEnemy],
    {
      onBossBlitz: () => {
        assert.fail('non-boss target should enter 1v1 chokehold, not boss blitz');
      },
      onChokeResolve: () => {},
      onSpawnText: () => {},
      onSpawnRing: () => {},
      onShake: () => {},
    },
    false,
    5
  );
  assert.ok(ctrl.choke !== null && ctrl.choke.targetId === 7);

  // Target mashing [E] recovers resist meter
  const beforeMash = ctrl.choke.resistMeter;
  ctrl.choke.resistMeter = 40;
  ctrl.mashResist();
  assert.ok(ctrl.choke.resistMeter > 40 && beforeMash > 0);

  // Boss PvE Rule: [Q] contact converts into immediate afterimage blitz slam (25% slow 3.0s, 0.7 bossMarkScale, NO grab/stun)
  const bossCtrl = new KohanoController();
  const bossTarget = {
    id: 42,
    name: 'VoidBoss',
    x: 1030,
    y: 560,
    hp: 2000,
    isBoss: true,
    isDummy: false,
    isRemoteHuman: false,
  };
  bossCtrl.beginUlt(1000, 560, 1, { x: 1030, y: 520 }, [bossTarget]);
  let bossBlitzSlow = 0;
  let bossBlitzDmg = 0;
  bossCtrl.update(
    0.05,
    1000,
    560,
    560,
    100,
    true,
    [bossTarget],
    {
      onBossBlitz: (_id, dmg, slowSec) => {
        bossBlitzDmg = dmg;
        bossBlitzSlow = slowSec;
      },
      onChokeResolve: () => {
        assert.fail('Boss must never enter chokehold');
      },
      onSpawnText: () => {},
      onSpawnRing: () => {},
      onShake: () => {},
    },
    false,
    1
  );
  assert.equal(bossCtrl.choke, null);
  assert.equal(bossBlitzSlow, 3.0);
  assert.equal(bossBlitzDmg, computeKohanoBossBlitzDamage(100, 1));

  // Verify choke slam bossMarkScale = 0.7 & custom Lv.2-Lv.5 passives + Lv.5 power ~1005
  const normalSlam = computeKohanoChokeSlamDamage(100, 1.0, false, true, 1);
  const bossSlam = computeKohanoChokeSlamDamage(100, 1.0, true, true, 1);
  const lv5Slam = computeKohanoChokeSlamDamage(100, 1.0, false, true, 5);
  assert.ok(Math.abs(bossSlam / normalSlam - KOHANO_CONFIG.bossMarkScale) < 0.02);
  assert.ok(Math.abs(lv5Slam / normalSlam - 1.22) < 0.02);

  const kProfile = HERO_PROGRESSION_REGISTRY.kohano;
  assert.equal(kProfile.passiveMilestones.find((m) => m.level === 2)?.title, 'Cú Vung Gậy Sắt');
  assert.equal(kProfile.passiveMilestones.find((m) => m.level === 3)?.title, 'Bước Hẻm Đêm');
  assert.equal(kProfile.passiveMilestones.find((m) => m.level === 4)?.title, 'Đoạt Khí Săn Lẻ');
  assert.equal(kProfile.passiveMilestones.find((m) => m.level === 5)?.title, 'Thức Tỉnh · Bóng Đêm Trùm Phố');
  assert.equal(ctrl.getHit5OrEDamageMult(2), 1.18);
  assert.equal(ctrl.getHit5OrEPostureMult(2), 1.15);
  assert.equal(ctrl.getIsolatedLifesteal(4, true), 0.04);
  assert.equal(ctrl.getIsolatedLifesteal(4, false), 0);
  assert.equal(ctrl.getSkillEQDamageMult(5), 1.22);

  const kLv5Power = computeHeroPowerRating('kohano', 5).current;
  assert.ok(kLv5Power >= 940 && kLv5Power <= 970, `expected Kohano Lv.5 power ~955, got ${kLv5Power}`);
});
