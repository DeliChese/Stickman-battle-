import type { CharacterSkillSummary, CoinZone } from '../types';
import type { SkillDamageBucket } from './matchSummary';

export function shortSkillLabel(text: string | undefined, fallback: string): string {
  if (!text) return fallback;
  const cleaned = text.includes('—') ? text.split('—')[0] : text.split(':')[0];
  const head = cleaned?.replace(/\s*\([^)]*\)\s*$/g, '').trim() || '';
  if (!head || head.length > 24 || (!text.includes('—') && !text.includes(':'))) {
    return fallback;
  }
  return head;
}

export function buildMatchSummaryLabels(
  skills?: CharacterSkillSummary | null
): Partial<Record<SkillDamageBucket, string>> {
  return {
    basic: shortSkillLabel(skills?.basic, 'Đánh thường'),
    skillE: `[E] ${shortSkillLabel(skills?.skillE, 'Kỹ năng')}`,
    skillQ: `[Q] ${shortSkillLabel(skills?.skillQ, 'Chiêu cuối')}`,
    skillSpecial: 'Phản đòn / [R] / [F]',
    passiveProc: `Nội tại · ${shortSkillLabel(skills?.passive, 'Hiệu ứng')}`,
  };
}

export function computeEffectiveArmorValue(params: {
  baseArmor: number;
  relicBonusArmor: number;
  heroBonusArmor: number;
  tfBonusPct: number;
  corrosionActive: boolean;
  corrosionMult: number;
  inToxicCloud: boolean;
  toxicDefPenalty: number;
}): number {
  const base = params.baseArmor + params.relicBonusArmor + params.heroBonusArmor;
  const tfBonus = params.tfBonusPct > 0 ? Math.round(base * params.tfBonusPct) : 0;
  const toxicMult = params.inToxicCloud ? 1 - params.toxicDefPenalty : 1;
  const corrosionMult = params.corrosionActive ? params.corrosionMult : 1;
  return (base + tfBonus) * corrosionMult * toxicMult;
}

export function computeEffectiveMagicArmorValue(params: {
  baseMagicArmor: number;
  relicBonusMagicArmor: number;
  heroBonusMagicArmor: number;
  corrosionActive: boolean;
  corrosionMult: number;
}): number {
  const total = params.baseMagicArmor + params.relicBonusMagicArmor + params.heroBonusMagicArmor;
  return total * (params.corrosionActive ? params.corrosionMult : 1);
}

export function mitigateArmorDamageBonus(
  damage: number,
  currentArmor: number,
  bonusArmor: number
): number {
  if (damage <= 0 || bonusArmor <= 0) return damage;
  return Math.max(1, Math.round((damage * (100 + currentArmor)) / (100 + currentArmor + bonusArmor)));
}

export function computeLedgeKnockbackScale(
  rawVx: number,
  rawVy: number,
  onElevatedSurface: boolean,
  distToEdge: number,
  isVoidMode: boolean
): { vx: number; vy: number } {
  if (!onElevatedSurface || distToEdge > 76) {
    return { vx: rawVx, vy: rawVy };
  }
  const edgeFactor = Math.max(0, Math.min(1, distToEdge / 76));
  const horizScale = 0.36 + edgeFactor * 0.22;
  const vertScale = isVoidMode ? 0.52 : 0.72;
  return {
    vx: rawVx * horizScale,
    vy: rawVy < 0 ? rawVy * vertScale : rawVy,
  };
}

export interface CoinAngleResult {
  deg: number;
  zone: CoinZone;
  reflectDirX: number;
  reflectDirY: number;
}

/** Evaluates Denrai's spinning coin angle (0..180 deg) -> zone + reflection direction vector. */
export function evaluateDenraiCoinZone(params: {
  spinAngle: number;
  coinX: number;
  coinY: number;
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  nearestEnemyPos: { x: number; y: number } | null;
}): CoinAngleResult {
  const deg = (((params.spinAngle * 180) / Math.PI) % 180 + 180) % 180;

  // 72°..108° = GREEN PERFECT ZONE (aims cleanly at enemy)
  if (deg >= 72 && deg <= 108) {
    if (params.nearestEnemyPos) {
      const dx = params.nearestEnemyPos.x - params.coinX;
      const dy = params.nearestEnemyPos.y - 48 - params.coinY;
      const len = Math.hypot(dx, dy) || 1;
      return { deg, zone: 'perfect', reflectDirX: dx / len, reflectDirY: dy / len };
    }
    return { deg, zone: 'perfect', reflectDirX: params.playerFacing, reflectDirY: 0.15 };
  }

  // 0°..28° or 152°..180° = RED SELF-RICOCHET DANGER ZONE (reflects straight back at Denrai)
  if (deg < 28 || deg > 152) {
    const dx = params.playerX - params.coinX;
    const dy = params.playerY - 50 - params.coinY;
    const len = Math.hypot(dx, dy) || 1;
    return { deg, zone: 'danger', reflectDirX: dx / len, reflectDirY: dy / len };
  }

  // 28°..72° or 108°..152° = AMBER DEFLECT ZONE (angled bounce)
  const offset = deg < 72 ? (deg - 72) / 44 : (deg - 108) / 44;
  const baseAngle = params.playerFacing === 1 ? 0 : Math.PI;
  const bounceAngle = baseAngle + offset * 1.15 * params.playerFacing;
  return {
    deg,
    zone: 'deflect',
    reflectDirX: Math.cos(bounceAngle),
    reflectDirY: Math.sin(bounceAngle),
  };
}
