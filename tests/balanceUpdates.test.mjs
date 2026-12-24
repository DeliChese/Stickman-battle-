import assert from 'node:assert/strict';
import test from 'node:test';
import { AbandonedVoidTowerHazard, VOID_TOWER_DAMAGE_MULTIPLIER } from '../src/game/features/voidTowerHazard.ts';
import { VoidFloatingRockField } from '../src/game/features/voidFloatingRocks.ts';
import { StageTerrainManager } from '../src/game/features/stageTerrain.ts';
import { NaturalHazardController, NATURAL_EFFECTS, NATURAL_HAZARDS } from '../src/game/features/naturalHazards.ts';
import { blockRevival, canRevive, reviveFighter, healLivingFighter } from '../src/game/features/revivalRules.ts';
import { CHRONOS_TIME_STOP_SECONDS, ChronosController } from '../src/game/heroes/chronos.ts';
import { HuyiyangController } from '../src/game/heroes/huyiyang.ts';
import { buildCampaignStageSpawns } from '../src/game/features/campaignMode.ts';
import { BESTIARY_CATALOG, BESTIARY_LIST } from '../src/game/features/bestiaryCatalog.ts';
import { KenseiController } from '../src/game/heroes/kensei.ts';
import { MoutteController } from '../src/game/heroes/moutte.ts';
import { kenseiQAction } from '../src/game/heroes/kenseiQ.ts';
import { PVE_BALANCE, isPveEnemy, predictPlayerX, safeEvadeDirection, resistSlow } from '../src/game/features/pveBalance.ts';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';
import { CHARACTER_DEFINITIONS } from '../src/game/classes.ts';
import { getHeroDirectBuyPrice, isHeroOwned } from '../src/game/features/heroTierSystem.ts';
import { STARTER_HERO_ID } from '../src/game/features/heroTierSystem.ts';

const noop = () => {};
function engineFixture() {
  const engine = Object.create(StickmanGameEngine.prototype);
  const player = { ...fighter, id: 1, hp: 1000, maxHp: 1000, stance: 'ronin', state: 'idle', invincibleTimer: 0, facing: 1, scale: 1 };
  Object.assign(engine, {
    player, enemies: [], mode: 'campaign', phase: 'playing', characterId: 'ronin',
    voidLives: 3, voidMaxLives: 3, revivalMapTheme: 'astral_void_spire', shakeIntensity: 0, screenFlashAlpha: 0,
    vfx: { spawnAuraRing: noop, spawnFloatingText: noop }, styleFinisher: { onPlayerHit: noop },
    pushEvent: noop, emitHud: noop, syncBgmScene: noop, spawnDamageNumber: noop,
    absorbPlayerDamageWithShield: (damage) => damage,
    terrain: {
      themeId: 'astral_void_spire', enabled: true, isVoidFloatingMode: () => true, clearFighterStanding: noop,
      getLedgeProximity: () => ({ onElevatedSurface: false }),
      voidTower: { towerX: 2536, crownY: 175 },
      voidRocks: { lightningCover: () => null, findNearestSafeRock: () => ({ x: 2500, y: 560 }) },
    },
    arena: { setFlatFloorVisible: noop },
    enemyTraits: { isSkillLocked: () => false },
    hazardManager: { isActive: () => false }, cursedMods: {},
  });
  return engine;
}

const fighter = { x: 2500, y: 560, alive: true, isPlayer: true, isBoss: false };

test('engine routes Moutte Q cancellation, basic and E inputs, and a PvP target click', (t) => {
  t.mock.method(sound, 'playBlink', noop);
  const engine = engineFixture();
  const rival = { ...engine.player, id: 2, x: 2900, isPlayer: false };
  const states = [];
  Object.assign(engine, {
    characterId: 'moutte', mode: 'pvp_local', enemies: [rival],
    moutte: new MoutteController(), energy: 100, maxEnergy: 100,
    skillQCooldown: 0, skillECooldown: 0, attackCooldown: 0,
    getEffectiveCooldownMult: () => 1, applySkillHpCost: noop,
    isAirborne: () => false, pvpSync: { isInputLocked: () => false },
    enemyTraits: { isSkillLocked: () => false },
    getMouseWorldPos: () => ({ x: rival.x, y: rival.y - 57 }),
    beginAttack: (_, spec) => states.push(spec.state),
  });
  engine.player.stance = 'moutte';
  engine.trySkillQ();
  assert.equal(engine.moutte.aiming, true);
  engine.tryPlayerAttack();
  engine.tryPlayerAttack();
  engine.trySkillE();
  assert.deepEqual(states, ['moutteStrike', 'moutteStrikeL', 'moutteSkillE']);
  assert.equal(engine.moutte.aiming, true);
  engine.trySkillQ();
  assert.equal(engine.moutte.aiming, false);
  assert.equal(engine.energy, 100);
  assert.equal(engine.skillQCooldown, 10);
  engine.skillQCooldown = 0;
  engine.trySkillQ();
  engine.pressPointer(0);
  assert.equal(engine.moutte.aiming, false);
  assert.equal(engine.energy, 100);
  assert.equal(engine.skillQCooldown, 0);
  assert.equal(engine.moutte.visuals(engine.moutteCenter(engine.player)).some((fx) => fx.shape === 'moutteTether'), true);
  engine.trySkillQ();
  assert.equal(engine.energy, 0);
  assert.equal(engine.skillQCooldown, 20);
});

test('tower fires every 7 seconds on a stage without a boss', () => {
  for (const step of [1 / 60, 0.37, 7, 31]) {
    const tower = new AbandonedVoidTowerHazard();
    tower.render = () => {};
    tower.setup(2500, 560);
    let strikes = 0, warnings = 0, elapsed = 0;
    const callbacks = { onTelegraphStart: () => warnings++, onLightningStrike: () => strikes++ };
    while (elapsed < 31 - 1e-8) {
      const dt = Math.min(step, 31 - elapsed);
      tower.update(dt, [fighter], callbacks);
      elapsed += dt;
    }
    assert.equal(strikes, 4, `dt=${step}`);
    assert.equal(warnings, 4);
    tower.clear();
    tower.update(100, [fighter], callbacks);
    assert.equal(strikes, 4);
  }
  assert.equal(VOID_TOWER_DAMAGE_MULTIPLIER, 3);
});

test('tower curse blocks every revival source and persists through ordinary healing', () => {
  const target = { hp: 100, maxHp: 250, state: 'idle' };
  blockRevival(target);
  healLivingFighter(target, 25);
  assert.equal(target.hp, 125);
  assert.equal(canRevive(target), false);
  target.hp = 0;
  for (const source of ['fall', 'skill', 'passive', 'team', 'item']) {
    assert.equal(reviveFighter(target, 0.4), false, source);
    assert.equal(target.hp, 0);
  }
  healLivingFighter(target, 250);
  assert.equal(target.hp, 0);
  target.revivalBlocked = false; // new map
  assert.equal(reviveFighter(target, 0.4), true);
  assert.equal(target.hp, 100);
});

test('engine tower hit triples damage, curses shielded survivors, and prevents later abyss revival', (t) => {
  t.mock.method(sound, 'playUltimateBlast', noop);
  t.mock.method(sound, 'stopAllSkillAudio', noop);
  const engine = engineFixture();
  const enemy = { ...engine.player, id: 2, isPlayer: false, isBoss: false, isDummy: false, killed: false, stunTimer: 0 };
  const boss = { ...enemy, id: 3, isBoss: true, slowTimer: 0, staggerTimer: 0 };
  engine.enemies = [enemy, boss];
  engine.buildTerrainCallbacks().onVoidTowerLightningStrike(2500, 560, 136);
  assert.equal(engine.player.hp, 1000 - 115 * 3);
  assert.equal(enemy.hp, 1000 - 210 * 3);
  assert.equal(boss.hp, 1000 - 140 * 3);
  assert.ok([engine.player, enemy, boss].every((target) => target.revivalBlocked));
  engine.syncArenaFloorAndVoidState(true);
  assert.equal(engine.player.revivalBlocked, true); // same-map wave transition does not cleanse
  assert.equal(engine.voidLives, 0); // HUD never promises unusable extra lives
  engine.handleVoidAbyssFall(engine.player);
  assert.equal(engine.player.hp, 0);
  assert.equal(engine.voidLives, 0);
  assert.equal(engine.phase, 'gameover');

  const shielded = engineFixture();
  shielded.absorbPlayerDamageWithShield = () => 0;
  shielded.buildTerrainCallbacks().onVoidTowerLightningStrike(2500, 560, 136);
  assert.equal(shielded.player.hp, 1000);
  assert.equal(shielded.player.revivalBlocked, true);
  shielded.terrain.themeId = 'sakura_ruins';
  shielded.syncArenaFloorAndVoidState(true);
  assert.equal(shielded.player.revivalBlocked, false);
});

test('dodging or actual rock cover avoids both tower damage and the curse', (t) => {
  t.mock.method(sound, 'playUltimateBlast', noop);
  for (const protection of ['dodge', 'cover']) {
    const engine = engineFixture();
    if (protection === 'dodge') engine.player.invincibleTimer = 0.1;
    else engine.terrain.voidRocks.lightningCover = () => ({ x: 2500, y: 450 });
    engine.buildTerrainCallbacks().onVoidTowerLightningStrike(2500, 560, 136);
    assert.equal(engine.player.hp, 1000);
    assert.ok(!engine.player.revivalBlocked);
  }
});

test('lightning cracks rock once, then removes collider, carry, cover, and spawn target', () => {
  const field = new VoidFloatingRockField();
  field.setup(12345, 560, 2500);
  const rock = field.rocks.find((r) => r.isSafeSpawn);
  field.rocks = [rock];
  const y = field.getSurfaceYAt(rock, rock.x);
  assert.ok(field.resolveRockLanding('hero', y - 50, y + 1, rock.x, 200, 0, false));
  assert.ok(field.lightningCover(rock.x, y - 200, rock.x, y + 150));
  assert.deepEqual(field.damageFromLightning(rock.x, y, 1), []);
  assert.equal(rock.damageStage, 1);
  assert.ok(field.getRockById(rock.id));
  assert.deepEqual(field.damageFromLightning(rock.x, y, 1), [rock.id]);
  assert.equal(field.getRockById(rock.id), null);
  assert.equal(field.getStandingRockId('hero'), null);
  assert.equal(field.getSpawnSurfaceNear(rock.x), null);
  assert.equal(field.lightningCover(rock.x, y - 200, rock.x, y + 150), null);
  assert.equal(field.resolveRockLanding('hero', y - 50, y + 1, rock.x, 200, 0, false), null);
  assert.equal(field.getFighterCarryDelta('hero', rock.x, y, 0), null);
});

test('Map 1 excludes natural hazards; Maps 2–5 telegraph before applying each of six debuffs', () => {
  for (const theme of ['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire']) {
    for (let index = 0; index < NATURAL_EFFECTS.length; index++) {
      const nature = new NaturalHazardController();
      nature.setup(theme, true);
      const random = () => (index + 0.1) / NATURAL_EFFECTS.length;
      nature.update(12, fighter, random);
      if (theme === 'crimson_moon') { assert.equal(nature.zone, null); continue; }
      assert.equal(nature.zone.kind, NATURAL_EFFECTS[index]);
      nature.update(1.99, fighter, random);
      assert.equal(nature.debuffs.size, 0);
      nature.update(0.01, fighter, random);
      assert.equal(nature.debuffs.get(NATURAL_EFFECTS[index]), 6);
      nature.update(1, fighter, random);
      assert.equal(nature.debuffs.get(NATURAL_EFFECTS[index]), 5); // one application per zone
      nature.update(5, fighter, random);
      assert.equal(nature.zone, null);
      assert.equal(nature.debuffs.size, 0);
      nature.clear();
      nature.update(100, fighter, random);
      assert.equal(nature.zone, null);
    }
  }
});

test('natural zones can be dodged; refresh never multiplies modifiers; exact partial DoT and cleanup', () => {
  const nature = new NaturalHazardController();
  nature.setup('sakura_ruins', true);
  nature.update(12, fighter, () => 0);
  nature.update(2, { x: 4000, y: 560 }, () => 0);
  assert.equal(nature.debuffs.size, 0);
  nature.update(0.1, fighter, () => 0);
  assert.equal(nature.debuffs.size, 1);
  const tick = nature.update(6, fighter, () => 0);
  assert.ok(Math.abs(tick.hpRatio - 6 * NATURAL_HAZARDS.hpDotRatio + 0.1 * NATURAL_HAZARDS.hpDotRatio) < 1e-8);
  nature.debuffs.set('frailty', 2);
  nature.zone = { kind: 'frailty', x: fighter.x, y: fighter.y, age: 2, applied: false };
  nature.update(0, fighter);
  assert.equal(nature.debuffs.get('frailty'), 6);
  nature.setup('crimson_moon', true);
  assert.equal(nature.zone, null);
  assert.equal(nature.debuffs.size, 0);
});

test('terrain reset clears active zones and effects', () => {
  const terrain = new StageTerrainManager();
  terrain.setupForTheme('sakura_ruins', null, true, 2500, 12345);
  terrain.natural.update(14, fighter, () => 0);
  assert.ok(terrain.natural.active('blight'));
  terrain.clear();
  assert.equal(terrain.natural.zone, null);
  assert.equal(terrain.natural.debuffs.size, 0);
});

test('tower destroys hosted pads/props along with the supporting rock', () => {
  const terrain = new StageTerrainManager();
  terrain.setupForTheme('astral_void_spire', null, true, 2500, 12345);
  const pad = terrain.jumpPads[0];
  const host = terrain.jumpPadRockHosts.get(pad.id);
  const rock = terrain.voidRocks.getRockById(host.rockId);
  terrain.voidRocks.rocks = [rock];
  terrain.voidRocks.update = noop;
  const standing = { ...fighter, id: 'hero', x: rock.x, y: terrain.voidRocks.getSurfaceYAt(rock, rock.x), vx: 0, vy: 0, knockbackActive: false };
  const callbacks = { onWallCrash: noop, onPillarShatterEffect: noop, onHazardStrike: noop, onUpdraftLaunch: noop };
  const fighters = [standing, { ...standing, id: 'boss', isPlayer: false, isBoss: true }];
  terrain.update(10, standing.x, fighters, callbacks);
  assert.equal(rock.damageStage, 1);
  assert.ok(terrain.jumpPads.some((candidate) => candidate.id === pad.id));
  terrain.update(10, standing.x, fighters, callbacks);
  assert.equal(terrain.voidRocks.rocks.length, 0);
  assert.equal(terrain.jumpPads.length, 0);
  assert.equal(terrain.explosiveProps.length, 0);
});

test('environment debuffs affect effective stats and DoT death uses the game-over lifecycle', (t) => {
  t.mock.method(sound, 'stopAllSkillAudio', noop);
  const engine = engineFixture();
  engine.stats = { armor: 100, magicArmor: 80, damageMult: 1, lowHpDmgBonus: 0 };
  engine.relicMods = { bonusArmor: 0, bonusMagicArmor: 0, lowHpDamageMult: 1 };
  engine.cursedMods = { damageMult: 1, airDamageMult: 1, groundDamageMult: 1 };
  engine.isAirborne = () => false;
  engine.terrain.natural = new NaturalHazardController();
  const nature = engine.terrain.natural;
  nature.setup('sakura_ruins', true);
  for (const kind of ['corrosion', 'frailty', 'drain']) nature.debuffs.set(kind, 6);
  assert.equal(engine.getEffectivePlayerArmor(), 75);
  assert.equal(engine.getEffectivePlayerMagicArmor(), 60);
  assert.equal(engine.getEffectiveDamageMult(), 0.8);
  engine.energy = 20;
  engine.updateNaturalHazards(1);
  assert.equal(engine.energy, 12);
  engine.player.hp = 1;
  nature.debuffs.set('blight', 6);
  engine.updateNaturalHazards(1);
  assert.equal(engine.player.hp, 0);
  assert.equal(engine.phase, 'gameover');
  healLivingFighter(engine.player, 1000);
  assert.equal(engine.player.hp, 0);
});

test('Kensei Q enforces 50 energy & cooldown, honors locks, buffers attacks, and cannot refresh domain', () => {
  for (const state of ['death', 'hit', 'knockback', 'getup', 'stunned', 'grabbed', 'thrown', 'impaled', 'dodge', 'block']) {
    assert.equal(kenseiQAction(state, false, 0, false, false), 'blocked');
  }
  assert.equal(kenseiQAction('idle', false, 0, true, false), 'blocked');
  assert.equal(kenseiQAction('idle', false, 0, false, false, 3, 100), 'blocked');
  assert.equal(kenseiQAction('idle', false, 0, false, false, 0, 49), 'blocked');
  assert.equal(kenseiQAction('kenseiAttack1', true, 0, false, true), 'buffer');
  assert.equal(kenseiQAction('idle', false, 0.1, false, true), 'basic');
  assert.equal(kenseiQAction('idle', false, 0, false, false, 0, 50), 'domain');
  assert.equal(kenseiQAction('idle', false, 0, false, true, 11, 0), 'basic');
  const kensei = new KenseiController();
  const ctx = new Proxy({ playerX: 2500, playerY: 560 }, { get: (target, key) => key in target ? target[key] : () => {} });
  kensei.startDomainQ(ctx);
  kensei.domainTimer = 2;
  const stacks = kensei.qiStacks;
  kensei.startDomainQ(ctx);
  assert.equal(kensei.domainTimer, 2);
  assert.equal(kensei.qiStacks, stacks);
});

test('engine Kensei Q requires 50 energy and 11s cooldown, costs no HP, and routes repeated Q through basic attacks', () => {
  const engine = engineFixture();
  engine.characterId = 'kensei';
  engine.player.stance = 'kensei';
  engine.energy = 0;
  engine.skillQCooldown = 0;
  engine.attackCooldown = 0;
  let opened = 0, basic = 0, animations = 0, queued = 0;
  engine.kensei = { domainTimer: 0, isParryActive: () => false, isWhiffVulnerable: () => false,
    startDomainQ: () => { opened++; engine.kensei.domainTimer = 4.5; } };
  engine.hasMousePos = false;
  engine.getEffectiveCooldownMult = () => 1;
  engine.applySkillHpCost = noop;
  engine.buildKenseiCtx = () => ({});
  engine.beginAttack = () => { animations++; engine.player.currentAttack = {}; };
  engine.tryPlayerAttack = () => { basic++; };
  engine.combatFeel = { queueInput: () => queued++ };
  engine.trySkillQ();
  assert.equal(opened, 0);
  engine.energy = 60;
  engine.trySkillQ();
  assert.equal(opened, 1);
  assert.equal(animations, 1);
  assert.equal(engine.energy, 10);
  assert.equal(engine.skillQCooldown, 11);
  assert.equal(engine.player.hp, 1000);
  assert.equal(engine.player.invincibleTimer, 0);
  engine.trySkillQ();
  assert.equal(queued, 1);
  assert.equal(opened, 1);
  engine.player.currentAttack = null;
  engine.attackCooldown = 0;
  engine.trySkillQ();
  assert.equal(basic, 1);
  assert.equal(opened, 1);
  engine.player.state = 'stunned';
  engine.trySkillQ();
  assert.equal(basic, 1);
});

test('Chronos hard-stop duration is 1.9 seconds and Huyiyang aim is visible only to the player', () => {
  const chronos = new ChronosController();
  chronos.startTimeStopQ({ playerX: 2500, playerY: 560, triggerScreenFlash: noop,
    spawnFloatingText: noop, pushEvent: noop, addShake: noop, playTimeStop: noop });
  assert.equal(chronos.timeStopTimer, 1.9);
  assert.equal(chronos.timeStopTimer, CHRONOS_TIME_STOP_SECONDS);

  const engine = engineFixture();
  engine.mode = 'pvp_local';
  const huyiyang = new HuyiyangController();
  huyiyang.chargeStanceActive = true;
  const ctx = { playerX: 2500, playerY: 560, playerFacing: 1, groundY: 560,
    handPos: { x: 2520, y: 510 }, arenaLeft: 0, arenaRight: 5000, clock: 0 };
  huyiyang.render({ ...ctx, hideAimPreview: engine.hideHuyiyangAimPreview() });
  assert.equal(huyiyang.aimLabel.visible, true);
  engine.secondary = true;
  huyiyang.render({ ...ctx, hideAimPreview: engine.hideHuyiyangAimPreview() });
  assert.equal(huyiyang.aimLabel.visible, false);
});

test('late campaign stages field the new enemies from the bestiary, with selective hard-control immunity', () => {
  const engine = engineFixture();
  assert.equal(engine.isEnemyHardControlImmune({ archetype: 'chrono_warden' }), true);
  engine.mode = 'survival';
  assert.equal(engine.isEnemyHardControlImmune({ archetype: 'chrono_warden' }), false);
  engine.mode = 'campaign';
  for (const [theme, stage, archetype] of [
    ['obsidian_foundry', 11, 'slag_guard'], ['obsidian_foundry', 14, 'slag_guard'],
    ['astral_void_spire', 9, 'void_archer'], ['astral_void_spire', 12, 'void_archer'],
  ]) {
    assert.ok(buildCampaignStageSpawns(theme, stage).some((enemy) => enemy.archetype === archetype));
    assert.ok(BESTIARY_CATALOG[archetype].skills.length);
    assert.ok(BESTIARY_LIST.some((entry) => entry.id === archetype));
    assert.equal(engine.isEnemyHardControlImmune({ archetype }), archetype === 'slag_guard');
  }
});

test('only fighters receive a finisher target or can launch X', () => {
  const engine = engineFixture();
  let evaluations = 0;
  engine.styleFinisher = {
    readyTarget: { id: '2' }, finisher: { active: false },
    evaluateFinisherCandidate: () => { evaluations++; return { id: '2' }; },
  };
  engine.characterId = 'chronos';
  assert.equal(engine.tryFinisher(), false);
  assert.equal(engine.styleFinisher.readyTarget, null);
  assert.equal(evaluations, 0);
  engine.characterId = 'kensei';
  assert.equal(engine.findFinisherCandidate().id, '2');
  assert.equal(evaluations, 1);
});

test('Ronin S-tier direct-buy, Chronos S+ exclusivity, ownership survival, and Kensei 11s Q cooldown', () => {
  assert.equal(CHARACTER_DEFINITIONS.ronin.tier, 'S');
  assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS.ronin.tier), 12750);
  assert.ok(isHeroOwned('ronin', { ronin: 1 }, {}, 'S')); // existing ownership survives tier shift
  assert.equal(CHARACTER_DEFINITIONS.chronos.tier, 'S+');
  assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS.chronos.tier), null);
  assert.equal(STARTER_HERO_ID, 'kazetsu');
  assert.equal(CHARACTER_DEFINITIONS.kensei.stats.baseCdQ, 11);
});

test('PvE tuning excludes dummies/duels; AI predicts movement and respects safe escape routes', () => {
  assert.ok(isPveEnemy({ isPlayer: false, isDummy: false, archetype: 'boss_eclipse' }));
  for (const f of [{ isPlayer: true }, { isDummy: true }, { archetype: 'duelist' }]) {
    assert.equal(isPveEnemy({ isPlayer: false, isDummy: false, archetype: 'striker', ...f }), false);
  }
  assert.equal(resistSlow(0.6), 0.7);
  assert.equal(PVE_BALANCE.ccResistance, 0.25);
  assert.equal(PVE_BALANCE.hp, 1.344);
  assert.equal(PVE_BALANCE.damage, 1.5);
  assert.ok(Math.abs(PVE_BALANCE.attackSpeed / 1.15 - 1.10) < 1e-10);
  assert.equal(PVE_BALANCE.stageFlinchScale, 0.3);
  assert.equal(predictPlayerX(100, 400, 0, 5000), 196);
  assert.equal(predictPlayerX(4990, 400, 0, 5000), 4925);
  assert.equal(safeEvadeDirection(100, 200, 0, 5000, () => true), 1);
  assert.equal(safeEvadeDirection(2500, 2400, 0, 5000, (dir) => dir === -1), -1);
  assert.equal(safeEvadeDirection(2500, 2400, 0, 5000, () => false), null);
});

test('spawn applies the shared HP buff once to every PvE archetype, including bosses and flyers', () => {
  const engine = engineFixture();
  engine.arena = { arenaLeft: 0, arenaRight: 5000, groundY: 560 };
  engine.terrain.isVoidFloatingMode = () => false;
  engine.recordBestiaryEncounter = noop;
  engine.createFighter = (config) => ({ ...config, hp: config.maxHp, palette: {}, y: 560 });
  for (const archetype of ['striker', 'assassin', 'shield', 'ranger', 'berserker', 'cryomancer',
    'chrono_warden', 'necro_summoner', 'sky_stalker', 'slag_guard', 'void_archer',
    'armor_breaker', 'pressure_sniper', 'frost_hunter', 'trap_setter', 'mutant_cocoon',
    'boss_kurogane', 'boss_vexa', 'boss_raiden', 'boss_ignis', 'boss_eclipse', 'duelist']) {
    engine.spawnEnemy(archetype, 2800, {}, 100, 1, archetype.startsWith('boss_'), 0, 0, 100, false, archetype);
    assert.equal(
      engine.enemies.at(-1).maxHp,
      archetype === 'duelist' ? 100 : archetype.startsWith('boss_') ? 128 : 134,
      archetype
    );
    assert.equal(engine.enemies.at(-1).dodgeChance, archetype === 'duelist' ? 0 : 0.05);
  }
  engine.spawnEnemy('dummy', 2800, {}, 100, 1, false, 0, 0, 100, true, 'striker');
  assert.equal(engine.enemies.at(-1).maxHp, 100);
});
