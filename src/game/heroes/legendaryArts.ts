import type { SkillExtraIcon, Vec2 } from '../types';
import type { LegendaryHeroId } from '../features/rescueMode';

export const LEGENDARY_ART = { energy: 30, cooldown: 8, windup: 0.46, recovery: 0.18 } as const;

export const LEGENDARY_KITS = {
  ruanguang: {
    icon: 'shield',
    name: 'NHẬT CHẤN',
    detail: 'Dậm kích, phá 60 điểm Giáp Thế trong bán kính 3 m.',
  },
  onukatome: {
    icon: 'crosshair',
    name: 'XUYÊN NGUYỆT',
    detail: 'Bắn xuyên 12 m theo hướng ngắm. Chí mạng từ 6 m.',
  },
  shurunji: {
    icon: 'sword',
    name: 'ẢNH TRẢM',
    detail: 'Lướt chém 4 m. Tăng 25% sát thương lên mục tiêu còn tối đa 45% máu.',
  },
  mogolle: {
    icon: 'sparkle',
    name: 'HẤP TINH',
    detail: 'Gom địch trong bán kính 2,6 m quanh điểm ngắm cách tối đa 7 m. Trùm chỉ bị làm chậm.',
  },
} as const satisfies Record<LegendaryHeroId, {
  icon: SkillExtraIcon;
  name: string; detail: string;
}>;

export function artDescription(id: LegendaryHeroId): string {
  const kit = LEGENDARY_KITS[id];
  return `${kit.name} · ${LEGENDARY_ART.energy} NL · ${LEGENDARY_ART.cooldown}s — ${kit.detail}`;
}

// World coordinates are frozen on press. The warning and hit share this exact shape.
export interface ArtZone {
  id: LegendaryHeroId;
  x: number; y: number;
  endX: number; endY: number;
  radius: number;
}

export function aimArt(id: LegendaryHeroId, x: number, y: number, facing: number, aim: Vec2, left: number, right: number): ArtZone {
  const clampX = (n: number) => Math.max(left, Math.min(right, n));
  const dx = aim.x - x, dy = aim.y - y;
  const distance = Math.hypot(dx, dy);
  const ux = distance ? dx / distance : facing;
  const uy = distance ? dy / distance : 0;
  if (id === 'onukatome') return { id, x, y, endX: x + ux * 600, endY: y + uy * 600, radius: 30 };
  if (id === 'shurunji') return { id, x, y, endX: clampX(x + facing * 200), endY: y, radius: 52 };
  if (id === 'mogolle') {
    x = clampX(x + ux * Math.min(350, distance));
    y += uy * Math.min(350, distance);
  }
  return { id, x, y, endX: x, endY: y, radius: id === 'mogolle' ? 130 : 150 };
}

export function artHits(zone: ArtZone, x: number, y: number): boolean {
  const dx = zone.endX - zone.x, dy = zone.endY - zone.y;
  const px = x - zone.x, py = y - zone.y;
  const len = dx * dx + dy * dy;
  if (!len) return px * px + py * py <= zone.radius ** 2;
  const along = px * dx + py * dy;
  return along >= 0 && along <= len && (px * dy - py * dx) ** 2 <= zone.radius ** 2 * len;
}
