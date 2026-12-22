import assert from 'node:assert/strict';
import test from 'node:test';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { CHARACTER_DEFINITIONS } from '../src/game/classes.ts';
import { EMPTY_LOADOUT, STARTER_LOADOUT } from '../src/game/features/gearCatalog.ts';
import { computeHeroStatsWithLoadout, getInventoryForHero } from '../src/game/features/gearEngine.ts';
import { createDefaultSave, loadSaveData } from '../src/game/features/relicsAndSave.ts';
import { sound } from '../src/game/audio.ts';
import { LocalPvpClient } from '../src/game/features/localPvpClient.ts';

test('PvE, Armory inventory and PvP reserve each gear and rune copy to one hero', (t) => {
  t.mock.method(sound, 'playUiClick', () => {});
  t.mock.method(sound, 'setBgmScene', () => {});
  const engine = new StickmanGameEngine({}, () => {}, true);
  engine.heroLevels.achiko = 1;
  const { weapon } = STARTER_LOADOUT.slots;
  const { crimson } = STARTER_LOADOUT.runes;
  const gear = { slots: { ...EMPTY_LOADOUT.slots, weapon }, runes: { ...EMPTY_LOADOUT.runes, crimson } };
  const available = (hero) => getInventoryForHero(engine.inventory, engine.heroLoadouts, hero);
  assert.deepEqual(engine.getHeroLoadout('achiko'), EMPTY_LOADOUT);
  assert.equal(available('achiko').gear[weapon], undefined);
  assert.equal(available('achiko').runes[crimson], undefined);
  assert.equal(available('kazetsu').gear[weapon], 1);
  engine.applyHeroLoadout('achiko', gear);
  assert.deepEqual(engine.getPvpLoadout('achiko'), { ...EMPTY_LOADOUT, heroLevel: 1 });
  assert.deepEqual(engine.getHeroLoadout('kazetsu'), STARTER_LOADOUT);
  engine.mode = 'training';
  engine.startGame();
  engine.selectCharacter('achiko');
  assert.equal(engine.player.maxHp, computeHeroStatsWithLoadout('achiko', EMPTY_LOADOUT, 1).maxHp);

  engine.inventory.gear[weapon] = 2;
  engine.inventory.runes[crimson] = 2;
  assert.equal(available('achiko').gear[weapon], 1);
  engine.applyHeroLoadout('achiko', gear);
  assert.deepEqual(engine.getHeroLoadout('achiko'), EMPTY_LOADOUT, 'cannot swap gear during combat');
  assert.equal(engine.stats.effectiveAtk, computeHeroStatsWithLoadout('achiko', EMPTY_LOADOUT, 1).effectiveAtk);
  engine.returnToLobby();
  engine.applyHeroLoadout('achiko', gear);
  assert.deepEqual(engine.getPvpLoadout('achiko'), { ...gear, heroLevel: 1 });
  assert.equal(engine.stats.effectiveAtk, computeHeroStatsWithLoadout('achiko', gear, 1).effectiveAtk);
  assert.equal(engine.salvageGear(weapon), 0);
  assert.equal(engine.salvageRune(crimson), 0);
  engine.bulkSalvageExtras();
  assert.equal(engine.inventory.gear[weapon], 2);
  assert.equal(engine.inventory.runes[crimson], 2);
  engine.applyHeroLoadout('achiko', EMPTY_LOADOUT);
  assert.ok(engine.salvageGear(weapon) > 0);
  assert.ok(engine.salvageRune(crimson) > 0);
  assert.equal(engine.getPvpLoadout('kazetsu').slots.weapon, weapon);
});

test('old save overbooking preserves the selected build, valid duplicates and the inventory', (t) => {
  const saved = createDefaultSave();
  saved.selectedCharacter = 'achiko';
  saved.heroLevels.achiko = 1;
  saved.heroLoadouts.achiko = STARTER_LOADOUT;
  const { weapon } = STARTER_LOADOUT.slots;
  const { crimson } = STARTER_LOADOUT.runes;
  saved.inventory.gear[weapon] = 2;
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage: { getItem: () => JSON.stringify(saved) } },
  });
  t.after(() => {
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow);
    else delete globalThis.window;
  });

  const migrated = loadSaveData();
  assert.deepEqual(migrated.inventory, saved.inventory);
  assert.deepEqual(migrated.heroLoadouts.achiko, STARTER_LOADOUT);
  assert.equal(migrated.heroLoadouts.kazetsu.slots.weapon, weapon);
  assert.equal(migrated.heroLoadouts.kazetsu.runes.crimson, null);
  assert.equal(migrated.inventory.runes[crimson], 1);
  saved.heroLoadouts = migrated.heroLoadouts;
  assert.deepEqual(loadSaveData().heroLoadouts, migrated.heroLoadouts);
});

test('PvP uses equipped inventory only for owned heroes', () => {
  const engine = new StickmanGameEngine({}, () => {}, true);
  engine.heroLoadouts.achiko = STARTER_LOADOUT;
  assert.equal(engine.getPvpLoadout('achiko'), null);

  engine.heroLevels.aodawa = 3;
  assert.deepEqual(engine.getPvpLoadout('aodawa'), { ...EMPTY_LOADOUT, heroLevel: 3 });

  engine.heroLevels.achiko = 4;
  engine.inventory.gear = { wpn_iron_edge: 1 };
  engine.inventory.runes = {};
  assert.deepEqual(engine.getPvpLoadout('achiko'), {
    slots: { ...EMPTY_LOADOUT.slots, weapon: 'wpn_iron_edge' },
    runes: EMPTY_LOADOUT.runes,
    heroLevel: 4,
  });
});

test('both PvP sides and the HUD use the chosen build HP across rounds', () => {
  let hud;
  const engine = new StickmanGameEngine({}, (snapshot) => { hud = snapshot; });
  engine.syncBgmScene = () => {};
  engine.attachFighterLayers();
  engine.heroLevels.kazetsu = 3;
  const equipped = engine.getPvpLoadout('kazetsu');
  const trialHp = CHARACTER_DEFINITIONS.achiko.stats.maxHp;
  const equippedHp = computeHeroStatsWithLoadout('kazetsu', equipped, 3).maxHp;
  const payload = {
    matchId: 'hp-test',
    roomId: 'TEST',
    arenaTheme: 'sakura_ruins',
    bestOf: 3,
    mySlot: 'p1',
    p1: { name: 'P1', heroId: 'achiko', loadout: null },
    p2: { name: 'P2', heroId: 'kazetsu', loadout: equipped },
  };
  engine.startLocalPvpMatch(payload);
  assert.equal(hud.playerHp, trialHp);
  assert.equal(hud.playerMaxHp, trialHp);
  assert.equal(hud.duelOpponentMaxHp, equippedHp);
  assert.equal(hud.playerHeroLevel, 1);
  assert.deepEqual(hud.activeLoadout, EMPTY_LOADOUT);
  assert.equal(engine.otherSide.player.maxHp, equippedHp);
  assert.equal(engine.otherSide.enemies[0].maxHp, trialHp);

  engine.startLocalPvpRound(2);
  assert.equal(hud.playerHp, trialHp);
  assert.equal(hud.duelOpponentHp, equippedHp);

  engine.startLocalPvpMatch({ ...payload, mySlot: 'p2' });
  assert.equal(hud.playerMaxHp, equippedHp);
  assert.equal(hud.playerHeroLevel, 3);
  assert.deepEqual(hud.activeLoadout.slots, equipped.slots);
  engine.stopLocalPvpMatch();
});

test('BroadcastChannel replaces the previous build when selecting or locking a trial hero', () => {
  for (const type of ['draft_select', 'draft_lock']) {
    const client = new LocalPvpClient();
    const player = { heroId: 'kazetsu', loadout: STARTER_LOADOUT, locked: false };
    client.bcHostRoom = { p1: player, p2: null, phase: 'draft' };
    client.bcHandleHostAction('p1', { type, heroId: 'achiko', loadout: null });
    assert.equal(player.heroId, 'achiko');
    assert.equal(player.loadout, null);
  }
});
