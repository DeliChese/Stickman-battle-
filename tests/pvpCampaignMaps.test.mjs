import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { EXPANSION_MAP_BY_ID, isExpansionMapId } from '../src/config/balanceRules.ts';
import { getBattleWidthForMap } from '../src/game/features/arenaEnvironment.ts';
import { PVP_CONCRETE_MAP_IDS, computePvpMapSeed } from '../src/game/features/pvpMaps.ts';

test('computePvpMapSeed is deterministic per matchId and mapId in [100000, 999999]', () => {
  const s1 = computePvpMapSeed('rtc-ABC123-1', 'crimson_moon');
  const s2 = computePvpMapSeed('rtc-ABC123-1', 'crimson_moon');
  const s3 = computePvpMapSeed('rtc-ABC123-1', 'sakura_ruins');
  const s4 = computePvpMapSeed('rtc-XYZ999-2', 'crimson_moon');

  assert.equal(s1, s2);
  assert.ok(s1 >= 100000 && s1 <= 999999);
  assert.notEqual(s1, s3);
  assert.notEqual(s1, s4);
});

test('all 12 concrete PvP maps match exact Campaign battle widths and Expansion configs', () => {
  assert.equal(PVP_CONCRETE_MAP_IDS.length, 12);
  for (const mapId of ['crimson_moon', 'sakura_ruins', 'thunder_citadel', 'obsidian_foundry']) {
    assert.equal(getBattleWidthForMap(mapId, true), 6200, `${mapId} width should match Campaign 6200px`);
  }
  assert.equal(getBattleWidthForMap('astral_void_spire', true), 5000);
  for (const mapId of PVP_CONCRETE_MAP_IDS) {
    if (isExpansionMapId(mapId)) {
      const cfg = EXPANSION_MAP_BY_ID[mapId];
      assert.ok(cfg, `Missing EXPANSION_MAP_BY_ID for ${mapId}`);
      assert.equal(getBattleWidthForMap(mapId, true), cfg.worldWidth);
    }
  }
});

test('PvP 2v2 is removed and PvP UI surfaces draft errors and safe fallback pool', () => {
  const pvpModal = fs.readFileSync(new URL('../src/components/PvpLocalModal.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(pvpModal, /2v2|is2v2Room|draftPartnerHeroId/);
  assert.match(pvpModal, /pvp-draft-body/);
  assert.match(pvpModal, /usingTrialFallback/);
  const errorBannerMatches = pvpModal.match(/pvp-error-banner/g) ?? [];
  assert.ok(errorBannerMatches.length >= 2, 'Error banner must render in both Room Hub and Draft stage');

  const teamModal = fs.readFileSync(new URL('../src/components/TeamFriendsModal.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(teamModal, /pvp_2v2|PvP 2v2/);

  const sessionRt = fs.readFileSync(new URL('../src/game/features/localPvpSessionRuntime.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(sessionRt, /spawnLiveAllyForSide|teamMode === '2v2'/);
  assert.match(sessionRt, /configureBattleArenaGeometry\(pvpMapId, true\)/);
  assert.match(sessionRt, /computePvpMapSeed/);
  assert.match(sessionRt, /snapFighterToVoidRockIfNeeded/);
});
