import type { ExpansionMapId } from '../types/mapExpansion';
import { EXPANSION_PALETTES } from './render/expansionBackdrop';
import { Container, Graphics } from 'pixi.js';
import obsidianFoundryBg from '../assets/images/obsidian_foundry_arena_1797435629451.jpg';
import astralVoidSpireBg from '../assets/images/astral_void_spire_arena_1797435629784.jpg';
import { ArenaParallaxBackdrop } from './render/arenaParallax';
import { ArenaThemeId } from './types';
import { aodawaGroundProfile, aodawaStoneHeight, type AodawaStoneStep } from './heroes/aodawa';
import { publicUrl } from '../utils/publicUrl';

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
    imageUrl: publicUrl('backgrounds/crimson_moon.jpg'),
    tint: 0xffffff,
    floorLineColor: 0xf97316,
    emberColors: [0xff6b2b, 0xfef08a],
    particleStyle: 'ember',
    tierSummary: 'Sàn rộng 124m gồ ghề · 0 bệ vướng',
    pillarEffectSummary: '2 trụ đèn hai biên · 3 đèn dầu treo trần áp chế cuồng nộ',
    hazardSummary: 'Trăng Đỏ nổi lên mỗi 22s (8s): Quái & Boss +28% ST, +20% tốc chạy, +22% tốc đánh · 3 hố bùn lầy (-32% tốc) & khói huyết nguyệt',
    jumpPadSummary: 'Không có bệ nhảy · Sàn thoáng tập trung phản đòn & né',
    movingPlatformSummary: 'Không có bệ di động · Chặt đèn dầu treo trần để tạo vũng lửa',
    explosivePropSummary: 'Thùng Hỏa Dược nổ 220px & đốt 3.5s',
    difficultyLabel: 'Bản đồ 1 · Khởi Đầu',
  },
  {
    id: 'sakura_ruins',
    name: 'RỪNG ANH ĐÀO',
    subtitle: 'Chiều nắng ấm · Cánh hoa bay',
    accentHex: '#f472b6',
    imageUrl: publicUrl('backgrounds/crimson_moon.jpg'),
    tint: 0xfbcfe8,
    floorLineColor: 0xf472b6,
    emberColors: [0xf472b6, 0x86efac],
    particleStyle: 'petal',
    tierSummary: 'Sàn rộng 124m đồi dốc · 2 bệ tre đàn hồi hai cánh',
    pillarEffectSummary: 'Trụ gỗ vỡ tạo lốc hoa hất tung',
    hazardSummary: 'Gió mùa đảo chiều mỗi 12s · Lốc Xoáy hoa anh đào di động cuốn tung (Boss miễn hất) · Thiên tai 12s',
    jumpPadSummary: 'Bệ Tre Đàn Hồi tự bật nảy mở Air Combo',
    movingPlatformSummary: 'Không có cầu trượt giữa sân',
    explosivePropSummary: 'Lồng Đèn nổ hất tung bầy địch',
    difficultyLabel: 'Bản đồ 2 · Cơ Động',
  },
  {
    id: 'thunder_citadel',
    name: 'ĐỈNH LÔI ĐÀI CỔ',
    subtitle: 'Bão sét cổ đại',
    accentHex: '#38bdf8',
    imageUrl: publicUrl('backgrounds/thunder_citadel.jpg'),
    tint: 0xffffff,
    floorLineColor: 0x38bdf8,
    emberColors: [0x38bdf8, 0xe0f2fe],
    particleStyle: 'spark',
    tierSummary: 'Sàn rộng 124m bậc thềm cổ · 2 bệ thu lôi hai biên xa',
    pillarEffectSummary: 'Trụ thu lôi vỡ phóng sét lan 3 địch',
    hazardSummary: 'Vũng mưa dẫn sét (Quá Tải +25% ST nhận, -14 NL) · Mưa bão giảm tầm nhìn · Bấm Đỡ để Phản Sét',
    jumpPadSummary: '2 bệ biên né dòng điện mặt đất',
    movingPlatformSummary: 'Không có ray điện che tầm nhìn',
    explosivePropSummary: 'Cuộn Lôi nổ giật sét & choáng 1.4s',
    difficultyLabel: 'Bản đồ 3 · Nguy Hiểm',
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
    tierSummary: 'Sàn rộng 124m rãnh rèn · 0 bệ lơ lửng',
    pillarEffectSummary: 'Vạc dung nham vỡ tạo vũng lửa 5.5s',
    hazardSummary: '2 hố dung nham nắp cầu thép sập + băng chuyền · Động Đất 14s (nhảy né choáng!) & Khói lò rèn',
    jumpPadSummary: 'Dung nham hất tung người & quái lên không trung',
    movingPlatformSummary: '4 đoạn băng chuyền mặt sàn hướng về hố lửa',
    explosivePropSummary: 'Lõi Dung Nham nổ tạo vũng lửa',
    difficultyLabel: 'Bản đồ 4 · Khắc Nghiệt',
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
    hazardSummary: 'Sét Boss mỗi 7s, ST ×3, cấm hồi sinh · Lốc xoáy hư không di động · Thiên tai 12s',
    jumpPadSummary: 'Cổng Tinh Tú gắn trên đá bay phóng lên tầng cao',
    movingPlatformSummary: 'Đá dày hơn · Sét lần 1 nứt, lần 2 vỡ mất chỗ đứng & che chắn',
    explosivePropSummary: 'Cầu Hư Không trôi theo đá · +22 NL Q',
    difficultyLabel: 'Bản đồ 5 · Cực Hạn',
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

  private expansion: ExpansionMapId | null = null;
  private theme: ArenaThemeMeta = ARENA_THEMES[0];
  private embers: AmbientEmber[] = [];
  private stoneSteps: readonly AodawaStoneStep[] = [];
  private elevationFn: ((x: number) => number) | null = null;
  private detailThemeKey: string = 'crimson_moon';
  private detailedFloorEnabled = false;

  public readonly groundY = 560;
  public readonly arenaLeft = 0;
  public arenaRight = MAP_LENGTH_METERS * PIXELS_PER_METER; // 5000px = 100 meters default!

  constructor() {
    this.parallax = new ArenaParallaxBackdrop(this.groundY);
    this.emberLayer.blendMode = 'add';

    this.root.addChild(this.parallax.root);
    this.root.addChild(this.floorLayer);
    this.root.addChild(this.emberLayer);

    this.rebuildEmbers();
    this.setTheme('crimson_moon');
  }

  private rebuildEmbers(): void {
    const span = Math.max(1000, this.arenaRight - this.arenaLeft);
    const count = Math.max(90, Math.min(200, Math.round(120 * (span / 5000))));
    this.embers = [];
    for (let i = 0; i < count; i++) {
      this.embers.push({
        x: this.arenaLeft + Math.random() * span,
        y: Math.random() * this.groundY,
        vx: -14 + Math.random() * 28,
        vy: -14 - Math.random() * 34,
        size: 1.4 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        colorIdx: Math.random() < 0.72 ? 0 : 1,
      });
    }
  }

  public setBattleWidth(widthPx: number): void {
    const nextRight = Math.max(3000, Math.round(widthPx));
    if (this.arenaRight === nextRight) return;
    this.arenaRight = nextRight;
    this.rebuildEmbers();
    this.drawFloor();
  }

  public setFloorElevation(
    fn: ((x: number) => number) | null,
    detailThemeKey?: string,
    detailed = false
  ): void {
    this.elevationFn = fn;
    if (detailThemeKey) this.detailThemeKey = detailThemeKey;
    this.detailedFloorEnabled = detailed;
    this.drawFloor();
  }

  public getGroundYAt(x: number): number {
    return this.groundY + (this.elevationFn ? this.elevationFn(x) : 0);
  }

  public getThemeId(): ArenaThemeId {
    return this.theme.id;
  }

  public getThemeMeta(): ArenaThemeMeta {
    return this.theme;
  }

  public setExpansionBackdrop(id: ExpansionMapId, seed: number): void {
    this.expansion = id;
    this.emberLayer.blendMode = 'add';
    this.parallax.setTheme(id, seed);
    this.drawFloor();
  }

  public setTheme(themeId: ArenaThemeId): void {
    this.expansion = null;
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
    const isDaytimeSakura = !this.expansion && this.theme.id === 'sakura_ruins';
    const key = this.detailedFloorEnabled ? this.detailThemeKey : this.theme.id;
    const lineCol =
      key === 'map6'
        ? 0x38bdf8
        : key === 'map7'
        ? 0xf97316
        : key === 'map8'
        ? 0xc084fc
        : this.theme.floorLineColor;
    const baseFill = isDaytimeSakura
      ? 0x2a1d26
      : key === 'map6'
      ? 0x0a1929
      : key === 'map7'
      ? 0x1a0c0a
      : key === 'map8'
      ? 0x100820
      : 0x090810;
    const midRockFill = isDaytimeSakura
      ? 0x362430
      : key === 'crimson_moon'
      ? 0x231622
      : key === 'thunder_citadel'
      ? 0x152033
      : key === 'obsidian_foundry'
      ? 0x271d1b
      : key === 'map6'
      ? 0x16324f
      : key === 'map7'
      ? 0x2c1614
      : key === 'map8'
      ? 0x211338
      : 0x141224;
    const topStripFill = isDaytimeSakura
      ? 0x4b3341
      : key === 'map6'
      ? 0x21486b
      : key === 'map7'
      ? 0x3d1e18
      : key === 'map8'
      ? 0x2e1a4a
      : 0x191628;
    const gridMinorCol = isDaytimeSakura ? 0xf9a8d4 : 0x4338ca;

    const left = this.arenaLeft - 1100;
    const right = this.arenaRight + 1100;
    const bottom = this.groundY + 560;
    const baseSurfaceY = (x: number) => this.getGroundYAt(x);
    const hasCustomElevation = Boolean(this.elevationFn);

    let profile: { x: number; y: number }[];
    if (hasCustomElevation && this.stoneSteps.length === 0) {
      profile = [];
      const step = 48;
      for (let x = left; x < right; x += step) {
        profile.push({ x, y: baseSurfaceY(x) });
      }
      profile.push({ x: right, y: baseSurfaceY(right) });
    } else {
      profile = aodawaGroundProfile(left, right, this.stoneSteps, baseSurfaceY);
    }

    fl.poly([...profile.flatMap(({ x, y }) => [x, y]), right, bottom, left, bottom]).fill(baseFill);

    // Mid-layer stratified rock/earth band following uneven contours
    if (hasCustomElevation) {
      fl.poly([
        ...profile.flatMap(({ x, y }) => [x, y + 12]),
        ...[...profile].reverse().map(({ x, y }) => [x, y + 60]).flat(),
      ]).fill(midRockFill);
      fl.poly([
        ...profile.flatMap(({ x, y }) => [x, y]),
        ...[...profile].reverse().map(({ x, y }) => [x, y + 14]).flat(),
      ]).fill(topStripFill);
    } else {
      for (let i = 0; i < profile.length; i += 2) {
        const a = profile[i];
        const b = profile[i + 1];
        if (!b) continue;
        if (Math.min(a.y, b.y) < baseSurfaceY(a.x)) {
          const width = b.x - a.x;
          const height = baseSurfaceY(a.x) - (a.y + b.y) / 2;
          fl.poly([a.x, a.y, b.x, b.y, b.x, baseSurfaceY(b.x), a.x, baseSurfaceY(a.x)])
            .fill(isDaytimeSakura ? 0x665047 : 0x35313a);
          fl.poly([a.x, a.y, a.x + width * 0.45, baseSurfaceY(a.x) - height * 0.42,
            a.x + width * 0.23, baseSurfaceY(a.x), a.x, baseSurfaceY(a.x)]).fill(0x181824);
          fl.moveTo(a.x + width * 0.45, a.y + (b.y - a.y) * 0.45)
            .lineTo(a.x + width * 0.35, baseSurfaceY(a.x) - height * 0.69)
            .lineTo(a.x + width * 0.59, baseSurfaceY(a.x) - height * 0.4).lineTo(a.x + width * 0.5, baseSurfaceY(a.x))
            .stroke({ width: 2, color: 0xe9ab79, alpha: 0.38 });
        }
        fl.poly([a.x, a.y, b.x, b.y, b.x, b.y + 14, a.x, a.y + 14]).fill(topStripFill);
      }
    }

    if (profile.length > 0) {
      fl.moveTo(profile[0].x, profile[0].y);
      for (const point of profile.slice(1)) fl.lineTo(point.x, point.y);
      fl.stroke({ width: 2.8, color: lineCol, alpha: isDaytimeSakura ? 0.78 : 0.62 });
    }

    // Meter markers across full arena span (supports widened 6200–7800px maps)
    const totalMeters = Math.round((this.arenaRight - this.arenaLeft) / PIXELS_PER_METER);
    for (let m = 0; m <= totalMeters; m += 5) {
      const gx = this.arenaLeft + m * PIXELS_PER_METER;
      const isMajor = m % 10 === 0;
      const gy = baseSurfaceY(gx) - aodawaStoneHeight(gx, this.stoneSteps);
      fl.moveTo(gx, gy)
        .lineTo(gx, gy + (isMajor ? 220 : 120))
        .stroke({
          width: isMajor ? 1.6 : 1.0,
          color: isMajor ? lineCol : gridMinorCol,
          alpha: isMajor ? 0.22 : 0.11,
        });
    }

    // Rich deterministic zero-collision landscape & floor details across widened PvE arenas
    if (this.detailedFloorEnabled) {
      this.drawDetailedFloorProps(fl, key, lineCol, baseSurfaceY);
    }

    for (let row = 1; row <= 4; row++) {
      const ry = this.groundY + row * row * 12;
      fl.moveTo(this.arenaLeft - 700, ry)
        .lineTo(this.arenaRight + 700, ry)
        .stroke({ width: 1, color: gridMinorCol, alpha: 0.1 });
    }

    for (const bx of [this.arenaLeft, this.arenaRight]) {
      const by = baseSurfaceY(bx);
      fl.rect(bx - 6, by - 340, 12, 340).fill({ color: lineCol, alpha: 0.28 });
      fl.rect(bx - 2, by - 340, 4, 340).fill({ color: 0xffffff, alpha: 0.85 });
    }
  }

  private drawDetailedFloorProps(
    fl: Graphics,
    key: string,
    accent: number,
    baseSurfaceY: (x: number) => number
  ): void {
    const hash = (idx: number) => {
      let h = idx * 374761393 + key.charCodeAt(0) * 668265263;
      h = (h ^ (h >> 13)) * 1274126177;
      return Math.abs((h ^ (h >> 16)) % 1000) / 1000;
    };

    const startX = this.arenaLeft + 180;
    const endX = this.arenaRight - 180;
    let idx = 0;
    for (let x = startX; x <= endX; x += 210) {
      const r = hash(idx++);
      const gy = baseSurfaceY(x);
      const kind = idx % 5;

      // Subsurface flagstone crack / root line (depth feel)
      fl.moveTo(x - 28, gy + 16 + r * 10)
        .lineTo(x + 4, gy + 28 + r * 14)
        .lineTo(x + 32, gy + 19 + r * 12)
        .stroke({ width: 1.5, color: 0x0f172a, alpha: 0.55 });

      if (kind === 0) {
        // Low weathered rock / boulder cluster behind floor line
        const rw = 22 + r * 26;
        const rh = 14 + r * 18;
        const rockCol =
          key === 'map6' ? 0x1e3a5f : key === 'map7' ? 0x291512 : key === 'map8' ? 0x23153a : 0x1e1b29;
        fl.poly([x - rw, gy + 2, x - rw * 0.45, gy - rh, x + rw * 0.5, gy - rh * 0.72, x + rw, gy + 2])
          .fill({ color: rockCol, alpha: 0.85 })
          .stroke({ width: 1.4, color: accent, alpha: 0.25 });
      } else if (kind === 1) {
        // Half-buried broken weapon blade or ancient spear shaft
        const tilt = r > 0.5 ? 16 : -16;
        fl.moveTo(x, gy + 3)
          .lineTo(x + tilt, gy - 44 - r * 20)
          .stroke({ width: 3.2, color: 0x94a3b8, alpha: 0.42 });
        fl.moveTo(x + tilt * 0.28 - 8, gy - 14)
          .lineTo(x + tilt * 0.28 + 8, gy - 18)
          .stroke({ width: 2.2, color: accent, alpha: 0.48 });
      } else if (kind === 2) {
        // Theme landmark silhouette (Lantern / Obelisk / Ice Spire / Forge Vent / Rune Arch)
        if (key === 'crimson_moon' || key === 'sakura_ruins') {
          fl.rect(x - 6, gy - 54, 12, 56).fill({ color: 0x27202c, alpha: 0.7 });
          fl.rect(x - 13, gy - 62, 26, 10).fill({ color: 0x3b2c3d, alpha: 0.78 });
          fl.circle(x, gy - 44, 5).fill({ color: accent, alpha: 0.65 });
        } else if (key === 'obsidian_foundry' || key === 'map7') {
          // Glowing lava crack / iron steam vent
          fl.rect(x - 24, gy - 6, 48, 8).fill({ color: 0x44403c, alpha: 0.85 });
          fl.moveTo(x - 16, gy - 2).lineTo(x + 16, gy - 2).stroke({ width: 3, color: 0xf97316, alpha: 0.65 });
        } else if (key === 'map6') {
          // Jagged ice crystal spire
          fl.poly([x - 14, gy + 2, x - 4, gy - 56 - r * 24, x + 12, gy + 2])
            .fill({ color: 0x38bdf8, alpha: 0.28 })
            .stroke({ width: 1.5, color: 0xe0f2fe, alpha: 0.45 });
        } else {
          // Shattered thunder / void rune obelisk
          fl.poly([x - 11, gy + 2, x - 7, gy - 58 - r * 20, x + 8, gy - 44 - r * 14, x + 11, gy + 2])
            .fill({ color: 0x1e1b35, alpha: 0.72 })
            .stroke({ width: 1.5, color: accent, alpha: 0.4 });
          fl.circle(x, gy - 32, 3.5).fill({ color: accent, alpha: 0.65 });
        }
      } else if (kind === 3) {
        // Slanted stone slab / broken parapet stepping marker
        fl.poly([x - 32, gy + 2, x - 20, gy - 10, x + 28, gy - 8, x + 36, gy + 2])
          .fill({ color: 0x1f2937, alpha: 0.52 })
          .stroke({ width: 1.2, color: accent, alpha: 0.22 });
      } else {
        // Small ground grass tufts / ash embers / glowing rune sigil
        if (key === 'sakura_ruins') {
          fl.moveTo(x - 8, gy).lineTo(x - 13, gy - 14)
            .moveTo(x, gy).lineTo(x + 2, gy - 18)
            .moveTo(x + 8, gy).lineTo(x + 14, gy - 12)
            .stroke({ width: 2, color: 0x4d7c0f, alpha: 0.55 });
        } else {
          fl.ellipse(x, gy + 3, 18, 4).stroke({ width: 1.5, color: accent, alpha: 0.35 });
        }
      }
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
    const palette = this.expansion && EXPANSION_PALETTES[this.expansion];
    const style = palette?.particleStyle ?? this.theme.particleStyle;
    const isPetal = style === 'petal';
    const isSpark = style === 'spark';
    const isStar = style === 'star';
    const isAsh = style === 'ash';

    for (const e of this.embers) {
      if (style === 'snow') {
        e.x += (Math.sin(clock + e.phase) * 22 - 16) * dt;
        e.y += (34 + e.size * 7) * dt;
        if (e.y > this.groundY || e.x < this.arenaLeft) {
          e.y = -40;
          e.x = this.arenaLeft + Math.random() * (this.arenaRight - this.arenaLeft);
        }
      } else if (isPetal) {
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
      const col = palette ? (e.colorIdx ? palette.mist : palette.light) : this.theme.emberColors[e.colorIdx];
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
