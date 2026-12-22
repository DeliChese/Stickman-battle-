import assert from 'node:assert/strict';
import test from 'node:test';
import { sound } from '../src/game/audio.ts';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../src/game/classes.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import {
  HERO_PROGRESSION_REGISTRY,
  computeHeroPowerRating,
  getHeroUpgradeCost,
} from '../src/game/features/heroProgression.ts';
import {
  getHeroDirectBuyPrice,
  getHeroEffectivePullRatePct,
} from '../src/game/features/heroTierSystem.ts';
import { buildHeroSkillHint } from '../src/game/features/heroSkillHints.ts';
import { buildHeroStatusPills } from '../src/game/features/heroStatusPills.ts';
import {
  BOESHOKO_ATTACKS,
  BOESHOKO_CHARGE_SECONDS,
  BOESHOKO_SHOCK_BASIC_DPS,
  BOESHOKO_SHOCK_HEAVY_DPS,
  BOESHOKO_SHOCK_SECONDS,
  spendBoeshokoCharge,
} from '../src/game/heroes/boeshoko.ts';
import { CENTONE_ATTACKS, inResonance } from '../src/game/heroes/centone.ts';
import { buildHeroRenderOptions } from '../src/game/render/heroRenderOptions.ts';
import { createNeutralPose } from '../src/game/rig.ts';
import { signaturePose, signatureTiming } from '../src/game/rig/signaturePose.ts';

function training(t, hero) {
  const previousMute = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = previousMute; });
  t.mock.method(sound, 'setBgmScene', () => {});
  const game = new StickmanGameEngine({}, () => {});
  game.characterId = hero;
  game.mode = 'training';
  game.startGame();
  return game;
}

test('CENTONE and BOESHOKO roster definitions, Tier A+ economy, and Lv.5 progression match spec', () => {
  assert.equal(CHARACTER_LIST.filter((h) => h.playable).length, 27);

  const centone = CHARACTER_DEFINITIONS.centone;
  assert.ok(centone);
  assert.equal(centone.name, 'CENTONE');
  assert.equal(centone.titleVi, 'Xạ Thủ Âm Thoa');
  assert.equal(centone.tier, 'A+');
  assert.equal(centone.role, 'marksman');
  assert.equal(centone.weaponStyle, 'resonance_fork');
  assert.equal(centone.difficultyStars, 4);
  assert.equal(centone.stats.maxHp, 212);
  assert.equal(centone.stats.baseAtk, 29);
  assert.equal(centone.stats.armor, 7);
  assert.equal(centone.stats.magicArmor, 12);
  assert.equal(centone.stats.moveSpeed, 368);
  assert.equal(centone.stats.baseCdE, 6);
  assert.equal(centone.stats.baseCdQ, 11);

  const boeshoko = CHARACTER_DEFINITIONS.boeshoko;
  assert.ok(boeshoko);
  assert.equal(boeshoko.name, 'BOESHOKO');
  assert.equal(boeshoko.titleVi, 'Hộ Vệ Song Côn');
  assert.equal(boeshoko.tier, 'A+');
  assert.equal(boeshoko.role, 'fighter');
  assert.equal(boeshoko.weaponStyle, 'twin_tonfa');
  assert.equal(boeshoko.difficultyStars, 4);
  assert.equal(boeshoko.stats.maxHp, 252);
  assert.equal(boeshoko.stats.baseAtk, 31);
  assert.equal(boeshoko.stats.armor, 17);
  assert.equal(boeshoko.stats.magicArmor, 11);
  assert.equal(boeshoko.stats.moveSpeed, 356);
  assert.equal(boeshoko.stats.baseCdE, 5);
  assert.equal(boeshoko.stats.baseCdQ, 10);

  for (const id of ['centone', 'boeshoko']) {
    assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS[id].tier), 7200);
    const totalEmeralds = [1, 2, 3, 4].reduce(
      (sum, lv) => sum + (getHeroUpgradeCost(id, lv)?.emeraldsRequired ?? 0),
      0
    );
    assert.equal(totalEmeralds, 680);
    const lv5 = computeHeroPowerRating(id, 5).current;
    assert.ok(lv5 >= 915 && lv5 <= 945, `Expected ${id} Lv.5 power ~930, got ${lv5}`);
    assert.equal(getHeroEffectivePullRatePct(CHARACTER_LIST, id, 'hero').toFixed(4), '0.3929');
    assert.equal(getHeroEffectivePullRatePct(CHARACTER_LIST, id, 'shards').toFixed(4), '1.6429');
  }

  assert.deepEqual(
    HERO_PROGRESSION_REGISTRY.centone.passiveMilestones.map((m) => m.title),
    ['Dây Ngân Dài', 'Nhịp Vang Xa', 'Hồi Âm Nhanh', 'Thức Tỉnh · Vạn Âm']
  );
  assert.deepEqual(
    HERO_PROGRESSION_REGISTRY.boeshoko.passiveMilestones.map((m) => m.title),
    ['Trúc Phá Thế', 'Nội Kình Hồi Chuyển', 'Song Côn Liên Hoàn', 'Thức Tỉnh · Trúc Hỏa']
  );
});

test('CENTONE passive resonance, attack specs, and engine damage bonus', (t) => {
  assert.equal(inResonance(199), false);
  assert.equal(inResonance(200), true);
  assert.equal(inResonance(400), true);
  assert.equal(inResonance(401), false);
  assert.equal(inResonance(-250), true);

  assert.equal(CENTONE_ATTACKS.centoneAttack1.slashRadius, 550);
  assert.equal(CENTONE_ATTACKS.centoneAir.slashRadius, 550);
  assert.equal(CENTONE_ATTACKS.centoneSkillE.slashRadius, 500);
  assert.ok(CENTONE_ATTACKS.centoneSkillE.lungeSpeed < 0);
  assert.equal(CENTONE_ATTACKS.centoneSkillQ.slashRadius, 850);
  assert.equal(CENTONE_ATTACKS.centoneSkillQ.activeStart, 0.48);

  const game = training(t, 'centone');
  game.stats.critRate = 0;
  const p = game.player;
  const dummy = game.enemies[0];
  p.x = 1000;
  p.facing = 1;
  dummy.invincibleTimer = 0;

  // Hit outside resonance band (100px = 2m)
  dummy.hp = dummy.maxHp;
  dummy.x = p.x + 100;
  p.hitTargets.clear();
  game.applyHit(p, dummy, CENTONE_ATTACKS.centoneAttack1, false);
  const closeDmg = dummy.maxHp - dummy.hp;

  // Hit inside resonance band (250px = 5m)
  game.styleFinisher.reset();
  dummy.hp = dummy.maxHp;
  dummy.x = p.x + 250;
  p.hitTargets.clear();
  game.applyHit(p, dummy, CENTONE_ATTACKS.centoneAttack1, false);
  const resDmg = dummy.maxHp - dummy.hp;

  assert.ok(closeDmg > 0);
  assert.ok(resDmg > closeDmg * 1.18 && resDmg < closeDmg * 1.32,
    `Expected ~+24% resonance damage (close=${closeDmg}, res=${resDmg})`);

  // Verify Centone attack spawns visible full-range sonic shot VFX
  let shotArgs = null;
  t.mock.method(game.vfx, 'spawnSonicShot', (...args) => { shotArgs = args; });
  game.beginAttack(p, CENTONE_ATTACKS.centoneAttack1, 1);
  p.stateTime = CENTONE_ATTACKS.centoneAttack1.activeStart;
  game.updateAttackState(p, 0.016);
  assert.ok(shotArgs, 'Expected spawnSonicShot to be called when Centone fires');
  assert.ok(shotArgs[3] > 400, `Expected long sonic shot reach, got ${shotArgs[3]}`);
});

test('BOESHOKO Tá Lực charge helper, attack specs, decay, and reset lifecycle', (t) => {
  const f = { boeshokoCharge: BOESHOKO_CHARGE_SECONDS };
  const unchangedBasic = spendBoeshokoCharge(f, BOESHOKO_ATTACKS.boeshokoAttack1);
  assert.equal(unchangedBasic.damage, BOESHOKO_ATTACKS.boeshokoAttack1.damage);
  assert.equal(f.boeshokoCharge, BOESHOKO_CHARGE_SECONDS);

  const boostedE = spendBoeshokoCharge(f, BOESHOKO_ATTACKS.boeshokoSkillE);
  assert.equal(boostedE.damage, BOESHOKO_ATTACKS.boeshokoSkillE.damage * 1.3);
  assert.equal(f.boeshokoCharge, 0);

  const unchargedQ = spendBoeshokoCharge(f, BOESHOKO_ATTACKS.boeshokoSkillQ);
  assert.equal(unchargedQ.damage, BOESHOKO_ATTACKS.boeshokoSkillQ.damage);

  f.boeshokoCharge = 3.2;
  const boostedQ = spendBoeshokoCharge(f, BOESHOKO_ATTACKS.boeshokoSkillQ);
  assert.equal(boostedQ.damage, BOESHOKO_ATTACKS.boeshokoSkillQ.damage * 1.3);
  assert.equal(f.boeshokoCharge, 0);

  assert.equal(BOESHOKO_ATTACKS.boeshokoAttack1.damage, 22);
  assert.equal(BOESHOKO_ATTACKS.boeshokoAttack2.damage, 25);
  assert.equal(BOESHOKO_ATTACKS.boeshokoAttack3.damage, 34);
  assert.equal(BOESHOKO_ATTACKS.boeshokoAir.damage, 28);
  assert.equal(BOESHOKO_ATTACKS.boeshokoSkillE.damage, 46);
  assert.equal(BOESHOKO_ATTACKS.boeshokoSkillQ.damage, 86);
  assert.equal(BOESHOKO_ATTACKS.boeshokoSkillQ.hitsBothSides, true);
  assert.equal(BOESHOKO_ATTACKS.boeshokoSkillQ.slashRadius, 200);

  const game = training(t, 'boeshoko');
  game.stats.critRate = 0;
  const p = game.player;
  const dummy = game.enemies[0];
  p.x = 1000;
  p.facing = 1;
  dummy.x = p.x + 60;
  dummy.invincibleTimer = 0;

  // Baseline E damage (uncharged)
  dummy.hp = dummy.maxHp;
  p.boeshokoCharge = 0;
  game.beginAttack(p, BOESHOKO_ATTACKS.boeshokoSkillE, 1);
  game.applyHit(p, dummy, p.currentAttack, false);
  const baseEDmg = dummy.maxHp - dummy.hp;

  // Landing hit 3 grants 5s Tá Lực
  p.hitTargets.clear();
  game.applyHit(p, dummy, BOESHOKO_ATTACKS.boeshokoAttack3, false);
  assert.equal(p.boeshokoCharge, BOESHOKO_CHARGE_SECONDS);

  // Casting E consumes Tá Lực and boosts damage by ~30%
  game.styleFinisher.reset();
  dummy.hp = dummy.maxHp;
  p.hitTargets.clear();
  game.beginAttack(p, BOESHOKO_ATTACKS.boeshokoSkillE, 1);
  assert.equal(p.boeshokoCharge, 0);
  game.applyHit(p, dummy, p.currentAttack, false);
  const chargedEDmg = dummy.maxHp - dummy.hp;
  assert.ok(baseEDmg > 0);
  assert.ok(chargedEDmg > baseEDmg * 1.24 && chargedEDmg < baseEDmg * 1.36,
    `Expected ~+30% Tá Lực damage (base=${baseEDmg}, charged=${chargedEDmg})`);

  // Charge decays to 0 after 5s and clears cleanly on reset
  p.boeshokoCharge = 1.0;
  game.updateFighter(p, 1.5, false);
  assert.equal(p.boeshokoCharge, 0);

  p.boeshokoCharge = BOESHOKO_CHARGE_SECONDS;
  game.clearProjectiles();
  assert.equal(p.boeshokoCharge, 0);
});

test('BOESHOKO electric shock DoT drains HP, scales Boss x0.7, clamps dummy, and expires cleanly', (t) => {
  const game = training(t, 'boeshoko');
  game.stats.critRate = 0;
  const p = game.player;
  const dummy = game.enemies[0];
  p.x = 1000;
  p.facing = 1;
  dummy.x = p.x + 60;
  dummy.invincibleTimer = 0;
  dummy.isBoss = false;

  // Basic hit applies 3s shock at 10 HP/s (5 dmg per 0.5s tick)
  dummy.hp = dummy.maxHp;
  p.hitTargets.clear();
  game.applyHit(p, dummy, BOESHOKO_ATTACKS.boeshokoAttack1, false);
  assert.equal(dummy.shockTimer, BOESHOKO_SHOCK_SECONDS);
  assert.equal(dummy.shockDps, BOESHOKO_SHOCK_BASIC_DPS);
  const hpAfterBasic = dummy.hp;
  game.updateFighter(dummy, 0.5, false);
  assert.equal(hpAfterBasic - dummy.hp, 5);

  // Heavy hit (Attack3) upgrades shock to 16 HP/s (8 dmg per 0.5s tick) + electrifiedTimer >= 1.5
  dummy.hp = dummy.maxHp;
  p.hitTargets.clear();
  game.applyHit(p, dummy, BOESHOKO_ATTACKS.boeshokoAttack3, false);
  assert.equal(dummy.shockDps, BOESHOKO_SHOCK_HEAVY_DPS);
  assert.ok(dummy.electrifiedTimer >= 1.5);
  const hpAfterHeavy = dummy.hp;
  game.updateFighter(dummy, 0.5, false);
  assert.equal(hpAfterHeavy - dummy.hp, 8);

  // Boss takes x0.7 shock damage: round(16 * 0.5 * 0.7) = 6
  dummy.isBoss = true;
  const hpBeforeBossTick = dummy.hp;
  game.updateFighter(dummy, 0.5, false);
  assert.equal(hpBeforeBossTick - dummy.hp, 6);
  dummy.isBoss = false;

  // Dummy HP never drops below 1 on lethal shock tick
  dummy.hp = 2;
  dummy.shockTimer = 1.0;
  dummy.shockDps = BOESHOKO_SHOCK_HEAVY_DPS;
  dummy.shockTickAcc = 0;
  game.updateFighter(dummy, 0.5, false);
  assert.equal(dummy.hp, 1);

  // Shock expires and clears cleanly after 3s
  dummy.shockTimer = 0.6;
  dummy.shockTickAcc = 0;
  game.updateFighter(dummy, 0.7, false);
  assert.equal(dummy.shockTimer, 0);
  assert.equal(dummy.shockDps, 0);
});

test('signaturePose, render options, HUD status pills, and skill hints for both heroes', () => {
  const statesByHero = {
    centone: ['idle', 'walk', 'run', 'centoneAttack1', 'centoneAttack2', 'centoneAttack3', 'centoneAir', 'centoneSkillE', 'centoneSkillQ'],
    boeshoko: ['idle', 'walk', 'run', 'boeshokoAttack1', 'boeshokoAttack2', 'boeshokoAttack3', 'boeshokoAir', 'boeshokoSkillE', 'boeshokoSkillQ'],
  };
  for (const [hero, states] of Object.entries(statesByHero)) {
    for (const st of states) {
      const pose = signaturePose(hero, st, 0.5, 1.2, createNeutralPose());
      assert.ok(pose, `Missing pose for ${hero}:${st}`);
      for (const value of Object.values(pose)) {
        assert.equal(typeof value, 'number');
        assert.ok(Number.isFinite(value), `Non-finite pose value for ${hero}:${st}`);
      }
    }
    const opts = buildHeroRenderOptions(hero, {
      state: states[3],
      clock: 0.5,
      facing: 1,
      attackProgress: 0.4,
      boeshokoCharged: hero === 'boeshoko',
    });
    assert.equal(opts.weaponHero, hero);
    assert.equal(opts.attackProgress, 0.4);
    assert.equal(opts.boeshokoCharged, hero === 'boeshoko');
  }

  assert.ok(signatureTiming('centoneSkillQ', 0.6)?.active);
  assert.equal(signatureTiming('centoneSkillQ', 0.1)?.active, false);

  const basePillSource = {
    roninSwordIntent: 0, roninDmgResistTimer: 0, alkoneBloodRageTimer: 0, alkoneRageStacks: 0,
    alkoneBloodEdgeTimer: 0, denraiFocusTimer: 0, denraiStealthTimer: 0, denraiAmmo: 0, denraiMaxAmmo: 6,
    chindAberration: false, chindSubstituteTimer: 0, aetherShieldTimer: 0, aetherStormTimer: 0,
    kazetsuWindEnergy: 0, kazetsuWindPrimed: false, gnyxPuppetAlive: false, gnyxPuppetMode: 'follow',
    gnyxStageTimer: 0, juraenForm: 'lance', juraenAmmo: 0, juraenHeat: 0, juraenOverheated: false,
    mujinkafuMana: 0, mujinkafuMarks: 0, mujinkafuDrawingQ: false, takayoRobotActive: false,
    takayoRobotTimer: 0, huyiyangFuseCount: 0, huyiyangChargingQ: false, kenseiDomainActive: false,
    kenseiDomainTimer: 0, kenseiParryReady: false, chronosFrozenTimer: 0, chronosTimeStopTimer: 0,
    nagozaeCloneCount: 0, zhimingDrunk: false, zhimingHangover: false, tfuneonStance: 'melee',
    tfuneonRage: 0, veldrisMarkCount: 0, veldrisEmpowered: false,
  };

  const centonePillsOff = buildHeroStatusPills({ ...basePillSource, characterId: 'centone', centoneResonance: false });
  assert.equal(centonePillsOff[0]?.label, 'CỘNG HƯỞNG');
  assert.equal(centonePillsOff[0]?.value, '4–8 m');
  const centonePillsOn = buildHeroStatusPills({ ...basePillSource, characterId: 'centone', centoneResonance: true });
  assert.equal(centonePillsOn[0]?.value, '+24%');

  const boeshokoPills = buildHeroStatusPills({ ...basePillSource, characterId: 'boeshoko', boeshokoCharge: 3.4 });
  assert.equal(boeshokoPills[0]?.label, 'TÁ LỰC');
  assert.equal(boeshokoPills[0]?.value, '3.4s');
  assert.equal(boeshokoPills[0]?.detail, 'E/Q +30%');
  assert.equal(buildHeroStatusPills({ ...basePillSource, characterId: 'boeshoko', boeshokoCharge: 0 }).length, 0);

  const centoneHints = buildHeroSkillHint({ ...basePillSource, characterId: 'centone' });
  assert.equal(centoneHints.basicLabel, 'TAM ÂM');
  assert.equal(centoneHints.skillELabel, 'NGHỊCH ÂM');
  assert.equal(centoneHints.skillQLabel, 'TUYỆT ÂM');

  const boeshokoHints = buildHeroSkillHint({ ...basePillSource, characterId: 'boeshoko' });
  assert.equal(boeshokoHints.basicLabel, 'LIÊN CÔN');
  assert.equal(boeshokoHints.skillELabel, 'XUNG TRÚC');
  assert.equal(boeshokoHints.skillQLabel, 'HỎA LUÂN');
});
