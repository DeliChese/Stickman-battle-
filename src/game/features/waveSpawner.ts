import {
  BOSS_PALETTE,
  DUMMY_PALETTE,
  ENEMY_ASSASSIN_PALETTE,
  ENEMY_STRIKER_PALETTE,
} from '../engineTypes';
import {
  BERSERKER_ENEMY_PALETTE,
  CHRONO_WARDEN_PALETTE,
  CRYOMANCER_ENEMY_PALETTE,
  NECRO_SUMMONER_PALETTE,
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
}

function spawnEscalatedEnemy(
  spawnEnemy: SpawnEnemyFn,
  archetype: EnemyArchetype,
  x: number,
  waveNum: number
): void {
  switch (archetype) {
    case 'assassin':
      spawnEnemy('ABYSS ASSASSIN', x, ENEMY_ASSASSIN_PALETTE, 120 + waveNum * 22, 1.0, false, 0.46, 0.18, 70, false, 'assassin');
      break;
    case 'shield':
      spawnEnemy('IRON SHIELDBEARER', x, SHIELD_ENEMY_PALETTE, 155 + waveNum * 28, 1.1, false, 0.08, 0.68, 145, false, 'shield');
      break;
    case 'ranger':
      spawnEnemy('ARCANE RANGER', x, RANGER_ENEMY_PALETTE, 110 + waveNum * 18, 0.98, false, 0.32, 0.15, 65, false, 'ranger');
      break;
    case 'berserker':
      spawnEnemy('CRIMSON BERSERKER', x, BERSERKER_ENEMY_PALETTE, 185 + waveNum * 30, 1.14, false, 0.1, 0.22, 115, false, 'berserker', 16, 8);
      break;
    case 'cryomancer':
      spawnEnemy('FROST CRYOMANCER', x, CRYOMANCER_ENEMY_PALETTE, 138 + waveNum * 22, 1.02, false, 0.26, 0.2, 85, false, 'cryomancer', 10, 26);
      break;
    case 'chrono_warden':
      spawnEnemy('GRAVITY WARDEN', x, CHRONO_WARDEN_PALETTE, 165 + waveNum * 26, 1.08, false, 0.3, 0.38, 120, false, 'chrono_warden', 18, 24);
      break;
    case 'necro_summoner':
      spawnEnemy('SOUL NECROMANCER', x, NECRO_SUMMONER_PALETTE, 145 + waveNum * 22, 1.02, false, 0.24, 0.16, 80, false, 'necro_summoner', 10, 28);
      break;
    default:
      spawnEnemy('SHADOW STRIKER', x, ENEMY_STRIKER_PALETTE, 130 + waveNum * 24, 1.06, false, 0.2, 0.42, 95, false, 'striker');
      break;
  }
}

export function spawnWaveEnemies(ctx: WaveSpawnContext): void {
  const { mode, waveNum, playerX: px, hazards, spawnEnemy, setArenaTheme, pushWaveEvent } = ctx;

  if (mode === 'training') {
    spawnEnemy('TRAINING DUMMY', px + 310, DUMMY_PALETTE, 9999, 1.06, false, 0.25, 0.55, 110, true, 'striker');
    return;
  }

  if (mode === 'boss_rush') {
    const profile = hazards.getBossProfileForWave(waveNum, waveNum - 1, true);
    const hp = Math.round((460 + waveNum * 115) * profile.hpMult);
    spawnEnemy(
      waveNum > 5 ? `${profile.name} MK.${waveNum}` : profile.name,
      px + 420,
      profile.palette ?? BOSS_PALETTE,
      hp,
      1.28,
      true,
      profile.dodgeChance,
      profile.blockChance,
      185,
      false,
      profile.archetype,
      profile.armor,
      profile.magicArmor
    );
    if (waveNum >= 2) {
      const addPool: EnemyArchetype[] =
        waveNum >= 5
          ? ['necro_summoner', 'chrono_warden']
          : waveNum >= 4
          ? ['cryomancer', 'berserker']
          : ['ranger', 'assassin'];
      const chosen = addPool[waveNum % addPool.length];
      spawnEscalatedEnemy(spawnEnemy, chosen, px - 360, waveNum);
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
    const hp = Math.round((370 + waveNum * 58) * profile.hpMult);
    spawnEnemy(
      profile.name,
      px + 440,
      profile.palette ?? BOSS_PALETTE,
      hp,
      1.26,
      true,
      profile.dodgeChance,
      profile.blockChance,
      170,
      false,
      profile.archetype,
      profile.armor,
      profile.magicArmor
    );
    const escort: EnemyArchetype =
      waveNum >= 12 ? 'necro_summoner' : waveNum >= 9 ? 'chrono_warden' : waveNum >= 6 ? 'cryomancer' : 'ranger';
    spawnEscalatedEnemy(spawnEnemy, escort, px - 380, waveNum);
    pushWaveEvent(`BOSS WAVE ${waveNum}: ${profile.name}`);
    return;
  }

  // Escalating pool: unlock new specialist enemies as waves climb!
  const pool: EnemyArchetype[] = ['striker', 'assassin', 'shield', 'ranger'];
  if (waveNum >= 4) pool.push('berserker');
  if (waveNum >= 5) pool.push('cryomancer');
  if (waveNum >= 7) pool.push('chrono_warden');
  if (waveNum >= 8) pool.push('necro_summoner');

  const count = Math.min(5, 1 + Math.floor(waveNum * 0.85));
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const offset = (340 + i * 125) * side;
    // Bias slightly toward newly unlocked late-stage enemies on higher waves!
    const idx = waveNum >= 4 && i === 0 ? pool.length - 1 : (waveNum + i) % pool.length;
    spawnEscalatedEnemy(spawnEnemy, pool[idx], px + offset, waveNum);
  }
  if (waveNum > 1) pushWaveEvent(`WAVE ${waveNum}`);
}
