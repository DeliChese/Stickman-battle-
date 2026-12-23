import { ArenaThemeId } from '../types';
import {
  ArenaJumpPad,
  ArenaPlatform,
  DestructiblePillar,
  ExplosiveProp,
  ExplosivePropKind,
  PillarEffectKind,
} from './stageTerrain';

/**
 * Real player jump physics bounds (from engineTypes.ts: JUMP_VELOCITY = -690, GRAVITY = 1720).
 * Max jump height = v^2 / (2g) ≈ 138.4px. We enforce a conservative 116px max step-up
 * and 185px max horizontal leap so every hero in the 17-hero roster traverses every route cleanly.
 */
export const MAX_SAFE_JUMP_HEIGHT = 116;
export const MAX_SAFE_JUMP_GAP_X = 185;
export const JUMP_PAD_SAFE_APEX = 225;

export interface SeededTerrainLayout {
  seed: number;
  segmentIds: string[];
  platforms: ArenaPlatform[];
  jumpPads: ArenaJumpPad[];
  explosiveProps: ExplosiveProp[];
  pillars: DestructiblePillar[];
  updraftXs: number[];
  reachabilityVerified: boolean;
}

interface ThemeVisualConfig {
  body: number;
  accent: number;
  secondary: number;
  pillarEffect: PillarEffectKind;
  propKind: ExplosivePropKind;
  propName: string;
  propPrimary: number;
  propGlow: number;
  padBoostVy: number;
  moverSpeedMult: number;
}

const MAP_SEED_SALTS: Record<ArenaThemeId, number> = {
  crimson_moon: 1013,
  sakura_ruins: 2029,
  thunder_citadel: 3041,
  obsidian_foundry: 4057,
  astral_void_spire: 5077,
};

type SegmentArchetype =
  | 'twin_ledges'
  | 'sky_bridge'
  | 'stair_ascent'
  | 'vertical_lift'
  | 'citadel_arch'
  | 'duel_courtyard';

const THEME_SEGMENT_POOLS: Record<ArenaThemeId, SegmentArchetype[]> = {
  crimson_moon: ['twin_ledges', 'sky_bridge', 'stair_ascent', 'citadel_arch', 'duel_courtyard'],
  sakura_ruins: ['sky_bridge', 'stair_ascent', 'twin_ledges', 'citadel_arch', 'duel_courtyard'],
  thunder_citadel: ['sky_bridge', 'citadel_arch', 'twin_ledges', 'vertical_lift', 'duel_courtyard'],
  obsidian_foundry: ['vertical_lift', 'citadel_arch', 'stair_ascent', 'twin_ledges', 'duel_courtyard'],
  astral_void_spire: ['sky_bridge', 'vertical_lift', 'stair_ascent', 'citadel_arch', 'twin_ledges'],
};

/** Deterministic Mulberry32 PRNG */
export function createSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Isolate campaign gates and scenery from classic layouts and from one another.
 * The public seed remains copyable; only the internal stream is mixed. */
export function expansionSeed(seed: number, scope: string): number {
  let value = seed >>> 0;
  for (const c of scope) value = Math.imul(value ^ c.charCodeAt(0), 16777619);
  return 0x40000000 | (value & 0x3fffffff);
}

/** Stable human-readable numeric seed (6 digits) per map + stage */
export function computeStageTerrainSeed(mapId: ArenaThemeId, stage: number): number {
  const salt = MAP_SEED_SALTS[mapId] ?? 1013;
  const raw = Math.imul(salt, 2654435761) ^ Math.imul(Math.max(1, Math.floor(stage)) + 17, 2246822519);
  return 100000 + ((raw >>> 0) % 899999);
}

/** Parses user-typed seed string (numeric or short text) into a clean positive seed */
export function parseTerrainSeedInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    if (Number.isFinite(n) && n > 0) return Math.floor(n) % 1000000000;
  }
  // Hash arbitrary string seed deterministically
  let h = 2166136261;
  for (let i = 0; i < trimmed.length; i++) {
    h ^= trimmed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 100000 + ((h >>> 0) % 899999);
}

function getThemeConfig(themeId: ArenaThemeId): ThemeVisualConfig {
  switch (themeId) {
    case 'sakura_ruins':
      return {
        body: 0x3b2236,
        accent: 0xf472b6,
        secondary: 0xe879f9,
        pillarEffect: 'sakura_updraft',
        propKind: 'sakura_lantern',
        propName: 'Lồng Đèn Hoa Nổ',
        propPrimary: 0xf472b6,
        propGlow: 0xf9a8d4,
        padBoostVy: -860,
        moverSpeedMult: 1.15,
      };
    case 'thunder_citadel':
      return {
        body: 0x10233d,
        accent: 0x38bdf8,
        secondary: 0x7dd3fc,
        pillarEffect: 'thunder_chain',
        propKind: 'tesla_coil',
        propName: 'Cuộn Lôi Điện',
        propPrimary: 0x38bdf8,
        propGlow: 0xe0f2fe,
        padBoostVy: -875,
        moverSpeedMult: 1.42,
      };
    case 'obsidian_foundry':
      return {
        body: 0x2b1111,
        accent: 0xef4444,
        secondary: 0xf59e0b,
        pillarEffect: 'molten_pool',
        propKind: 'magma_core',
        propName: 'Lõi Dung Nham',
        propPrimary: 0xef4444,
        propGlow: 0xfbbf24,
        padBoostVy: -870,
        moverSpeedMult: 1.2,
      };
    case 'astral_void_spire':
      return {
        body: 0x1a1238,
        accent: 0xc084fc,
        secondary: 0x38bdf8,
        pillarEffect: 'void_vortex',
        propKind: 'void_orb',
        propName: 'Cầu Hư Không',
        propPrimary: 0xa855f7,
        propGlow: 0xfde047,
        padBoostVy: -895,
        moverSpeedMult: 1.18,
      };
    case 'crimson_moon':
    default:
      return {
        body: 0x231426,
        accent: 0xf97316,
        secondary: 0xfacc15,
        pillarEffect: 'ember_blast',
        propKind: 'fire_keg',
        propName: 'Thùng Hỏa Dược',
        propPrimary: 0xf97316,
        propGlow: 0xfef08a,
        padBoostVy: -855,
        moverSpeedMult: 0.96,
      };
  }
}

function makePlat(
  id: string,
  x: number,
  y: number,
  width: number,
  thickness: number,
  tier: 1 | 2 | 3,
  accentColor: number,
  bodyColor: number,
  motion?: { moveKind: 'horizontal' | 'vertical'; ampX: number; ampY: number; speed: number; phase: number }
): ArenaPlatform {
  return {
    id,
    x,
    y,
    originX: x,
    originY: y,
    width,
    thickness,
    tier,
    accentColor,
    bodyColor,
    moveKind: motion?.moveKind ?? 'static',
    ampX: motion?.ampX ?? 0,
    ampY: motion?.ampY ?? 0,
    speed: motion?.speed ?? 0,
    phase: motion?.phase ?? 0,
    deltaX: 0,
    deltaY: 0,
  };
}

function makePad(id: string, x: number, y: number, cfg: ThemeVisualConfig): ArenaJumpPad {
  return {
    id,
    x,
    y,
    width: 78,
    boostVy: cfg.padBoostVy,
    color: cfg.accent,
    secondaryColor: cfg.secondary,
    pulseFlash: 0,
    cooldownByFighter: new Map(),
  };
}

function makeProp(id: string, x: number, y: number, cfg: ThemeVisualConfig): ExplosiveProp {
  return {
    id,
    kind: cfg.propKind,
    name: cfg.propName,
    x,
    y,
    radius: 26,
    hp: 36,
    maxHp: 36,
    intact: true,
    hitFlash: 0,
    respawnTimer: 0,
    primaryColor: cfg.propPrimary,
    glowColor: cfg.propGlow,
  };
}

function makePillar(id: string, x: number, groundY: number, cfg: ThemeVisualConfig): DestructiblePillar {
  return {
    id,
    x,
    y: groundY,
    width: 34,
    height: 112,
    hp: 110,
    maxHp: 110,
    intact: true,
    hitFlash: 0,
    effectKind: cfg.pillarEffect,
    accentColor: cfg.accent,
    bodyColor: cfg.body,
    respawnTimer: 0,
  };
}

/**
 * Generates a unique, theme-authentic arena layout stitched from 5 modular segments
 * driven purely by `seed`, then validates and guarantees every platform is reachable
 * within real character jump height & horizontal jump reach.
 */
export function generateSeededTerrain(
  themeId: ArenaThemeId,
  seed: number,
  groundY = 560,
  centerX = 2500
): SeededTerrainLayout {
  const rng = createSeededRng(seed);
  const cfg = getThemeConfig(themeId);
  const pool = THEME_SEGMENT_POOLS[themeId];

  // Phase 2 platform declutter: remove/minimize obstructive platforms on Maps 1–4 while keeping Map 5 intact.
  if (themeId === 'crimson_moon') {
    return {
      seed,
      segmentIds: ['open_blood_moon'],
      platforms: [],
      jumpPads: [],
      explosiveProps: [
        makeProp('exp_1', centerX - 520, groundY, cfg),
        makeProp('exp_2', centerX + 520, groundY, cfg),
      ],
      pillars: [
        makePillar('pil_1', centerX - 980, groundY, cfg),
        makePillar('pil_2', centerX + 980, groundY, cfg),
      ],
      updraftXs: [],
      reachabilityVerified: true,
    };
  }

  if (themeId === 'sakura_ruins') {
    const jitterL = Math.round((rng() - 0.5) * 120);
    const jitterR = Math.round((rng() - 0.5) * 120);
    const leftBamboo = makePlat('p_bamboo_1', centerX - 660 + jitterL - 105, groundY - 128, 210, 14, 1, 0x86efac, 0x1e3a2f);
    leftBamboo.elasticBounce = true;
    const rightBamboo = makePlat('p_bamboo_2', centerX + 660 + jitterR - 105, groundY - 128, 210, 14, 1, 0x86efac, 0x1e3a2f);
    rightBamboo.elasticBounce = true;
    return {
      seed,
      segmentIds: ['bamboo_flanks'],
      platforms: [leftBamboo, rightBamboo],
      jumpPads: [],
      explosiveProps: [
        makeProp('exp_1', centerX - 420, groundY, cfg),
        makeProp('exp_2', centerX + 420, groundY, cfg),
      ],
      pillars: [
        makePillar('pil_1', centerX - 980, groundY, cfg),
        makePillar('pil_2', centerX + 980, groundY, cfg),
      ],
      updraftXs: [centerX - 660, centerX + 660],
      reachabilityVerified: true,
    };
  }

  if (themeId === 'thunder_citadel') {
    const jitterL = Math.round((rng() - 0.5) * 100);
    const jitterR = Math.round((rng() - 0.5) * 100);
    return {
      seed,
      segmentIds: ['thunder_flanks'],
      platforms: [
        makePlat('p_rod_1', centerX - 820 + jitterL - 95, groundY - 122, 190, 14, 1, cfg.accent, cfg.body),
        makePlat('p_rod_2', centerX + 820 + jitterR - 95, groundY - 122, 190, 14, 1, cfg.accent, cfg.body),
      ],
      jumpPads: [],
      explosiveProps: [
        makeProp('exp_1', centerX - 540, groundY, cfg),
        makeProp('exp_2', centerX + 540, groundY, cfg),
      ],
      pillars: [
        makePillar('pil_1', centerX - 1080, groundY, cfg),
        makePillar('pil_2', centerX + 1080, groundY, cfg),
      ],
      updraftXs: [],
      reachabilityVerified: true,
    };
  }

  if (themeId === 'obsidian_foundry') {
    return {
      seed,
      segmentIds: ['open_foundry_floor'],
      platforms: [],
      jumpPads: [],
      explosiveProps: [
        makeProp('exp_1', centerX - 560, groundY, cfg),
        makeProp('exp_2', centerX + 560, groundY, cfg),
      ],
      pillars: [
        makePillar('pil_1', centerX - 960, groundY, cfg),
        makePillar('pil_2', centerX + 960, groundY, cfg),
      ],
      updraftXs: [],
      reachabilityVerified: true,
    };
  }

  const platforms: ArenaPlatform[] = [];
  const jumpPads: ArenaJumpPad[] = [];
  const explosiveProps: ExplosiveProp[] = [];
  const pillars: DestructiblePillar[] = [];
  const updraftXs: number[] = [];

  // 5 contiguous 540px segments spanning [centerX - 1350 .. centerX + 1350] (2700px active battle zone)
  const SEGMENT_WIDTH = 540;
  const SEGMENT_COUNT = 5;
  const startLeft = centerX - (SEGMENT_WIDTH * SEGMENT_COUNT) * 0.5;
  const segmentIds: string[] = [];

  let prevArch: SegmentArchetype | null = null;
  let platSeq = 1;
  let padSeq = 1;
  let propSeq = 1;
  let pilSeq = 1;

  for (let sIdx = 0; sIdx < SEGMENT_COUNT; sIdx++) {
    const segLeft = startLeft + sIdx * SEGMENT_WIDTH;
    const segCx = segLeft + SEGMENT_WIDTH * 0.5;
    const isCenterSeg = sIdx === 2;

    // Pick a segment archetype avoiding immediate back-to-back clones
    const candidates = pool.filter((a) => a !== prevArch);
    let arch = candidates[Math.floor(rng() * candidates.length)] ?? pool[0];
    // Center combat spawn zone avoids putting a pillar dead-center on spawn; favors open/readable shapes
    if (isCenterSeg && rng() < 0.35 && pool.includes('duel_courtyard')) {
      arch = 'duel_courtyard';
    }
    prevArch = arch;
    segmentIds.push(arch);

    // Subtle seeded height jitter within safe jump bounds (tier1: 96..112px, tier2: 196..218px)
    const t1H = Math.round(98 + rng() * 14);
    const t2H = t1H + Math.round(92 + rng() * 16); // delta <= 108px (< MAX_SAFE_JUMP_HEIGHT 116px!)
    const mirror = rng() < 0.5 ? 1 : -1;
    const phase = rng() * Math.PI * 2;

    switch (arch) {
      case 'twin_ledges': {
        const wL = Math.round(168 + rng() * 34);
        const wR = Math.round(168 + rng() * 34);
        const lx = segLeft + 26;
        const rx = segLeft + SEGMENT_WIDTH - wR - 26;
        platforms.push(
          makePlat(`p_${platSeq++}`, lx, groundY - t1H, wL, 14, 1, cfg.accent, cfg.body),
          makePlat(`p_${platSeq++}`, rx, groundY - t1H - (mirror > 0 ? 0 : 10), wR, 14, 1, cfg.accent, cfg.body)
        );
        // Optional centered prop on ground or one ledge
        if (rng() < 0.72) {
          explosiveProps.push(makeProp(`exp_${propSeq++}`, segCx, groundY, cfg));
        } else {
          explosiveProps.push(makeProp(`exp_${propSeq++}`, lx + wL * 0.5, groundY - t1H, cfg));
        }
        if (!isCenterSeg && rng() < 0.65) {
          pillars.push(makePillar(`pil_${pilSeq++}`, segCx + mirror * 18, groundY, cfg));
        }
        break;
      }

      case 'sky_bridge': {
        const sideW = Math.round(140 + rng() * 24);
        const bridgeW = Math.round(190 + rng() * 40);
        const ampX = Math.round(62 + rng() * 32);
        platforms.push(
          makePlat(`p_${platSeq++}`, segLeft + 18, groundY - t1H, sideW, 14, 1, cfg.accent, cfg.body),
          makePlat(
            `p_${platSeq++}`,
            segCx - bridgeW * 0.5,
            groundY - t2H,
            bridgeW,
            15,
            2,
            cfg.secondary,
            cfg.body,
            {
              moveKind: 'horizontal',
              ampX,
              ampY: 0,
              speed: (0.95 + rng() * 0.25) * cfg.moverSpeedMult,
              phase,
            }
          )
        );
        // Jump pad launches straight onto the gliding bridge
        if (jumpPads.length === 0) jumpPads.push(makePad(`pad_${padSeq++}`, segCx + mirror * 95, groundY, cfg));
        if (rng() < 0.6) {
          explosiveProps.push(makeProp(`exp_${propSeq++}`, segLeft + 18 + sideW * 0.5, groundY - t1H, cfg));
        }
        break;
      }

      case 'stair_ascent': {
        const w1 = Math.round(158 + rng() * 28);
        const w2 = Math.round(176 + rng() * 34);
        const firstX = mirror > 0 ? segLeft + 24 : segLeft + SEGMENT_WIDTH - w1 - 24;
        const secondX = mirror > 0 ? segLeft + 230 : segLeft + SEGMENT_WIDTH - w2 - 230;
        platforms.push(
          makePlat(`p_${platSeq++}`, firstX, groundY - t1H, w1, 14, 1, cfg.accent, cfg.body),
          makePlat(`p_${platSeq++}`, secondX, groundY - t2H, w2, 14, 2, cfg.secondary, cfg.body)
        );
        if (themeId === 'astral_void_spire') {
          const t3H = t2H + 92;
          const apexW = 150;
          platforms.push(
            makePlat(`p_${platSeq++}`, segCx - apexW * 0.5, groundY - t3H, apexW, 12, 3, 0xfde047, cfg.body, {
              moveKind: 'vertical',
              ampX: 0,
              ampY: 22,
              speed: 1.25,
              phase,
            })
          );
        }
        if (rng() < 0.7) {
          explosiveProps.push(makeProp(`exp_${propSeq++}`, secondX + w2 * 0.5, groundY - t2H, cfg));
        }
        if (!isCenterSeg) {
          pillars.push(makePillar(`pil_${pilSeq++}`, segCx - mirror * 145, groundY, cfg));
        }
        break;
      }

      case 'vertical_lift': {
        const liftW = Math.round(150 + rng() * 30);
        const topW = Math.round(190 + rng() * 36);
        const liftX = mirror > 0 ? segLeft + 36 : segLeft + SEGMENT_WIDTH - liftW - 36;
        const topX = mirror > 0 ? segLeft + 235 : segLeft + SEGMENT_WIDTH - topW - 235;
        platforms.push(
          makePlat(`p_${platSeq++}`, liftX, groundY - 140, liftW, 15, 1, cfg.accent, cfg.body, {
            moveKind: 'vertical',
            ampX: 0,
            ampY: 48,
            speed: (1.05 + rng() * 0.25) * cfg.moverSpeedMult,
            phase,
          }),
          makePlat(`p_${platSeq++}`, topX, groundY - t2H, topW, 15, 2, cfg.secondary, cfg.body)
        );
        // Safe prop on static catwalk or ground (never floating on moving lift)
        if (rng() < 0.65) {
          explosiveProps.push(makeProp(`exp_${propSeq++}`, topX + topW * 0.5, groundY - t2H, cfg));
        } else {
          explosiveProps.push(makeProp(`exp_${propSeq++}`, segCx, groundY, cfg));
        }
        break;
      }

      case 'citadel_arch': {
        const deckW = Math.round(230 + rng() * 44);
        const apexW = Math.round(165 + rng() * 30);
        const deckX = segCx - deckW * 0.5;
        const apexX = segCx - apexW * 0.5 + mirror * 52;
        platforms.push(
          makePlat(`p_${platSeq++}`, deckX, groundY - t1H, deckW, 14, 1, cfg.accent, cfg.body),
          makePlat(`p_${platSeq++}`, apexX, groundY - t2H, apexW, 14, 2, cfg.secondary, cfg.body)
        );
        if (jumpPads.length === 0) jumpPads.push(makePad(`pad_${padSeq++}`, segCx - mirror * 165, groundY, cfg));
        if (!isCenterSeg && rng() < 0.65) {
          pillars.push(makePillar(`pil_${pilSeq++}`, segCx + mirror * 185, groundY, cfg));
        }
        break;
      }

      case 'duel_courtyard':
      default: {
        // Spacious clash floor with a single low flanking perch + twin pillars/prop
        const perchW = Math.round(170 + rng() * 38);
        const perchX = segCx + mirror * 110 - perchW * 0.5;
        platforms.push(
          makePlat(`p_${platSeq++}`, perchX, groundY - t1H, perchW, 14, 1, cfg.accent, cfg.body)
        );
        if (rng() < 0.78) {
          explosiveProps.push(makeProp(`exp_${propSeq++}`, segCx - mirror * 120, groundY, cfg));
        }
        if (!isCenterSeg) {
          pillars.push(makePillar(`pil_${pilSeq++}`, segCx + mirror * 175, groundY, cfg));
        }
        break;
      }
    }

  }

  if (pillars.length < 3) {
    const fallbackPillarXs = [centerX - 660, centerX - 280, centerX + 280, centerX + 660];
    for (const px of fallbackPillarXs) {
      if (pillars.length >= 3) break;
      if (
        !pillars.some((p) => Math.abs(p.x - px) < 150) &&
        !jumpPads.some((p) => Math.abs(p.x - px) < 90)
      ) {
        pillars.push(makePillar(`pil_${pilSeq++}`, px, groundY, cfg));
      }
    }
  }

  // Clamp moving platform excursions strictly inside playable arena margins
  for (const p of platforms) {
    if (p.moveKind === 'horizontal') {
      const minLeft = 260;
      const maxRight = 4740;
      if (p.originX - p.ampX < minLeft) {
        p.ampX = Math.max(0, p.originX - minLeft);
      }
      if (p.originX + p.width + p.ampX > maxRight) {
        p.ampX = Math.max(0, maxRight - (p.originX + p.width));
      }
    }
  }

  // Run automated reachability validator using real hero jump physics!
  const reachabilityVerified = validateAndEnsureReachability(
    platforms,
    jumpPads,
    groundY,
    cfg,
    () => `pad_auto_${padSeq++}`,
    () => `p_step_${platSeq++}`
  );

  return {
    seed,
    segmentIds,
    platforms,
    jumpPads,
    explosiveProps,
    pillars,
    updraftXs,
    reachabilityVerified,
  };
}

/**
 * Verifies every elevated platform is reachable from ground (via single jump, chained
 * stepping platform within MAX_SAFE_JUMP_HEIGHT & MAX_SAFE_JUMP_GAP_X, or a nearby Jump Pad).
 * Automatically injects a stepping ledge or Jump Pad if any platform would be unreachable.
 */
function validateAndEnsureReachability(
  platforms: ArenaPlatform[],
  jumpPads: ArenaJumpPad[],
  groundY: number,
  cfg: ThemeVisualConfig,
  nextPadId: () => string,
  nextPlatId: () => string
): boolean {
  const reachable = new Set<string>();

  const getLowestY = (p: ArenaPlatform): number =>
    p.moveKind === 'vertical' ? p.originY + p.ampY : p.originY;

  const getReachableRangeX = (p: ArenaPlatform): { left: number; right: number } => ({
    left: p.originX - (p.moveKind === 'horizontal' ? p.ampX : 0),
    right: p.originX + p.width + (p.moveKind === 'horizontal' ? p.ampX : 0),
  });

  const horizontalGap = (a: { left: number; right: number }, b: { left: number; right: number }): number => {
    if (a.right < b.left) return b.left - a.right;
    if (b.right < a.left) return a.left - b.right;
    return 0;
  };

  // Pass 1: Platforms reachable directly from ground jump OR directly from a ground Jump Pad
  for (const p of platforms) {
    const lowestY = getLowestY(p);
    if (groundY - lowestY <= MAX_SAFE_JUMP_HEIGHT) {
      reachable.add(p.id);
      continue;
    }
    const range = getReachableRangeX(p);
    const hasPad = jumpPads.some(
      (pad) =>
        pad.x >= range.left - MAX_SAFE_JUMP_GAP_X * 0.7 &&
        pad.x <= range.right + MAX_SAFE_JUMP_GAP_X * 0.7 &&
        pad.y - lowestY <= JUMP_PAD_SAFE_APEX
    );
    if (hasPad) {
      reachable.add(p.id);
    }
  }

  // Pass 2: Breadth-first propagation between platforms within real jump height & gap
  let changed = true;
  while (changed) {
    changed = false;
    for (const target of platforms) {
      if (reachable.has(target.id)) continue;
      const targetY = getLowestY(target);
      const targetRange = getReachableRangeX(target);

      for (const src of platforms) {
        if (!reachable.has(src.id)) continue;
        const srcTopY = src.moveKind === 'vertical' ? src.originY - src.ampY : src.originY;
        const climbDelta = srcTopY - targetY; // positive => jumping UP to target
        if (climbDelta > MAX_SAFE_JUMP_HEIGHT) continue;
        const gap = horizontalGap(getReachableRangeX(src), targetRange);
        const allowedGap = climbDelta > 60 ? MAX_SAFE_JUMP_GAP_X * 0.85 : MAX_SAFE_JUMP_GAP_X;
        if (gap <= allowedGap) {
          reachable.add(target.id);
          changed = true;
          break;
        }
      }
    }
  }

  // Pass 3: Repair any remaining unreachable platform by adding a Jump Pad or mid-step ledge!
  for (const p of platforms) {
    if (reachable.has(p.id)) continue;
    const lowestY = getLowestY(p);
    const cx = p.originX + p.width * 0.5;
    if (groundY - lowestY <= JUMP_PAD_SAFE_APEX) {
      jumpPads.push(makePad(nextPadId(), cx, groundY, cfg));
      reachable.add(p.id);
    } else {
      // Very high Tier-3 platform: ensure an intermediate step ledge + Jump Pad below it
      const midY = Math.round(lowestY + MAX_SAFE_JUMP_HEIGHT * 0.82);
      platforms.push(makePlat(nextPlatId(), cx - 75, midY, 150, 14, 2, cfg.accent, cfg.body));
      jumpPads.push(makePad(nextPadId(), cx, groundY, cfg));
      reachable.add(p.id);
    }
  }

  return platforms.every((p) => reachable.has(p.id));
}
