import type { CharacterId } from '../types';

export const RESOLVE_HERO_IDS = ['kensei', 'tfuneon', 'chronos'] as const;
export type ResolveHeroId = (typeof RESOLVE_HERO_IDS)[number];

export const RESOLVE_CONFIG = Object.freeze({
  duration: 2.2,
  cooldown: 16.0,
  burstDamageMult: 0.45,
  staggerResistChance: 0.5,
  invincibleGrace: 0.25,
  pushRadius: 165,
});

export function isResolveHero(heroId: CharacterId | string): heroId is ResolveHeroId {
  return heroId === 'kensei' || heroId === 'tfuneon' || heroId === 'chronos';
}

export class HeroResolveController {
  public activeTimer = 0;
  public cooldownTimer = 0;

  public reset(): void {
    this.activeTimer = 0;
    this.cooldownTimer = 0;
  }

  public update(dt: number): void {
    if (this.activeTimer > 0) this.activeTimer = Math.max(0, this.activeTimer - dt);
    if (this.cooldownTimer > 0) this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
  }

  public isActive(): boolean {
    return this.activeTimer > 0;
  }

  public tryActivate(heroId: CharacterId, cooldownMult = 1): boolean {
    if (!isResolveHero(heroId) || this.cooldownTimer > 0) return false;
    this.activeTimer = RESOLVE_CONFIG.duration;
    this.cooldownTimer = Number((RESOLVE_CONFIG.cooldown * Math.max(0.25, cooldownMult)).toFixed(2));
    return true;
  }

  public getDamageMult(): number {
    return this.activeTimer > 0 ? RESOLVE_CONFIG.burstDamageMult : 1.0;
  }

  public shouldResistFlinch(heroId: CharacterId, random: () => number): boolean {
    if (this.activeTimer > 0) return true;
    return isResolveHero(heroId) && random() < RESOLVE_CONFIG.staggerResistChance;
  }
}
