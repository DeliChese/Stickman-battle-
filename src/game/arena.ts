import { Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';
import obsidianFoundryBg from '../assets/images/obsidian_foundry_arena_1797435629451.jpg';
import astralVoidSpireBg from '../assets/images/astral_void_spire_arena_1797435629784.jpg';
import { ArenaThemeId } from './types';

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
    name: 'RỪNG ANH ĐÀO ĐÊM',
    subtitle: 'Trăng lam · Cánh hoa sáng',
    accentHex: '#f472b6',
    imageUrl: '/backgrounds/crimson_moon.jpg',
    tint: 0x9aa6ff,
    floorLineColor: 0xf472b6,
    emberColors: [0xf472b6, 0xe879f9],
    particleStyle: 'petal',
    tierSummary: '2 tầng Torii & bè gió',
    pillarEffectSummary: 'Trụ gỗ vỡ tạo lốc hoa hất tung',
    hazardSummary: 'Luồng gió nâng hai cánh rừng',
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
    hazardSummary: 'Sét trời đánh theo cột báo',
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
    hazardSummary: 'Cột lửa phun định kỳ dưới sàn',
    jumpPadSummary: 'Van Hơi thổi lên cầu thép cao',
    movingPlatformSummary: 'Thang Thép nâng hạ giữa 2 tầng',
    explosivePropSummary: 'Lõi Dung Nham nổ tạo vũng lửa',
    difficultyLabel: 'Map 4 · Khắc Nghiệt',
  },
  {
    id: 'astral_void_spire',
    name: 'THÁP HƯ KHÔNG',
    subtitle: 'Đá nổi 3 tầng không trọng lực',
    accentHex: '#a855f7',
    imageUrl: astralVoidSpireBg,
    tint: 0xffffff,
    floorLineColor: 0xc084fc,
    emberColors: [0xc084fc, 0xfde047],
    particleStyle: 'star',
    tierSummary: '3 tầng đá nổi quỹ đạo',
    pillarEffectSummary: 'Tinh thể vỡ hút xoáy & nổ sát thương',
    hazardSummary: 'Trọng lực thấp kéo dài không chiến',
    jumpPadSummary: 'Cổng Tinh Tú phóng lên tầng 3',
    movingPlatformSummary: 'Đá Nguyên Khối bay ngang & dọc',
    explosivePropSummary: 'Cầu Hư Không hút quái · +22 NL Q',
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
  private readonly skyLayer = new Graphics();
  private readonly bgImageContainer = new Container();
  private readonly bgSprite = new Sprite();
  private readonly bgVignette = new Graphics();
  private readonly floorLayer = new Graphics();
  private readonly emberLayer = new Graphics();

  private textureCache = new Map<string, Texture>();
  private theme: ArenaThemeMeta = ARENA_THEMES[0];
  private embers: AmbientEmber[] = [];

  public readonly groundY = 560;
  public readonly arenaLeft = 0;
  public readonly arenaRight = MAP_LENGTH_METERS * PIXELS_PER_METER; // 5000px = 100 meters!

  constructor() {
    this.emberLayer.blendMode = 'add';
    this.bgSprite.anchor.set(0.5, 0.5);
    this.bgSprite.alpha = 0;
    this.bgImageContainer.addChild(this.bgSprite);
    this.bgImageContainer.addChild(this.bgVignette);

    this.root.addChild(this.skyLayer);
    this.root.addChild(this.bgImageContainer);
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

    this.drawSky();
    this.drawFloor();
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
    this.drawSky();
    this.drawFloor();
    void this.loadThemeTexture(found);
  }

  private async loadThemeTexture(meta: ArenaThemeMeta): Promise<void> {
    try {
      let tex = this.textureCache.get(meta.imageUrl);
      if (!tex) {
        tex = await Assets.load<Texture>(meta.imageUrl);
        this.textureCache.set(meta.imageUrl, tex);
      }
      if (this.theme.id !== meta.id) return;
      this.bgSprite.texture = tex;
      this.bgSprite.tint = meta.tint;
      const targetW = 2400;
      const targetH = 1350;
      this.bgSprite.width = targetW;
      this.bgSprite.height = targetH;
      this.bgSprite.x = 640;
      this.bgSprite.y = this.groundY - 270;
      this.bgSprite.alpha = 0.84;

      const vig = this.bgVignette;
      vig.clear();
      vig.rect(-600, this.groundY - 190, 2600, 210).fill({ color: 0x060710, alpha: 0.48 });
      vig.rect(-600, this.groundY - 75, 2600, 90).fill({ color: 0x060710, alpha: 0.62 });
    } catch {
      this.bgSprite.alpha = 0;
    }
  }

  public resize(_width: number, _height: number): void {
    this.drawSky();
  }

  private drawSky(): void {
    const g = this.skyLayer;
    g.clear();
    const id = this.theme.id;
    const bands =
      id === 'thunder_citadel'
        ? [
            { y: -620, h: 520, color: 0x050914 },
            { y: -100, h: 200, color: 0x0b1529 },
            { y: 100, h: 220, color: 0x10203a },
            { y: 320, h: 260, color: 0x132440 },
          ]
        : id === 'sakura_ruins'
        ? [
            { y: -620, h: 520, color: 0x0c0718 },
            { y: -100, h: 200, color: 0x1a0e2c },
            { y: 100, h: 220, color: 0x26133a },
            { y: 320, h: 260, color: 0x2b1742 },
          ]
        : id === 'obsidian_foundry'
        ? [
            { y: -620, h: 520, color: 0x0b0506 },
            { y: -100, h: 200, color: 0x1a090a },
            { y: 100, h: 220, color: 0x280d0c },
            { y: 320, h: 260, color: 0x35120e },
          ]
        : id === 'astral_void_spire'
        ? [
            { y: -620, h: 520, color: 0x050412 },
            { y: -100, h: 200, color: 0x0d0a24 },
            { y: 100, h: 220, color: 0x160f38 },
            { y: 320, h: 260, color: 0x1f1448 },
          ]
        : [
            { y: -620, h: 520, color: 0x070812 },
            { y: -100, h: 200, color: 0x101124 },
            { y: 100, h: 220, color: 0x18152e },
            { y: 320, h: 260, color: 0x201533 },
          ];

    for (const b of bands) {
      g.rect(-900, b.y, 3200, b.h).fill({ color: b.color });
    }
  }

  private drawFloor(): void {
    const fl = this.floorLayer;
    fl.clear();
    const lineCol = this.theme.floorLineColor;
    fl.rect(this.arenaLeft - 1100, this.groundY, this.arenaRight - this.arenaLeft + 2200, 560).fill({
      color: 0x090810,
    });
    fl.rect(this.arenaLeft - 1100, this.groundY, this.arenaRight - this.arenaLeft + 2200, 14).fill({
      color: 0x191628,
    });
    fl.moveTo(this.arenaLeft - 900, this.groundY)
      .lineTo(this.arenaRight + 900, this.groundY)
      .stroke({ width: 2.6, color: lineCol, alpha: 0.55 });

    for (let m = 0; m <= MAP_LENGTH_METERS; m += 5) {
      const gx = this.arenaLeft + m * PIXELS_PER_METER;
      const isMajor = m % 10 === 0;
      fl.moveTo(gx, this.groundY)
        .lineTo(gx, this.groundY + (isMajor ? 220 : 120))
        .stroke({
          width: isMajor ? 1.6 : 1.0,
          color: isMajor ? lineCol : 0x4338ca,
          alpha: isMajor ? 0.24 : 0.12,
        });
    }

    for (let row = 1; row <= 4; row++) {
      const ry = this.groundY + row * row * 12;
      fl.moveTo(this.arenaLeft - 700, ry)
        .lineTo(this.arenaRight + 700, ry)
        .stroke({ width: 1, color: 0x4338ca, alpha: 0.12 });
    }

    for (const bx of [this.arenaLeft, this.arenaRight]) {
      fl.rect(bx - 6, this.groundY - 340, 12, 340).fill({ color: lineCol, alpha: 0.28 });
      fl.rect(bx - 2, this.groundY - 340, 4, 340).fill({ color: 0xffffff, alpha: 0.85 });
    }
  }

  public update(dt: number, cameraX: number, clock: number): void {
    this.skyLayer.x = cameraX;
    this.bgImageContainer.x = cameraX - (cameraX - 2500) * 0.08;

    const g = this.emberLayer;
    g.clear();
    const style = this.theme.particleStyle;
    const isPetal = style === 'petal';
    const isSpark = style === 'spark';
    const isStar = style === 'star';
    const isAsh = style === 'ash';

    for (const e of this.embers) {
      if (isPetal) {
        e.x += (Math.sin(clock * 1.4 + e.phase) * 28 - 16) * dt;
        e.y += (26 + e.size * 6) * dt;
        if (e.y > this.groundY - 2) {
          e.y = -40;
          e.x = this.arenaLeft + Math.random() * (this.arenaRight - this.arenaLeft);
        }
      } else if (isStar) {
        e.x += Math.sin(clock * 0.9 + e.phase) * 14 * dt;
        e.y += Math.cos(clock * 1.1 + e.phase) * 10 * dt;
      } else {
        e.x += (e.vx + Math.sin(clock * 1.8 + e.phase) * (isAsh ? 22 : 14)) * dt;
        e.y += (isSpark ? e.vy * 1.35 : isAsh ? e.vy * 1.15 : e.vy) * dt;
        if (e.y < -60) {
          e.y = this.groundY - 4;
          e.x = this.arenaLeft + Math.random() * (this.arenaRight - this.arenaLeft);
        }
      }

      const col = this.theme.emberColors[e.colorIdx];
      const twinkle = 0.45 + 0.55 * Math.sin(clock * 5 + e.phase);
      if (isPetal) {
        g.ellipse(e.x, e.y, e.size * 2.1, e.size * 1.1).fill({ color: col, alpha: 0.62 * twinkle });
      } else if (isStar) {
        g.circle(e.x, e.y, e.size * 0.9).fill({ color: col, alpha: 0.72 * twinkle });
        g.moveTo(e.x - e.size * 2.4, e.y)
          .lineTo(e.x + e.size * 2.4, e.y)
          .stroke({ width: 1, color: col, alpha: 0.45 * twinkle });
      } else {
        g.circle(e.x, e.y, e.size).fill({ color: col, alpha: 0.55 * twinkle });
        g.circle(e.x, e.y, e.size * 2.5).fill({ color: col, alpha: 0.14 * twinkle });
      }
    }
  }
}
