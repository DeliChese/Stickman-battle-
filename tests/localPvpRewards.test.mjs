import assert from 'node:assert/strict';
import test from 'node:test';
import { StickmanGameEngine } from '../src/game/engine.ts';
import { sound } from '../src/game/audio.ts';
import { GEAR_BY_ID, getItemsByRarity } from '../src/game/features/gearCatalog.ts';
import { rollPvpWinReward } from '../src/game/features/localPvpRewards.ts';

test('each PvP format pays its fixed Souls award and rolls Common through Epic gear', () => {
  for (const [bestOf, souls] of [[1, 300], [3, 1000], [5, 1500]]) {
    for (const [rarityRoll, rarity] of [[0, 'common'], [0.65, 'rare'], [0.9, 'epic']]) {
      const rolls = [rarityRoll, 0.999, 0.999];
      const reward = rollPvpWinReward(bestOf, () => rolls.shift());
      assert.equal(reward.souls, souls);
      assert.equal(reward.emeralds, 10);
      assert.equal(reward.gearId, getItemsByRarity(rarity).gear.at(-1).id);
    }
  }
  assert.equal(rollPvpWinReward(1, () => 0).emeralds, 3);
});

test('PvP saves a win once, skips individual rounds and defeats, and allows rematch rewards', (t) => {
  t.mock.method(sound, 'playUltimateBlast', () => {});
  let hud;
  const engine = new StickmanGameEngine({}, (snapshot) => { hud = snapshot; });
  engine.syncBgmScene = () => {};
  engine.attachFighterLayers();
  const save = t.mock.method(engine, 'persistSave', () => {});
  const startingSouls = engine.souls;
  const startingEmeralds = engine.emeralds;
  const startingGear = { ...engine.inventory.gear };
  const payload = {
    matchId: 'pvp-reward',
    roomId: 'TEST',
    arenaTheme: 'sakura_ruins',
    bestOf: 3,
    mySlot: 'p2',
    p1: { name: 'P1', heroId: 'achiko', loadout: null },
    p2: { name: 'P2', heroId: 'kazetsu', loadout: null },
  };
  engine.startLocalPvpMatch(payload);
  const firstRound = {
    type: 'pvp_round_sync', action: 'round_end', p1Rounds: 0, p2Rounds: 1, roundNumber: 1, banner: 'Round',
  };
  const win = {
    ...firstRound, action: 'match_end', p2Rounds: 2, roundNumber: 2, winnerSlot: 'p2', banner: 'Winner',
  };
  engine.pvpSync.handlePacket(firstRound);
  assert.equal(hud.pvpLocalMatchReward, null);
  assert.equal(engine.souls, startingSouls);
  assert.equal(save.mock.callCount(), 0);

  engine.pvpSync.handlePacket(win);
  const reward = hud.pvpLocalMatchReward;
  assert.equal(reward.souls, 1000);
  assert.ok(['common', 'rare', 'epic'].includes(GEAR_BY_ID[reward.gearId].rarity));
  assert.equal(hud.souls, startingSouls + 1000);
  assert.equal(hud.emeralds, startingEmeralds + reward.emeralds);
  assert.equal(hud.inventory.gear[reward.gearId], (startingGear[reward.gearId] ?? 0) + 1);
  engine.pvpSync.handlePacket(win);
  assert.equal(hud.pvpLocalMatchReward, reward);
  assert.equal(save.mock.callCount(), 1);

  engine.startLocalPvpMatch({ ...payload, matchId: 'pvp-reward-rematch' });
  assert.equal(hud.pvpLocalMatchReward, null);
  engine.otherSide.pvpSync.handlePacket({ ...win, p1Rounds: 2, p2Rounds: 0, winnerSlot: 'p1' });
  assert.equal(engine.otherSide.pvpMatchReward, null);
  engine.pvpSync.handlePacket({ ...win, p1Rounds: 2, p2Rounds: 0, winnerSlot: 'p1' });
  assert.equal(hud.pvpLocalMatchReward, null);
  assert.equal(save.mock.callCount(), 1);

  engine.startLocalPvpMatch({ ...payload, matchId: 'pvp-reward-rematch-2', bestOf: 1 });
  engine.pvpSync.handlePacket({ ...win, p2Rounds: 1, roundNumber: 1 });
  assert.equal(hud.pvpLocalMatchReward.souls, 300);
  assert.equal(hud.souls, startingSouls + 1300);
  assert.equal(save.mock.callCount(), 2);
  engine.stopLocalPvpMatch();
});
