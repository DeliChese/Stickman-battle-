import type { GearStatModifiers } from './gearTypes';

const flat = new Set<keyof GearStatModifiers>(['flatHp', 'armor', 'magicArmor', 'moveSpeedFlat']);
const format = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const labels: Record<keyof GearStatModifiers, string> = {
  flatHp: 'HP', hpPct: 'Máu tối đa', atkPct: 'ATK', armor: 'Giáp', magicArmor: 'Giáp phép',
  critRate: 'Tỉ lệ chí mạng', critDamage: 'Sát thương chí mạng',
  moveSpeedFlat: 'Tốc chạy', moveSpeedPct: 'Tốc chạy', dodgeSpeedPct: 'Tốc né',
  attackSpeedPct: 'Tốc đánh', cdrPct: 'Hồi chiêu', energyGainPct: 'Tích năng lượng',
  lifestealPct: 'Hút máu', armorPenPct: 'Xuyên giáp', magicPenPct: 'Xuyên giáp phép',
  skillHpCostPct: 'Máu hiện tại mất khi dùng chiêu', killHealPct: 'Máu tối đa hồi khi hạ địch',
  openingShieldPct: 'Máu tối đa làm khiên đầu đợt/hiệp',
  lowHpDmgBonus: 'Sát thương khi dưới nửa máu', onHitBurnDps: 'Sát thương đốt mỗi giây trong 2,5 giây',
  onHitSlowSec: 'Làm chậm khi đánh trúng', reflectPct: 'Sát thương trực tiếp phản lại',
  onHitAttackSlowSec: 'Giảm 15% tốc đánh địch khi trúng (Boss: 7,5%)',
  burstMitigationPct: 'Chống sốc sát thương',
  critResistPct: 'Chống CRIT',
  stunResistPct: 'Kháng choáng',
  trueDamageChance: 'Tỉ lệ ST chuẩn',
  hpRegenPctPerSec: 'Hồi máu/giây',
  energyRegenPerSec: 'Hồi NL/Mana/giây',
};

export function gearStatLines(stats: GearStatModifiers): { text: string; negative?: boolean }[] {
  return (Object.entries(stats) as [keyof GearStatModifiers, number][]).flatMap(([key, value]) => {
    if (!value) return [];
    const negative = value < 0 || key === 'skillHpCostPct';
    const isPctPerSec = key === 'hpRegenPctPerSec';
    const isRate = key === 'energyRegenPerSec';
    const isDuration = key === 'onHitSlowSec' || key === 'onHitAttackSlowSec';
    const percent = !flat.has(key) && !isDuration && key !== 'onHitBurnDps' && !isRate;
    const prefix = key === 'cdrPct' || negative ? '−' : '+';
    const amount = format.format(Math.abs(value) * (percent ? 100 : 1));
    const unit = isPctPerSec ? '%/s' : isRate ? '/s' : percent ? '%' : isDuration ? ' giây' : '';
    return [{ text: `${prefix}${amount}${unit} ${labels[key]}`, negative }];
  });
}
