import gsap from 'gsap';
import { computeExpansionEnemyMultipliers } from '../../config/balanceRules';
import type {
  DifficultyMode,
  ExpansionMapConfig,
  ExpansionMapNumber,
} from '../../types/mapExpansion';
import type { EnemyArchetype } from '../types';

export interface GsapTrackableEntity {
  view?: unknown;
}

/**
 * Kills GSAP tweens on both an entity and its display view before removing display objects.
 */
export function killEntityTweens(entity: GsapTrackableEntity | null | undefined): void {
  if (!entity) return;
  gsap.killTweensOf(entity);
  if (entity.view) {
    gsap.killTweensOf(entity.view);
  }
}

export interface TriggerZoneEnemySpec {
  name: string;
  archetype: EnemyArchetype;
  spawnX: number;
  hpMult: number;
  atkMult: number;
  defMult: number;
  isBoss: boolean;
  scale: number;
}

export interface TriggerZoneDefinition {
  id: string;
  index: number;
  label: string;
  triggerX: number;
  triggered: boolean;
  enemies: TriggerZoneEnemySpec[];
}

function pickZoneArchetypes(mapNumber: ExpansionMapNumber, stage: number): EnemyArchetype[][] {
  const isBossStage = stage === 20;
  const isMilestone = stage === 5 || stage === 10 || stage === 15;

  if (mapNumber === 6) {
    return [
      ['striker', 'frost_hunter'],
      ['slag_guard', 'trap_setter'],
      ['assassin', 'frost_hunter', 'cryomancer'],
      isBossStage
        ? ['boss_ignis']
        : isMilestone
        ? ['chrono_warden', 'frost_hunter']
        : ['shield', 'trap_setter'],
    ];
  }

  if (mapNumber === 7) {
    return [
      ['armor_breaker', 'void_archer'],
      ['trap_setter', 'necro_summoner'],
      ['mutant_cocoon', 'pressure_sniper', 'cryomancer'],
      isBossStage
        ? ['boss_kurogane']
        : isMilestone
        ? ['armor_breaker', 'chrono_warden']
        : ['mutant_cocoon', 'necro_summoner'],
    ];
  }

  if (mapNumber === 8) {
    // Map 8 — Điện Thờ Hư Vô (Final Boss Stage 20 = DARITOD!)
    return [
      ['void_lancer', 'necro_summoner', 'aegis_tactician'],
      ['mirage_weaver', 'rift_stalker', 'frost_hunter'],
      ['void_lancer', 'aegis_tactician', 'pressure_sniper'],
      isBossStage
        ? ['boss_daritod']
        : isMilestone
        ? ['boss_eclipse']
        : ['mirage_weaver', 'rift_stalker', 'chrono_warden'],
    ];
  }

  if (mapNumber === 9) {
    // Map 9 — Thành Quách Liệt Nhật
    return [
      ['void_lancer', 'aegis_tactician', 'armor_breaker'],
      ['rift_stalker', 'mirage_weaver', 'slag_guard'],
      ['void_lancer', 'pressure_sniper', 'aegis_tactician'],
      isBossStage
        ? ['boss_ignis', 'aegis_tactician']
        : isMilestone
        ? ['boss_kurogane']
        : ['void_lancer', 'rift_stalker', 'mirage_weaver'],
    ];
  }

  if (mapNumber === 10) {
    // Map 10 — Vực Gió Sương Bạc
    return [
      ['mirage_weaver', 'frost_hunter', 'rift_stalker'],
      ['aegis_tactician', 'cryomancer', 'void_lancer'],
      ['rift_stalker', 'mirage_weaver', 'pressure_sniper'],
      isBossStage
        ? ['boss_raiden', 'mirage_weaver']
        : isMilestone
        ? ['boss_vexa']
        : ['rift_stalker', 'aegis_tactician', 'frost_hunter'],
    ];
  }

  if (mapNumber === 11) {
    // Map 11 — Cấm Địa Bóng Khuyết
    return [
      ['void_lancer', 'mirage_weaver', 'aegis_tactician'],
      ['rift_stalker', 'mutant_cocoon', 'chrono_warden'],
      ['void_lancer', 'rift_stalker', 'aegis_tactician'],
      isBossStage
        ? ['boss_eclipse', 'void_lancer']
        : isMilestone
        ? ['boss_daritod']
        : ['mirage_weaver', 'rift_stalker', 'void_lancer'],
    ];
  }

  // Map 12 — Tinh Đài Hư Ảnh (Final Act III Pinnacle)
  return [
    ['void_lancer', 'aegis_tactician', 'rift_stalker'],
    ['mirage_weaver', 'rift_stalker', 'aegis_tactician'],
    ['void_lancer', 'mirage_weaver', 'chrono_warden'],
    isBossStage
      ? ['boss_daritod', 'aegis_tactician']
      : isMilestone
      ? ['boss_eclipse', 'rift_stalker']
      : ['void_lancer', 'mirage_weaver', 'rift_stalker'],
  ];
}

function enemyDisplayName(archetype: EnemyArchetype, isBoss: boolean): string {
  if (isBoss) {
    switch (archetype) {
      case 'boss_daritod': return 'DARITOD — VÔ SẮC CHÚA TỂ';
      case 'boss_eclipse': return 'ECLIPSE SOVEREIGN (HC+)';
      case 'boss_raiden': return 'LÔI ĐẾ RAIDEN (HC+)';
      case 'boss_kurogane': return 'SHOGUN KUROGANE (HC+)';
      case 'boss_ignis': return 'IGNIS TITAN (HC+)';
      default: return 'VEXA BÓNG ĐÊM (HC+)';
    }
  }
  switch (archetype) {
    case 'shield': return 'VỆ BINH KHIÊN BĂNG';
    case 'berserker': return 'CUỒNG CHIẾN ĐAO PHỦ';
    case 'cryomancer': return 'BĂNG SƯ CỰC HÀN';
    case 'chrono_warden': return 'THỦ VỆ TRỌNG LỰC';
    case 'necro_summoner': return 'TỬ LINH DẪN HỒN';
    case 'assassin': return 'SÁT THỦ HƯ VÔ';
    case 'ranger': return 'XẠ THỦ TÀN TRO';
    case 'slag_guard': return 'VỆ BINH XỈ LỬA';
    case 'void_archer': return 'ẢNH TIỄN HƯ KHÔNG';
    case 'armor_breaker': return 'ĐAO PHỦ PHÁ GIÁP';
    case 'pressure_sniper': return 'XẠ THỦ ĐIỂM HUYỆT';
    case 'frost_hunter': return 'THỢ SĂN BĂNG';
    case 'trap_setter': return 'KẺ GÀI BẪY';
    case 'mutant_cocoon': return 'KÉN DỊ THỂ';
    case 'void_lancer': return 'HƯ KHÔNG THƯƠNG KỴ';
    case 'aegis_tactician': return 'QUÂN SƯ KẾT GIỚI';
    case 'mirage_weaver': return 'ẢO ẢNH PHÁP SƯ';
    case 'rift_stalker': return 'MA ƯNG KẼ NỨT';
    default: return 'KIẾM SĨ TINH NHUỆ';
  }
}

/**
 * Horizontal Trigger-Zone Wave Spawner (Maps 6–8 ONLY).
 * Divides a wide map into progressive triggerX zones so enemies engage as the player advances.
 */
export class TriggerZoneSpawner {
  private zones: TriggerZoneDefinition[] = [];
  private trackedEntities = new Set<GsapTrackableEntity>();
  private active = false;

  public setup(mapConfig: ExpansionMapConfig, stage: number, mode: DifficultyMode): void {
    this.dispose();
    this.active = true;

    const scaling = computeExpansionEnemyMultipliers(mapConfig.mapNumber, stage, mode);
    const w = mapConfig.worldWidth;
    const fractions = [0, 0.30, 0.58, 0.80];
    const zoneGroups = pickZoneArchetypes(mapConfig.mapNumber, stage);

    this.zones = zoneGroups.map((archetypes, idx) => {
      const triggerX = Math.round(w * fractions[idx]);
      const baseSpawnX = Math.min(w - 140, Math.max(420, triggerX + (idx === 0 ? 520 : 440)));

      const enemies: TriggerZoneEnemySpec[] = archetypes.map((archetype, eIdx) => {
        const isBoss = archetype.startsWith('boss_');
        const spread = (eIdx - (archetypes.length - 1) / 2) * 165;
        const spawnX = Math.max(120, Math.min(w - 120, Math.round(baseSpawnX + spread)));
        return {
          name: enemyDisplayName(archetype, isBoss),
          archetype,
          spawnX,
          hpMult: scaling.hpMult,
          atkMult: scaling.atkMult,
          defMult: scaling.defMult,
          isBoss,
          scale: isBoss ? 1.3 : archetype === 'berserker' || archetype === 'shield' ? 1.12 : 1.04,
        };
      });

      return {
        id: `${mapConfig.id}_s${stage}_z${idx + 1}`,
        index: idx,
        label: idx === zoneGroups.length - 1 && enemies.some((e) => e.isBoss)
          ? `BOSS · KHU VỰC ${idx + 1}`
          : `KHU VỰC ${idx + 1}/${zoneGroups.length}`,
        triggerX,
        triggered: false,
        enemies,
      };
    });
  }

  public isActive(): boolean {
    return this.active;
  }

  public getZones(): readonly TriggerZoneDefinition[] {
    return this.zones;
  }

  public restoreTriggeredZones(ids: readonly string[]): void {
    const triggered = new Set(ids);
    for (const zone of this.zones) zone.triggered = triggered.has(zone.id);
  }

  public registerEntity(entity: GsapTrackableEntity): void {
    this.trackedEntities.add(entity);
  }

  public unregisterEntity(entity: GsapTrackableEntity): void {
    killEntityTweens(entity);
    this.trackedEntities.delete(entity);
  }

  public areAllZonesTriggered(): boolean {
    return this.zones.length === 0 || this.zones.every((z) => z.triggered);
  }

  public getRemainingZoneCount(): number {
    return this.zones.reduce((count, z) => count + (z.triggered ? 0 : 1), 0);
  }

  /**
   * Fires any un-triggered zones whose triggerX has been reached by the player.
   * Safe to call inside app.ticker (zero React allocations).
   */
  public update(playerX: number, onTriggerZone: (zone: TriggerZoneDefinition) => void): number {
    if (!this.active) return 0;
    let fired = 0;
    for (const zone of this.zones) {
      if (!zone.triggered && playerX >= zone.triggerX) {
        zone.triggered = true;
        fired++;
        onTriggerZone(zone);
      }
    }
    return fired;
  }

  public dispose(): void {
    for (const entity of this.trackedEntities) {
      killEntityTweens(entity);
    }
    this.trackedEntities.clear();
    this.zones = [];
    this.active = false;
  }
}
