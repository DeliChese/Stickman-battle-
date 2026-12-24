import test from 'node:test';
import assert from 'node:assert/strict';

import { vi } from '../src/i18n/locales/vi.ts';
import { en } from '../src/i18n/locales/en.ts';
import { getLocale, setLocale, t } from '../src/i18n/i18n.ts';
import { CHARACTER_LIST } from '../src/game/classes.ts';
import { BESTIARY_CATALOG } from '../src/game/features/bestiaryCatalog.ts';
import {
  ALL_STORY_SCENES,
  BOSS_PHASE_CALLOUT_KEYS,
  BOSS_RANDOM_ENCOUNTER_POOLS,
  ENEMY_DREAD_CALLOUT_KEYS,
  HERO_FACTION_BY_ID,
  PROLOGUE_SCENE,
  composeBossLaunchScene,
  getCampaignPostScene,
  getCampaignPreScene,
  getElitePostScene,
  getElitePreScene,
  resolveStorySceneLines,
} from '../src/game/features/storyCatalog.ts';
import {
  createDefaultStoryProgress,
  deriveUnlockedStorySceneIds,
  hasSeenStoryScene,
  markStorySceneSeen,
  sanitizeStoryProgress,
} from '../src/game/features/storyProgress.ts';
import {
  ELITE_BREAK_STAGGER_SECONDS,
  ELITE_CONTRACTS,
  createDefaultEliteProgress,
  getEliteTierReward,
  getEliteTierScaling,
  getEliteTierTraits,
  isEliteContractUnlocked,
  recordEliteContractClear,
} from '../src/game/features/eliteBattle.ts';
import { createDefaultCampaignProgress } from '../src/game/features/campaignMode.ts';
import { HARDCORE_RULES, createDefaultExpansionProgress } from '../src/config/balanceRules.ts';
import { normalizeSaveData } from '../src/game/features/relicsAndSave.ts';
import { GACHA_SINGLE_COST, GACHA_TEN_COST } from '../src/game/features/gearEngine.ts';
import {
  DEDICATED_EMERALD_DROPS,
  EMERALD_GACHA_SINGLE_COST,
  EMERALD_GACHA_TEN_COST,
  EMERALD_PITY_MIN_AMOUNT,
  HERO_RECRUIT_SINGLE_COST,
  HERO_RECRUIT_TEN_COST,
} from '../src/game/features/heroTierSystem.ts';
import { rollBossGearDrop, rollNormalExpansionClearReward } from '../src/game/features/rewardSystem.ts';
import { computeSpecializationMaterialDrop } from '../src/game/features/heroCircuitGrid.ts';

test('i18n dictionaries vi and en have 100% key parity, non-empty values, and working interpolation', () => {
  const viKeys = Object.keys(vi).sort();
  const enKeys = Object.keys(en).sort();
  assert.deepEqual(enKeys, viKeys, 'vi and en locale dictionaries must have identical keys');

  for (const key of viKeys) {
    assert.ok(vi[key].trim().length > 0, `Empty vi string for key "${key}"`);
    assert.ok(en[key].trim().length > 0, `Empty en string for key "${key}"`);
  }

  assert.equal(t('common.tier', { tier: 2 }, 'vi'), 'Bậc 2');
  assert.equal(t('common.tier', { tier: 2 }, 'en'), 'Tier 2');
  assert.equal(t('nonexistent.key.xyz', undefined, 'en'), 'nonexistent.key.xyz');

  const prev = getLocale();
  setLocale('en');
  assert.equal(getLocale(), 'en');
  setLocale('vi');
  assert.equal(getLocale(), 'vi');
  setLocale(prev);
});

test('all 30 playable heroes map to a valid Lore faction and Prologue adapts per faction', () => {
  const validFactions = new Set([
    'sword_order',
    'shadow_syndicate',
    'arcane_spire',
    'vanguard_mech',
    'son_lam',
  ]);
  for (const hero of CHARACTER_LIST) {
    const faction = HERO_FACTION_BY_ID[hero.id];
    assert.ok(validFactions.has(faction), `Hero ${hero.id} missing valid faction mapping`);
  }

  const roninLines = resolveStorySceneLines(PROLOGUE_SCENE, 'ronin', 'vi');
  const futugoLines = resolveStorySceneLines(PROLOGUE_SCENE, 'futugo', 'vi');
  const heroRonin = roninLines.find((l) => l.speaker === 'hero');
  const heroFutugo = futugoLines.find((l) => l.speaker === 'hero');
  assert.equal(heroRonin.speakerName, 'RONIN');
  assert.equal(heroFutugo.speakerName, 'FUTUGO');
  assert.notEqual(heroRonin.text, heroFutugo.text, 'Different factions should get distinct opening vows');
});

test('all Story scenes stay crisp (2–4 lines), include dread SFX hooks, and compose random Boss encounters', () => {
  assert.ok(ALL_STORY_SCENES.length >= 49, 'Expected Prologue + 32 campaign scenes + 16 elite scenes');
  for (const scene of ALL_STORY_SCENES) {
    assert.ok(scene.lines.length >= 2 && scene.lines.length <= 4, `Scene ${scene.id} should have 2–4 lines`);
    assert.ok(scene.titleKey in vi && scene.titleKey in en, `Missing title key ${scene.titleKey}`);
    for (const line of scene.lines) {
      assert.ok(line.textKey in vi && line.textKey in en, `Missing text key ${line.textKey}`);
      if (line.speakerNameKey) {
        assert.ok(line.speakerNameKey in vi && line.speakerNameKey in en, `Missing speaker key ${line.speakerNameKey}`);
      }
      if (line.factionTextKeys) {
        for (const fk of Object.values(line.factionTextKeys)) {
          assert.ok(fk && fk in vi && fk in en, `Missing faction key ${fk}`);
        }
      }
    }
  }
  for (const [id, key] of Object.entries(BOSS_PHASE_CALLOUT_KEYS)) {
    assert.ok(key in vi && key in en, `Missing Boss/Elite callout key "${key}" for ${id}`);
  }
  for (const key of ENEMY_DREAD_CALLOUT_KEYS) {
    assert.ok(key in vi && key in en, `Missing dread callout key "${key}"`);
  }
  for (const line of BOSS_RANDOM_ENCOUNTER_POOLS) {
    assert.ok(line.textKey in vi && line.textKey in en, `Missing random boss line "${line.textKey}"`);
    assert.ok(Boolean(line.sfx), 'Random boss encounter line should trigger dread/whisper/roar SFX');
  }

  const base = getCampaignPreScene('crimson_moon', 15);
  const firstRun = composeBossLaunchScene(base, false, 'crimson_moon_15', () => 0.1);
  assert.equal(firstRun.lines.length, base.lines.length + 1);
  const repeatRun = composeBossLaunchScene(base, true, 'crimson_moon_15', () => 0.2);
  assert.ok(repeatRun && repeatRun.lines.length === 2);
  const repeatSkipped = composeBossLaunchScene(base, true, 'crimson_moon_15', () => 0.9);
  assert.equal(repeatSkipped, null);

  assert.equal(getCampaignPreScene('crimson_moon', 1)?.id, 'crimson_moon_intro');
  assert.equal(getCampaignPreScene('crimson_moon', 5)?.id, 'crimson_moon_mid');
  assert.equal(getCampaignPreScene('crimson_moon', 15)?.id, 'crimson_moon_preboss');
  assert.equal(getCampaignPostScene('crimson_moon', 15)?.id, 'crimson_moon_postboss');
  assert.equal(getCampaignPreScene('map6', 10)?.id, 'map6_mid');
  assert.equal(getCampaignPostScene('map8', 20)?.id, 'map8_postboss');
  assert.equal(getElitePreScene('crimson_vanguard')?.id, 'elite_crimson_vanguard_pre');
  assert.equal(getElitePostScene('sanctum_inquisitor')?.id, 'elite_sanctum_inquisitor_post');
});

test('gacha cost rebalance, 2x emerald yields, Boss-only gear drops, and Hardcore x1.75 resources hold', () => {
  assert.equal(GACHA_SINGLE_COST, 220);
  assert.equal(GACHA_TEN_COST, 1980);
  assert.equal(HERO_RECRUIT_SINGLE_COST, 280);
  assert.equal(HERO_RECRUIT_TEN_COST, 2520);
  assert.equal(EMERALD_GACHA_SINGLE_COST, 200);
  assert.equal(EMERALD_GACHA_TEN_COST, 1800);
  assert.equal(EMERALD_PITY_MIN_AMOUNT, 18);
  assert.deepEqual(DEDICATED_EMERALD_DROPS.map((d) => d.amount), [2, 6, 8, 18, 34, 80]);
  const rateSum = Number(DEDICATED_EMERALD_DROPS.reduce((s, d) => s + d.ratePct, 0).toFixed(2));
  assert.equal(rateSum, 100);

  assert.equal(HARDCORE_RULES.resourceMultiplier, 1.75);

  // Stages 1–19 drop ZERO gear; Stage 20 Boss drops gear!
  for (let s = 1; s < 20; s++) {
    const r = rollNormalExpansionClearReward('map6', s, 'NORMAL', () => 0.5);
    assert.equal(r.gearDrop, null, `Stage ${s} must not drop gear`);
  }
  const bossNormal = rollNormalExpansionClearReward('map6', 20, 'NORMAL', () => 0.5);
  const bossHc = rollNormalExpansionClearReward('map6', 20, 'HARDCORE', () => 0.5);
  assert.ok(bossNormal.gearDrop !== null);
  assert.ok(bossHc.gearDrop !== null);
  assert.equal(bossHc.soulsEarned, Math.round(bossNormal.soulsEarned * 1.75));

  // Hardcore Boss gear NEVER drops common or rare across 20 evenly spaced rolls
  for (let i = 0; i < 20; i++) {
    const drop = rollBossGearDrop('map8', 'HARDCORE', () => i / 20);
    assert.ok(['epic', 'legendary', 'mythic'].includes(drop.rarity), `Unexpected HC boss rarity: ${drop.rarity}`);
  }

  // Hardcore specialization material drops scale up vs Normal
  const m5Norm = computeSpecializationMaterialDrop({ source: 'campaign', mapId: 'astral_void_spire', stage: 15, isBoss: true, isHardcore: false, materialsUnlocked: true });
  const m5Hc = computeSpecializationMaterialDrop({ source: 'campaign', mapId: 'astral_void_spire', stage: 15, isBoss: true, isHardcore: true, materialsUnlocked: true });
  assert.ok(m5Hc.cores > m5Norm.cores && m5Hc.rubies > m5Norm.rubies);
});

test('deriveUnlockedStorySceneIds auto-unlocks legacy Campaign and Elite progress', () => {
  const story = createDefaultStoryProgress();
  const campaign = createDefaultCampaignProgress();
  campaign.clearedStages.crimson_moon = 15;
  campaign.unlockedMaps.push('sakura_ruins');
  campaign.clearedStages.sakura_ruins = 5;
  const expansion = createDefaultExpansionProgress();
  const elite = createDefaultEliteProgress();
  elite.clearedTiers.crimson_vanguard = [1];

  const unlocked = deriveUnlockedStorySceneIds(story, campaign, expansion, elite);
  assert.ok(unlocked.has('prologue_eclipse'));
  assert.ok(unlocked.has('crimson_moon_intro'));
  assert.ok(unlocked.has('crimson_moon_mid'));
  assert.ok(unlocked.has('crimson_moon_preboss'));
  assert.ok(unlocked.has('crimson_moon_postboss'));
  assert.ok(unlocked.has('sakura_ruins_intro'));
  assert.ok(unlocked.has('sakura_ruins_mid'));
  assert.ok(!unlocked.has('sakura_ruins_preboss'));
  assert.ok(unlocked.has('elite_crimson_vanguard_pre'));
  assert.ok(unlocked.has('elite_crimson_vanguard_post'));

  const seen = markStorySceneSeen(story, 'prologue_eclipse');
  assert.equal(hasSeenStoryScene(seen, 'prologue_eclipse'), true);
  assert.equal(sanitizeStoryProgress({ seenSceneIds: ['invalid_id', 'crimson_moon_intro'] }).seenSceneIds.length, 1);
});

test('Elite Battle contracts enforce unlock gates, 3.5s break stagger, traits, and rewards', () => {
  assert.equal(ELITE_CONTRACTS.length, 8);
  assert.equal(ELITE_BREAK_STAGGER_SECONDS, 3.5);

  const campaign = createDefaultCampaignProgress();
  const expansion = createDefaultExpansionProgress();
  assert.equal(isEliteContractUnlocked('crimson_vanguard', campaign, expansion), true);
  assert.equal(isEliteContractUnlocked('sakura_phantom', campaign, expansion), false);
  assert.equal(isEliteContractUnlocked('frost_executioner', campaign, expansion), false);

  for (const c of ELITE_CONTRACTS) {
    assert.ok(c.commanderArchetype in BESTIARY_CATALOG, `Unknown archetype ${c.commanderArchetype}`);
    assert.equal(getEliteTierTraits(c, 1).length, 2);
    assert.equal(getEliteTierTraits(c, 2).length, 2);
    assert.equal(getEliteTierTraits(c, 3).length, 3);
    assert.equal(getEliteTierScaling(c, 1).modifierId, null);
    assert.equal(getEliteTierScaling(c, 2).modifierId, c.modifierId);
    assert.ok(`elite.contract.${c.id}.name` in vi && `elite.contract.${c.id}.name` in en);
  }

  const first = recordEliteContractClear(createDefaultEliteProgress(), 'crimson_vanguard', 1, 'S', 'ronin', 42.34);
  const r1 = getEliteTierReward('crimson_vanguard', 1);
  assert.equal(first.summary.isFirstClear, true);
  assert.equal(first.summary.soulsEarned, r1.souls);
  assert.equal(first.summary.emeraldsEarned, r1.emeralds);
  assert.equal(first.summary.shardsEarned, r1.shards);

  const repeat = recordEliteContractClear(first.nextProgress, 'crimson_vanguard', 1, 'A', 'ronin', 38.1);
  assert.equal(repeat.summary.isFirstClear, false);
  assert.equal(repeat.summary.soulsEarned, r1.repeatSouls);
  assert.equal(repeat.summary.emeraldsEarned, 0);
  assert.equal(repeat.summary.shardsEarned, 0);
  assert.equal(repeat.nextProgress.bestStyleByContract['crimson_vanguard:1'], 'S');
});

test('normalizeSaveData stays backward-compatible with legacy saves missing language, storyProgress, and eliteProgress', () => {
  const legacy = {
    version: 2,
    souls: 1234,
    emeralds: 56,
    bestWave: 7,
    selectedCharacter: 'kazetsu',
    inventory: { gear: { iron_blade: 1 }, runes: {} },
    campaignProgress: { unlockedMaps: ['crimson_moon'], clearedStages: { crimson_moon: 4 } },
  };
  const normalized = normalizeSaveData(legacy);
  assert.equal(normalized.souls, 1234);
  assert.equal(normalized.emeralds, 56);
  assert.equal(normalized.bestWave, 7);
  assert.equal(normalized.language, 'vi');
  assert.deepEqual(normalized.storyProgress, { prologueSeen: false, seenSceneIds: [] });
  assert.deepEqual(normalized.eliteProgress, { clearedTiers: {}, bestStyleByContract: {} });
});
