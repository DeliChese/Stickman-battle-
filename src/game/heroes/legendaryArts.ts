import type { SkillExtraIcon, Vec2 } from '../types';
import type { LegendaryHeroId } from '../features/rescueMode';

export const LEGENDARY_ART = { energy: 30, cooldown: 8, windup: 0.46, recovery: 0.18 } as const;

export const LEGENDARY_KITS = {
  ruanguang: {
    icon: 'shield',
    name: 'NHẬT CHẤN',
    detail: 'Dậm kích bùng nổ Hỏa Dương 3,9 m, phá 85 Giáp Thế, gây Choáng 1,35s & thiêu đốt.',
  },
  onukatome: {
    icon: 'crosshair',
    name: 'XUYÊN NGUYỆT',
    detail: 'Giương cung bắn xuyên 19,6 m cực mạnh (Chí mạng từ 5 m), gắn Ghim Nhật Thực & Đóng Băng 1,55s.',
  },
  shurunji: {
    icon: 'sword',
    name: 'ẢNH TRẢM',
    detail: 'Lướt chém đoạn không 6 m (+25% ST kết liễu ≤45% HP) và ẩn mình Tàng Hình 2,8s trên PvE & PvP.',
  },
  mogolle: {
    icon: 'sparkle',
    name: 'HẤP TINH THIÊN HỎA',
    detail: 'Gom địch trong bán kính 3,7 m quanh điểm ngắm 9,6 m, nổ bùng Hỏa Tinh gây Choáng 1,25s & thiêu đốt.',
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
  if (id === 'onukatome') return { id, x, y, endX: x + ux * 980, endY: y + uy * 980, radius: 42 };
  if (id === 'shurunji') return { id, x, y, endX: clampX(x + facing * 300), endY: y, radius: 74 };
  if (id === 'mogolle') {
    x = clampX(x + ux * Math.min(480, distance));
    y += uy * Math.min(480, distance);
  }
  return { id, x, y, endX: x, endY: y, radius: id === 'mogolle' ? 185 : 195 };
}

export function artHits(zone: ArtZone, x: number, y: number): boolean {
  const dx = zone.endX - zone.x, dy = zone.endY - zone.y;
  const px = x - zone.x, py = y - zone.y;
  const len = dx * dx + dy * dy;
  if (!len) return px * px + py * py <= zone.radius ** 2;
  const along = px * dx + py * dy;
  return along >= 0 && along <= len && (px * dy - py * dx) ** 2 <= zone.radius ** 2 * len;
}
