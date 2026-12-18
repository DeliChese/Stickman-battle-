import assert from 'node:assert/strict';
import test from 'node:test';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { CHARACTER_DEFINITIONS } from '../src/game/classes.ts';
import { EMPTY_LOADOUT, STARTER_LOADOUT } from '../src/game/features/gearCatalog.ts';
import { computeHeroStatsWithLoadout } from '../src/game/features/gearEngine.ts';
import { LocalPvpClient } from '../src/game/features/localPvpClient.ts';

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
