export type SkillDamageBucket =
  | 'basic'
  | 'skillE'
  | 'skillQ'
  | 'skillSpecial'
  | 'passiveProc';

export interface SkillDamageBreakdownItem {
  key: SkillDamageBucket;
  label: string;
  damage: number;
  dps: number;
  sharePct: number;
  hits: number;
  color: string;
}

export interface MatchTimelinePoint {
  timeSec: number;
  label: string;
  damageTotal: number;
  healingTotal: number;
  intervalDps: number;
}

export interface MatchSummarySnapshot {
  partyDamage?: { name: string; damage: number }[];
  durationSec: number;
  totalDamageDealt: number;
  overallDps: number;
  healingReceived: number;
  damageTaken: number;
  peakBurstDamage: number;
  skillBreakdown: SkillDamageBreakdownItem[];
  timeline: MatchTimelinePoint[];
}

export const SKILL_BUCKET_ORDER: readonly SkillDamageBucket[] = [
  'basic',
  'skillE',
  'skillQ',
  'skillSpecial',
  'passiveProc',
] as const;

export const SKILL_BUCKET_COLORS: Record<SkillDamageBucket, string> = {
  basic: '#e2e8f0',
  skillE: '#38bdf8',
  skillQ: '#f43f5e',
  skillSpecial: '#a78bfa',
  passiveProc: '#f59e0b',
};

export const DEFAULT_SKILL_BUCKET_LABELS: Record<SkillDamageBucket, string> = {
  basic: 'Đánh thường',
  skillE: 'Kỹ năng [E]',
  skillQ: 'Chiêu cuối [Q]',
  skillSpecial: 'Phản đòn / [R] / [F]',
  passiveProc: 'Nội tại / Hiệu ứng',
};

const MAX_TIMELINE_POINTS = 24;
const BASE_SAMPLE_INTERVAL_SEC = 5;

export function formatMatchDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Classifies a runtime attack state, damage tag, or skill hint into a canonical
 * post-match DPS breakdown bucket.
 */
export function classifySkillBucket(sourceHint?: string | null): SkillDamageBucket {
  if (!sourceHint) return 'basic';
  const trimmed = sourceHint.trim();
  if (
    trimmed === 'basic' ||
    trimmed === 'skillE' ||
    trimmed === 'skillQ' ||
    trimmed === 'skillSpecial' ||
    trimmed === 'passiveProc'
  ) {
    return trimmed;
  }

  const s = trimmed.toLowerCase();

  // Check explicit bracket tags first (used heavily by hero damage tags).
  if (s.includes('[q]') || s.includes('chiêu cuối') || s.includes('ultimate')) {
    return 'skillQ';
  }
  if (s.includes('[e]')) {
    return 'skillE';
  }
  if (s.includes('[r]') || s.includes('[f]') || s.includes('finisher') || s.includes('kết liễu')) {
    return 'skillSpecial';
  }

  // Passive / DoT / proc / terrain crash / reflection keywords.
  if (
    s.includes('passive') ||
    s.includes('nội tại') ||
    s.includes('bleed') ||
    s.includes('chảy máu') ||
    s.includes('burn') ||
    s.includes('thiêu đốt') ||
    s.includes('cháy') ||
    s.includes('poison') ||
    s.includes('venom') ||
    s.includes('độc') ||
    s.includes('dot') ||
    s.includes('proc') ||
    s.includes('petal') ||
    s.includes('hoa') ||
    s.includes('wallcrash') ||
    s.includes('va tường') ||
    s.includes('bounce') ||
    s.includes('splash') ||
    s.includes('arc') ||
    s.includes('reflect') ||
    s.includes('phản') ||
    s.includes('shatter') ||
    s.includes('vỡ giáp') ||
    s.includes('stormconduit') ||
    s.includes('echo') ||
    s.includes('puppet') ||
    s.includes('clone') ||
    s.includes('pylon') ||
    s.includes('turret') ||
    s.includes('tick') ||
    s.includes('soak') ||
    s.includes('powder')
  ) {
    return 'passiveProc';
  }

  // Special actions: counter/riposte/deflect/resolve/R-mode.
  if (
    s.includes('skillr') ||
    s.includes('skillf') ||
    s.includes('deflect') ||
    s.includes('riposte') ||
    s.includes('counter') ||
    s.includes('parry') ||
    s.includes('resolve') ||
    s.includes('swat')
  ) {
    return 'skillSpecial';
  }

  // Ultimate / [Q] states across heroes.
  if (
    s.includes('skillq') ||
    s.includes('aimq') ||
    s.includes('drawq') ||
    s.includes('storm') ||
    s.includes('bão') ||
    s.includes('dragon') ||
    s.includes('rồng') ||
    s.includes('shark') ||
    s.includes('robot') ||
    s.includes('meteor') ||
    s.includes('orbital') ||
    s.includes('satellite') ||
    s.includes('timestop') ||
    s.includes('domain') ||
    s.includes('highnoon') ||
    s.includes('cannon') ||
    s.includes('15sword') ||
    s.includes('ult') ||
    s.includes('sư điểu') ||
    s.includes('hư không') ||
    s.includes('thành phố') ||
    s.includes('city') ||
    s.includes('sniper') ||
    s.includes('overdrive')
  ) {
    return 'skillQ';
  }

  // Active skill [E] states across heroes.
  if (
    s.includes('skille') ||
    s.includes('aire') ||
    s.includes('aime') ||
    s.includes('drawe') ||
    s.includes('dash') ||
    s.includes('leap') ||
    s.includes('blink') ||
    s.includes('spear') ||
    s.includes('pierce') ||
    s.includes('xuyên') ||
    s.includes('lướt') ||
    s.includes('chain') ||
    s.includes('grapple') ||
    s.includes('pull') ||
    s.includes('kéo') ||
    s.includes('shock') ||
    s.includes('giật') ||
    s.includes('grenade') ||
    s.includes('rail') ||
    s.includes('choke') ||
    s.includes('grab') ||
    s.includes('throw') ||
    s.includes('slam') ||
    s.includes('quake') ||
    s.includes('bùng nổ')
  ) {
    return 'skillE';
  }

  return 'basic';
}

interface BucketAccumulator {
  damage: number;
  hits: number;
}

export class MatchSummaryTracker {
  private elapsedSec = 0;
  private totalDamageDealt = 0;
  private partyDamage = new Map<string, number>();

  public trackParty(leader: string, reserve: string): void {
    this.partyDamage.set(leader, 0);
    this.partyDamage.set(reserve, 0);
  }
  private healingReceived = 0;
  private damageTaken = 0;
  private peakBurstDamage = 0;
  private sampleIntervalSec = BASE_SAMPLE_INTERVAL_SEC;
  private nextSampleSec = BASE_SAMPLE_INTERVAL_SEC;
  private lastSampleDamage = 0;
  private lastSampleTimeSec = 0;
  private timeline: MatchTimelinePoint[] = [];
  private buckets: Record<SkillDamageBucket, BucketAccumulator> = this.createEmptyBuckets();

  private createEmptyBuckets(): Record<SkillDamageBucket, BucketAccumulator> {
    return {
      basic: { damage: 0, hits: 0 },
      skillE: { damage: 0, hits: 0 },
      skillQ: { damage: 0, hits: 0 },
      skillSpecial: { damage: 0, hits: 0 },
      passiveProc: { damage: 0, hits: 0 },
    };
  }

  public reset(): void {
    this.elapsedSec = 0;
    this.totalDamageDealt = 0;
    this.partyDamage.clear();
    this.healingReceived = 0;
    this.damageTaken = 0;
    this.peakBurstDamage = 0;
    this.sampleIntervalSec = BASE_SAMPLE_INTERVAL_SEC;
    this.nextSampleSec = BASE_SAMPLE_INTERVAL_SEC;
    this.lastSampleDamage = 0;
    this.lastSampleTimeSec = 0;
    this.timeline = [];
    this.buckets = this.createEmptyBuckets();
  }

  public tick(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    this.elapsedSec += dt;
    while (this.elapsedSec >= this.nextSampleSec) {
      this.pushTimelinePoint(this.nextSampleSec);
      this.nextSampleSec += this.sampleIntervalSec;
    }
  }

  public recordDamage(amount: number, bucket: SkillDamageBucket = 'basic', owner?: string): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const rounded = Math.round(amount);
    if (rounded <= 0) return;
    this.totalDamageDealt += rounded;
    if (owner && this.partyDamage.has(owner)) {
      this.partyDamage.set(owner, this.partyDamage.get(owner)! + rounded);
    }
    if (rounded > this.peakBurstDamage) {
      this.peakBurstDamage = rounded;
    }
    const target = this.buckets[bucket];
    target.damage += rounded;
    target.hits += 1;
  }

  public recordHeal(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const rounded = Math.round(amount);
    if (rounded <= 0) return;
    this.healingReceived += rounded;
  }

  public recordDamageTaken(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const rounded = Math.round(amount);
    if (rounded <= 0) return;
    this.damageTaken += rounded;
  }

  private pushTimelinePoint(timeSec: number): void {
    const dt = Math.max(1, timeSec - this.lastSampleTimeSec);
    const intervalDmg = Math.max(0, this.totalDamageDealt - this.lastSampleDamage);
    this.timeline.push({
      timeSec: Math.round(timeSec),
      label: formatMatchDuration(timeSec),
      damageTotal: this.totalDamageDealt,
      healingTotal: this.healingReceived,
      intervalDps: Math.round(intervalDmg / dt),
    });
    this.lastSampleDamage = this.totalDamageDealt;
    this.lastSampleTimeSec = timeSec;

    // Compact timeline when a match exceeds 24 buckets to keep chart legible.
    if (this.timeline.length > MAX_TIMELINE_POINTS) {
      const compacted: MatchTimelinePoint[] = [];
      for (let i = 0; i < this.timeline.length; i += 2) {
        const a = this.timeline[i];
        const b = this.timeline[i + 1];
        if (!b) {
          compacted.push(a);
        } else {
          compacted.push({
            timeSec: b.timeSec,
            label: b.label,
            damageTotal: b.damageTotal,
            healingTotal: b.healingTotal,
            intervalDps: Math.round((a.intervalDps + b.intervalDps) * 0.5),
          });
        }
      }
      this.timeline = compacted;
      this.sampleIntervalSec *= 2;
    }
  }

  public buildSnapshot(
    customLabels?: Partial<Record<SkillDamageBucket, string>>
  ): MatchSummarySnapshot {
    const durationSec = Math.max(1, Math.round(this.elapsedSec));
    const safeTotal = Math.max(0, this.totalDamageDealt);
    const overallDps = safeTotal > 0 ? Math.round(safeTotal / Math.max(1, this.elapsedSec)) : 0;

    const skillBreakdown: SkillDamageBreakdownItem[] = SKILL_BUCKET_ORDER.map((key) => {
      const acc = this.buckets[key];
      const damage = acc.damage;
      const dps = damage > 0 ? Math.round(damage / Math.max(1, this.elapsedSec)) : 0;
      const sharePct = safeTotal > 0 ? Number(((damage / safeTotal) * 100).toFixed(1)) : 0;
      return {
        key,
        label: customLabels?.[key]?.trim() || DEFAULT_SKILL_BUCKET_LABELS[key],
        damage,
        dps,
        sharePct,
        hits: acc.hits,
        color: SKILL_BUCKET_COLORS[key],
      };
    }).sort((a, b) => b.damage - a.damage || a.key.localeCompare(b.key));

    // Include an explicit final point so charts end at exact match totals.
    const timeline: MatchTimelinePoint[] = [
      {
        timeSec: 0,
        label: '0:00',
        damageTotal: 0,
        healingTotal: 0,
        intervalDps: 0,
      },
      ...this.timeline,
    ];
    const tail = timeline[timeline.length - 1];
    const shouldAppendFinal =
      this.elapsedSec > tail.timeSec + 0.5 ||
      this.totalDamageDealt !== tail.damageTotal ||
      this.healingReceived !== tail.healingTotal;
    if (shouldAppendFinal && (this.elapsedSec > 0 || safeTotal > 0 || this.healingReceived > 0)) {
      const dt = Math.max(1, this.elapsedSec - this.lastSampleTimeSec);
      const intervalDmg = Math.max(0, this.totalDamageDealt - this.lastSampleDamage);
      timeline.push({
        timeSec: Math.max(tail.timeSec + (this.elapsedSec > tail.timeSec ? 1 : 0), Math.round(this.elapsedSec)),
        label: formatMatchDuration(Math.max(1, this.elapsedSec)),
        damageTotal: this.totalDamageDealt,
        healingTotal: this.healingReceived,
        intervalDps: Math.round(intervalDmg / dt),
      });
    }

    return {
      durationSec,
      totalDamageDealt: safeTotal,
      partyDamage: this.partyDamage.size
        ? Array.from(this.partyDamage, ([name, damage]) => ({ name, damage }))
        : undefined,
      overallDps,
      healingReceived: this.healingReceived,
      damageTaken: this.damageTaken,
      peakBurstDamage: this.peakBurstDamage,
      skillBreakdown,
      timeline,
    };
  }
}
