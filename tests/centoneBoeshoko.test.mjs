import assert from 'node:assert/strict';
import test from 'node:test';
import { sound } from '../src/game/audio.ts';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../src/game/classes.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { computeHeroStatCapAudit, computeHeroStatsWithLoadout } from '../src/game/features/gearEngine.ts';
import { localPvpClient } from '../src/game/features/localPvpClient.ts';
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
import { CENTONE_ATTACKS, CENTONE_CONFIG, CentoneController, inResonance } from '../src/game/heroes/centone.ts';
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

test('CENTONE (S+) and BOESHOKO (A+) roster definitions, economy, and Lv.5 progression match spec', () => {
  assert.equal(CHARACTER_LIST.filter((h) => h.playable).length, 27);

  const centone = CHARACTER_DEFINITIONS.centone;
  assert.ok(centone);
  assert.equal(centone.name, 'CENTONE');
  assert.equal(centone.titleVi, 'Đại Tông Sư Âm Thoa');
  assert.equal(centone.tier, 'S+');
  assert.equal(centone.role, 'marksman');
  assert.equal(centone.weaponStyle, 'resonance_fork');
  assert.equal(centone.difficultyStars, 5);
  assert.equal(centone.difficultyLabel, 'Cộng Hưởng');
  assert.equal(centone.stats.maxHp, 206);
  assert.equal(centone.stats.baseAtk, 34);
  assert.equal(centone.stats.armor, 6);
  assert.equal(centone.stats.magicArmor, 12);
  assert.equal(centone.stats.moveSpeed, 382);
  assert.equal(centone.stats.damageMult, 1.05);
  assert.equal(centone.stats.reachMult, 1.1);
  assert.equal(centone.stats.armorPenPct, 0.15);
  assert.equal(centone.stats.trueDamageChance, 0.15);
  assert.equal(centone.stats.baseCdE, 5.8);
  assert.equal(centone.stats.baseCdQ, 11);

  const centoneStats = computeHeroStatsWithLoadout('centone', null, 1, null);
  assert.equal(centoneStats.armorPenPct, 0.15);
  assert.equal(centoneStats.trueDamageChance, 0.15);
  assert.equal(centoneStats.reachMult, 1.1);
  const centoneCaps = computeHeroStatCapAudit('centone', null, 1, null);
  assert.equal(centoneCaps.find((c) => c.key === 'armorPenPct')?.raw, 0.15);
  assert.equal(centoneCaps.find((c) => c.key === 'trueDamageChance')?.raw, 0.15);

  assert.equal(getHeroDirectBuyPrice(centone.tier), null);
  const centoneEmeralds = [1, 2, 3, 4].reduce(
    (sum, lv) => sum + (getHeroUpgradeCost('centone', lv)?.emeraldsRequired ?? 0),
    0
  );
  assert.equal(centoneEmeralds, 1336);
  const centoneLv5 = computeHeroPowerRating('centone', 5).current;
  assert.ok(centoneLv5 >= 965 && centoneLv5 <= 995, `Expected centone Lv.5 power ~980, got ${centoneLv5}`);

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

  assert.equal(getHeroDirectBuyPrice(boeshoko.tier), 7200);
  const boeshokoEmeralds = [1, 2, 3, 4].reduce(
    (sum, lv) => sum + (getHeroUpgradeCost('boeshoko', lv)?.emeraldsRequired ?? 0),
    0
  );
  assert.equal(boeshokoEmeralds, 680);
  const boeshokoLv5 = computeHeroPowerRating('boeshoko', 5).current;
  assert.ok(boeshokoLv5 >= 915 && boeshokoLv5 <= 945, `Expected boeshoko Lv.5 power ~930, got ${boeshokoLv5}`);
  // A+ bucket now has 6 heroes (Centone promoted to S+)
  assert.equal(getHeroEffectivePullRatePct(CHARACTER_LIST, 'boeshoko', 'hero').toFixed(4), '0.4583');
  assert.equal(getHeroEffectivePullRatePct(CHARACTER_LIST, 'boeshoko', 'shards').toFixed(4), '1.9167');

  assert.deepEqual(
    HERO_PROGRESSION_REGISTRY.centone.passiveMilestones.map((m) => m.title),
    ['Tần Số Sắc Bén', 'Xung Âm Xuyên Thấu', 'Quá Tải Bền Vững', 'Thức Tỉnh · Giao Hưởng Tuyệt Âm']
  );
  assert.deepEqual(
    HERO_PROGRESSION_REGISTRY.boeshoko.passiveMilestones.map((m) => m.title),
    ['Trúc Phá Thế', 'Nội Kình Hồi Chuyển', 'Song Côn Liên Hoàn', 'Thức Tỉnh · Trúc Hỏa']
  );
});

test('CENTONE S+ passive resonance, Harmonic shatter, 360° mouse aim, and [R] Harmonic Overdrive Barrage', (t) => {
  assert.equal(inResonance(199), false);
  assert.equal(inResonance(200), true);
  assert.equal(inResonance(400), true);
  assert.equal(inResonance(401), false);
  assert.equal(inResonance(-250), true);

  assert.equal(CENTONE_ATTACKS.centoneAttack1.slashRadius, 610);
  assert.equal(CENTONE_ATTACKS.centoneAttack3.slashRadius, 630);
  assert.equal(CENTONE_ATTACKS.centoneAir.slashRadius, 610);
  assert.equal(CENTONE_ATTACKS.centoneSkillE.slashRadius, 570);
  assert.ok(CENTONE_ATTACKS.centoneSkillE.lungeSpeed < 0);
  assert.equal(CENTONE_ATTACKS.centoneSkillQ.slashRadius, 1000);
  assert.equal(CENTONE_ATTACKS.centoneSkillQ.activeStart, 0.45);
  assert.ok(CENTONE_ATTACKS.centoneSkillR);

  // CentoneController: Harmonic 3-stack shatter + E CD refund + [R] 3-beam volley & Overdrive
  const ctrl = new CentoneController();
  assert.equal(ctrl.getResonanceBonusPct(1), 0.28);
  assert.equal(ctrl.getResonanceBonusPct(2), 0.34);
  assert.equal(ctrl.addHarmonicStack(1).shattered, false);
  assert.equal(ctrl.addHarmonicStack(1).shattered, false);
  const sh = ctrl.addHarmonicStack(1, 500, 520);
  assert.equal(sh.shattered, true);
  assert.equal(sh.cdRefund, CENTONE_CONFIG.harmonicShatterECdRefund);

  assert.equal(ctrl.castOverdriveR(-0.35, 1, 4), true);
  assert.equal(ctrl.isOverdriveActive(), true);
  assert.equal(ctrl.overdriveMaxDuration, 5.5);
  assert.equal(ctrl.getOverdriveAttackSpeedMult(), CENTONE_CONFIG.rOverdriveAtkSpeedMult);
  assert.equal(ctrl.rCooldown, CENTONE_CONFIG.rCooldown);
  assert.equal(ctrl.isInResonance(1000, 1010), true, 'Overdrive grants Resonance at close range');
  assert.equal(ctrl.isInResonance(1000, 1900), true, 'Overdrive grants Resonance at long range');

  const shots = [];
  ctrl.update(0.42, 1000, 560, { onVolleyBeam: (s) => shots.push(s) }, false, 0.42);
  assert.equal(shots.length, 3, 'Expected [R] volley to fire 3 converging beams');
  assert.equal(shots[2].isFinal, true);
  assert.equal(ctrl.volley, null);
  assert.ok(shots[0].angle < shots[1].angle && shots[1].angle < shots[2].angle);

  ctrl.extendOverdrive(1.5, 5);
  assert.ok(ctrl.overdriveTimer > 5.0);

  const game = training(t, 'centone');
  game.stats.critRate = 0;
  game.stats.trueDamageChance = 0;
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
  assert.ok(resDmg > closeDmg * 1.22 && resDmg < closeDmg * 1.36,
    `Expected ~+28% resonance damage (close=${closeDmg}, res=${resDmg})`);

  // Verify Centone attack aims diagonally upward toward mouse click and hits airborne target
  let shotArgs = null;
  t.mock.method(game.vfx, 'spawnSonicShot', (...args) => { shotArgs = args; });
  p.x = 1000;
  p.y = game.arena.groundY;
  dummy.x = 1320;
  dummy.y = game.arena.groundY - 220;
  dummy.hp = dummy.maxHp;
  game.attackCooldown = 0;
  p.currentAttack = null;
  game.tryPlayerAttack({ x: dummy.x, y: dummy.y - 46 });
  assert.ok(game.centone.aimAngle < -0.35, `Expected upward diagonal aim angle, got ${game.centone.aimAngle}`);
  p.stateTime = CENTONE_ATTACKS.centoneAttack1.activeStart;
  game.updateAttackState(p, 0.016);
  assert.ok(shotArgs, 'Expected spawnSonicShot to be called when Centone fires');
  assert.ok(shotArgs[3] > 550, `Expected extended sonic shot reach (+10% reachMult), got ${shotArgs[3]}`);
  assert.ok(Math.abs(shotArgs[8] - game.centone.aimAngle) < 1e-4, 'Expected spawnSonicShot to receive exact aim angle');
  assert.ok(dummy.hp < dummy.maxHp, 'Expected angled sonic beam to hit airborne target');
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

  // Basic hit applies 5s shock at 10 HP/s (5 dmg per 0.5s tick)
  assert.equal(BOESHOKO_SHOCK_SECONDS, 5);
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

  // Shock expires and clears cleanly after 5s
  dummy.shockTimer = 0.6;
  dummy.shockTickAcc = 0;
  game.updateFighter(dummy, 0.7, false);
  assert.equal(dummy.shockTimer, 0);
  assert.equal(dummy.shockDps, 0);
});

function pairedPvp(t, p1Hero, p2Hero, matchId) {
  const previousMute = sound.muted;
  sound.muted = true;
  t.after(() => { sound.muted = previousMute; });
  t.mock.method(sound, 'setBgmScene', () => {});
  const match = {
    matchId,
    roomId: 'TEST',
    arenaTheme: 'sakura_ruins',
    bestOf: 3,
    p1: { name: 'P1', heroId: p1Hero, loadout: null },
    p2: { name: 'P2', heroId: p2Hero, loadout: null },
  };
  const createSide = (mySlot) => {
    const game = new StickmanGameEngine({}, () => {});
    game.attachFighterLayers();
    game.startLocalPvpMatch({ ...match, mySlot });
    game.pvpSync.roundCountdownTimer = game.otherSide.pvpSync.roundCountdownTimer = 0;
    return game;
  };
  const host = createSide('p1');
  const guest = createSide('p2');
  host.stats.critRate = guest.stats.critRate = 0;
  host.otherSide.stats.critRate = guest.otherSide.stats.critRate = 0;
  host.player.hp = host.player.maxHp = guest.otherSide.player.hp = guest.otherSide.player.maxHp = 5000;
  guest.player.hp = guest.player.maxHp = host.otherSide.player.hp = host.otherSide.player.maxHp = 5000;
  host.playerShield = guest.otherSide.playerShield = 0;
  guest.playerShield = host.otherSide.playerShield = 0;
  t.mock.method(localPvpClient, 'sendCombatPacket', (packet) => {
    const recipient = packet.type === 'pvp_input' ? host : guest;
    recipient.handleLocalPvpPacket(JSON.parse(JSON.stringify(packet)));
  });
  const advance = () => {
    host.duelSession.advance(1);
    guest.duelSession.advance(1);
  };
  return { host, guest, advance };
}

test('CENTONE PvP: KeyR fires 3-beam Harmonic Overdrive volley, stuns opponent, and angled shot hits jumping rival', (t) => {
  const { host, guest, advance } = pairedPvp(t, 'centone', 'boeshoko', 'pvp-centone-test');
  host.player.x = guest.otherSide.player.x = 2200;
  guest.player.x = host.otherSide.player.x = 2500;
  host.player.facing = guest.otherSide.player.facing = 1;
  guest.player.facing = host.otherSide.player.facing = -1;

  // Aim cursor at opponent and cast [R] Đại Hòa Tấu Phá Giáp through captureDuel
  const hpBeforeR = guest.player.hp;
  host.duelSession.capture({ kind: 'pointer', op: 'move', button: 0, x: 2500, y: host.arena.groundY - 46 });
  host.duelSession.capture({ kind: 'key', code: 'KeyR', down: true });
  host.duelSession.capture({ kind: 'key', code: 'KeyR', down: false });
  let sawStun = false;
  for (let i = 0; i < 40; i++) {
    advance();
    if (guest.player.stunTimer > 0) sawStun = true;
  }
  assert.equal(host.centone.container.visible, true, 'Expected Centone container visible');
  assert.ok(host.centone.isOverdriveActive(), 'Expected [R] to activate Quá Tải Âm Tần');
  assert.ok(guest.otherSide.centone.isOverdriveActive(), 'Expected guest replica to mirror Quá Tải');
  assert.ok(guest.player.hp < hpBeforeR, 'Expected Centone [R] 3-beam volley to damage real PvP opponent');
  assert.ok(sawStun, 'Expected 2+ volley beams to trigger Vỡ Âm Phá Giáp stun in PvP');
  assert.equal(host.otherSide.player.hp, guest.player.hp);

  // Angled mouse-aimed basic shot hits jumping opponent cleanly
  const hpBeforeJumpShot = guest.player.hp;
  guest.player.y = host.otherSide.player.y = host.arena.groundY - 190;
  guest.player.vy = host.otherSide.player.vy = -120;
  guest.player.stunTimer = 0;
  guest.player.state = 'jump';
  host.duelSession.capture({ kind: 'pointer', op: 'move', button: 0, x: 2500, y: host.arena.groundY - 236 });
  host.duelSession.capture({ kind: 'pointer', op: 'press', button: 0, x: 2500, y: host.arena.groundY - 236 });
  host.duelSession.capture({ kind: 'pointer', op: 'release', button: 0, x: 2500, y: host.arena.groundY - 236 });
  for (let i = 0; i < 20; i++) advance();
  assert.ok(guest.player.hp < hpBeforeJumpShot, 'Expected mouse-aimed angled sonic shot to hit jumping PvP opponent');
  assert.equal(host.otherSide.player.hp, guest.player.hp);
});

test('BOESHOKO PvP: 5s shock refreshes & upgrades DPS on heavy hit, and Perfect Deflect grants Tá Lực', (t) => {
  const { host, guest, advance } = pairedPvp(t, 'boeshoko', 'centone', 'pvp-boeshoko-test');
  host.player.x = guest.otherSide.player.x = 2400;
  guest.player.x = host.otherSide.player.x = 2470;
  host.player.facing = guest.otherSide.player.facing = 1;
  guest.player.facing = host.otherSide.player.facing = -1;

  // Basic attack applies 5s shock at 10 HP/s
  host.triggerAttackFromUi();
  for (let i = 0; i < 18; i++) advance();
  assert.ok(guest.player.shockTimer > 4.0, `Expected ~5s shock timer on PvP opponent, got ${guest.player.shockTimer}`);
  assert.equal(guest.player.shockDps, BOESHOKO_SHOCK_BASIC_DPS);
  assert.equal(host.otherSide.player.hp, guest.player.hp);

  // Wait ~1s so shock timer ticks down, confirming next hit refreshes it & upgrades to heavy 16 HP/s
  for (let i = 0; i < 60; i++) advance();
  const shockAfterWait = guest.player.shockTimer;
  assert.ok(shockAfterWait < 4.5 && shockAfterWait > 3.2, `Expected shock timer to decay, got ${shockAfterWait}`);

  // Step back to Xung Trúc gap-close range so the forward lunge connects cleanly
  host.player.x = guest.otherSide.player.x = guest.player.x - 190;
  host.triggerSkillEFromUi();
  for (let i = 0; i < 28; i++) advance();
  assert.ok(guest.player.shockTimer > shockAfterWait + 0.5,
    `Expected shock timer to refresh in PvP (before=${shockAfterWait}, after=${guest.player.shockTimer})`);
  assert.equal(guest.player.shockDps, BOESHOKO_SHOCK_HEAVY_DPS, 'Expected heavy hit to upgrade shock DPS to 16');
  assert.ok(guest.player.electrifiedTimer > 0, 'Expected heavy shock to apply electrifiedTimer in PvP');
  assert.equal(host.otherSide.player.hp, guest.player.hp);

  // Perfect Deflect in PvP grants Tá Lực
  host.player.boeshokoCharge = 0;
  host.combatFeel.triggerDeflect();
  assert.equal(host.combatFeel.isPerfectWindow(), true);
  const hpBeforeDeflect = host.player.hp;
  host.handleIncomingPvpHit({
    dmg: 40,
    heavy: false,
    isCrit: false,
    isPhysical: false,
    dir: -1,
    kbX: -80,
    kbY: 0,
    stunSec: 0,
    slowSec: 0,
    burnDps: 0,
    burnSec: 0,
    poisonSec: 0,
    atkDebuffSec: 0,
    physVulnSec: 0,
    combatWeakenSec: 0,
  });
  assert.equal(host.player.hp, hpBeforeDeflect);
  assert.equal(host.player.boeshokoCharge, BOESHOKO_CHARGE_SECONDS);
});

test('TAKII-RO PvP (as P2): beam 6-stack root, E pull+slam, R spatial+sphere stun, Q Zero-G lift+slow & meteor', (t) => {
  const { host, guest, advance } = pairedPvp(t, 'boeshoko', 'takiiro', 'pvp-takiiro-test');
  host.player.x = guest.otherSide.player.x = 2500;
  guest.player.x = host.otherSide.player.x = 2200;
  host.player.facing = guest.otherSide.player.facing = -1;
  guest.player.facing = host.otherSide.player.facing = 1;

  // 1. P2 fires 6 green beams via capture -> triggers Root stun on real P1 opponent
  guest.duelSession.capture({ kind: 'pointer', op: 'move', button: 0, x: 2500, y: host.arena.groundY - 48 });
  let sawRootStun = false;
  for (let shot = 0; shot < 7; shot++) {
    guest.duelSession.capture({ kind: 'pointer', op: 'press', button: 0, x: 2500, y: host.arena.groundY - 48 });
    guest.duelSession.capture({ kind: 'pointer', op: 'release', button: 0, x: 2500, y: host.arena.groundY - 48 });
    for (let f = 0; f < 32; f++) {
      advance();
      if (host.player.stunTimer > 0) sawRootStun = true;
    }
  }
  assert.ok(host.player.hp < 5000, 'Expected Takii-ro P2 beams to damage P1');
  assert.ok(sawRootStun, 'Expected 6-stack Xiềng Trọng Lực to root P1 in PvP');
  assert.equal(guest.otherSide.player.hp, host.player.hp);

  // 2. P2 [E] Pull + Slam carries P1 closer and deals slam damage
  host.player.x = guest.otherSide.player.x = 2620;
  guest.player.x = host.otherSide.player.x = 2200;
  const hpBeforeE = host.player.hp;
  guest.duelSession.capture({ kind: 'pointer', op: 'move', button: 0, x: 2620, y: host.arena.groundY - 48 });
  guest.triggerSkillEFromUi();
  for (let i = 0; i < 65; i++) advance();
  assert.ok(host.player.hp < hpBeforeE, 'Expected Takii-ro [E] pull slam to damage P1');
  assert.ok(host.player.x < 2520, `Expected Takii-ro [E] to pull P1 closer, got x=${host.player.x}`);

  // 3. P2 [R] via HUD triggerGrabThrowFromUi() activates Spatial Strike, second [R] Sphere Slam stuns P1 cleanly
  guest.triggerGrabThrowFromUi();
  advance();
  assert.ok(guest.takiiro.rBuffTimer > 0, 'Expected HUD [R] to activate Takii-ro Spatial Strike in PvP');
  host.player.x = guest.otherSide.player.x = guest.player.x + 80;
  host.player.stunTimer = 0;
  host.player.state = 'idle';
  const hpBeforeSphere = host.player.hp;
  guest.triggerGrabThrowFromUi();
  let sawSphereStun = false;
  for (let i = 0; i < 120; i++) {
    advance();
    if (host.player.stunTimer > 0 && host.player.state === 'stunned') sawSphereStun = true;
  }
  assert.ok(host.player.hp < hpBeforeSphere, 'Expected Takii-ro [R] Sphere Slam to damage P1 in PvP');
  assert.ok(sawSphereStun, 'Expected Takii-ro [R] Sphere Slam detonation to stun P1 without impaled overwrite');

  // 4. P2 [Q] Zero-G Zone lifts and slows P1 inside zone, and Meteor Impact deals damage
  host.player.x = guest.otherSide.player.x = 2400;
  host.player.y = guest.otherSide.player.y = host.arena.groundY;
  host.player.state = 'idle';
  host.player.stunTimer = 0;
  host.player.slowTimer = 0;
  guest.player.x = host.otherSide.player.x = 2200;
  guest.energy = host.otherSide.energy = 100;
  const hpBeforeQ = host.player.hp;
  const groundY = host.arena.groundY;
  guest.duelSession.capture({ kind: 'pointer', op: 'move', button: 0, x: 2400, y: groundY - 40 });
  guest.triggerSkillQFromUi();
  let sawLift = false;
  let sawSlow = false;
  for (let i = 0; i < 140; i++) {
    advance();
    if (host.player.y < groundY - 25) sawLift = true;
    if (host.player.slowTimer > 0) sawSlow = true;
    assert.equal(guest.otherSide.player.y, host.player.y);
  }
  assert.ok(sawLift, 'Expected Takii-ro [Q] Zero-G Zone to lift P1 in PvP');
  assert.ok(sawSlow, 'Expected Takii-ro [Q] Zero-G Zone to slow P1 in PvP');
  assert.ok(host.player.hp < hpBeforeQ, 'Expected Takii-ro [Q] Meteor Impact to damage P1 in PvP');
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
  const centonePillsOn = buildHeroStatusPills({ ...basePillSource, characterId: 'centone', centoneResonance: true, centoneHarmonicStacks: 2, centoneOverdriveRemaining: 4.2 });
  assert.equal(centonePillsOn[0]?.value, '+28%');
  assert.ok(centonePillsOn.some((p) => p.id === 'centone.harmonic' && p.value === '2/3'));
  assert.ok(centonePillsOn.some((p) => p.id === 'centone.overdrive'));

  const boeshokoPills = buildHeroStatusPills({ ...basePillSource, characterId: 'boeshoko', boeshokoCharge: 3.4 });
  assert.equal(boeshokoPills[0]?.label, 'TÁ LỰC');
  assert.equal(boeshokoPills[0]?.value, '3.4s');
  assert.equal(boeshokoPills[0]?.detail, 'E/Q +30%');
  assert.equal(buildHeroStatusPills({ ...basePillSource, characterId: 'boeshoko', boeshokoCharge: 0 }).length, 0);

  const centoneHints = buildHeroSkillHint({ ...basePillSource, characterId: 'centone', centoneOverdriveRemaining: 0, centoneRCooldown: 0 });
  assert.equal(centoneHints.basicLabel, 'TAM ÂM');
  assert.equal(centoneHints.skillELabel, 'NGHỊCH ÂM');
  assert.equal(centoneHints.skillQLabel, 'TUYỆT ÂM');
  assert.ok(centoneHints.extraButtons.some((b) => b.keyLabel === 'R' && b.label === 'HÒA TẤU'));

  const boeshokoHints = buildHeroSkillHint({ ...basePillSource, characterId: 'boeshoko' });
  assert.equal(boeshokoHints.basicLabel, 'LIÊN CÔN');
  assert.equal(boeshokoHints.skillELabel, 'XUNG TRÚC');
  assert.equal(boeshokoHints.skillQLabel, 'HỎA LUÂN');
});
