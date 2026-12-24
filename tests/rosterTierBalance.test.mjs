import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../src/game/classes.ts';
import {
  GENERAL_GACHA_EMERALD_DROPS,
  GENERAL_GACHA_EMERALD_TOTAL_PCT,
  GENERAL_GACHA_FULL_HERO_TOTAL_PCT,
  GENERAL_GACHA_SHARD_TOTAL_PCT,
  HERO_TIER_META,
  HERO_TIER_ORDER,
  getHeroDirectBuyPrice,
  getHeroEffectivePullRatePct,
  isHeroOwned,
} from '../src/game/features/heroTierSystem.ts';
import {
  HERO_PROGRESSION_REGISTRY,
  TIER_EMERALD_UPGRADE_COSTS,
  TIER_POWER_CAP_TARGET,
  computeHeroPowerRating,
  getHeroLevelBonuses,
  getHeroUpgradeCost,
} from '../src/game/features/heroProgression.ts';
import { normalizeSaveData } from '../src/game/features/relicsAndSave.ts';

const EXPECTED_ROSTER = {
  mujinkafu: { role: 'assassin', tier: 'SS', diff: 7, label: 'Cực Hạn', power: 9, mobility: 9 },
  zhiming: { role: 'mage', tier: 'SS', diff: 7, label: 'Cực Hạn', power: 9, mobility: 6 },
  chind: { role: 'assassin', tier: 'SS', diff: 7, label: 'Cực Hạn', power: 9, mobility: 8 },
  takiiro: { role: 'hybrid', tier: 'S+', diff: 6, label: 'Siêu Khó', power: 8, mobility: 6 },
  enader: { role: 'marksman', tier: 'S+', diff: 4, label: 'Đột Kích', power: 8, mobility: 4 },
  chronos: { role: 'mage', tier: 'S+', diff: 5, label: 'Chiến Thuật', power: 8, mobility: 6 },
  kensei: { role: 'fighter', tier: 'S+', diff: 6, label: 'Siêu Khó', power: 8, mobility: 6 },
  alkone: { role: 'assassin', tier: 'S', diff: 6, label: 'Siêu Khó', power: 7, mobility: 7 },
  kohano: { role: 'assassin', tier: 'S', diff: 5, label: 'Săn Lẻ', power: 8, mobility: 9 },
  moutte: { role: 'mage', tier: 'S', diff: 4, label: 'Đột Kích', power: 8, mobility: 8 },
  ronin: { role: 'fighter', tier: 'S', diff: 3, label: 'Cân Bằng', power: 8, mobility: 5 },
  tfuneon: { role: 'hybrid', tier: 'S', diff: 5, label: 'Kỹ Năng Cao', power: 8, mobility: 5 },
  denrai: { role: 'marksman', tier: 'S', diff: 5, label: 'Căn Nhịp', power: 8, mobility: 7 },
  centone: { role: 'marksman', tier: 'S+', diff: 5, label: 'Cộng Hưởng', power: 8, mobility: 7 },
  boeshoko: { role: 'fighter', tier: 'A+', diff: 4, label: 'Phản Kích', power: 8, mobility: 5 },
  juraen: { role: 'hybrid', tier: 'A+', diff: 6, label: 'Siêu Khó', power: 7, mobility: 6 },
  achiko: { role: 'hybrid', tier: 'A+', diff: 4, label: 'Tâm Ngắm', power: 7, mobility: 6 },
  gnyx: { role: 'summoner', tier: 'A+', diff: 6, label: 'Kỹ Thuật', power: 7, mobility: 5 },
  takayo: { role: 'fighter', tier: 'S+', diff: 3, label: 'Chiến Thuật', power: 8, mobility: 4 },
  aodawa: { role: 'fighter', tier: 'A+', diff: 3, label: 'Chiến Thuật', power: 8, mobility: 4 },
  nagozae: { role: 'assassin', tier: 'A', diff: 5, label: 'Tốc Biến', power: 7, mobility: 9 },
  oceanor: { role: 'summoner', tier: 'A', diff: 3, label: 'Kỹ Thuật', power: 7, mobility: 5 },
  veldris: { role: 'marksman', tier: 'A', diff: 4, label: 'Tâm Ngắm', power: 7, mobility: 7 },
  huyiyang: { role: 'marksman', tier: 'A', diff: 3, label: 'Bùng Nổ', power: 7, mobility: 6 },
  aether: { role: 'mage', tier: 'B', diff: 2, label: 'Nhập Môn', power: 6, mobility: 5 },
  futugo: { role: 'mage', tier: 'B', diff: 2, label: 'Nhập Môn', power: 6, mobility: 4 },
  kazetsu: { role: 'assassin', tier: 'B', diff: 2, label: 'Nhập Môn', power: 6, mobility: 8 },
  mscapetank: { role: 'hybrid', tier: 'SS', diff: 5, label: 'Chiến Thuật', power: 9, mobility: 5 },
  pilera: { role: 'support', tier: 'A', diff: 3, label: 'Chiến Thuật', power: 7, mobility: 5 },
  lortencha: { role: 'support', tier: 'A', diff: 4, label: 'Kỹ Thuật', power: 7, mobility: 7 },
  ruanguang: { role: 'fighter', tier: 'SSS Max', diff: 6, label: 'Huyền Thoại', power: 9, mobility: 8 },
  onukatome: { role: 'marksman', tier: 'SSS', diff: 6, label: 'Huyền Thoại', power: 9, mobility: 8 },
  shurunji: { role: 'assassin', tier: 'SSS Max', diff: 7, label: 'Huyền Thoại', power: 9, mobility: 9 },
  mogolle: { role: 'mage', tier: 'SSS', diff: 6, label: 'Huyền Thoại', power: 9, mobility: 7 },
};

test('all 34 heroes match the standardized tier, difficulty, label, and power/mobility ratings', () => {
  const playable = CHARACTER_LIST.filter((h) => h.playable);
  assert.equal(playable.length, 34);

  const counts = { 'SSS Max': 0, SSS: 0, SS: 0, 'S+': 0, S: 0, 'A+': 0, A: 0, B: 0 };
  for (const [id, spec] of Object.entries(EXPECTED_ROSTER)) {
    const hero = CHARACTER_DEFINITIONS[id];
    assert.ok(hero, `Missing hero ${id}`);
    assert.equal(hero.role, spec.role, `${id} role`);
    assert.equal(hero.tier, spec.tier, `${id} tier`);
    assert.equal(hero.difficultyStars, spec.diff, `${id} difficultyStars`);
    assert.equal(hero.difficultyLabel, spec.label, `${id} difficultyLabel`);
    assert.equal(hero.ratings.power, spec.power, `${id} power rating`);
    assert.equal(hero.ratings.mobility, spec.mobility, `${id} mobility rating`);
    counts[hero.tier] += 1;
  }

  assert.deepEqual(counts, { 'SSS Max': 2, SSS: 2, SS: 4, 'S+': 6, S: 6, 'A+': 5, A: 6, B: 3 });

  const nonDirectBuyCount = playable.filter((h) => getHeroDirectBuyPrice(h.tier, h) === null).length;
  const directBuyCount = playable.filter((h) => getHeroDirectBuyPrice(h.tier, h) !== null).length;
  assert.equal(nonDirectBuyCount, 16); // 12 Gacha-only (SS/S+/etc) + 4 Rescue-only (SSS/SSS Max)
  assert.equal(directBuyCount, 18);
});

test('Ronin and Alkone outlier base stats and growth curves match rebalance spec', () => {
  const ronin = CHARACTER_DEFINITIONS.ronin;
  assert.equal(ronin.stats.maxHp, 255);
  assert.equal(ronin.stats.baseAtk, 31);
  assert.equal(ronin.stats.armor, 22);
  assert.equal(ronin.stats.magicArmor, 15);
  assert.equal(ronin.stats.damageMult, 1.12);
  assert.equal(ronin.stats.moveSpeed, 364);
  assert.equal(ronin.stats.attackSpeedMult, 1.04);

  const roninProfile = HERO_PROGRESSION_REGISTRY.ronin;
  assert.equal(roninProfile.growth.hpPctAtMax, 0.45);
  assert.equal(roninProfile.growth.atkPctAtMax, 0.46);
  assert.equal(roninProfile.growth.armorAtMax, 18);
  assert.equal(roninProfile.growth.magicArmorAtMax, 12);

  const alkone = CHARACTER_DEFINITIONS.alkone;
  assert.equal(alkone.tier, 'S');
  assert.equal(alkone.stats.baseAtk, 29);
  assert.equal(alkone.stats.damageMult, 1.05);
  assert.equal(alkone.stats.critRate, 0.24);
  assert.equal(alkone.stats.critDamage, 1.72);
  assert.equal(alkone.stats.armor, 4);
  assert.equal(alkone.stats.magicArmor, 8);
  assert.equal(alkone.stats.moveSpeed, 370);
  const alkoneTotalEmeralds = [1, 2, 3, 4].reduce(
    (sum, lv) => sum + (getHeroUpgradeCost('alkone', lv)?.emeraldsRequired ?? 0),
    0
  );
  assert.equal(alkoneTotalEmeralds, 986);
  assert.equal(
    TIER_EMERALD_UPGRADE_COSTS.S.reduce((a, b) => a + b, 0),
    986
  );
});

test('all 30 heroes have bespoke Lv.2-Lv.5 passives and Lv.5 power within +-15 of tier target', () => {
  const genericTitles = new Set([
    'Cường Hóa Kỹ Năng I',
    'Phá Giáp Thế',
    'Nhịp Giao Tranh',
    'Thức Tỉnh Cấp 5',
  ]);

  const customChecks = {
    takiiro: ['Áp Suất Xuyên Giáp', 'Trọng Lực Trùng Phạt', 'Lõi Đá Không Gian', 'Thức Tỉnh · Thiên Thể Hủy Diệt'],
    futugo: ['Mầm Nảy Rễ Sâu', 'Bụi Gai Cứng Cáp', 'Sinh Lực Rừng Xanh', 'Thức Tỉnh · Cổ Thụ Bừng Nở'],
    aodawa: ['Đại Đao Trầm Trọng', 'Dư Chấn Thạch Trấn', 'Thế Núi Vững Chắc', 'Thức Tỉnh · Địa Mạch Sụp Đổ'],
    moutte: ['Tia Sét Liên Hoàn', 'Vệt Điện Quá Tải', 'Đôi Cánh Lôi Quang', 'Thức Tỉnh · Thiên Lôi Phán Quyết'],
    achiko: ['Mắt Ưng Truy Dấu', 'Móng Vuốt Rách Giáp', 'Cung Thủ Vân Lâm', 'Thức Tỉnh · Đại Tiễn Xuyên Mây'],
  };

  for (const [id, titles] of Object.entries(customChecks)) {
    const profile = HERO_PROGRESSION_REGISTRY[id];
    assert.deepEqual(
      profile.passiveMilestones.map((m) => m.title),
      titles,
      `${id} custom passive titles`
    );
  }

  for (const hero of CHARACTER_LIST.filter((h) => h.playable)) {
    const profile = HERO_PROGRESSION_REGISTRY[hero.id];
    assert.ok(profile, `Missing progression profile for ${hero.id}`);
    assert.equal(profile.passiveMilestones.length, 4);
    for (const ms of profile.passiveMilestones) {
      assert.equal(genericTitles.has(ms.title), false, `${hero.id} still uses generic passive ${ms.title}`);
    }

    const lv5Power = computeHeroPowerRating(hero.id, 5).current;
    const target = TIER_POWER_CAP_TARGET[hero.tier];
    assert.ok(
      Math.abs(lv5Power - target) <= 15,
      `${hero.id} (${hero.tier}) Lv.5 power ${lv5Power} exceeds +-15 of target ${target}`
    );

    const bonuses = getHeroLevelBonuses(hero.id, 5);
    assert.equal(bonuses.unlockedPassives.length, 4);
  }
});

test('General Hero Gacha rates sum to 100%, stay strictly monotonic per tier and per hero, and preserve shop/cinematic rules', () => {
  const fullSum = HERO_TIER_ORDER.reduce((sum, t) => sum + HERO_TIER_META[t].fullHeroDropRatePct, 0);
  const shardSum = HERO_TIER_ORDER.reduce((sum, t) => sum + HERO_TIER_META[t].shardDropRatePct, 0);
  const emeraldSum = GENERAL_GACHA_EMERALD_DROPS.reduce((sum, d) => sum + d.ratePct, 0);

  assert.ok(Math.abs(fullSum - GENERAL_GACHA_FULL_HERO_TOTAL_PCT) < 1e-6);
  assert.ok(Math.abs(shardSum - GENERAL_GACHA_SHARD_TOTAL_PCT) < 1e-6);
  assert.ok(Math.abs(emeraldSum - GENERAL_GACHA_EMERALD_TOTAL_PCT) < 1e-6);
  assert.ok(Math.abs(fullSum + shardSum + emeraldSum - 100) < 1e-6);

  // SSS & SSS Max are strictly 0% Gacha / Rescue-Only
  assert.equal(HERO_TIER_META['SSS Max'].fullHeroDropRatePct, 0);
  assert.equal(HERO_TIER_META['SSS Max'].shardDropRatePct, 0);
  assert.equal(HERO_TIER_META.SSS.fullHeroDropRatePct, 0);
  assert.equal(HERO_TIER_META.SSS.shardDropRatePct, 0);

  // Gacha tier totals strictly increase from SS -> B
  const gachaTiers = HERO_TIER_ORDER.filter((t) => t !== 'SSS Max' && t !== 'SSS');
  for (let i = 1; i < gachaTiers.length; i++) {
    const rarer = HERO_TIER_META[gachaTiers[i - 1]];
    const commoner = HERO_TIER_META[gachaTiers[i]];
    assert.ok(rarer.fullHeroDropRatePct < commoner.fullHeroDropRatePct);
    assert.ok(rarer.shardDropRatePct < commoner.shardDropRatePct);
  }

  // Per-hero standard pull rates strictly increase from SS -> B
  const sampleHeroByTier = {
    SS: 'chind',
    'S+': 'chronos',
    S: 'ronin',
    'A+': 'aodawa',
    A: 'veldris',
    B: 'aether',
  };
  for (let i = 1; i < gachaTiers.length; i++) {
    const rarerHero = sampleHeroByTier[gachaTiers[i - 1]];
    const commonerHero = sampleHeroByTier[gachaTiers[i]];
    assert.ok(
      getHeroEffectivePullRatePct(CHARACTER_LIST, rarerHero, 'hero') <
        getHeroEffectivePullRatePct(CHARACTER_LIST, commonerHero, 'hero')
    );
    assert.ok(
      getHeroEffectivePullRatePct(CHARACTER_LIST, rarerHero, 'shards') <
        getHeroEffectivePullRatePct(CHARACTER_LIST, commonerHero, 'shards')
    );
  }

  // Shop prices and cinematic flags for tier-changed heroes
  assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS.chronos.tier), null);
  assert.equal(HERO_TIER_META[CHARACTER_DEFINITIONS.chronos.tier].hasCinematicSlot, true);
  assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS.alkone.tier), 12750);
  assert.equal(HERO_TIER_META[CHARACTER_DEFINITIONS.alkone.tier].hasCinematicSlot, false);

  assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS.achiko.tier), 7200);
  assert.equal(HERO_TIER_META[CHARACTER_DEFINITIONS.achiko.tier].hasCinematicSlot, false);
  assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS.ronin.tier), 12750);
  assert.equal(HERO_TIER_META[CHARACTER_DEFINITIONS.ronin.tier].hasCinematicSlot, false);
  assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS.tfuneon.tier), 12750);

  assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS.takayo.tier), null);
  assert.equal(HERO_TIER_META[CHARACTER_DEFINITIONS.takayo.tier].hasCinematicSlot, true);
  assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS.aodawa.tier), 7200);
  assert.equal(getHeroDirectBuyPrice(CHARACTER_DEFINITIONS.aether.tier), 1800);
});

test('existing player saves retain owned heroes, levels, copies, shards, and valid upgrade costs across tier shifts', () => {
  const migrated = normalizeSaveData({
    version: 2,
    souls: 15000,
    emeralds: 200,
    selectedCharacter: 'ronin',
    heroLevels: { kazetsu: 1, ronin: 3, achiko: 2, chronos: 4, alkone: 2, takayo: 5, aether: 3 },
    heroCopies: { ronin: 1, achiko: 2, chronos: 1, alkone: 1 },
    heroShards: { chronos: 28, achiko: 15, ronin: 12, aodawa: 20 },
  });

  for (const id of ['ronin', 'achiko', 'chronos', 'alkone', 'takayo', 'aether']) {
    assert.equal(isHeroOwned(id, migrated.heroLevels, migrated.heroCopies), true, `${id} should stay owned`);
  }
  assert.equal(migrated.selectedCharacter, 'ronin');
  assert.equal(migrated.heroLevels.ronin, 3);
  assert.equal(migrated.heroCopies.ronin, 1);
  assert.equal(migrated.heroShards.chronos, 28);

  // Upgrade costs resolve cleanly using each hero's new tier
  assert.equal(getHeroUpgradeCost('ronin', 3)?.emeraldsRequired, 280); // S tier Lv3->4
  assert.equal(getHeroUpgradeCost('achiko', 2)?.emeraldsRequired, 112); // A+ tier Lv2->3
  assert.equal(getHeroUpgradeCost('chronos', 4)?.emeraldsRequired, 580); // S+ tier Lv4->5
  assert.equal(getHeroUpgradeCost('alkone', 2)?.emeraldsRequired, 176); // S tier Lv2->3
  assert.equal(getHeroUpgradeCost('takayo', 5), null); // max level
  assert.equal(getHeroUpgradeCost('aether', 3)?.emeraldsRequired, 104); // B tier Lv3->4
});
