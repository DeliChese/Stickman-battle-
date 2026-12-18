export const NATURAL_HAZARDS = Object.freeze({
  interval: 12,
  telegraph: 2,
  zoneDuration: 3,
  debuffDuration: 6,
  radius: 145,
  hpDotRatio: 0.02,
  energyDrain: 8,
  armorMultiplier: 0.75,
  moveMultiplier: 0.8,
  attackSpeedMultiplier: 0.8,
  damageMultiplier: 0.8,
});

export const NATURAL_EFFECTS = ['blight', 'drain', 'corrosion', 'headwind', 'fatigue', 'frailty'] as const;
export type NaturalEffect = typeof NATURAL_EFFECTS[number];
export const NATURAL_LABELS: Record<NaturalEffect, string> = {
  blight: 'ĐỘC KHÍ · -2% HP/s', drain: 'CẠN KIỆT · -8 NL/s', corrosion: 'ĂN MÒN · -25% GIÁP',
  headwind: 'GIÓ NGƯỢC · -20% TỐC CHẠY', fatigue: 'MỆT MỎI · -20% TỐC ĐÁNH', frailty: 'SUY NHƯỢC · -20% ST',
};
export interface NaturalZone { kind: NaturalEffect; x: number; y: number; age: number; applied: boolean }

/** One telegraphed zone at a time; each zone applies once. Repeated effects refresh, never multiply. */
export class NaturalHazardController {
  public zone: NaturalZone | null = null;
  public readonly debuffs = new Map<NaturalEffect, number>();
  private timer = NATURAL_HAZARDS.interval;
  private enabled = false;

  setup(theme: string, enabled: boolean): void {
    this.clear();
    this.enabled = enabled && ['sakura_ruins', 'thunder_citadel', 'obsidian_foundry', 'astral_void_spire'].includes(theme);
  }

  clear(): void {
    this.zone = null;
    this.debuffs.clear();
    this.timer = NATURAL_HAZARDS.interval;
    this.enabled = false;
  }

  active(kind: NaturalEffect): boolean { return (this.debuffs.get(kind) ?? 0) > 0; }

  update(dt: number, player: { x: number; y: number }, random = Math.random): { hpRatio: number; energy: number } {
    const result = { hpRatio: 0, energy: 0 };
    if (!this.enabled) return result;
    let remaining = Math.max(0, dt);
    do {
      if (!this.zone && this.timer <= 1e-9) {
        this.timer = NATURAL_HAZARDS.interval;
        this.zone = { kind: NATURAL_EFFECTS[Math.min(NATURAL_EFFECTS.length - 1, Math.floor(random() * NATURAL_EFFECTS.length))],
          x: Math.max(350, Math.min(4650, player.x + (random() - 0.5) * 240)), y: player.y, age: 0, applied: false };
      }
      const zone = this.zone;
      const end = NATURAL_HAZARDS.telegraph + NATURAL_HAZARDS.zoneDuration;
      if (zone && zone.age >= NATURAL_HAZARDS.telegraph - 1e-9 && zone.age < end - 1e-9 &&
        !zone.applied && Math.abs(player.x - zone.x) <= NATURAL_HAZARDS.radius && Math.abs(player.y - zone.y) <= 140) {
        zone.applied = true;
        this.debuffs.set(zone.kind, NATURAL_HAZARDS.debuffDuration);
      }
      if (remaining <= 1e-9) break;
      const boundary = zone ? (zone.age < NATURAL_HAZARDS.telegraph - 1e-9 ? NATURAL_HAZARDS.telegraph : end) - zone.age : Infinity;
      const step = Math.min(remaining, this.timer, boundary);
      for (const [kind, duration] of this.debuffs) {
        const elapsed = Math.min(duration, step);
        if (kind === 'blight') result.hpRatio += elapsed * NATURAL_HAZARDS.hpDotRatio;
        if (kind === 'drain') result.energy += elapsed * NATURAL_HAZARDS.energyDrain;
        if (duration <= step + 1e-9) this.debuffs.delete(kind);
        else this.debuffs.set(kind, duration - step);
      }
      this.timer -= step;
      remaining -= step;
      if (zone) {
        zone.age += step;
        if (zone.age >= end - 1e-9) this.zone = null;
      }
    } while (true);
    return result;
  }
}
