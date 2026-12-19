import { Container, Graphics } from 'pixi.js';
import obsidianFoundryBg from '../assets/images/obsidian_foundry_arena_1797435629451.jpg';
import astralVoidSpireBg from '../assets/images/astral_void_spire_arena_1797435629784.jpg';
import { ArenaParallaxBackdrop } from './render/arenaParallax';
import { ArenaThemeId } from './types';
import { aodawaGroundProfile, aodawaStoneHeight, type AodawaStoneStep } from './heroes/aodawa';

export const PIXELS_PER_METER = 50;
export const MAP_LENGTH_METERS = 100;

export interface ArenaThemeMeta {
  id: ArenaThemeId;
  name: string;
  subtitle: string;
  accentHex: string;
  imageUrl: string;
  tint: number;
  floorLineColor: number;
  emberColors: [number, number];
  particleStyle: 'ember' | 'petal' | 'spark' | 'ash' | 'star';
  tierSummary: string;
  pillarEffectSummary: string;
  hazardSummary: string;
  jumpPadSummary: string;
  movingPlatformSummary: string;
  explosivePropSummary: string;
  difficultyLabel: string;
}

export const ARENA_THEMES: ArenaThemeMeta[] = [
  {
    id: 'crimson_moon',
    name: 'ĐÊM TRĂNG ĐỎ',
    subtitle: 'Đền cổ trăng huyết',
    accentHex: '#f97316',
    imageUrl: '/backgrounds/crimson_moon.jpg',
    tint: 0xffffff,
    floorLineColor: 0xf97316,
    emberColors: [0xff6b2b, 0xfef08a],
    particleStyle: 'ember',
    tierSummary: '2 tầng mái đền & cầu trượt',
    pillarEffectSummary: 'Trụ đèn vỡ nổ đốt lửa xung quanh',
    hazardSummary: 'Xung Nguyệt Thực tăng nhịp trận',
    jumpPadSummary: 'Ấn Bật phóng lên mái tầng 2',
    movingPlatformSummary: 'Cầu gỗ trượt ngang',
    explosivePropSummary: 'Thùng Hỏa Dược nổ 220px & đốt 3.5s',
    difficultyLabel: 'Map 1 · Khởi Đầu',
  },
  {
    id: 'sakura_ruins',
    name: 'RỪNG ANH ĐÀO',
    subtitle: 'Chiều nắng ấm · Cánh hoa bay',
    accentHex: '#f472b6',
    imageUrl: '/backgrounds/crimson_moon.jpg',
    tint: 0xfbcfe8,
    floorLineColor: 0xf472b6,
    emberColors: [0xf472b6, 0x86efac],
    particleStyle: 'petal',
    tierSummary: '2 tầng Torii & bè gió',
    pillarEffectSummary: 'Trụ gỗ vỡ tạo lốc hoa hất tung',
    hazardSummary: 'Gió nâng · Thiên tai mỗi 12s (báo trước 2s, suy yếu 6s)',
    jumpPadSummary: 'Đài Gió phóng mở Air Combo',
    movingPlatformSummary: 'Bè Anh Đào lướt ngang',
    explosivePropSummary: 'Lồng Đèn nổ hất tung bầy địch',
    difficultyLabel: 'Map 2 · Cơ Động',
  },
  {
    id: 'thunder_citadel',
    name: 'ĐỈNH LÔI ĐÀI CỔ',
    subtitle: 'Bão sét cổ đại',
    accentHex: '#38bdf8',
    imageUrl: '/backgrounds/thunder_citadel.jpg',
    tint: 0xffffff,
    floorLineColor: 0x38bdf8,
    emberColors: [0x38bdf8, 0xe0f2fe],
    particleStyle: 'spark',
    tierSummary: '2 tầng phù văn & ray từ trường',
    pillarEffectSummary: 'Trụ thu lôi vỡ phóng sét lan 3 địch',
    hazardSummary: 'Sét trời theo cột báo · Thiên tai mỗi 12s, suy yếu 6s',
    jumpPadSummary: 'Bệ Từ Trường phóng lên tầng đỉnh',
    movingPlatformSummary: 'Phiến Ray Điện trượt nhanh',
    explosivePropSummary: 'Cuộn Lôi nổ giật sét & choáng 1.4s',
    difficultyLabel: 'Map 3 · Nguy Hiểm',
  },
  {
    id: 'obsidian_foundry',
    name: 'HẦM LÒ HUYẾT THIẾT',
    subtitle: 'Xưởng rèn dung nham',
    accentHex: '#ef4444',
    imageUrl: obsidianFoundryBg,
    tint: 0xffffff,
    floorLineColor: 0xef4444,
    emberColors: [0xef4444, 0xfbbf24],
    particleStyle: 'ash',
    tierSummary: '2 tầng cầu thép & thang nâng',
    pillarEffectSummary: 'Vạc dung nham vỡ tạo vũng lửa 5.5s',
    hazardSummary: 'Cột lửa phun · Thiên tai mỗi 12s, suy yếu 6s',
    jumpPadSummary: 'Van Hơi thổi lên cầu thép cao',
    movingPlatformSummary: 'Thang Thép nâng hạ giữa 2 tầng',
    explosivePropSummary: 'Lõi Dung Nham nổ tạo vũng lửa',
    difficultyLabel: 'Map 4 · Khắc Nghiệt',
  },
  {
    id: 'astral_void_spire',
    name: 'THÁP HƯ KHÔNG',
    subtitle: 'Đá bay có mặt dốc · Vực không đáy (3 mạng)',
    accentHex: '#a855f7',
    imageUrl: astralVoidSpireBg,
    tint: 0xffffff,
    floorLineColor: 0xc084fc,
    emberColors: [0xc084fc, 0xfde047],
    particleStyle: 'star',
    tierSummary: 'Đá bay dốc trôi chậm · 3 tầng không trung',
    pillarEffectSummary: 'Không có sàn phẳng · rơi vực mất 1 mạng (3 mạng/màn)',
    hazardSummary: 'Sét Boss mỗi 10s, ST ×3, trúng cấm hồi sinh hết map · Thiên tai 12s',
    jumpPadSummary: 'Cổng Tinh Tú gắn trên đá bay phóng lên tầng cao',
    movingPlatformSummary: 'Đá dày hơn · Sét lần 1 nứt, lần 2 vỡ mất chỗ đứng & che chắn',
    explosivePropSummary: 'Cầu Hư Không trôi theo đá · +22 NL Q',
    difficultyLabel: 'Map 5 · Cực Hạn',
  },
];

interface AmbientEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  colorIdx: 0 | 1;
}

export class ArenaScene {
  public readonly root = new Container();
  private readonly parallax: ArenaParallaxBackdrop;
  private readonly floorLayer = new Graphics();
  private readonly emberLayer = new Graphics();

  private theme: ArenaThemeMeta = ARENA_THEMES[0];
  private embers: AmbientEmber[] = [];
  private stoneSteps: readonly AodawaStoneStep[] = [];

  public readonly groundY = 560;
  public readonly arenaLeft = 0;
  public readonly arenaRight = MAP_LENGTH_METERS * PIXELS_PER_METER; // 5000px = 100 meters!

  constructor() {
    this.parallax = new ArenaParallaxBackdrop(this.groundY);
    this.emberLayer.blendMode = 'add';

    this.root.addChild(this.parallax.root);
    this.root.addChild(this.floorLayer);
    this.root.addChild(this.emberLayer);

    for (let i = 0; i < 120; i++) {
      this.embers.push({
        x: this.arenaLeft + Math.random() * (this.arenaRight - this.arenaLeft),
        y: Math.random() * this.groundY,
        vx: -14 + Math.random() * 28,
        vy: -14 - Math.random() * 34,
        size: 1.4 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        colorIdx: Math.random() < 0.72 ? 0 : 1,
      });
    }

    this.setTheme('crimson_moon');
  }

  public getThemeId(): ArenaThemeId {
    return this.theme.id;
  }

  public getThemeMeta(): ArenaThemeMeta {
    return this.theme;
  }

  public setTheme(themeId: ArenaThemeId): void {
    const found = ARENA_THEMES.find((t) => t.id === themeId) ?? ARENA_THEMES[0];
    this.theme = found;
    this.emberLayer.blendMode = found.id === 'sakura_ruins' ? 'normal' : 'add';
    this.parallax.setTheme(found.id);
    this.drawFloor();
  }

  public setOverrideScene(scene: 'enader_city' | null): void {
    this.parallax.setOverrideScene(scene);
  }

  public getOverrideScene(): 'enader_city' | null {
    return this.parallax.getOverrideScene();
  }

  public setFlatFloorVisible(visible: boolean): void {
    this.floorLayer.visible = visible;
  }

  public setStoneSteps(steps: readonly AodawaStoneStep[]): void {
    if (steps.length === this.stoneSteps.length && steps.every((step, i) => {
      const before = this.stoneSteps[i];
      return step.left === before.left && step.right === before.right && step.height === before.height && step.index === before.index;
    })) return;
    this.stoneSteps = steps;
    this.drawFloor();
  }

  public resize(_width: number, _height: number): void {
    // Parallax spans cover full ultra-wide & zoomed-out ranges cleanly without redraw.
  }

  private drawFloor(): void {
    const fl = this.floorLayer;
    fl.clear();
    const isDaytimeSakura = this.theme.id === 'sakura_ruins';
    const lineCol = this.theme.floorLineColor;
    const baseFill = isDaytimeSakura ? 0x2a1d26 : 0x090810;
    const topStripFill = isDaytimeSakura ? 0x452d3a : 0x191628;
    const gridMinorCol = isDaytimeSakura ? 0xf9a8d4 : 0x4338ca;

    const left = this.arenaLeft - 1100;
    const right = this.arenaRight + 1100;
    const bottom = this.groundY + 560;
    const profile = aodawaGroundProfile(left, right, this.stoneSteps, () => this.groundY);
    fl.poly([...profile.flatMap(({ x, y }) => [x, y]), right, bottom, left, bottom]).fill(baseFill);
    for (let i = 0; i < profile.length; i += 2) {
      const a = profile[i];
      const b = profile[i + 1];
      if (Math.min(a.y, b.y) < this.groundY) {
        const width = b.x - a.x;
        const height = this.groundY - (a.y + b.y) / 2;
        fl.poly([a.x, a.y, b.x, b.y, b.x, this.groundY, a.x, this.groundY])
          .fill(isDaytimeSakura ? 0x665047 : 0x35313a);
        fl.poly([a.x, a.y, a.x + width * 0.45, this.groundY - height * 0.42,
          a.x + width * 0.23, this.groundY, a.x, this.groundY]).fill(0x181824);
        fl.moveTo(a.x + width * 0.45, a.y + (b.y - a.y) * 0.45)
          .lineTo(a.x + width * 0.35, this.groundY - height * 0.69)
          .lineTo(a.x + width * 0.59, this.groundY - height * 0.4).lineTo(a.x + width * 0.5, this.groundY)
          .stroke({ width: 2, color: 0xe9ab79, alpha: 0.38 });
      }
      fl.poly([a.x, a.y, b.x, b.y, b.x, b.y + 14, a.x, a.y + 14]).fill(topStripFill);
    }
    fl.moveTo(profile[0].x, profile[0].y);
    for (const point of profile.slice(1)) fl.lineTo(point.x, point.y);
    fl.stroke({ width: 2.6, color: lineCol, alpha: isDaytimeSakura ? 0.72 : 0.55 });

    for (let m = 0; m <= MAP_LENGTH_METERS; m += 5) {
      const gx = this.arenaLeft + m * PIXELS_PER_METER;
      const isMajor = m % 10 === 0;
      fl.moveTo(gx, this.groundY - aodawaStoneHeight(gx, this.stoneSteps))
        .lineTo(gx, this.groundY + (isMajor ? 220 : 120))
        .stroke({
          width: isMajor ? 1.6 : 1.0,
          color: isMajor ? lineCol : gridMinorCol,
          alpha: isMajor ? 0.24 : 0.12,
        });
    }

    for (let row = 1; row <= 4; row++) {
      const ry = this.groundY + row * row * 12;
      fl.moveTo(this.arenaLeft - 700, ry)
        .lineTo(this.arenaRight + 700, ry)
        .stroke({ width: 1, color: gridMinorCol, alpha: 0.12 });
    }

    for (const bx of [this.arenaLeft, this.arenaRight]) {
      fl.rect(bx - 6, this.groundY - 340, 12, 340).fill({ color: lineCol, alpha: 0.28 });
      fl.rect(bx - 2, this.groundY - 340, 4, 340).fill({ color: 0xffffff, alpha: 0.85 });
    }
  }

  private pendingBackdropTime = 0;

  public update(dt: number, cameraX: number, clock: number, draw = true, halfWidth = Infinity): void {
    // Decorative motion can integrate the whole frame in one pass.
    this.pendingBackdropTime += dt;
    if (!draw) return;
    dt = this.pendingBackdropTime;
    this.pendingBackdropTime = 0;
    this.parallax.update(dt, cameraX, clock, halfWidth);

    const g = this.emberLayer;
    g.clear();
    const style = this.theme.particleStyle;
    const isPetal = style === 'petal';
    const isSpark = style === 'spark';
    const isStar = style === 'star';
    const isAsh = style === 'ash';

    for (const e of this.embers) {
      if (isPetal) {
        // Daytime cherry blossom petals & drifting grass/leaf blades carried by warm breeze
        e.x += (Math.sin(clock * 1.4 + e.phase) * 34 + 28) * dt;
        e.y += (24 + e.size * 6) * dt;
        if (e.y > this.groundY - 2) {
          e.y = -40;
          e.x = this.arenaLeft + Math.random() * (this.arenaRight - this.arenaLeft);
        }
        if (e.x > this.arenaRight + 100) e.x = this.arenaLeft - 80;
      } else if (isStar) {
        e.x += Math.sin(clock * 0.9 + e.phase) * 14 * dt;
        e.y += Math.cos(clock * 1.1 + e.phase) * 10 * dt;
      } else if (isSpark) {
        // Slanted storm rain-sparks & static flecks
        e.x += (48 + e.vx) * dt;
        e.y += (e.colorIdx === 0 ? 180 + e.size * 30 : e.vy * 1.25) * dt;
        if (e.y > this.groundY - 2 || e.y < -60) {
          e.y = e.colorIdx === 0 ? -40 : this.groundY - 4;
          e.x = this.arenaLeft + Math.random() * (this.arenaRight - this.arenaLeft);
        }
      } else {
        e.x += (e.vx + Math.sin(clock * 1.8 + e.phase) * (isAsh ? 22 : 14)) * dt;
        e.y += (isAsh ? e.vy * 1.15 : e.vy) * dt;
        if (e.y < -60) {
          e.y = this.groundY - 4;
          e.x = this.arenaLeft + Math.random() * (this.arenaRight - this.arenaLeft);
        }
      }

      if (Math.abs(e.x - cameraX) > halfWidth + 20) continue;
      const col = this.theme.emberColors[e.colorIdx];
      const twinkle = 0.45 + 0.55 * Math.sin(clock * 5 + e.phase);
      if (isPetal) {
        if (e.colorIdx === 0) {
          // Pink sakura petal
          g.ellipse(e.x, e.y, e.size * 2.2, e.size * 1.15).fill({
            color: col,
            alpha: 0.72 * (0.6 + 0.4 * twinkle),
          });
        } else {
          // Drifting grass/leaf wisp carried by afternoon wind
          g.moveTo(e.x - e.size * 2.4, e.y + e.size * 0.8)
            .lineTo(e.x + e.size * 2.4, e.y - e.size * 0.8)
            .stroke({ width: 1.5, color: 0x5c8a52, alpha: 0.58 });
        }
      } else if (isStar) {
        g.circle(e.x, e.y, e.size * 0.9).fill({ color: col, alpha: 0.72 * twinkle });
        g.moveTo(e.x - e.size * 2.4, e.y)
          .lineTo(e.x + e.size * 2.4, e.y)
          .stroke({ width: 1, color: col, alpha: 0.45 * twinkle });
      } else if (isSpark && e.colorIdx === 0) {
        // Fine slanted storm drizzle streak
        g.moveTo(e.x, e.y)
          .lineTo(e.x + 5, e.y + 14)
          .stroke({ width: 1.1, color: col, alpha: 0.24 });
      } else {
        g.circle(e.x, e.y, e.size).fill({ color: col, alpha: 0.55 * twinkle });
        g.circle(e.x, e.y, e.size * 2.5).fill({ color: col, alpha: 0.14 * twinkle });
      }
    }
  }
}
