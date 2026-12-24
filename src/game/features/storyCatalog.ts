import type { ArenaThemeId, CharacterId, EnemyArchetype } from '../types';
import type { ExpansionMapId } from '../../types/mapExpansion';
import type { Locale } from '../../i18n/types';
import { t } from '../../i18n/i18n';
import { CHARACTER_DEFINITIONS } from '../classes';
import { ELITE_CONTRACTS, type EliteContractId } from './eliteBattle';

export type HeroFactionId =
  | 'sword_order'
  | 'shadow_syndicate'
  | 'arcane_spire'
  | 'vanguard_mech'
  | 'son_lam';

export const HERO_FACTION_BY_ID: Record<CharacterId, HeroFactionId> = {
  // Kiếm Đạo & Lãng Khách Cổ Đại
  ronin: 'sword_order',
  kensei: 'sword_order',
  kazetsu: 'sword_order',
  mujinkafu: 'sword_order',
  zhiming: 'sword_order',
  boeshoko: 'sword_order',
  // Hội Bóng Đêm & Đô Thị Ngầm
  alkone: 'shadow_syndicate',
  chind: 'shadow_syndicate',
  nagozae: 'shadow_syndicate',
  kohano: 'shadow_syndicate',
  enader: 'shadow_syndicate',
  // Tháp Pháp Thuật, Thời Không & Trọng Lực
  aether: 'arcane_spire',
  chronos: 'arcane_spire',
  gnyx: 'arcane_spire',
  oceanor: 'arcane_spire',
  takiiro: 'arcane_spire',
  // Biệt Đội Hỏa Lực & Cơ Giáp
  denrai: 'vanguard_mech',
  huyiyang: 'vanguard_mech',
  juraen: 'vanguard_mech',
  takayo: 'vanguard_mech',
  tfuneon: 'vanguard_mech',
  veldris: 'vanguard_mech',
  centone: 'vanguard_mech',
  mscapetank: 'vanguard_mech',
  // Sơn Lâm
  futugo: 'son_lam',
  aodawa: 'son_lam',
  moutte: 'son_lam',
  achiko: 'son_lam',
  // Trợ Thủ Thánh Quang & Đèn Hồn
  pilera: 'arcane_spire',
  lortencha: 'arcane_spire',
  // Tứ Đại Huyền Thoại Giải Cứu (SSS / SSS Max)
  ruanguang: 'sword_order',
  onukatome: 'vanguard_mech',
  shurunji: 'shadow_syndicate',
  mogolle: 'arcane_spire',
};

export type StorySpeakerKind = 'hero' | 'narrator' | 'boss' | 'elite' | 'eclipse';
export type StoryDreadSfx = 'dread' | 'whisper' | 'roar';

export interface StoryLineDef {
  speaker: StorySpeakerKind;
  side: 'left' | 'right' | 'center';
  speakerNameKey?: string;
  portraitArchetype?: EnemyArchetype;
  textKey: string;
  factionTextKeys?: Partial<Record<HeroFactionId, string>>;
  mood?: 'neutral' | 'tense' | 'clash' | 'victory';
  shake?: boolean;
  sfx?: StoryDreadSfx;
}

export interface StorySceneDef {
  id: string;
  act: 'prologue' | 'act1' | 'act2' | 'elite';
  mapId?: ArenaThemeId | ExpansionMapId;
  contractId?: EliteContractId;
  trigger: 'prologue' | 'map_intro' | 'mid_miniboss' | 'pre_boss' | 'post_boss' | 'elite_pre' | 'elite_post';
  stage?: number;
  titleKey: string;
  accentHex: string;
  lines: readonly StoryLineDef[];
}

export interface ResolvedStoryLine {
  speaker: StorySpeakerKind;
  speakerName: string;
  side: 'left' | 'right' | 'center';
  portraitArchetype?: EnemyArchetype;
  text: string;
  mood: 'neutral' | 'tense' | 'clash' | 'victory';
  shake: boolean;
  sfx?: StoryDreadSfx;
}

const CLASSIC_MAP_META: ReadonlyArray<{
  id: ArenaThemeId;
  accentHex: string;
  bossNameKey: string;
  bossArchetype: EnemyArchetype;
  miniArchetype: EnemyArchetype;
  bossSpeaker: StorySpeakerKind;
}> = [
  { id: 'crimson_moon', accentHex: '#f43f5e', bossNameKey: 'story.speaker.kurogane', bossArchetype: 'boss_kurogane', miniArchetype: 'shield', bossSpeaker: 'boss' },
  { id: 'sakura_ruins', accentHex: '#e879f9', bossNameKey: 'story.speaker.vexa', bossArchetype: 'boss_vexa', miniArchetype: 'assassin', bossSpeaker: 'boss' },
  { id: 'thunder_citadel', accentHex: '#38bdf8', bossNameKey: 'story.speaker.raiden', bossArchetype: 'boss_raiden', miniArchetype: 'ranger', bossSpeaker: 'boss' },
  { id: 'obsidian_foundry', accentHex: '#fb923c', bossNameKey: 'story.speaker.ignis', bossArchetype: 'boss_ignis', miniArchetype: 'berserker', bossSpeaker: 'boss' },
  { id: 'astral_void_spire', accentHex: '#c084fc', bossNameKey: 'story.speaker.eclipse', bossArchetype: 'boss_eclipse', miniArchetype: 'chrono_warden', bossSpeaker: 'eclipse' },
];

const EXPANSION_MAP_META: ReadonlyArray<{
  id: ExpansionMapId;
  accentHex: string;
  bossArchetype: EnemyArchetype;
  miniArchetype: EnemyArchetype;
}> = [
  { id: 'map6', accentHex: '#67e8f9', bossArchetype: 'frost_hunter', miniArchetype: 'cryomancer' },
  { id: 'map7', accentHex: '#ef4444', bossArchetype: 'armor_breaker', miniArchetype: 'mutant_cocoon' },
  { id: 'map8', accentHex: '#facc15', bossArchetype: 'pressure_sniper', miniArchetype: 'necro_summoner' },
];

export const PROLOGUE_SCENE: StorySceneDef = {
  id: 'prologue_eclipse',
  act: 'prologue',
  trigger: 'prologue',
  titleKey: 'story.scene.prologue.title',
  accentHex: '#c084fc',
  lines: [
    {
      speaker: 'eclipse',
      side: 'center',
      speakerNameKey: 'story.speaker.narrator',
      textKey: 'story.scene.prologue.l1',
      mood: 'tense',
      shake: true,
      sfx: 'dread',
    },
    {
      speaker: 'eclipse',
      side: 'right',
      speakerNameKey: 'story.speaker.eclipse',
      portraitArchetype: 'boss_eclipse',
      textKey: 'story.scene.prologue.l3',
      mood: 'tense',
      sfx: 'whisper',
    },
    {
      speaker: 'hero',
      side: 'left',
      textKey: 'story.scene.prologue.l2',
      factionTextKeys: {
        sword_order: 'story.scene.prologue.l2.sword_order',
        shadow_syndicate: 'story.scene.prologue.l2.shadow_syndicate',
        arcane_spire: 'story.scene.prologue.l2.arcane_spire',
        vanguard_mech: 'story.scene.prologue.l2.vanguard_mech',
        son_lam: 'story.scene.prologue.l2.son_lam',
      },
      mood: 'clash',
    },
  ],
};

function buildClassicScenes(): StorySceneDef[] {
  const scenes: StorySceneDef[] = [];
  for (const m of CLASSIC_MAP_META) {
    scenes.push(
      {
        id: `${m.id}_intro`,
        act: 'act1',
        mapId: m.id,
        trigger: 'map_intro',
        stage: 1,
        titleKey: `story.scene.${m.id}.intro.title`,
        accentHex: m.accentHex,
        lines: [
          { speaker: 'narrator', side: 'center', speakerNameKey: 'story.speaker.narrator', textKey: `story.scene.${m.id}.intro.l1`, mood: 'tense' },
          { speaker: 'elite', side: 'right', speakerNameKey: 'story.speaker.npcGuard', portraitArchetype: m.miniArchetype, textKey: `story.scene.${m.id}.intro.l3`, mood: 'tense', sfx: 'whisper' },
          { speaker: 'hero', side: 'left', textKey: `story.scene.${m.id}.intro.l2`, mood: 'clash' },
        ],
      },
      {
        id: `${m.id}_mid`,
        act: 'act1',
        mapId: m.id,
        trigger: 'mid_miniboss',
        stage: 5,
        titleKey: `story.scene.${m.id}.mid.title`,
        accentHex: m.accentHex,
        lines: [
          { speaker: 'elite', side: 'right', speakerNameKey: 'story.speaker.guard', portraitArchetype: m.miniArchetype, textKey: `story.scene.${m.id}.mid.l1`, mood: 'tense', shake: true, sfx: 'dread' },
          { speaker: 'hero', side: 'left', textKey: `story.scene.${m.id}.mid.l2`, mood: 'clash' },
          { speaker: 'elite', side: 'right', speakerNameKey: 'story.speaker.guard', portraitArchetype: m.miniArchetype, textKey: `story.scene.${m.id}.mid.l3`, mood: 'tense', sfx: 'whisper' },
        ],
      },
      {
        id: `${m.id}_preboss`,
        act: 'act1',
        mapId: m.id,
        trigger: 'pre_boss',
        stage: 15,
        titleKey: `story.scene.${m.id}.preboss.title`,
        accentHex: m.accentHex,
        lines: [
          { speaker: 'narrator', side: 'center', speakerNameKey: 'story.speaker.narrator', textKey: `story.scene.${m.id}.preboss.l0`, mood: 'tense', sfx: 'dread' },
          { speaker: m.bossSpeaker, side: 'right', speakerNameKey: m.bossNameKey, portraitArchetype: m.bossArchetype, textKey: `story.scene.${m.id}.preboss.l1`, mood: 'tense', shake: true, sfx: 'roar' },
          { speaker: 'hero', side: 'left', textKey: `story.scene.${m.id}.preboss.l2`, mood: 'clash' },
        ],
      },
      {
        id: `${m.id}_postboss`,
        act: 'act1',
        mapId: m.id,
        trigger: 'post_boss',
        stage: 15,
        titleKey: `story.scene.${m.id}.postboss.title`,
        accentHex: m.accentHex,
        lines: [
          { speaker: 'narrator', side: 'center', speakerNameKey: 'story.speaker.narrator', textKey: `story.scene.${m.id}.postboss.l1`, mood: 'victory' },
          { speaker: m.id === 'crimson_moon' ? 'boss' : 'hero', side: m.id === 'crimson_moon' ? 'right' : 'left', speakerNameKey: m.id === 'crimson_moon' ? m.bossNameKey : undefined, portraitArchetype: m.id === 'crimson_moon' ? m.bossArchetype : undefined, textKey: `story.scene.${m.id}.postboss.l2`, mood: 'victory' },
          { speaker: 'eclipse', side: 'right', speakerNameKey: 'story.speaker.eclipse', portraitArchetype: 'boss_eclipse', textKey: `story.scene.${m.id}.postboss.l3`, mood: 'tense', sfx: 'whisper' },
        ],
      }
    );
  }
  return scenes;
}

function buildExpansionScenes(): StorySceneDef[] {
  const scenes: StorySceneDef[] = [];
  for (const m of EXPANSION_MAP_META) {
    scenes.push(
      {
        id: `${m.id}_intro`,
        act: 'act2',
        mapId: m.id,
        trigger: 'map_intro',
        stage: 1,
        titleKey: `story.scene.${m.id}.intro.title`,
        accentHex: m.accentHex,
        lines: [
          { speaker: 'narrator', side: 'center', speakerNameKey: 'story.speaker.narrator', textKey: `story.scene.${m.id}.intro.l1`, mood: 'tense' },
          { speaker: 'elite', side: 'right', speakerNameKey: 'story.speaker.npcGuard', portraitArchetype: m.miniArchetype, textKey: `story.scene.${m.id}.intro.l3`, mood: 'tense', sfx: 'whisper' },
          { speaker: 'hero', side: 'left', textKey: `story.scene.${m.id}.intro.l2`, mood: 'clash' },
        ],
      },
      {
        id: `${m.id}_mid`,
        act: 'act2',
        mapId: m.id,
        trigger: 'mid_miniboss',
        stage: 10,
        titleKey: `story.scene.${m.id}.mid.title`,
        accentHex: m.accentHex,
        lines: [
          { speaker: 'narrator', side: 'center', speakerNameKey: 'story.speaker.narrator', textKey: `story.scene.${m.id}.mid.l1`, mood: 'tense', sfx: 'dread' },
          { speaker: 'elite', side: 'right', speakerNameKey: 'story.speaker.npcGuard', portraitArchetype: m.miniArchetype, textKey: `story.scene.${m.id}.mid.l3`, mood: 'tense', sfx: 'whisper' },
          { speaker: 'hero', side: 'left', textKey: `story.scene.${m.id}.mid.l2`, mood: 'clash' },
        ],
      },
      {
        id: `${m.id}_preboss`,
        act: 'act2',
        mapId: m.id,
        trigger: 'pre_boss',
        stage: 20,
        titleKey: `story.scene.${m.id}.preboss.title`,
        accentHex: m.accentHex,
        lines: [
          { speaker: 'boss', side: 'right', speakerNameKey: 'story.speaker.guard', portraitArchetype: m.bossArchetype, textKey: `story.scene.${m.id}.preboss.l1`, mood: 'tense', shake: true, sfx: 'roar' },
          { speaker: 'hero', side: 'left', textKey: `story.scene.${m.id}.preboss.l2`, mood: 'clash' },
          { speaker: 'boss', side: 'right', speakerNameKey: 'story.speaker.guard', portraitArchetype: m.bossArchetype, textKey: `story.scene.${m.id}.preboss.l3`, mood: 'tense', sfx: 'dread' },
        ],
      },
      {
        id: `${m.id}_postboss`,
        act: 'act2',
        mapId: m.id,
        trigger: 'post_boss',
        stage: 20,
        titleKey: `story.scene.${m.id}.postboss.title`,
        accentHex: m.accentHex,
        lines: [
          { speaker: 'narrator', side: 'center', speakerNameKey: 'story.speaker.narrator', textKey: `story.scene.${m.id}.postboss.l1`, mood: 'victory' },
          { speaker: 'hero', side: 'left', textKey: `story.scene.${m.id}.postboss.l2`, mood: 'victory' },
          { speaker: 'narrator', side: 'center', speakerNameKey: 'story.speaker.narrator', textKey: `story.scene.${m.id}.postboss.l3`, mood: 'victory' },
        ],
      }
    );
  }
  return scenes;
}

function buildEliteScenes(): StorySceneDef[] {
  const scenes: StorySceneDef[] = [];
  for (const c of ELITE_CONTRACTS) {
    scenes.push(
      {
        id: `elite_${c.id}_pre`,
        act: 'elite',
        contractId: c.id,
        trigger: 'elite_pre',
        titleKey: `story.scene.elite.${c.id}.pre.title`,
        accentHex: c.accentHex,
        lines: [
          {
            speaker: 'elite',
            side: 'right',
            speakerNameKey: `elite.contract.${c.id}.name`,
            portraitArchetype: c.commanderArchetype,
            textKey: `story.scene.elite.${c.id}.pre.l1`,
            mood: 'tense',
            shake: true,
            sfx: 'dread',
          },
          {
            speaker: 'hero',
            side: 'left',
            textKey: `story.scene.elite.${c.id}.pre.l2`,
            mood: 'clash',
          },
          {
            speaker: 'elite',
            side: 'right',
            speakerNameKey: `elite.contract.${c.id}.name`,
            portraitArchetype: c.commanderArchetype,
            textKey: `story.scene.elite.${c.id}.pre.l3`,
            mood: 'tense',
            sfx: 'whisper',
          },
        ],
      },
      {
        id: `elite_${c.id}_post`,
        act: 'elite',
        contractId: c.id,
        trigger: 'elite_post',
        titleKey: `story.scene.elite.${c.id}.post.title`,
        accentHex: c.accentHex,
        lines: [
          {
            speaker: 'narrator',
            side: 'center',
            speakerNameKey: 'story.speaker.narrator',
            textKey: `story.scene.elite.${c.id}.post.l1`,
            mood: 'victory',
          },
          {
            speaker: 'hero',
            side: 'left',
            textKey: `story.scene.elite.${c.id}.post.l2`,
            mood: 'victory',
          },
        ],
      }
    );
  }
  return scenes;
}

export const ALL_STORY_SCENES: readonly StorySceneDef[] = Object.freeze([
  PROLOGUE_SCENE,
  ...buildClassicScenes(),
  ...buildExpansionScenes(),
  ...buildEliteScenes(),
]);

export const STORY_SCENE_BY_ID: Record<string, StorySceneDef> = Object.fromEntries(
  ALL_STORY_SCENES.map((s) => [s.id, s])
);

export const BOSS_PHASE_CALLOUT_KEYS: Record<string, string> = Object.freeze({
  boss_kurogane: 'story.callout.boss_kurogane',
  boss_vexa: 'story.callout.boss_vexa',
  boss_raiden: 'story.callout.boss_raiden',
  boss_ignis: 'story.callout.boss_ignis',
  boss_eclipse: 'story.callout.boss_eclipse',
  boss_daritod: 'story.callout.boss_daritod',
  crimson_vanguard: 'story.callout.crimson_vanguard',
  sakura_phantom: 'story.callout.sakura_phantom',
  storm_arbiter: 'story.callout.storm_arbiter',
  foundry_juggernaut: 'story.callout.foundry_juggernaut',
  void_archon: 'story.callout.void_archon',
  frost_executioner: 'story.callout.frost_executioner',
  ash_breaker: 'story.callout.ash_breaker',
  sanctum_inquisitor: 'story.callout.sanctum_inquisitor',
});

/** Eerie in-combat whispers/taunts randomly emitted by living enemy NPCs & Bosses. */
export const ENEMY_DREAD_CALLOUT_KEYS: readonly string[] = Object.freeze([
  'story.dread.c1',
  'story.dread.c2',
  'story.dread.c3',
  'story.dread.c4',
  'story.dread.c5',
  'story.dread.c6',
  'story.dread.c7',
]);

/** Randomized eerie pre-boss / elite encounter lines appended or replayed on Boss stages. */
export const BOSS_RANDOM_ENCOUNTER_POOLS: readonly StoryLineDef[] = Object.freeze([
  {
    speaker: 'eclipse',
    side: 'right',
    speakerNameKey: 'story.speaker.npcGuard',
    textKey: 'story.randomBoss.r1',
    mood: 'tense',
    shake: true,
    sfx: 'whisper',
  },
  {
    speaker: 'boss',
    side: 'right',
    speakerNameKey: 'story.speaker.eclipse',
    textKey: 'story.randomBoss.r2',
    mood: 'tense',
    shake: true,
    sfx: 'dread',
  },
  {
    speaker: 'elite',
    side: 'right',
    speakerNameKey: 'story.speaker.guard',
    textKey: 'story.randomBoss.r3',
    mood: 'tense',
    shake: true,
    sfx: 'roar',
  },
  {
    speaker: 'eclipse',
    side: 'right',
    speakerNameKey: 'story.speaker.npcGuard',
    textKey: 'story.randomBoss.r4',
    mood: 'tense',
    shake: true,
    sfx: 'whisper',
  },
  {
    speaker: 'boss',
    side: 'right',
    speakerNameKey: 'story.speaker.eclipse',
    textKey: 'story.randomBoss.r5',
    mood: 'tense',
    shake: true,
    sfx: 'dread',
  },
]);

export function composeBossLaunchScene(
  baseScene: StorySceneDef | null,
  alreadySeenBase: boolean,
  regionOrContractId: string,
  rng: () => number = Math.random
): StorySceneDef | null {
  const pool = BOSS_RANDOM_ENCOUNTER_POOLS;
  const pickIdx = Math.floor(Math.min(0.999999, Math.max(0, rng())) * pool.length);
  const dreadLine = pool[pickIdx];

  if (!alreadySeenBase && baseScene) {
    return {
      ...baseScene,
      lines: [...baseScene.lines, dreadLine],
    };
  }

  // On repeat Boss / Elite runs, 65% chance of a chilling 2-line surprise encounter
  if (rng() < 0.65) {
    return {
      id: `random_dread_${regionOrContractId}_${pickIdx}`,
      act: baseScene?.act ?? 'act1',
      trigger: baseScene?.trigger ?? 'pre_boss',
      titleKey: baseScene?.titleKey ?? 'story.randomBoss.title',
      accentHex: baseScene?.accentHex ?? '#f43f5e',
      lines: [
        dreadLine,
        {
          speaker: 'hero',
          side: 'left',
          textKey: 'story.randomBoss.heroReply',
          mood: 'clash',
        },
      ],
    };
  }

  return null;
}

export function getCampaignPreScene(mapId: ArenaThemeId | ExpansionMapId, stage: number): StorySceneDef | null {
  return (
    ALL_STORY_SCENES.find(
      (s) =>
        s.mapId === mapId &&
        s.stage === stage &&
        (s.trigger === 'map_intro' || s.trigger === 'mid_miniboss' || s.trigger === 'pre_boss')
    ) ?? null
  );
}

export function getCampaignPostScene(mapId: ArenaThemeId | ExpansionMapId, stage: number): StorySceneDef | null {
  return ALL_STORY_SCENES.find((s) => s.mapId === mapId && s.stage === stage && s.trigger === 'post_boss') ?? null;
}

export function getElitePreScene(contractId: EliteContractId): StorySceneDef | null {
  return STORY_SCENE_BY_ID[`elite_${contractId}_pre`] ?? null;
}

export function getElitePostScene(contractId: EliteContractId): StorySceneDef | null {
  return STORY_SCENE_BY_ID[`elite_${contractId}_post`] ?? null;
}

export function resolveStorySceneLines(
  scene: StorySceneDef,
  heroId: CharacterId,
  locale?: Locale
): ResolvedStoryLine[] {
  const heroDef = CHARACTER_DEFINITIONS[heroId];
  const faction = HERO_FACTION_BY_ID[heroId];
  return scene.lines.map((line) => {
    const key =
      (line.speaker === 'hero' && line.factionTextKeys?.[faction]) || line.textKey;
    const speakerName =
      line.speaker === 'hero'
        ? heroDef?.name ?? heroId.toUpperCase()
        : t(line.speakerNameKey ?? 'story.speaker.narrator', undefined, locale);
    return {
      speaker: line.speaker,
      speakerName,
      side: line.side,
      portraitArchetype: line.portraitArchetype,
      text: t(key, undefined, locale),
      mood: line.mood ?? 'neutral',
      shake: Boolean(line.shake),
      sfx: line.sfx,
    };
  });
}
