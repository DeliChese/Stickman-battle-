import { SKILL_BUCKET_COLORS, type SkillDamageBucket } from './matchSummary';

export const TRAINING_DPS_WINDOW_SEC = 3.0;
export const TRAINING_BURST_IDLE_SEC = 3.5;

export type TrainingDamageCategory = 'basic' | 'skillE' | 'skillQ' | 'other';

export interface TrainingBucketBreakdown {
  key: TrainingDamageCategory;
  label: string;
  damage: number;
  hits: number;
  sharePct: number;
  color: string;
}

export interface TrainingTelemetrySnapshot {
  currentDps: number;
  peakDps: number;
  comboDamage: number;
  comboHits: number;
  isBurstIdle: boolean;
  totalDamage: number;
  totalHits: number;
  lastHitDamage: number;
  buckets: TrainingBucketBreakdown[];
}

interface DamageWindowSample {
  timeSec: number;
  damage: number;
}

interface BucketAccumulator {
  damage: number;
  hits: number;
}

const CATEGORY_ORDER: readonly TrainingDamageCategory[] = ['basic', 'skillE', 'skillQ', 'other'] as const;

const CATEGORY_META: Record<TrainingDamageCategory, { label: string; color: string }> = {
  basic: { label: 'Thường', color: SKILL_BUCKET_COLORS.basic },
  skillE: { label: 'Chiêu E', color: SKILL_BUCKET_COLORS.skillE },
  skillQ: { label: 'Chiêu Q', color: SKILL_BUCKET_COLORS.skillQ },
  other: { label: 'Khác', color: SKILL_BUCKET_COLORS.passiveProc },
};

export function mapSkillBucketToTrainingCategory(bucket: SkillDamageBucket): TrainingDamageCategory {
  if (bucket === 'basic') return 'basic';
  if (bucket === 'skillE') return 'skillE';
  if (bucket === 'skillQ') return 'skillQ';
  return 'other';
}

function createEmptyBuckets(): Record<TrainingDamageCategory, BucketAccumulator> {
  return {
    basic: { damage: 0, hits: 0 },
    skillE: { damage: 0, hits: 0 },
    skillQ: { damage: 0, hits: 0 },
    other: { damage: 0, hits: 0 },
  };
}

export class TrainingTelemetryTracker {
  private samples: DamageWindowSample[] = [];
  private buckets: Record<TrainingDamageCategory, BucketAccumulator> = createEmptyBuckets();
  private currentDps = 0;
  private peakDps = 0;
  private comboDamage = 0;
  private comboHits = 0;
  private totalDamage = 0;
  private totalHits = 0;
  private lastHitDamage = 0;
  private lastHitTimeSec = -1;

  private pruneAndRecompute(nowSec: number): void {
    const cutoff = nowSec - TRAINING_DPS_WINDOW_SEC;
    let firstValid = 0;
    while (firstValid < this.samples.length && this.samples[firstValid].timeSec < cutoff) {
      firstValid += 1;
    }
    if (firstValid > 0) {
      this.samples = this.samples.slice(firstValid);
    }

    if (this.samples.length === 0) {
      this.currentDps = 0;
      return;
    }

    let windowDamage = 0;
    for (let i = 0; i < this.samples.length; i += 1) {
      windowDamage += this.samples[i].damage;
    }

    const oldestTime = this.samples[0].timeSec;
    const rawSpan = Math.max(0, nowSec - oldestTime);
    // Avoid extreme 1-frame spikes on the first hit while still responding smoothly over 3.0s.
    const denominator = this.samples.length === 1
      ? Math.max(1.0, Math.min(TRAINING_DPS_WINDOW_SEC, rawSpan))
      : Math.max(0.5, Math.min(TRAINING_DPS_WINDOW_SEC, rawSpan));

    this.currentDps = windowDamage / denominator;
    if (this.currentDps > this.peakDps) {
      this.peakDps = this.currentDps;
    }
  }

  public recordHit(damage: number, bucket: SkillDamageBucket, nowSec: number): void {
    if (!(damage > 0) || !Number.isFinite(damage) || !Number.isFinite(nowSec)) return;

    if (this.lastHitTimeSec >= 0 && nowSec - this.lastHitTimeSec > TRAINING_BURST_IDLE_SEC) {
      this.comboDamage = 0;
      this.comboHits = 0;
    }

    this.comboDamage += damage;
    this.comboHits += 1;
    this.totalDamage += damage;
    this.totalHits += 1;
    this.lastHitDamage = damage;
    this.lastHitTimeSec = nowSec;

    const category = mapSkillBucketToTrainingCategory(bucket);
    this.buckets[category].damage += damage;
    this.buckets[category].hits += 1;

    this.samples.push({ timeSec: nowSec, damage });
    this.pruneAndRecompute(nowSec);
  }

  public tick(nowSec: number): void {
    if (!Number.isFinite(nowSec)) return;
    this.pruneAndRecompute(nowSec);
  }

  public reset(): void {
    this.samples = [];
    this.buckets = createEmptyBuckets();
    this.currentDps = 0;
    this.peakDps = 0;
    this.comboDamage = 0;
    this.comboHits = 0;
    this.totalDamage = 0;
    this.totalHits = 0;
    this.lastHitDamage = 0;
    this.lastHitTimeSec = -1;
  }

  public getSnapshot(nowSec: number): TrainingTelemetrySnapshot {
    this.tick(nowSec);
    const total = this.totalDamage;

    const rawPcts = CATEGORY_ORDER.map((key) =>
      total > 0 ? (this.buckets[key].damage / total) * 100 : 0
    );
    const roundedPcts = rawPcts.map((pct) => Math.round(pct));
    if (total > 0) {
      const sumRounded = roundedPcts.reduce((acc, v) => acc + v, 0);
      const diff = 100 - sumRounded;
      if (diff !== 0) {
        let maxIdx = 0;
        for (let i = 1; i < CATEGORY_ORDER.length; i += 1) {
          if (rawPcts[i] > rawPcts[maxIdx]) maxIdx = i;
        }
        roundedPcts[maxIdx] = Math.max(0, roundedPcts[maxIdx] + diff);
      }
    }

    const buckets: TrainingBucketBreakdown[] = CATEGORY_ORDER.map((key, idx) => ({
      key,
      label: CATEGORY_META[key].label,
      damage: Math.round(this.buckets[key].damage),
      hits: this.buckets[key].hits,
      sharePct: roundedPcts[idx],
      color: CATEGORY_META[key].color,
    }));

    return {
      currentDps: Math.round(this.currentDps),
      peakDps: Math.round(this.peakDps),
      comboDamage: Math.round(this.comboDamage),
      comboHits: this.comboHits,
      isBurstIdle:
        this.comboHits > 0 &&
        this.lastHitTimeSec >= 0 &&
        nowSec - this.lastHitTimeSec > TRAINING_BURST_IDLE_SEC,
      totalDamage: Math.round(total),
      totalHits: this.totalHits,
      lastHitDamage: Math.round(this.lastHitDamage),
      buckets,
    };
  }
}
