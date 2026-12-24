export const DEFAULT_VISION_MULTIPLIER = 1.15;
export interface MinimapActor {
  id: number; x: number; y: number; facing: 1 | -1; hp: number;
  state: string; isBoss: boolean; archetype: string; killed?: boolean;
}
export interface MinimapSnapshot {
  visible: boolean;
  left: number; right: number; top: number; bottom: number;
  player: { x: number; y: number; facing: 1 | -1; stealthed?: boolean };
  ally?: { x: number; y: number; facing: 1 | -1; downed?: boolean };
  enemies: { id: number; x: number; y: number; facing: 1 | -1; boss: boolean; vision: number }[];
  surfaces: { x: number; y: number; width: number }[];
  camera: { x: number; y: number; width: number; height: number } | null;
}

export function minimapEnemies(enemies: readonly MinimapActor[]): MinimapSnapshot['enemies'] {
  return enemies.filter((e) => e.hp > 0 && !e.killed && e.state !== 'death').map((e) => ({
    id: e.id, x: e.x, y: e.y, facing: e.facing, boss: e.isBoss,
    vision: ['ranger', 'cryomancer', 'chrono_warden', 'necro_summoner'].includes(e.archetype) ? 680 : e.isBoss ? 420 : 300,
  }));
}

export function defaultGameplayZoom(zoom: number): number { return zoom / DEFAULT_VISION_MULTIPLIER; }
