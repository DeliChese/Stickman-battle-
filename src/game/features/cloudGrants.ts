import { CHARACTER_DEFINITIONS, CHARACTER_LIST } from '../classes';
import { CAMPAIGN_MAP_ORDER, STAGES_PER_MAP } from './campaignMode';
import { MAX_HERO_LEVEL } from './heroProgression';
import { isHeroOwned } from './heroTierSystem';
import { CIRCUIT_NODE_BY_ID, createEmptyHeroCircuitState, type CircuitNodeId } from './heroCircuitGrid';
import { normalizeSaveData, type PersistentSaveData } from './relicsAndSave';
import type { ArenaThemeId, CharacterId } from '../types';
import type { ExpansionMapId } from '../../types/mapExpansion';

export interface AdminGrantExtraPayload {
  gear?: Record<string, number>;
  runes?: Record<string, number>;
  circuitNodes?: Record<string, string[]>;
}

export interface RewardPackSpec {
  add_coins?: number | null;
  add_emeralds?: number | null;
  add_circuit_cores?: number | null;
  add_crimson_rubies?: number | null;
  add_circuit_line_tickets?: number | null;
  unlock_heroes?: string[] | null;
  hero_level_set?: Record<string, number> | null;
  unlock_campaign_map?: ArenaThemeId | 'all' | null;
  unlock_expansion_map?: ExpansionMapId | 'all' | null;
  unlock_circuit_tier?: boolean | null;
  extra_payload?: AdminGrantExtraPayload | null;
}

export interface AdminGrantRow extends RewardPackSpec {
  id: number;
  user_id: string;
  title?: string | null;
  message?: string | null;
  sender_name?: string | null;
  source_code?: string | null;
  note?: string | null;
  /** @deprecated Legacy alias kept only for old snapshots */
  add_souls?: number | null;
  read_at?: string | null;
  claimed_at?: string | null;
  created_at?: string | null;
}

export interface PlayerSaveSummaryColumns {
  coins: number;
  emeralds: number;
  circuit_cores: number;
  crimson_rubies: number;
  circuit_line_tickets: number;
  owned_heroes_count: number;
  best_wave: number;
}

export interface AppliedAdminGrantsResult {
  nextSave: PersistentSaveData;
  appliedGrantIds: number[];
  summaries: string[];
}

function clampNonNegInt(value: unknown): number {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n);
}

const MAP_LABELS: Record<string, string> = {
  crimson_moon: 'Đêm Trăng Đỏ (Map 1)',
  sakura_ruins: 'Rừng Anh Đào (Map 2)',
  thunder_citadel: 'Đỉnh Lôi Đài (Map 3)',
  obsidian_foundry: 'Lò Rèn Hắc Ám (Map 4)',
  astral_void_spire: 'Tháp Hư Không (Map 5)',
  map6: 'Pháo Đài Băng Giá (Map 6)',
  map7: 'Thung Lũng Tro Tàn (Map 7)',
  map8: 'Thánh Điện Hư Không (Map 8)',
  all: 'Tất cả',
};

export function summarizeGrantRewards(pack: RewardPackSpec & { add_souls?: number | null }): string[] {
  const badges: string[] = [];
  const coins = clampNonNegInt(pack.add_coins ?? pack.add_souls);
  if (coins > 0) badges.push(`+${coins.toLocaleString('vi-VN')} Xu Vàng (Coins)`);

  const emeralds = clampNonNegInt(pack.add_emeralds);
  if (emeralds > 0) badges.push(`+${emeralds.toLocaleString('vi-VN')} Ngọc Lục Bảo`);

  const cores = clampNonNegInt(pack.add_circuit_cores);
  if (cores > 0) badges.push(`+${cores} Thạch Anh Hư Không`);

  const rubies = clampNonNegInt(pack.add_crimson_rubies);
  if (rubies > 0) badges.push(`+${rubies} Hồng Ngọc`);

  const tickets = clampNonNegInt(pack.add_circuit_line_tickets);
  if (tickets > 0) badges.push(`+${tickets} Thẻ Mở Line Chuyên Môn`);

  if (Array.isArray(pack.unlock_heroes) && pack.unlock_heroes.length > 0) {
    const wantsAll = pack.unlock_heroes.some((h) => String(h).trim().toLowerCase() === 'all');
    if (wantsAll) {
      badges.push('Mở toàn bộ 27 tướng');
    } else {
      const names = pack.unlock_heroes
        .map((id) => CHARACTER_DEFINITIONS[id as CharacterId]?.name || id)
        .filter(Boolean);
      if (names.length > 0) badges.push(`Tướng: ${names.join(', ')}`);
    }
  }

  if (pack.hero_level_set && typeof pack.hero_level_set === 'object' && !Array.isArray(pack.hero_level_set)) {
    const lvs = Object.entries(pack.hero_level_set)
      .filter(([id]) => Boolean(CHARACTER_DEFINITIONS[id as CharacterId]?.playable))
      .map(([id, lv]) => `${CHARACTER_DEFINITIONS[id as CharacterId].name} Lv.${Math.min(MAX_HERO_LEVEL, Math.max(1, Math.floor(Number(lv))))}`);
    if (lvs.length > 0) badges.push(`Cấp: ${lvs.join(', ')}`);
  }

  if (pack.unlock_campaign_map) {
    badges.push(
      pack.unlock_campaign_map === 'all'
        ? 'Mở Map Chiến Dịch 1–5'
        : `Mở ${MAP_LABELS[pack.unlock_campaign_map] ?? pack.unlock_campaign_map}`
    );
  }

  if (pack.unlock_expansion_map) {
    badges.push(
      pack.unlock_expansion_map === 'all'
        ? 'Mở Map Mở Rộng 6–8'
        : `Mở ${MAP_LABELS[pack.unlock_expansion_map] ?? pack.unlock_expansion_map}`
    );
  }

  if (pack.unlock_circuit_tier) {
    badges.push('Mở khóa Bảng Chuyên Môn Hóa');
  }

  const extra = pack.extra_payload;
  if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
    if (extra.gear) {
      const c = Object.values(extra.gear).reduce((s, q) => s + clampNonNegInt(q), 0);
      if (c > 0) badges.push(`+${c} Trang bị`);
    }
    if (extra.runes) {
      const c = Object.values(extra.runes).reduce((s, q) => s + clampNonNegInt(q), 0);
      if (c > 0) badges.push(`+${c} Ngọc`);
    }
    if (extra.circuitNodes) {
      const c = Object.values(extra.circuitNodes).reduce(
        (s, list) => s + (Array.isArray(list) ? list.length : 0),
        0
      );
      if (c > 0) badges.push(`Mở ${c} nút Chuyên Môn`);
    }
  }

  return badges;
}

function unlockClassicMapsUpTo(save: PersistentSaveData, target: ArenaThemeId | 'all'): void {
  const unlocked = new Set<ArenaThemeId>(save.campaignProgress.unlockedMaps);
  const targetIndex =
    target === 'all' ? CAMPAIGN_MAP_ORDER.length - 1 : CAMPAIGN_MAP_ORDER.indexOf(target);
  if (targetIndex < 0) return;

  for (let i = 0; i <= targetIndex; i++) {
    const mapId = CAMPAIGN_MAP_ORDER[i];
    unlocked.add(mapId);
    if (i < targetIndex) {
      save.campaignProgress.clearedStages[mapId] = Math.max(
        save.campaignProgress.clearedStages[mapId] ?? 0,
        STAGES_PER_MAP
      );
    }
  }
  if (target === 'all') {
    save.campaignProgress.clearedStages.astral_void_spire = Math.max(
      save.campaignProgress.clearedStages.astral_void_spire ?? 0,
      STAGES_PER_MAP
    );
  }
  save.campaignProgress.unlockedMaps = CAMPAIGN_MAP_ORDER.filter((id) => unlocked.has(id));
}

function unlockExpansionMapsUpTo(save: PersistentSaveData, target: ExpansionMapId | 'all'): void {
  unlockClassicMapsUpTo(save, 'all');
  if (target === 'map7' || target === 'map8' || target === 'all') {
    save.expansionProgress.map6_normal_stage = Math.max(
      save.expansionProgress.map6_normal_stage ?? 0,
      20
    );
  }
  if (target === 'map8' || target === 'all') {
    save.expansionProgress.map7_normal_stage = Math.max(
      save.expansionProgress.map7_normal_stage ?? 0,
      20
    );
  }
}

export function extractPlayerSaveSummary(save: PersistentSaveData): PlayerSaveSummaryColumns {
  const ownedHeroesCount = CHARACTER_LIST.filter(
    (def) =>
      def.playable &&
      isHeroOwned(def.id, save.heroLevels, save.heroCopies, def.tier)
  ).length;

  return {
    coins: Math.max(0, Math.floor(save.souls ?? 0)),
    emeralds: Math.max(0, Math.floor(save.emeralds ?? 0)),
    circuit_cores: Math.max(0, Math.floor(save.circuitCores ?? 0)),
    crimson_rubies: Math.max(0, Math.floor(save.crimsonRubies ?? 0)),
    circuit_line_tickets: Math.max(0, Math.floor(save.circuitLineTickets ?? 0)),
    owned_heroes_count: Math.max(1, ownedHeroesCount),
    best_wave: Math.max(1, Math.floor(save.bestWave ?? 1)),
  };
}

export function applyAdminGrantsToSave(
  baseSave: PersistentSaveData,
  grants: readonly AdminGrantRow[]
): AppliedAdminGrantsResult {
  const nextSave = normalizeSaveData(JSON.parse(JSON.stringify(baseSave)));
  const appliedGrantIds: number[] = [];
  const summaries: string[] = [];

  for (const grant of grants) {
    if (!grant || typeof grant.id !== 'number' || grant.claimed_at) continue;
    const parts = summarizeGrantRewards(grant);

    const addCoins = clampNonNegInt(grant.add_coins ?? grant.add_souls);
    if (addCoins > 0) nextSave.souls += addCoins;

    const addEmeralds = clampNonNegInt(grant.add_emeralds);
    if (addEmeralds > 0) nextSave.emeralds += addEmeralds;

    const addCores = clampNonNegInt(grant.add_circuit_cores);
    if (addCores > 0) nextSave.circuitCores = (nextSave.circuitCores ?? 0) + addCores;

    const addRubies = clampNonNegInt(grant.add_crimson_rubies);
    if (addRubies > 0) nextSave.crimsonRubies = (nextSave.crimsonRubies ?? 0) + addRubies;

    const addTickets = clampNonNegInt(grant.add_circuit_line_tickets);
    if (addTickets > 0) nextSave.circuitLineTickets = (nextSave.circuitLineTickets ?? 0) + addTickets;

    if (Array.isArray(grant.unlock_heroes) && grant.unlock_heroes.length > 0) {
      const wantsAll = grant.unlock_heroes.some((h) => String(h).trim().toLowerCase() === 'all');
      const heroIds = wantsAll
        ? CHARACTER_LIST.filter((d) => d.playable).map((d) => d.id)
        : (grant.unlock_heroes
            .map((h) => String(h).trim() as CharacterId)
            .filter((id) => Boolean(CHARACTER_DEFINITIONS[id]?.playable)));

      for (const id of heroIds) {
        nextSave.heroLevels[id] = Math.max(1, nextSave.heroLevels[id] ?? 0);
        nextSave.heroCopies[id] = Math.max(1, nextSave.heroCopies[id] ?? 0);
      }
    }

    if (grant.hero_level_set && typeof grant.hero_level_set === 'object' && !Array.isArray(grant.hero_level_set)) {
      for (const [rawId, rawLv] of Object.entries(grant.hero_level_set)) {
        const id = rawId as CharacterId;
        if (!CHARACTER_DEFINITIONS[id]?.playable) continue;
        const lv = Math.max(1, Math.min(MAX_HERO_LEVEL, Math.floor(Number(rawLv ?? 1))));
        if (!Number.isFinite(lv)) continue;
        nextSave.heroLevels[id] = Math.max(nextSave.heroLevels[id] ?? 0, lv);
        nextSave.heroCopies[id] = Math.max(1, nextSave.heroCopies[id] ?? 0);
      }
    }

    if (grant.unlock_campaign_map) {
      unlockClassicMapsUpTo(nextSave, grant.unlock_campaign_map);
    }

    if (grant.unlock_expansion_map) {
      unlockExpansionMapsUpTo(nextSave, grant.unlock_expansion_map);
    }

    if (grant.unlock_circuit_tier) {
      unlockClassicMapsUpTo(nextSave, 'all');
    }

    const extra = grant.extra_payload;
    if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
      if (extra.gear && typeof extra.gear === 'object' && !Array.isArray(extra.gear)) {
        for (const [gearId, qtyRaw] of Object.entries(extra.gear)) {
          const qty = clampNonNegInt(qtyRaw);
          if (qty <= 0) continue;
          nextSave.inventory.gear[gearId] = (nextSave.inventory.gear[gearId] ?? 0) + qty;
        }
      }

      if (extra.runes && typeof extra.runes === 'object' && !Array.isArray(extra.runes)) {
        for (const [runeId, qtyRaw] of Object.entries(extra.runes)) {
          const qty = clampNonNegInt(qtyRaw);
          if (qty <= 0) continue;
          nextSave.inventory.runes[runeId] = (nextSave.inventory.runes[runeId] ?? 0) + qty;
        }
      }

      if (extra.circuitNodes && typeof extra.circuitNodes === 'object' && !Array.isArray(extra.circuitNodes)) {
        if (!nextSave.heroCircuits) nextSave.heroCircuits = {};
        for (const [rawHeroId, nodeList] of Object.entries(extra.circuitNodes)) {
          const heroId = rawHeroId as CharacterId;
          if (!CHARACTER_DEFINITIONS[heroId]?.playable || !Array.isArray(nodeList)) continue;
          const heroCircuit = nextSave.heroCircuits[heroId] ?? createEmptyHeroCircuitState();
          nextSave.heroCircuits[heroId] = heroCircuit;
          const ownedSet = new Set<CircuitNodeId>(heroCircuit.ownedNodes ?? []);
          const unlockedSet = new Set<CircuitNodeId>(heroCircuit.unlockedNodes ?? []);
          const activeSlot = heroCircuit.slot ?? 0;
          const activePreset = heroCircuit.presets?.[activeSlot] ?? [];
          const presetSet = new Set<CircuitNodeId>(activePreset);

          for (const rawNodeId of nodeList) {
            const nodeId = rawNodeId as CircuitNodeId;
            if (!CIRCUIT_NODE_BY_ID[nodeId]) continue;
            ownedSet.add(nodeId);
            unlockedSet.add(nodeId);
            presetSet.add(nodeId);
          }
          heroCircuit.ownedNodes = [...ownedSet];
          heroCircuit.unlockedNodes = [...unlockedSet];
          if (heroCircuit.presets) {
            heroCircuit.presets[activeSlot] = [...presetSet];
          }
        }
      }
    }

    appliedGrantIds.push(grant.id);
    const titlePrefix = (grant.title || grant.note)?.trim() ? `${(grant.title || grant.note)!.trim()}: ` : '';
    summaries.push(`${titlePrefix}${parts.length > 0 ? parts.join(' · ') : 'Quà từ Ban Điều Hành'}`);
  }

  return {
    nextSave: normalizeSaveData(nextSave),
    appliedGrantIds,
    summaries,
  };
}
