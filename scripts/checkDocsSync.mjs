import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CHARACTER_LIST } from '../src/game/classes.ts';
import { BESTIARY_LIST } from '../src/game/features/bestiaryCatalog.ts';
import { CAMPAIGN_MAP_ORDER, STAGES_PER_MAP } from '../src/game/features/campaignMode.ts';
import { EXPANSION_MAP_CONFIGS } from '../src/config/balanceRules.ts';
import { SWITCH_SECONDS } from '../src/game/features/soloParty.ts';
import { CAMPAIGN_JOURNEY_RULES } from '../src/game/features/campaignJourney.ts';
import {
  GEAR_CATALOG_LIST,
  RAINBOW_CARDS,
  RUNE_CATALOG_LIST,
  STARTER_SOULS,
} from '../src/game/features/gearCatalog.ts';
import {
  GACHA_SINGLE_COST,
  GACHA_TEN_COST,
  SALVAGE_REFUND_RATE,
  SHOP_REFRESH_COST,
} from '../src/game/features/gearEngine.ts';
import {
  HERO_DIRECT_BUY_PRICES,
  HERO_RECRUIT_SINGLE_COST,
  HERO_RECRUIT_TEN_COST,
} from '../src/game/features/heroTierSystem.ts';
import { VOID_TOWER_LIGHTNING_INTERVAL } from '../src/game/features/voidTowerHazard.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

function readDoc(rootDir, relPath) {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing required documentation file: ${relPath}`);
  }
  return fs.readFileSync(fullPath, 'utf8');
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatThousands(n) {
  return Number(n).toLocaleString('en-US');
}

function hasNumber(doc, n) {
  return doc.includes(String(n)) || doc.includes(formatThousands(n));
}

/**
 * Runs all live runtime-vs-documentation synchronization checks.
 * Returns structured results usable by both CLI (`npm run check:docs`) and `node:test`.
 */
export function runDocsSyncChecks(rootDir = DEFAULT_ROOT) {
  const failures = [];
  const passed = [];

  const check = (name, condition, detail) => {
    if (condition) {
      passed.push(name);
    } else {
      failures.push({ name, detail });
    }
  };

  const gdd = readDoc(rootDir, 'GAME_DESIGN_DOC.md');
  const heroRoster = readDoc(rootDir, 'docs/HERO_ROSTER_REFERENCE.md');
  const fullRef = readDoc(rootDir, 'HERO_AND_GEAR_FULL_REFERENCE.md');
  const codex = readDoc(rootDir, 'docs/ENEMY_AND_BOSS_CODEX.md');
  const arch = readDoc(rootDir, 'docs/GAME_ARCHITECTURE_SPEC.md');
  const lore = readDoc(rootDir, 'docs/LORE_AND_WORLD.md');
  const systemMap = readDoc(rootDir, 'SYSTEM_MAP_FOR_AI.md');
  const agents = readDoc(rootDir, 'AGENTS.md');
  const skillIndex = readDoc(rootDir, 'SKILL.md');

  // 1. Hero roster count & live Lv.1 stats across all hero docs
  const heroCount = CHARACTER_LIST.length;
  const hasHeroCount = (doc) =>
    doc.includes(`${heroCount} tướng`) || doc.includes(`${heroCount} heroes`);
  check(
    'hero-count-across-docs',
    gdd.includes(`${heroCount}`) &&
      heroRoster.includes(`${heroCount}`) &&
      fullRef.includes(`${heroCount}`) &&
      arch.includes(`Heroes (${heroCount})`) &&
      hasHeroCount(agents) &&
      hasHeroCount(systemMap),
    `Expected hero count ${heroCount} to appear in GAME_DESIGN_DOC.md, HERO_ROSTER_REFERENCE.md, HERO_AND_GEAR_FULL_REFERENCE.md, GAME_ARCHITECTURE_SPEC.md, AGENTS.md, and SYSTEM_MAP_FOR_AI.md.`,
  );

  for (const hero of CHARACTER_LIST) {
    const idToken = `\`${hero.id}\``;
    const { maxHp, baseAtk, armor, magicArmor } = hero.stats;
    const armMrSpaced = `${armor} / ${magicArmor}`;
    const armMrCompact = `${armor}/${magicArmor}`;
    const diffToken = `${hero.difficultyStars}★`;

    // docs/HERO_ROSTER_REFERENCE.md row check
    const rosterLine = heroRoster
      .split('\n')
      .find((line) => line.includes(`| ${idToken} |`));
    const rosterMatch =
      Boolean(rosterLine) &&
      rosterLine.includes(`· ${hero.tier}`) &&
      rosterLine.includes(`| ${diffToken} |`) &&
      rosterLine.includes(`| ${maxHp} |`) &&
      rosterLine.includes(`| ${baseAtk} |`) &&
      rosterLine.includes(`| ${armMrSpaced} |`);

    check(
      `hero-roster-row:${hero.id}`,
      rosterMatch,
      `docs/HERO_ROSTER_REFERENCE.md row for ${hero.id} does not match live stats (Tier ${hero.tier}, ${diffToken}, HP ${maxHp}, ATK ${baseAtk}, ARM/MR ${armMrSpaced}).`,
    );

    // HERO_AND_GEAR_FULL_REFERENCE.md row check
    const fullRefLine = fullRef
      .split('\n')
      .find((line) => line.includes(`| ${idToken} |`));
    const fullRefMatch =
      Boolean(fullRefLine) &&
      fullRefLine.includes(`**${hero.tier}**`) &&
      fullRefLine.includes(`| ${diffToken} |`) &&
      fullRefLine.includes(`| ${maxHp} |`) &&
      fullRefLine.includes(`| ${baseAtk} |`) &&
      fullRefLine.includes(`| ${armMrCompact} |`);

    check(
      `hero-fullref-row:${hero.id}`,
      fullRefMatch,
      `HERO_AND_GEAR_FULL_REFERENCE.md row for ${hero.id} does not match live stats (Tier ${hero.tier}, ${diffToken}, HP ${maxHp}, ATK ${baseAtk}, ARM/MR ${armMrCompact}).`,
    );

    // Presence in GDD & Lore
    const heroNamePattern = new RegExp(escapeRegExp(hero.name), 'i');
    check(
      `hero-in-gdd:${hero.id}`,
      gdd.includes(idToken) || heroNamePattern.test(gdd),
      `Hero ${hero.name} (${hero.id}) is missing from GAME_DESIGN_DOC.md.`,
    );
    check(
      `hero-in-lore:${hero.id}`,
      lore.includes(idToken) || heroNamePattern.test(lore),
      `Hero ${hero.name} (${hero.id}) is missing from docs/LORE_AND_WORLD.md.`,
    );
  }

  // 2. Bestiary count & live enemy/boss base stats
  const bestiaryCount = BESTIARY_LIST.length;
  check(
    'bestiary-count-across-docs',
    codex.includes(`${bestiaryCount}`) &&
      gdd.includes(`${bestiaryCount}`) &&
      arch.includes(`Enemies & Bosses (${bestiaryCount})`) &&
      agents.includes(`${bestiaryCount}`),
    `Expected bestiary count ${bestiaryCount} to appear in ENEMY_AND_BOSS_CODEX.md, GAME_DESIGN_DOC.md, GAME_ARCHITECTURE_SPEC.md, and AGENTS.md.`,
  );

  for (const entry of BESTIARY_LIST) {
    const line = codex
      .split('\n')
      .find((l) => l.includes(`\`${entry.code}\``) && l.includes(`\`${entry.id}\``));
    const { hp, atk, armor, magicArmor } = entry.baseStats;
    const armMr = `${armor} / ${magicArmor}`;
    const ok =
      Boolean(line) &&
      line.includes(`| ${hp} |`) &&
      line.includes(`| ${atk} |`) &&
      line.includes(`| ${armMr} |`);

    check(
      `bestiary-row:${entry.id}`,
      ok,
      `docs/ENEMY_AND_BOSS_CODEX.md row for ${entry.code} (${entry.id}) does not match live stats (HP ${hp}, ATK ${atk}, ARM/MR ${armMr}).`,
    );
  }

  // 3. Modes, campaign, expedition, gear/runes, economy & hazards
  const campaignMaps = CAMPAIGN_MAP_ORDER.length;
  const campaignStages = STAGES_PER_MAP;
  const campaignTotal = campaignMaps * campaignStages;
  const hasCampaignSpec = (doc) =>
    doc.includes(`${campaignMaps}×${campaignStages}`) ||
    (doc.includes(`${campaignMaps} Map`) && doc.includes(`× ${campaignStages}`));

  check(
    'campaign-structure-sync',
    hasCampaignSpec(gdd) &&
      hasCampaignSpec(arch) &&
      hasCampaignSpec(agents) &&
      gdd.includes(`${campaignTotal}`) &&
      arch.includes(`${campaignTotal}`) &&
      gdd.includes('Map 6') &&
      EXPANSION_MAP_CONFIGS.length === 7,
    `Expected classic campaign ${campaignMaps}×${campaignStages} (${campaignTotal} stages) + ${EXPANSION_MAP_CONFIGS.length} expansion maps (Map 6–12) in GDD, ARCHITECTURE_SPEC, and AGENTS.md.`,
  );

  const campaignWorldMaps = campaignMaps + EXPANSION_MAP_CONFIGS.length;
  const campaignWorldStages = campaignTotal + EXPANSION_MAP_CONFIGS.reduce((sum, map) => sum + map.stageCount, 0);
  const hasCampaignWorldTotal = (doc) =>
    doc.includes(`${campaignWorldMaps} map / ${campaignWorldStages} ải`) ||
    doc.includes(`${campaignWorldMaps} maps / ${campaignWorldStages} stages`);
  check(
    'campaign-world-total-sync',
    [gdd, arch, agents, systemMap].every(hasCampaignWorldTotal),
    `Expected unified campaign ${campaignWorldMaps} maps / ${campaignWorldStages} stages (or VI equivalent) in current documentation.`,
  );
  check(
    'gold-presentation-save-compatibility',
    [gdd, arch].every((doc) => doc.includes('Xu Vàng') && doc.includes('1:1') && doc.includes('`souls`')),
    'Expected Xu Vàng presentation, 1:1 conversion and preserved souls save field in GDD and architecture.',
  );
  check(
    'campaign-checkpoint-recovery-sync',
    [gdd, arch].every((doc) => doc.includes('checkpoint')
      && doc.includes(`≤${CAMPAIGN_JOURNEY_RULES.recoveryThreshold * 100}%`)
      && doc.includes(`${CAMPAIGN_JOURNEY_RULES.recoveryFraction * 100}%`)
      && doc.includes(`${Math.round(CAMPAIGN_JOURNEY_RULES.gateChance * 100)}%`)
      && doc.includes('Co-op')),
    'Expected checkpoint recovery threshold, recovery amount, seeded gate chance and Co-op scope in current docs.',
  );

  check(
    'solo-party-controls-and-save',
    [gdd, arch].every(doc => doc.includes('partyReserve') && doc.includes('1/2')
      && doc.includes(`${SWITCH_SECONDS} giây`) && doc.includes('Co-op')),
    'Expected solo party save key, key bindings, cooldown and Co-op scope in both docs.',
  );

  const hasExpeditionSpec = (doc) =>
    doc.includes('3×10') ||
    doc.includes('3 Chương × 10') ||
    doc.includes('3 Hồi × 10');

  check(
    'expedition-structure-sync',
    hasExpeditionSpec(gdd) &&
      hasExpeditionSpec(arch) &&
      hasExpeditionSpec(agents),
    `Expected Expedition 3×10 structure across GAME_DESIGN_DOC.md, GAME_ARCHITECTURE_SPEC.md, and AGENTS.md.`,
  );

  const gearCount = GEAR_CATALOG_LIST.length;
  const runeCount = RUNE_CATALOG_LIST.length;
  const rainbowCount = RAINBOW_CARDS.length;
  check(
    'gear-rune-rainbow-counts',
    gdd.includes(`${gearCount}`) &&
      gdd.includes(`${runeCount}`) &&
      gdd.includes(`${rainbowCount}`) &&
      heroRoster.includes(`${gearCount}`) &&
      heroRoster.includes(`${runeCount}`) &&
      arch.includes(`${gearCount}`),
    `Expected catalog counts (${gearCount} gear, ${runeCount} runes, ${rainbowCount} rainbow cards) across docs.`,
  );

  const salvagePct = `${Math.round(SALVAGE_REFUND_RATE * 100)}%`;
  check(
    'economy-constants-sync',
    hasNumber(gdd, STARTER_SOULS) &&
      hasNumber(gdd, GACHA_SINGLE_COST) &&
      hasNumber(gdd, GACHA_TEN_COST) &&
      hasNumber(gdd, SHOP_REFRESH_COST) &&
      gdd.includes(salvagePct) &&
      hasNumber(gdd, HERO_RECRUIT_SINGLE_COST) &&
      hasNumber(gdd, HERO_RECRUIT_TEN_COST) &&
      hasNumber(arch, GACHA_SINGLE_COST) &&
      hasNumber(arch, GACHA_TEN_COST) &&
      hasNumber(arch, SHOP_REFRESH_COST) &&
      hasNumber(arch, HERO_RECRUIT_SINGLE_COST) &&
      hasNumber(arch, HERO_RECRUIT_TEN_COST),
    `Expected economy constants (starter ${STARTER_SOULS}, gear gacha ${GACHA_SINGLE_COST}/${GACHA_TEN_COST}, refresh ${SHOP_REFRESH_COST}, salvage ${salvagePct}, hero gacha ${HERO_RECRUIT_SINGLE_COST}/${HERO_RECRUIT_TEN_COST}) in GDD and ARCHITECTURE_SPEC.`,
  );

  for (const [tier, price] of Object.entries(HERO_DIRECT_BUY_PRICES)) {
    const formatted = formatThousands(price);
    const raw = String(price);
    check(
      `direct-buy-price:${tier}`,
      (heroRoster.includes(formatted) || heroRoster.includes(raw)) &&
        (fullRef.includes(formatted) || fullRef.includes(raw)),
      `Direct-buy price for Tier ${tier} (${formatted} Souls) missing from hero reference docs.`,
    );
  }

  check(
    'void-tower-lightning-sync',
    gdd.includes(`${VOID_TOWER_LIGHTNING_INTERVAL}s`) &&
      arch.includes(`${VOID_TOWER_LIGHTNING_INTERVAL}s`) &&
      agents.includes(`${VOID_TOWER_LIGHTNING_INTERVAL}s`),
    `Expected Void Tower lightning interval (${VOID_TOWER_LIGHTNING_INTERVAL}s) in GDD, ARCHITECTURE_SPEC, and AGENTS.md.`,
  );

  check(
    'save-key-sync',
    arch.includes('stickman_battle_save_v1') &&
      codex.includes('stickman_battle_save_v1') &&
      agents.includes('stickman_battle_save_v1'),
    `Expected save key 'stickman_battle_save_v1' in ARCHITECTURE_SPEC, ENEMY_AND_BOSS_CODEX, and AGENTS.md.`,
  );

  // 4. Stale / deleted file & outdated mode references in active docs
  const activeDocs = [
    ['GAME_DESIGN_DOC.md', gdd],
    ['docs/HERO_ROSTER_REFERENCE.md', heroRoster],
    ['docs/ENEMY_AND_BOSS_CODEX.md', codex],
    ['docs/GAME_ARCHITECTURE_SPEC.md', arch],
    ['SYSTEM_MAP_FOR_AI.md', systemMap],
    ['AGENTS.md', agents],
    ['SKILL.md', skillIndex],
  ];

  const forbiddenActiveTerms = [
    'MobileAovControls.tsx',
    'arenaTerrain.ts',
    'styleRank.ts',
    'Chiến Dịch 5×10',
    'Đột Kích 3×5',
    '27 tướng',
    '27-hero',
  ];

  for (const [docName, content] of activeDocs) {
    for (const term of forbiddenActiveTerms) {
      check(
        `no-stale-term:${docName}:${term}`,
        !content.includes(term),
        `Active doc ${docName} contains stale reference "${term}".`,
      );
    }
  }

  // 5. Studio skills directory ↔ SKILL.md index integrity
  const skillsDir = path.join(rootDir, '.agents', 'skills');
  const skillFolders = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  check(
    'studio-skills-non-empty',
    skillFolders.length >= 14,
    `Expected at least 14 studio skills in .agents/skills/, found ${skillFolders.length}.`,
  );

  for (const folder of skillFolders) {
    const skillFile = path.join(skillsDir, folder, 'SKILL.md');
    const exists = fs.existsSync(skillFile);
    const content = exists ? fs.readFileSync(skillFile, 'utf8') : '';
    const hasFrontmatter =
      content.startsWith('---') &&
      /^name:\s*\S+/m.test(content) &&
      /^description:\s*\S+/m.test(content);

    check(
      `skill-file-valid:${folder}`,
      exists && hasFrontmatter,
      `Skill .agents/skills/${folder}/SKILL.md is missing or lacks valid YAML frontmatter (name/description).`,
    );

    check(
      `skill-indexed:${folder}`,
      skillIndex.includes(`.agents/skills/${folder}/SKILL.md`),
      `Skill "${folder}" exists in .agents/skills/ but is not indexed in root SKILL.md.`,
    );
  }

  const routes = {
    'visual-art': ['ART_DIRECTION', 'PREMIUM_GRAPHICS', 'COLOR_SYSTEM'],
    'advanced-vfx': ['VFX_DESIGN_SYSTEM'],
    'vfx-audio-rig': ['ANIMATION_SYSTEM'],
    'premium-ui': ['UI_DESIGN_SYSTEM'],
    'graphics-sync': ['GRAPHICS_SYNC'],
    'visual-qa': ['VISUAL_ACCEPTANCE'],
  };
  for (const [skill, names] of Object.entries(routes)) {
    const file = path.join(skillsDir, skill, 'SKILL.md');
    const guide = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    for (const name of new Set([...names, 'VISUAL_ACCEPTANCE'])) {
      const rel = `docs/${name}.md`;
      const target = path.join(rootDir, rel);
      check(`visual-route:${skill}:${name}`,
        guide.includes(rel) && fs.existsSync(target) && /^## /m.test(fs.readFileSync(target, 'utf8')),
        `Restore ${skill} → ${rel} and its sections.`);
    }
  }
  check('visual-evidence', [agents, skillIndex].every(d => d.includes('docs/VISUAL_ACCEPTANCE.md')),
    'AGENTS.md and SKILL.md must route visual changes to acceptance criteria.');

  for (const skill of ['game-director', 'add-hero', 'add-enemy-boss', 'add-feature', 'qa-tester']) {
    const rel = `.agents/skills/${skill}/SKILL.md`;
    check(`visual-handoff:${skill}`, fs.existsSync(path.join(rootDir, rel)) &&
      readDoc(rootDir, rel).includes('docs/VISUAL_ACCEPTANCE.md'), `Missing visual handoff in ${rel}.`);
  }

  return {
    ok: failures.length === 0,
    totalChecks: passed.length + failures.length,
    passedCount: passed.length,
    failures,
  };
}

// Direct CLI execution: `npm run check:docs`
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const result = runDocsSyncChecks();
  if (result.ok) {
    console.log(
      `[check:docs] PASS — ${result.passedCount}/${result.totalChecks} live runtime-vs-docs checks verified.`,
    );
    process.exit(0);
  } else {
    console.error(
      `[check:docs] FAIL — ${result.failures.length} drift issue(s) found (${result.passedCount}/${result.totalChecks} passed):`,
    );
    for (const item of result.failures) {
      console.error(`  - [${item.name}] ${item.detail}`);
    }
    process.exit(1);
  }
}
