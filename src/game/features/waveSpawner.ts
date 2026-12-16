import {
  BOSS_PALETTE,
  DUMMY_PALETTE,
  ENEMY_ASSASSIN_PALETTE,
  ENEMY_STRIKER_PALETTE,
} from '../engineTypes';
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
      waveNum > 3 ? `${profile.name} MK.${waveNum}` : profile.name,
      px + 420,
      profile.palette ?? BOSS_PALETTE,
      hp,
      1.28,
      true,
      profile.dodgeChance,
      profile.blockChance,
      180,
      false,
      profile.archetype,
      profile.armor,
      profile.magicArmor
    );
    if (waveNum >= 2) {
      spawnEnemy(
        waveNum % 2 === 0 ? 'ARCANE RANGER' : 'ABYSS ASSASSIN',
        px - 360,
        waveNum % 2 === 0 ? RANGER_ENEMY_PALETTE : ENEMY_ASSASSIN_PALETTE,
        155 + waveNum * 22,
        1.02,
        false,
        0.42,
        0.22,
        80,
        false,
        waveNum % 2 === 0 ? 'ranger' : 'assassin'
      );
    }
    pushWaveEvent(`BOSS RUSH ${waveNum}: ${profile.name}`);
    return;
  }

  // Standard Survival Waves — rotates Arena Theme on boss milestones!
  if (waveNum === 4) setArenaTheme('sakura_ruins');
  else if (waveNum === 7) setArenaTheme('thunder_citadel');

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
      165,
      false,
      profile.archetype,
      profile.armor,
      profile.magicArmor
    );
    spawnEnemy(
      'ARCANE RANGER',
      px - 380,
      RANGER_ENEMY_PALETTE,
      130 + waveNum * 16,
      1.0,
      false,
      0.3,
      0.18,
      65,
      false,
      'ranger'
    );
    pushWaveEvent(`BOSS WAVE ${waveNum}: ${profile.name}`);
    return;
  }

  const count = Math.min(5, 1 + Math.floor(waveNum * 0.85));
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const offset = (340 + i * 125) * side;
    const roll = (waveNum + i) % 4;
    if (roll === 1) {
      spawnEnemy('ABYSS ASSASSIN', px + offset, ENEMY_ASSASSIN_PALETTE, 120 + waveNum * 22, 1.0, false, 0.46, 0.18, 70, false, 'assassin');
    } else if (roll === 2) {
      spawnEnemy('IRON SHIELDBEARER', px + offset, SHIELD_ENEMY_PALETTE, 155 + waveNum * 28, 1.1, false, 0.08, 0.68, 140, false, 'shield');
    } else if (roll === 3) {
      spawnEnemy('ARCANE RANGER', px + offset, RANGER_ENEMY_PALETTE, 110 + waveNum * 18, 0.98, false, 0.32, 0.15, 60, false, 'ranger');
    } else {
      spawnEnemy('SHADOW STRIKER', px + offset, ENEMY_STRIKER_PALETTE, 130 + waveNum * 24, 1.06, false, 0.2, 0.42, 95, false, 'striker');
    }
  }
  if (waveNum > 1) pushWaveEvent(`WAVE ${waveNum}`);
}
