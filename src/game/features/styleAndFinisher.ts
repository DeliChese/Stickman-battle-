import { Graphics } from 'pixi.js';
import { StyleHudState, StyleRankGrade } from '../types';

export const STYLE_GRADES: StyleRankGrade[] = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];

export interface StyleTierSpec {
  grade: StyleRankGrade;
  minScore: number;
  maxScore: number;
  decayPerSec: number;
  soulsBonusPct: number;
  energyBonusPct: number;
  titleVi: string;
  accentHex: string;
}

export const STYLE_TIER_SPECS: Record<StyleRankGrade, StyleTierSpec> = {
  D: {
    grade: 'D',
    minScore: 0,
    maxScore: 95,
    decayPerSec: 12,
    soulsBonusPct: 0,
    energyBonusPct: 0,
    titleVi: 'Khởi Động',
    accentHex: '#94a3b8',
  },
  C: {
    grade: 'C',
    minScore: 95,
    maxScore: 210,
    decayPerSec: 18,
    soulsBonusPct: 0,
    energyBonusPct: 0,
    titleVi: 'Gọn Gàng',
    accentHex: '#38bdf8',
  },
  B: {
    grade: 'B',
    minScore: 210,
    maxScore: 350,
    decayPerSec: 25,
    soulsBonusPct: 10,
    energyBonusPct: 5,
    titleVi: 'Tàn Bạo',
    accentHex: '#22c55e',
  },
  A: {
    grade: 'A',
    minScore: 350,
    maxScore: 520,
    decayPerSec: 34,
    soulsBonusPct: 15,
    energyBonusPct: 8,
    titleVi: 'Vô Song',
    accentHex: '#f59e0b',
  },
  S: {
    grade: 'S',
    minScore: 520,
    maxScore: 710,
    decayPerSec: 46,
    soulsBonusPct: 25,
    energyBonusPct: 12,
    titleVi: 'Sát Thần',
    accentHex: '#f97316',
  },
  SS: {
    grade: 'SS',
    minScore: 710,
    maxScore: 890,
    decayPerSec: 60,
    soulsBonusPct: 50,
    energyBonusPct: 18,
    titleVi: 'Tuyệt Kỹ',
    accentHex: '#ec4899',
  },
  SSS: {
    grade: 'SSS',
    minScore: 890,
    maxScore: 1050,
    decayPerSec: 76,
    soulsBonusPct: 100,
    energyBonusPct: 25,
    titleVi: 'SAKUGA TỐI THƯỢNG',
    accentHex: '#f43f5e',
  },
};

export function compareStyleGrades(a: StyleRankGrade, b: StyleRankGrade): number {
  return STYLE_GRADES.indexOf(a) - STYLE_GRADES.indexOf(b);
}

export interface FinisherSequenceState {
  active: boolean;
  timer: number;
  duration: number;
  targetId: string;
  targetX: number;
  targetY: number;
  heroAccent: number;
  heroName: string;
  targetName: string;
  phaseTriggered: [boolean, boolean, boolean, boolean];
}

export interface ImpactFrameState {
  timer: number;
  duration: number;
  inverted: boolean;
  slashAngle: number;
  accentColor: number;
}

export interface FinisherCandidate {
  id: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isStunned: boolean;
}

export class StyleAndFinisherManager {
  public score = 0;
  public grade: StyleRankGrade = 'D';
  public peakGrade: StyleRankGrade = 'D';
  public lastTag: string | null = null;
  public staleMoveWarning = false;
  public wallCrashes = 0;
  public finishersLanded = 0;

  private recentMoves: string[] = [];
  private idleGraceTimer = 0;
  private tagClearTimer = 0;
  private staleClearTimer = 0;

  // Sakuga Impact Frame overlay state
  public impactFrame: ImpactFrameState = {
    timer: 0,
    duration: 0.08,
    inverted: true,
    slashAngle: -0.35,
    accentColor: 0xffffff,
  };

  // Cinematic Finisher state
  public finisher: FinisherSequenceState = {
    active: false,
    timer: 0,
    duration: 1.38,
    targetId: '',
    targetX: 0,
    targetY: 0,
    heroAccent: 0xf97316,
    heroName: '',
    targetName: '',
    phaseTriggered: [false, false, false, false],
  };

  public readyTarget: FinisherCandidate | null = null;

  public reset(startingGrade: StyleRankGrade = 'D'): void {
    const startScore = STYLE_TIER_SPECS[startingGrade].minScore + (startingGrade === 'D' ? 0 : 25);
    this.score = startScore;
    this.grade = startingGrade;
    this.peakGrade = startingGrade;
    this.lastTag = null;
    this.staleMoveWarning = false;
    this.wallCrashes = 0;
    this.finishersLanded = 0;
    this.recentMoves = [];
    this.idleGraceTimer = 2.5;
    this.tagClearTimer = 0;
    this.staleClearTimer = 0;
    this.impactFrame.timer = 0;
    this.finisher.active = false;
    this.finisher.timer = 0;
    this.readyTarget = null;
  }

  public getGradeIndex(): number {
    return STYLE_GRADES.indexOf(this.grade);
  }

  public getCurrentSpec(): StyleTierSpec {
    return STYLE_TIER_SPECS[this.grade];
  }

  public getEnergyGainMult(): number {
    return 1 + this.getCurrentSpec().energyBonusPct / 100;
  }

  public getSoulsBonusMult(): number {
    return 1 + STYLE_TIER_SPECS[this.peakGrade].soulsBonusPct / 100;
  }

  /**
   * Registers a player combat action with Hardcore Stale Move Detection.
   * Returns true if the player just promoted to a new Style Rank tier!
   */
  public registerMove(
    moveKey: string,
    basePoints: number,
    tagLabel: string,
    ignoreStale = false
  ): { promoted: boolean; newGrade: StyleRankGrade; stale: boolean } {
    const prevGrade = this.grade;
    let mult = 1.0;
    let stale = false;

    if (!ignoreStale) {
      const repeats = this.recentMoves.filter((m) => m === moveKey).length;
      if (repeats >= 3) {
        mult = 0.14;
        stale = true;
      } else if (repeats === 2) {
        mult = 0.36;
        stale = true;
      } else if (repeats === 0 && this.recentMoves.length >= 2) {
        mult = 1.24; // Fresh move variety bonus!
      }
      this.recentMoves.push(moveKey);
      if (this.recentMoves.length > 4) this.recentMoves.shift();
    }

    const gained = Math.max(2, Math.round(basePoints * mult));
    this.score = Math.min(1050, this.score + gained);
    this.idleGraceTimer = 2.35;
    this.lastTag = stale ? `LẶP CHIÊU · ${tagLabel}` : tagLabel;
    this.tagClearTimer = 2.1;
    if (stale) {
      this.staleMoveWarning = true;
      this.staleClearTimer = 1.6;
    }

    this.recomputeGrade();
    const promoted = STYLE_GRADES.indexOf(this.grade) > STYLE_GRADES.indexOf(prevGrade);
    return { promoted, newGrade: this.grade, stale };
  }

  /**
   * Hardcore Penalty: Taking direct damage immediately drops 2 full Style tiers!
   */
  public onPlayerHit(): { dropped: boolean; newGrade: StyleRankGrade } {
    if (this.finisher.active) return { dropped: false, newGrade: this.grade };
    const idx = STYLE_GRADES.indexOf(this.grade);
    const nextIdx = Math.max(0, idx - 2);
    const nextGrade = STYLE_GRADES[nextIdx];
    const dropped = nextIdx < idx;
    this.grade = nextGrade;
    this.score = nextIdx === 0 ? 0 : STYLE_TIER_SPECS[nextGrade].minScore + 18;
    this.lastTag = dropped ? 'DÍNH ĐÒN · TỤT 2 BẬC!' : 'DÍNH ĐÒN!';
    this.tagClearTimer = 1.8;
    this.idleGraceTimer = 0.8;
    return { dropped, newGrade: this.grade };
  }

  public triggerImpactFrame(duration = 0.085, inverted = true, slashAngle = -0.32, accentColor = 0xffffff): void {
    this.impactFrame.duration = duration;
    this.impactFrame.timer = duration;
    this.impactFrame.inverted = inverted;
    this.impactFrame.slashAngle = slashAngle;
    this.impactFrame.accentColor = accentColor;
  }

  public evaluateFinisherCandidate(
    playerX: number,
    playerY: number,
    candidates: FinisherCandidate[],
    executionVowActive = false
  ): FinisherCandidate | null {
    if (this.finisher.active) return null;
    const minGradeIdx = executionVowActive ? 2 : 3; // B with Execution Vow, A normally!
    const currentIdx = this.getGradeIndex();

    let best: FinisherCandidate | null = null;
    let bestDist = Infinity;

    for (const c of candidates) {
      if (c.hp <= 0 || c.maxHp <= 0) continue;
      const ratio = c.hp / c.maxHp;
      const neededIdx = c.isBoss ? Math.max(2, minGradeIdx - 1) : minGradeIdx;
      if (currentIdx < neededIdx) continue;

      const hpThreshold = c.isStunned ? 0.26 : c.isBoss ? 0.17 : 0.22;
      const eligibleTarget = c.isBoss || c.maxHp >= 145 || candidates.length === 1;
      if (!eligibleTarget || ratio > hpThreshold) continue;

      const dist = Math.hypot(c.x - playerX, c.y - playerY);
      if (dist <= 460 && dist < bestDist) {
        best = c;
        bestDist = dist;
      }
    }

    this.readyTarget = best;
    return best;
  }

  public startFinisher(
    target: FinisherCandidate,
    heroName: string,
    heroAccent: number
  ): boolean {
    if (this.finisher.active) return false;
    this.finisher = {
      active: true,
      timer: 0,
      duration: 1.38,
      targetId: target.id,
      targetX: target.x,
      targetY: target.y,
      heroAccent,
      heroName,
      targetName: target.name,
      phaseTriggered: [false, false, false, false],
    };
    this.readyTarget = null;
    this.finishersLanded++;
    this.triggerImpactFrame(0.1, true, -0.42, heroAccent);
    return true;
  }

  public update(dt: number): void {
    if (this.impactFrame.timer > 0) {
      this.impactFrame.timer = Math.max(0, this.impactFrame.timer - dt);
    }

    if (this.tagClearTimer > 0) {
      this.tagClearTimer -= dt;
      if (this.tagClearTimer <= 0) this.lastTag = null;
    }

    if (this.staleClearTimer > 0) {
      this.staleClearTimer -= dt;
      if (this.staleClearTimer <= 0) this.staleMoveWarning = false;
    }

    if (this.finisher.active) {
      this.finisher.timer += dt;
      return;
    }

    if (this.idleGraceTimer > 0) {
      this.idleGraceTimer -= dt;
    } else if (this.score > 0) {
      const decay = this.getCurrentSpec().decayPerSec;
      this.score = Math.max(0, this.score - decay * dt);
      this.recomputeGrade();
    }
  }

  private recomputeGrade(): void {
    let found: StyleRankGrade = 'D';
    for (const g of STYLE_GRADES) {
      if (this.score >= STYLE_TIER_SPECS[g].minScore) {
        found = g;
      }
    }
    this.grade = found;
    if (compareStyleGrades(this.grade, this.peakGrade) > 0) {
      this.peakGrade = this.grade;
    }
  }

  /**
   * Renders Sakuga Impact Frame (high-contrast monochrome black/white + ink cleave)
   * and Finisher letterbox / slash choreography directly on the top screen Graphics layer.
   */
  public renderScreenOverlay(g: Graphics, width: number, height: number): void {
    // 1. Finisher widescreen letterbox + dramatic ink cleave line
    if (this.finisher.active) {
      const t = Math.min(1, this.finisher.timer / this.finisher.duration);
      const barH = Math.round(height * 0.125 * Math.min(1, t * 5));
      g.rect(0, 0, width, barH).fill({ color: 0x04050b, alpha: 0.96 });
      g.rect(0, height - barH, width, barH).fill({ color: 0x04050b, alpha: 0.96 });
      g.moveTo(0, barH).lineTo(width, barH).stroke({ width: 2, color: this.finisher.heroAccent, alpha: 0.78 });
      g.moveTo(0, height - barH)
        .lineTo(width, height - barH)
        .stroke({ width: 2, color: this.finisher.heroAccent, alpha: 0.78 });

      // Diagonal screen-splitting Sakuga cut on final climax (t >= 0.62)
      if (t >= 0.62) {
        const cutAlpha = Math.max(0, 1 - (t - 0.62) / 0.36);
        const cx = width * 0.5;
        const cy = height * 0.5;
        const dx = Math.cos(-0.28) * width * 0.8;
        const dy = Math.sin(-0.28) * width * 0.8;
        g.moveTo(cx - dx, cy - dy)
          .lineTo(cx + dx, cy + dy)
          .stroke({ width: 32 * cutAlpha, color: this.finisher.heroAccent, alpha: 0.52 * cutAlpha });
        g.moveTo(cx - dx, cy - dy)
          .lineTo(cx + dx, cy + dy)
          .stroke({ width: 10 * cutAlpha, color: 0xffffff, alpha: 0.98 * cutAlpha });
      }
    }

    // 2. Monochrome Anime Sakuga Impact Frame!
    if (this.impactFrame.timer > 0) {
      const ratio = this.impactFrame.timer / this.impactFrame.duration;
      const isWhitePhase = this.impactFrame.inverted ? ratio > 0.45 : ratio <= 0.45;
      const bg = isWhitePhase ? 0xf8fafc : 0x05060b;
      const ink = isWhitePhase ? 0x05060b : 0xf8fafc;

      g.rect(0, 0, width, height).fill({ color: bg, alpha: 0.76 * Math.min(1, ratio * 2.2) });

      // Dramatic anime speed-lines radiating from screen center
      const cx = width * 0.5;
      const cy = height * 0.5;
      const rayCount = 16;
      for (let i = 0; i < rayCount; i++) {
        const a = (i / rayCount) * Math.PI * 2 + this.impactFrame.slashAngle;
        const rInner = 110 + (i % 3) * 35;
        const rOuter = Math.max(width, height) * 0.85;
        g.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner)
          .lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter)
          .stroke({ width: i % 2 === 0 ? 5 : 2.2, color: ink, alpha: 0.82 * ratio });
      }

      // Main diagonal ink slash cleave
      const sx = Math.cos(this.impactFrame.slashAngle) * width * 0.75;
      const sy = Math.sin(this.impactFrame.slashAngle) * width * 0.75;
      g.moveTo(cx - sx, cy - sy)
        .lineTo(cx + sx, cy + sy)
        .stroke({ width: 18 * ratio, color: this.impactFrame.accentColor, alpha: 0.75 });
      g.moveTo(cx - sx, cy - sy)
        .lineTo(cx + sx, cy + sy)
        .stroke({ width: 7 * ratio, color: ink, alpha: 0.95 });
    }
  }

  public getHudSnapshot(): StyleHudState {
    const spec = this.getCurrentSpec();
    const span = Math.max(1, spec.maxScore - spec.minScore);
    const progress = Math.max(0, Math.min(1, (this.score - spec.minScore) / span));
    return {
      grade: this.grade,
      score: Math.round(this.score),
      gradeProgress: progress,
      peakGrade: this.peakGrade,
      lastTag: this.lastTag,
      staleMoveWarning: this.staleMoveWarning,
      soulsBonusPct: spec.soulsBonusPct,
      energyBonusPct: spec.energyBonusPct,
      wallCrashes: this.wallCrashes,
      finishersLanded: this.finishersLanded,
    };
  }
}
