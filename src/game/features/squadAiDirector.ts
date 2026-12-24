import { Container, Graphics } from 'pixi.js';
import { tx } from '../../i18n/i18n';

export type EliteAffixId = 'iron_vanguard' | 'storm_step' | 'blood_cleaver';

export interface EliteAffixMeta {
  id: EliteAffixId;
  label: string;
  color: number;
  hpMult: number;
  guardMult: number;
  atkMult: number;
  speedMult: number;
  specialKind: 'parryable' | 'unblockable';
  specialLabel: string;
  specialCooldownSec: number;
  specialWindupSec: number;
}

export const ELITE_AFFIX_ORDER: readonly EliteAffixId[] = Object.freeze([
  'iron_vanguard',
  'storm_step',
  'blood_cleaver',
]);

export const ELITE_AFFIX_META: Record<EliteAffixId, EliteAffixMeta> = {
  iron_vanguard: {
    id: 'iron_vanguard',
    label: 'Thiết Vệ',
    color: 0x38bdf8,
    hpMult: 1.25,
    guardMult: 1.5,
    atkMult: 1.05,
    speedMult: 1.0,
    specialKind: 'parryable',
    specialLabel: 'PHẢN XUNG KÍCH',
    specialCooldownSec: 5.5,
    specialWindupSec: 0.56,
  },
  storm_step: {
    id: 'storm_step',
    label: 'Lôi Bộ',
    color: 0xfacc15,
    hpMult: 1.15,
    guardMult: 1.15,
    atkMult: 1.08,
    speedMult: 1.12,
    specialKind: 'parryable',
    specialLabel: 'CHỚP XUNG PHONG',
    specialCooldownSec: 4.8,
    specialWindupSec: 0.5,
  },
  blood_cleaver: {
    id: 'blood_cleaver',
    label: 'Huyết Trảm',
    color: 0xf43f5e,
    hpMult: 1.18,
    guardMult: 1.2,
    atkMult: 1.15,
    speedMult: 1.04,
    specialKind: 'unblockable',
    specialLabel: '⚠ HUYẾT TRẢM',
    specialCooldownSec: 5.8,
    specialWindupSec: 0.62,
  },
};

export interface SquadEnemyLike {
  id: number;
  name: string;
  archetype: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  guardHp: number;
  maxGuardHp: number;
  isBoss: boolean;
  isDummy: boolean;
  killed: boolean;
  state: string;
}

export interface SquadTacticalDirective {
  escortTargetX?: number;
  guardBoost: boolean;
  flankBonusMult: number;
  spacingOffsetX: number;
}

export interface EliteSpecialTrigger {
  kind: 'parryable' | 'unblockable';
  label: string;
  color: number;
  windupSec: number;
}

const RANGED_ALLY_ARCHETYPES = new Set([
  'ranger',
  'void_archer',
  'pressure_sniper',
  'trap_setter',
  'cryomancer',
  'necro_summoner',
  'chrono_warden',
]);

export function shouldSpawnEliteForEncounter(params: {
  mode: string;
  stageOrWave: number;
  isHardcore: boolean;
  enemyCount: number;
}): boolean {
  if (params.enemyCount < 2) return false;
  if (params.mode === 'training' || params.mode === 'duel' || params.mode === 'pvp_local') return false;
  if (params.mode === 'expansion') return true;
  if (params.mode === 'campaign') return params.stageOrWave >= 4 || params.isHardcore;
  if (params.mode === 'survival') return params.stageOrWave >= 3;
  if (params.mode === 'expedition') return params.stageOrWave >= 2;
  return false;
}

export function pickEliteAffix(seedIndex: number): EliteAffixId {
  const safe = Math.abs(Math.floor(seedIndex)) % ELITE_AFFIX_ORDER.length;
  return ELITE_AFFIX_ORDER[safe];
}

/**
 * Pure coordinated squad AI helper:
 * - Shieldbearers escort nearby ranged/caster allies and raise guard when player closes in.
 * - Assassins accelerate flank pressure whenever the player suffers an environmental disadvantage.
 * - Melee non-boss units get clean flanking offsets to avoid stacking on one pixel.
 */
export function computeSquadTacticalDirective(
  enemy: SquadEnemyLike,
  allEnemies: ReadonlyArray<SquadEnemyLike>,
  player: { x: number; y: number },
  playerHasMapDisadvantage: boolean,
  smartNorm = 0
): SquadTacticalDirective {
  let escortTargetX: number | undefined;
  let guardBoost = false;
  let flankBonusMult = 1;
  let spacingOffsetX = 0;

  if (!enemy.isBoss) {
    if (enemy.archetype === 'shield' || enemy.archetype === 'slag_guard') {
      let closestCaster: SquadEnemyLike | null = null;
      let bestDist = Infinity;
      const escortRange = 520 + Math.round(smartNorm * 140);
      for (const ally of allEnemies) {
        if (ally.id === enemy.id || ally.killed || ally.state === 'death' || ally.isDummy) continue;
        if (!RANGED_ALLY_ARCHETYPES.has(ally.archetype)) continue;
        const d = Math.abs(ally.x - enemy.x);
        if (d < bestDist && d <= escortRange) {
          bestDist = d;
          closestCaster = ally;
        }
      }
      if (closestCaster) {
        const towardPlayer = player.x >= closestCaster.x ? 1 : -1;
        escortTargetX = closestCaster.x + towardPlayer * (110 + Math.round(smartNorm * 24));
        if (Math.abs(player.x - closestCaster.x) <= 240 + Math.round(smartNorm * 55)) {
          guardBoost = true;
        }
      }
    } else if (enemy.archetype === 'assassin' || enemy.archetype === 'striker') {
      const baseFlank = enemy.archetype === 'assassin' ? 1.08 : 1.04;
      flankBonusMult = playerHasMapDisadvantage
        ? baseFlank + 0.16 + smartNorm * 0.08
        : baseFlank + smartNorm * 0.08;
    }

    const meleePeers = allEnemies.filter(
      (a) =>
        !a.killed &&
        a.state !== 'death' &&
        !a.isBoss &&
        !a.isDummy &&
        !RANGED_ALLY_ARCHETYPES.has(a.archetype)
    );
    const idx = meleePeers.findIndex((a) => a.id === enemy.id);
    if (idx >= 0 && meleePeers.length >= 2) {
      const spread = 55 + Math.round(smartNorm * 35);
      spacingOffsetX = idx % 2 === 0 ? spread : -spread;
    }
  }

  return { escortTargetX, guardBoost, flankBonusMult, spacingOffsetX };
}

/**
 * Coordinates squad Elites (affix scaling + Gold/Red telegraphed attacks + crisp aura rings).
 * Never assigns Elites to Bosses, Dummies, or PvP/Duel opponents.
 */
export class SquadAiDirector {
  public readonly container = new Container();
  private readonly gfx = new Graphics();
  private readonly elites = new Map<number, { affix: EliteAffixId; specialCd: number }>();

  constructor() {
    this.container.addChild(this.gfx);
  }

  public clear(): void {
    this.elites.clear();
    this.gfx.clear();
  }

  public removeEnemy(enemyId: number): void {
    this.elites.delete(enemyId);
  }

  public isElite(enemyId: number): boolean {
    return this.elites.has(enemyId);
  }

  public getEliteAffix(enemyId: number): EliteAffixId | null {
    return this.elites.get(enemyId)?.affix ?? null;
  }

  public getEliteAtkMult(enemyId: number): number {
    const info = this.elites.get(enemyId);
    return info ? ELITE_AFFIX_META[info.affix].atkMult : 1;
  }

  public getEliteSpeedMult(enemyId: number): number {
    const info = this.elites.get(enemyId);
    return info ? ELITE_AFFIX_META[info.affix].speedMult : 1;
  }

  public assignEliteToSquad(
    enemies: ReadonlyArray<SquadEnemyLike>,
    mode: string,
    stageOrWave: number,
    isHardcore: boolean
  ): number | null {
    const eligible = enemies.filter(
      (e) => !e.killed && e.state !== 'death' && !e.isBoss && !e.isDummy && !this.elites.has(e.id)
    );
    if (
      !shouldSpawnEliteForEncounter({
        mode,
        stageOrWave,
        isHardcore,
        enemyCount: enemies.filter((e) => !e.killed && e.state !== 'death' && !e.isDummy).length,
      })
    ) {
      return null;
    }
    if (eligible.length === 0) return null;
    const target = eligible[stageOrWave % eligible.length];
    const affix = pickEliteAffix(stageOrWave + target.id);
    const meta = ELITE_AFFIX_META[affix];
    target.maxHp = Math.round(target.maxHp * meta.hpMult);
    target.hp = target.maxHp;
    target.maxGuardHp = Math.round(target.maxGuardHp * meta.guardMult);
    target.guardHp = target.maxGuardHp;
    if (!target.name.startsWith('[TINH ANH') && !target.name.startsWith('[ELITE')) {
      target.name = tx(`[TINH ANH · ${meta.label}] ${target.name}`);
    }
    this.elites.set(target.id, { affix, specialCd: meta.specialCooldownSec * 0.55 });
    return target.id;
  }

  public tryTriggerEliteSpecial(
    enemy: SquadEnemyLike,
    playerX: number,
    dt: number
  ): EliteSpecialTrigger | null {
    const info = this.elites.get(enemy.id);
    if (!info || enemy.killed || enemy.state === 'death') return null;
    const meta = ELITE_AFFIX_META[info.affix];
    info.specialCd -= dt;
    const dist = Math.abs(playerX - enemy.x);
    if (info.specialCd <= 0 && dist >= 70 && dist <= 290) {
      info.specialCd = meta.specialCooldownSec;
      return {
        kind: meta.specialKind,
        label: tx(meta.specialLabel),
        color: meta.color,
        windupSec: meta.specialWindupSec,
      };
    }
    return null;
  }

  public render(enemies: ReadonlyArray<SquadEnemyLike>, clock: number): void {
    const g = this.gfx;
    g.clear();
    if (this.elites.size === 0) return;
    const pulse = 1 + Math.sin(clock * 8) * 0.1;
    for (const e of enemies) {
      const info = this.elites.get(e.id);
      if (!info || e.killed || e.state === 'death') continue;
      const meta = ELITE_AFFIX_META[info.affix];
      g.ellipse(e.x, e.y - 3, 38 * pulse, 10).stroke({ color: meta.color, width: 2.5, alpha: 0.78 });
      g.circle(e.x, e.y - 108, 6 * pulse).fill({ color: meta.color, alpha: 0.85 });
    }
  }
}
