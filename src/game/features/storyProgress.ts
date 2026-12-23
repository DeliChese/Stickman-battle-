import type { CampaignProgressData } from '../types';
import type { ExpansionProgressState } from '../../types/mapExpansion';
import { getExpansionClearedStage, isExpansionMapId, isExpansionMapUnlocked } from '../../config/balanceRules';
import type { EliteProgressData } from './eliteBattle';
import { ALL_STORY_SCENES, STORY_SCENE_BY_ID } from './storyCatalog';

export interface StoryProgressData {
  prologueSeen: boolean;
  seenSceneIds: string[];
}

export function createDefaultStoryProgress(): StoryProgressData {
  return {
    prologueSeen: false,
    seenSceneIds: [],
  };
}

export function sanitizeStoryProgress(raw?: Partial<StoryProgressData> | null): StoryProgressData {
  if (!raw || typeof raw !== 'object') return createDefaultStoryProgress();
  const seenSet = new Set<string>();
  if (Array.isArray(raw.seenSceneIds)) {
    for (const id of raw.seenSceneIds) {
      if (typeof id === 'string' && id in STORY_SCENE_BY_ID) {
        seenSet.add(id);
      }
    }
  }
  const prologueSeen = Boolean(raw.prologueSeen) || seenSet.has('prologue_eclipse');
  if (prologueSeen) seenSet.add('prologue_eclipse');
  return {
    prologueSeen,
    seenSceneIds: [...seenSet],
  };
}

export function markStorySceneSeen(progress: StoryProgressData, sceneId: string): StoryProgressData {
  if (!(sceneId in STORY_SCENE_BY_ID)) return progress;
  const isPrologue = sceneId === 'prologue_eclipse';
  if (progress.seenSceneIds.includes(sceneId) && (!isPrologue || progress.prologueSeen)) {
    return progress;
  }
  return {
    prologueSeen: progress.prologueSeen || isPrologue,
    seenSceneIds: progress.seenSceneIds.includes(sceneId)
      ? progress.seenSceneIds
      : [...progress.seenSceneIds, sceneId],
  };
}

export function hasSeenStoryScene(progress: StoryProgressData, sceneId: string): boolean {
  if (sceneId === 'prologue_eclipse') return progress.prologueSeen || progress.seenSceneIds.includes(sceneId);
  return progress.seenSceneIds.includes(sceneId);
}

/**
 * Legacy-safe Chronicle unlocking: players who already cleared Campaign stages
 * or Elite Contracts automatically get the corresponding scenes unlocked to replay.
 */
export function deriveUnlockedStorySceneIds(
  storyProgress: StoryProgressData,
  campaignProgress: CampaignProgressData,
  expansionProgress: ExpansionProgressState,
  eliteProgress: EliteProgressData
): Set<string> {
  const unlocked = new Set<string>(storyProgress.seenSceneIds);
  if (storyProgress.prologueSeen) unlocked.add('prologue_eclipse');

  const anyCampaignClear =
    Object.values(campaignProgress.clearedStages).some((n) => n > 0) ||
    expansionProgress.map6_normal_stage > 0 ||
    expansionProgress.map7_normal_stage > 0 ||
    expansionProgress.map8_normal_stage > 0;
  if (anyCampaignClear) unlocked.add('prologue_eclipse');

  for (const scene of ALL_STORY_SCENES) {
    if (scene.trigger === 'prologue') continue;
    if (scene.mapId) {
      if (isExpansionMapId(scene.mapId)) {
        const cleared = getExpansionClearedStage(expansionProgress, scene.mapId, 'NORMAL');
        const mapOpen = isExpansionMapUnlocked(campaignProgress, expansionProgress, scene.mapId);
        if (scene.trigger === 'map_intro' && (mapOpen && cleared > 0)) unlocked.add(scene.id);
        else if (scene.trigger === 'mid_miniboss' && cleared >= (scene.stage ?? 10)) unlocked.add(scene.id);
        else if ((scene.trigger === 'pre_boss' || scene.trigger === 'post_boss') && cleared >= 20) unlocked.add(scene.id);
      } else {
        const cleared = campaignProgress.clearedStages[scene.mapId] ?? 0;
        if (scene.trigger === 'map_intro' && cleared >= 1) unlocked.add(scene.id);
        else if (scene.trigger === 'mid_miniboss' && cleared >= (scene.stage ?? 5)) unlocked.add(scene.id);
        else if ((scene.trigger === 'pre_boss' || scene.trigger === 'post_boss') && cleared >= 15) unlocked.add(scene.id);
      }
    } else if (scene.contractId) {
      const tiers = eliteProgress.clearedTiers[scene.contractId] ?? [];
      if (tiers.length > 0) unlocked.add(scene.id);
    }
  }

  return unlocked;
}
