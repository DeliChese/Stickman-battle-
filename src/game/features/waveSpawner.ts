import {
  BOSS_PALETTE,
  DUMMY_PALETTE,
  ENEMY_ASSASSIN_PALETTE,
  ENEMY_STRIKER_PALETTE,
} from '../engineTypes';
import {
  BERSERKER_ENEMY_PALETTE,
  BESTIARY_CATALOG,
  CHRONO_WARDEN_PALETTE,
  CRYOMANCER_ENEMY_PALETTE,
  NECRO_SUMMONER_PALETTE,
  SKY_STALKER_PALETTE,
} from './bestiaryCatalog';
import {
  EnemyHazardsManager,
  RANGER_ENEMY_PALETTE,
  SHIELD_ENEMY_PALETTE,
} from './enemiesAndBosses';
import { ArenaThemeId, EnemyArchetype, FighterPalette, GameMode } from '../types';

export interface SpawnEnemyFn {
  (
    name: string,
    x: number,
    palette: FighterPalette,
    maxHp: number,
    scale: number,
    isBoss: boolean,
    dodgeChance: number,
    blockChance: number,
    maxGuardHp: number,
    isDummy?: boolean,
    archetype?: EnemyArchetype,
    armorOverride?: number,
    magicArmorOverride?: number
  ): void;
}

export interface WaveSpawnContext {
  mode: GameMode;
  waveNum: number;
  playerX: number;
  hazards: EnemyHazardsManager;
  spawnEnemy: SpawnEnemyFn;
  setArenaTheme: (theme: ArenaThemeId) => void;
  pushWaveEvent: (label: string) => void;
  onEnemySpawned?: (archetype: EnemyArchetype, isBoss: boolean) => void;
}

function spawnEscalatedEnemy(
  spawnEnemy: SpawnEnemyFn,
  archetype: EnemyArchetype,
  x: number,
  waveNum: number
): void {
  switch (archetype) {
    case 'assassin':
      spawnEnemy('ABYSS ASSASSIN', x, ENEMY_ASSASSIN_PALETTE, 155 + waveNum * 28, 1.02, false, 0.42, 0.24, 95, false, 'assassin');
      break;
    case 'shield':
      spawnEnemy('IRON SHIELDBEARER', x, SHIELD_ENEMY_PALETTE, 210 + waveNum * 34, 1.12, false, 0.08, 0.62, 180, false, 'shield');
      break;
    case 'ranger':
      spawnEnemy('ARCANE RANGER', x, RANGER_ENEMY_PALETTE, 145 + waveNum * 22, 1.0, false, 0.3, 0.18, 85, false, 'ranger');
      break;
    case 'berserker':
      spawnEnemy('CRIMSON BERSERKER', x, BERSERKER_ENEMY_PALETTE, 240 + waveNum * 36, 1.16, false, 0.12, 0.24, 155, false, 'berserker', 18, 10);
      break;
    case 'cryomancer':
      spawnEnemy('FROST CRYOMANCER', x, CRYOMANCER_ENEMY_PALETTE, 175 + waveNum * 26, 1.04, false, 0.24, 0.22, 110, false, 'cryomancer', 12, 26);
      break;
    case 'chrono_warden':
      spawnEnemy('GRAVITY WARDEN', x, CHRONO_WARDEN_PALETTE, 215 + waveNum * 32, 1.1, false, 0.28, 0.36, 150, false, 'chrono_warden', 20, 24);
      break;
    case 'necro_summoner':
      spawnEnemy('SOUL NECROMANCER', x, NECRO_SUMMONER_PALETTE, 185 + waveNum * 26, 1.04, false, 0.22, 0.18, 105, false, 'necro_summoner', 12, 28);
      break;
    case 'sky_stalker':
      spawnEnemy('VOID NIGHTWING', x, SKY_STALKER_PALETTE, 150 + waveNum * 24, 1.02, false, 0.22, 0.1, 80, false, 'sky_stalker', 9, 18);
      break;
    case 'armor_breaker': {
      const e = BESTIARY_CATALOG.armor_breaker;
      spawnEnemy('ĐAO PHỦ PHÁ GIÁP', x, e.palette, e.baseStats.hp + waveNum * 28, 1.12, false, e.baseStats.dodgePct / 100, e.baseStats.blockPct / 100, e.baseStats.guardHp, false, 'armor_breaker', e.baseStats.armor, e.baseStats.magicArmor);
      break;
    }
    case 'pressure_sniper': {
      const e = BESTIARY_CATALOG.pressure_sniper;
      spawnEnemy('XẠ THỦ ĐIỂM HUYỆT', x, e.palette, e.baseStats.hp + waveNum * 20, 1.02, false, e.baseStats.dodgePct / 100, e.baseStats.blockPct / 100, e.baseStats.guardHp, false, 'pressure_sniper', e.baseStats.armor, e.baseStats.magicArmor);
      break;
    }
    case 'frost_hunter': {
      const e = BESTIARY_CATALOG.frost_hunter;
      spawnEnemy('THỢ SĂN BĂNG', x, e.palette, e.baseStats.hp + waveNum * 24, 1.04, false, e.baseStats.dodgePct / 100, e.baseStats.blockPct / 100, e.baseStats.guardHp, false, 'frost_hunter', e.baseStats.armor, e.baseStats.magicArmor);
      break;
    }
    case 'trap_setter': {
      const e = BESTIARY_CATALOG.trap_setter;
      spawnEnemy('KẺ GÀI BẪY', x, e.palette, e.baseStats.hp + waveNum * 22, 1.03, false, e.baseStats.dodgePct / 100, e.baseStats.blockPct / 100, e.baseStats.guardHp, false, 'trap_setter', e.baseStats.armor, e.baseStats.magicArmor);
      break;
    }
    case 'mutant_cocoon': {
      const e = BESTIARY_CATALOG.mutant_cocoon;
      spawnEnemy('KÉN DỊ THỂ', x, e.palette, e.baseStats.hp + waveNum * 30, 1.12, false, e.baseStats.dodgePct / 100, e.baseStats.blockPct / 100, e.baseStats.guardHp, false, 'mutant_cocoon', e.baseStats.armor, e.baseStats.magicArmor);
      break;
    }
    default:
      spawnEnemy('SHADOW DUELIST', x, ENEMY_STRIKER_PALETTE, 175 + waveNum * 30, 1.08, false, 0.24, 0.44, 130, false, 'striker');
      break;
  }
}

export function spawnWaveEnemies(ctx: WaveSpawnContext): void {
  const { mode, waveNum, playerX: px, hazards, setArenaTheme, pushWaveEvent, onEnemySpawned } = ctx;
  const spawnEnemy: SpawnEnemyFn = onEnemySpawned
    ? (name, x, palette, maxHp, scale, isBoss, dodgeChance, blockChance, maxGuardHp, isDummy, archetype, armorOverride, magicArmorOverride) => {
        ctx.spawnEnemy(name, x, palette, maxHp, scale, isBoss, dodgeChance, blockChance, maxGuardHp, isDummy, archetype, armorOverride, magicArmorOverride);
        if (!isDummy && (mode === 'survival' || mode === 'boss_rush')) {
          onEnemySpawned(archetype ?? 'striker', isBoss);
        }
      }
    : ctx.spawnEnemy;

  if (mode === 'training') {
    spawnEnemy('TRAINING DUMMY', px + 310, DUMMY_PALETTE, 9999, 1.06, false, 0.25, 0.55, 135, true, 'striker');
    return;
  }

  if (mode === 'boss_rush') {
    const profile = hazards.getBossProfileForWave(waveNum, waveNum - 1, true);
    const hp = Math.round((540 + waveNum * 130) * profile.hpMult);
    spawnEnemy(
      waveNum > 5 ? `${profile.name} MK.${waveNum}` : profile.name,
      px + 420,
      profile.palette ?? BOSS_PALETTE,
      hp,
      1.28,
      true,
      profile.dodgeChance,
      profile.blockChance,
      240,
      false,
      profile.archetype,
      profile.armor,
      profile.magicArmor
    );
    // Pure Boss Duel for Waves 1-3; add 1 tactical flanker only on late Boss Rush waves
    if (waveNum >= 4) {
      const addPool: EnemyArchetype[] =
        waveNum >= 6 ? ['chrono_warden', 'necro_summoner'] : ['assassin', 'cryomancer'];
      const chosen = addPool[waveNum % addPool.length];
      spawnEscalatedEnemy(spawnEnemy, chosen, px - 380, waveNum);
    }
    pushWaveEvent(`BOSS RUSH ${waveNum}: ${profile.name}`);
    return;
  }

  // Standard Survival Waves — rotates Arena Theme on boss milestones!
  if (waveNum === 4) setArenaTheme('sakura_ruins');
  else if (waveNum === 7) setArenaTheme('thunder_citadel');
  else if (waveNum === 10) setArenaTheme('obsidian_foundry');
  else if (waveNum === 13) setArenaTheme('astral_void_spire');

  if (waveNum % 3 === 0) {
    const profile = hazards.getBossProfileForWave(waveNum, 0, false);
    const hp = Math.round((460 + waveNum * 68) * profile.hpMult);
    spawnEnemy(
      profile.name,
      px + 440,
      profile.palette ?? BOSS_PALETTE,
      hp,
      1.26,
      true,
      profile.dodgeChance,
      profile.blockChance,
      220,
      false,
      profile.archetype,
      profile.armor,
      profile.magicArmor
    );
    if (waveNum >= 6) {
      const escort: EnemyArchetype =
        waveNum >= 12 ? 'necro_summoner' : waveNum >= 9 ? 'chrono_warden' : 'cryomancer';
      spawnEscalatedEnemy(spawnEnemy, escort, px - 400, waveNum);
    }
    pushWaveEvent(`BOSS WAVE ${waveNum}: ${profile.name}`);
    return;
  }

  // Fewer, deadlier elites (1 -> 2 -> max 3) so every strike & telegraph stays readable!
  const pool: EnemyArchetype[] = ['striker', 'assassin', 'shield', 'ranger'];
  if (waveNum >= 2) pool.push('berserker');
  if (waveNum >= 3) pool.push('sky_stalker');
  if (waveNum >= 4) pool.push('cryomancer', 'frost_hunter', 'trap_setter');
  if (waveNum >= 5) pool.push('chrono_warden', 'armor_breaker', 'pressure_sniper');
  if (waveNum >= 7) pool.push('necro_summoner', 'mutant_cocoon');

  const count = waveNum === 1 ? 1 : waveNum <= 4 ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const offset = (320 + i * 140) * side;
    const idx = waveNum >= 2 && i === 0 ? pool.length - 1 : (waveNum + i) % pool.length;
    spawnEscalatedEnemy(spawnEnemy, pool[idx], px + offset, waveNum);
  }
  if (waveNum > 1) pushWaveEvent(`WAVE ${waveNum}`);
}
