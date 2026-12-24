import type { StickmanGameEngine } from '../engine';
import type { Fighter } from '../engineTypes';
import type { CharacterId, FighterPalette, Vec2 } from '../types';
import { sound } from '../audio';
import { LEGENDARY_HERO_IDS, type LegendaryHeroId } from '../features/rescueMode';
import { aimArt, artHits, LEGENDARY_ART, LEGENDARY_KITS, type ArtZone } from './legendaryArts';
import { battleRandom } from '../features/duelRandom';
import { FROST_MARK_DECAY_SEC } from '../features/newEnemyMechanics';

export function isLegendaryHeroId(id: CharacterId): id is LegendaryHeroId {
  return (LEGENDARY_HERO_IDS as readonly string[]).includes(id);
}

/** +10% combat resonance multiplier applied across all 4 Legendary kits. */
export const LEGENDARY_POWER_BOOST = 1.1;

export const SHURUNJI_STEALTH_E_SEC = 2.0;
export const SHURUNJI_STEALTH_R_SEC = 2.8;
export const SHURUNJI_STEALTH_Q_SEC = 2.5;

const SOLAR_FIRE_PALETTE: FighterPalette = {
  core: 0x1c0904, coreShadow: 0x0b0302, coreHighlight: 0x451a03,
  outline: 0xfbbf24, glow: 0xf59e0b,
  slashOuter: 0xdc2626, slashMid: 0xf97316, slashCore: 0xfef9c3,
  eye: 0xfef08a, aura: 0xfbbf24, bladeEdge: 0xfef08a, bladeHilt: 0x7c2d12,
  scarfPrimary: 0xdc2626, scarfTrim: 0xfde047,
};

const ASTRAL_BLAZE_PALETTE: FighterPalette = {
  core: 0x120624, coreShadow: 0x070212, coreHighlight: 0x2e1065,
  outline: 0xf97316, glow: 0xf59e0b,
  slashOuter: 0x9333ea, slashMid: 0xf97316, slashCore: 0xfef9c3,
  eye: 0xfef08a, aura: 0xc084fc, bladeEdge: 0xfef08a, bladeHilt: 0x3b0764,
  scarfPrimary: 0x6d28d9, scarfTrim: 0xfde047,
};

const ECLIPSE_FROST_PALETTE: FighterPalette = {
  core: 0x081426, coreShadow: 0x030712, coreHighlight: 0x1e3a5f,
  outline: 0x7dd3fc, glow: 0x38bdf8,
  slashOuter: 0x0284c7, slashMid: 0x38bdf8, slashCore: 0xf0f9ff,
  eye: 0xe0f2fe, aura: 0x38bdf8, bladeEdge: 0xe0f2fe, bladeHilt: 0x1e293b,
  scarfPrimary: 0x0284c7, scarfTrim: 0xe0f2fe,
};

function getLivingTargets(eng: StickmanGameEngine): Fighter[] {
  return eng.targetableEnemies().filter((e) => e.state !== 'death' && !e.killed && e.hp > 0);
}

function resolveAimPoint(eng: StickmanGameEngine, p: Fighter, aimWorld?: Vec2, defaultDist = 420): Vec2 {
  if (aimWorld) return aimWorld;
  if (eng.hasMousePos) return eng.getMouseWorldPos();
  const near = eng.findNearestEnemy(p.x);
  if (near) return { x: near.x, y: near.y - 48 };
  return { x: p.x + p.facing * defaultDist, y: p.y - 52 };
}

function applyLegendaryControl(
  eng: StickmanGameEngine,
  target: Fighter,
  opts: {
    stunSec?: number;
    freezeSec?: number;
    frostStacks?: number;
    slowSec?: number;
    knockbackX?: number;
    knockbackY?: number;
  }
): void {
  const immune = target.isBoss || eng.isFighterControlImmune(target);

  if (opts.slowSec && opts.slowSec > 0) {
    target.slowTimer = Math.max(target.slowTimer, opts.slowSec);
  }

  let triggerFreezeSec = opts.freezeSec ?? 0;
  if (opts.frostStacks && opts.frostStacks > 0) {
    if (immune) {
      target.slowTimer = Math.max(target.slowTimer, 2.2);
      target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, 2.2);
    } else {
      target.frostStacks = (target.frostStacks ?? 0) + opts.frostStacks;
      target.frostStackDecayTimer = FROST_MARK_DECAY_SEC;
      if (target.frostStacks >= 3 && (target.freezeImmuneTimer ?? 0) <= 0) {
        target.frostStacks = 0;
        triggerFreezeSec = Math.max(triggerFreezeSec, 1.5);
      }
    }
  }

  if (triggerFreezeSec > 0) {
    if (immune) {
      target.slowTimer = Math.max(target.slowTimer, 2.4);
      target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, 2.4);
      eng.vfx.spawnAuraRing(target.x, target.y - 50, 0x38bdf8, 68);
      eng.vfx.spawnFloatingText(target.x, target.y - 112, 'KHÁNG BĂNG · CHẬM', 0x7dd3fc, 13);
    } else if ((target.freezeImmuneTimer ?? 0) <= 0) {
      target.freezeTimer = Math.max(target.freezeTimer ?? 0, triggerFreezeSec);
      target.slowTimer = Math.max(target.slowTimer, triggerFreezeSec + 1.2);
      target.currentAttack = null;
      target.pendingEnemyAttack = null;
      target.vx = 0;
      eng.vfx.spawnAuraRing(target.x, target.y - 50, 0x38bdf8, 92);
      eng.vfx.spawnAuraRing(target.x, target.y - 50, 0xf0f9ff, 62);
      eng.vfx.spawnImpactFlareAsset(target.x, target.y - 52, 0x7dd3fc, 0.36);
      eng.vfx.spawnFloatingText(target.x, target.y - 118, 'ĐÓNG BĂNG!', 0xbae6fd, 18);
    }
  }

  if (opts.stunSec && opts.stunSec > 0) {
    if (immune) {
      target.slowTimer = Math.max(target.slowTimer, 2.4);
      target.bossControlSlowTimer = Math.max(target.bossControlSlowTimer ?? 0, 2.4);
      eng.vfx.spawnFloatingText(target.x, target.y - 112, 'KHÁNG CHOÁNG · CHẬM', 0xfde047, 13);
    } else {
      target.stunTimer = Math.max(target.stunTimer, opts.stunSec);
      target.state = 'stunned';
      target.stateTime = 0;
      target.stateDuration = Math.max(target.stateDuration, opts.stunSec);
      target.currentAttack = null;
      target.pendingEnemyAttack = null;
      target.telegraphTimer = 0;
      target.vx *= 0.2;
      eng.vfx.spawnAuraRing(target.x, target.y - 72, 0xfde047, 74);
      eng.vfx.spawnFloatingText(target.x, target.y - 120, 'CHOÁNG!', 0xfef08a, 18);
    }
  }

  if (!immune && !target.isDummy) {
    if (opts.knockbackX) target.vx = opts.knockbackX;
    if (opts.knockbackY) target.vy = Math.min(target.vy, opts.knockbackY);
  }
}

function spawnThemeImpactVfx(
  eng: StickmanGameEngine,
  target: Fighter,
  dir: 1 | -1,
  theme: 'solar' | 'eclipse' | 'phantom' | 'astral',
  heavy: boolean
): void {
  const tx = target.x;
  const ty = target.y - 52 * target.scale;
  const sc = eng.stats.vfxScale;

  if (theme === 'solar') {
    eng.vfx.spawnImpactFlareAsset(tx, ty, 0xfef08a, heavy ? 0.44 : 0.3);
    eng.vfx.spawnAuraRing(tx, ty, 0xf59e0b, (heavy ? 115 : 68) * sc);
    eng.vfx.spawnAuraRing(tx, ty, 0xfef08a, (heavy ? 72 : 42) * sc);
    for (let i = 0; i < (heavy ? 8 : 4); i++) {
      eng.vfx.spawnEmber(tx + (battleRandom() - 0.5) * 44, ty + (battleRandom() - 0.5) * 36, i % 2 === 0 ? 0xfef08a : 0xf97316);
    }
    if (heavy) {
      eng.vfx.spawnGroundExplosion(tx, eng.arena.groundY, dir, SOLAR_FIRE_PALETTE, false, sc * 0.9);
    }
  } else if (theme === 'eclipse') {
    eng.vfx.spawnImpactFlareAsset(tx, ty, 0x7dd3fc, heavy ? 0.42 : 0.28);
    eng.vfx.spawnAuraRing(tx, ty, 0x38bdf8, (heavy ? 102 : 62) * sc);
    eng.vfx.spawnAuraRing(tx, ty, 0xf0f9ff, (heavy ? 64 : 36) * sc);
    for (let i = 0; i < (heavy ? 6 : 3); i++) {
      eng.vfx.spawnEmber(tx + (battleRandom() - 0.5) * 36, ty + (battleRandom() - 0.5) * 32, i % 2 === 0 ? 0xe0f2fe : 0x38bdf8);
    }
  } else if (theme === 'phantom') {
    eng.vfx.spawnXSlash(tx, ty, dir, (heavy ? 105 : 74) * sc, eng.player.palette, sc * (heavy ? 1.15 : 0.9), heavy);
    eng.vfx.spawnImpactFlareAsset(tx, ty, 0xf43f5e, heavy ? 0.42 : 0.28);
    eng.vfx.spawnAuraRing(tx, ty, 0xf43f5e, (heavy ? 98 : 58) * sc);
  } else if (theme === 'astral') {
    // Blazing cosmic fire eruption right on the enemy!
    eng.vfx.spawnImpactFlareAsset(tx, ty, 0xf97316, heavy ? 0.48 : 0.34);
    eng.vfx.spawnAuraRing(tx, ty, 0xf97316, (heavy ? 128 : 82) * sc);
    eng.vfx.spawnAuraRing(tx, ty, 0xc084fc, (heavy ? 104 : 64) * sc);
    eng.vfx.spawnAuraRing(tx, ty, 0xfef9c3, (heavy ? 68 : 40) * sc);
    for (let i = 0; i < (heavy ? 10 : 6); i++) {
      const col = i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0xf97316 : 0xc084fc;
      eng.vfx.spawnEmber(tx + (battleRandom() - 0.5) * 52, ty + (battleRandom() - 0.5) * 44, col);
    }
    eng.vfx.spawnGroundExplosion(tx, eng.arena.groundY, dir, ASTRAL_BLAZE_PALETTE, heavy, sc * (heavy ? 0.92 : 0.62));
  }
}

export function grantShurunjiStealth(eng: StickmanGameEngine, p: Fighter, durationSec: number): void {
  eng.shurunjiStealthTimer = Math.max(eng.shurunjiStealthTimer, durationSec);
  p.shurunjiStealthed = true;
  p.denraiStealthed = true;
  eng.vfx.spawnAuraRing(p.x, p.y - 50, 0xf43f5e, 118);
  eng.vfx.spawnAuraRing(p.x, p.y - 50, 0x4c0519, 84);
  eng.vfx.spawnDust(p.x, p.y, -p.facing, 10);
  for (let i = 0; i < 8; i++) {
    eng.vfx.spawnEmber(p.x + (battleRandom() - 0.5) * 42, p.y - 24 - battleRandom() * 64, i % 2 === 0 ? 0xf43f5e : 0xfda4af);
  }
  eng.vfx.spawnFloatingText(p.x, p.y - 122, `TÀNG HÌNH ${durationSec.toFixed(1)}s`, 0xfda4af, 18);
}

function dealLegendaryHit(
  eng: StickmanGameEngine,
  p: Fighter,
  target: Fighter,
  opts: {
    baseDmg: number;
    magic?: boolean;
    heavy?: boolean;
    posture?: number;
    tag: string;
    critBonus?: number;
    forceCrit?: boolean;
    executeBelow45?: boolean;
    slowSec?: number;
    stunSec?: number;
    freezeSec?: number;
    frostStacks?: number;
    burnSec?: number;
    burnDps?: number;
    pinEclipseSec?: number;
    blazeAstralSec?: number;
    knockbackX?: number;
    knockbackY?: number;
    vfxTheme?: 'solar' | 'eclipse' | 'phantom' | 'astral';
    keepStealth?: boolean;
    allowAmbushBreak?: boolean;
  }
): number {
  if (target.state === 'death' || target.killed || target.hp <= 0) return 0;
  if (target.invincibleTimer > 0 && !target.isDummy) return 0;
  if (eng.isDenraiStealthed(target)) return 0;

  let ambushBonus = 1;
  let ambushStun = 0;
  if (opts.allowAmbushBreak && p.stance === 'shurunji' && eng.shurunjiStealthTimer > 0 && !opts.keepStealth) {
    eng.shurunjiStealthTimer = 0;
    p.shurunjiStealthed = false;
    p.denraiStealthed = false;
    ambushBonus = 1.25;
    ambushStun = 0.95;
    eng.vfx.spawnFloatingText(target.x, target.y - 134, 'ÁM SÁT +25%!', 0xfda4af, 20);
  }

  const atkScale = Math.max(0.95, eng.stats.effectiveAtk / 38);
  const raw = opts.baseDmg * atkScale * eng.stats.damageMult * LEGENDARY_POWER_BOOST * ambushBonus;
  const critChance = Math.min(0.98, eng.stats.critRate + (opts.critBonus ?? 0));
  const isCrit = opts.forceCrit || battleRandom() < critChance;
  const critMult = isCrit ? eng.stats.critDamage : 1;
  const executeMult =
    opts.executeBelow45 && target.hp / Math.max(1, target.maxHp) <= 0.45 ? 1.25 : 1;
  const pen = opts.magic ? eng.stats.magicPenPct : eng.stats.armorPenPct;
  const defense = opts.magic ? target.magicArmor : target.armor;
  const effDef = Math.max(0, defense * (1 - Math.min(0.85, pen)));
  const mitigated = raw * critMult * executeMult * (100 / (100 + effDef));
  const truePct = Math.min(0.45, eng.stats.trueDamageChance);
  const finalDmg = Math.max(1, Math.round(mitigated * (1 - truePct) + raw * critMult * executeMult * truePct));

  eng.subtractFighterHp(target, finalDmg);
  eng.recordPlayerDamageOut(target, finalDmg, opts.tag);
  target.flashTimer = 0.14;

  if (opts.pinEclipseSec && opts.pinEclipseSec > 0) {
    target.eclipsePinTimer = Math.max(target.eclipsePinTimer ?? 0, opts.pinEclipseSec);
  }
  if (opts.blazeAstralSec && opts.blazeAstralSec > 0) {
    target.astralBlazeTimer = Math.max(target.astralBlazeTimer ?? 0, opts.blazeAstralSec);
  }
  if (opts.burnSec && opts.burnSec > 0 && opts.burnDps && opts.burnDps > 0) {
    const scaledBurn = Math.round(opts.burnDps * Math.max(1, eng.stats.effectiveAtk / 42) * LEGENDARY_POWER_BOOST);
    target.burnTimer = Math.max(target.burnTimer, opts.burnSec);
    if (scaledBurn >= target.burnDps) target.burnOwner = eng.characterId;
    target.burnDps = Math.max(target.burnDps, scaledBurn);
  }

  applyLegendaryControl(eng, target, {
    stunSec: Math.max(opts.stunSec ?? 0, ambushStun),
    freezeSec: opts.freezeSec,
    frostStacks: opts.frostStacks,
    slowSec: opts.slowSec,
    knockbackX: opts.knockbackX,
    knockbackY: opts.knockbackY,
  });

  const dir: 1 | -1 = target.x >= p.x ? 1 : -1;
  if (opts.posture && opts.posture > 0) {
    if (target.isBoss && opts.tag === 'skillR') {
      target.guardHp = Math.max(1, target.guardHp - opts.posture);
      target.guardRegenDelay = 2.6;
    } else {
      const hadGuard = target.guardHp > 0;
      eng.applyEnemyPostureDamage(target, opts.posture, dir);
      if (hadGuard && target.guardHp <= 0 && p.stance === 'ruanguang') {
        eng.healFighter(p, Math.max(8, Math.round(p.maxHp * 0.045)));
        eng.vfx.spawnFloatingText(p.x, p.y - 118, '+4.5% HP DƯƠNG HỒN', 0xfef08a, 15);
      }
    }
  }

  eng.vfx.spawnImpact(target.x, target.y - 52 * target.scale, dir, p.palette, Boolean(opts.heavy), eng.stats.vfxScale);
  if (opts.vfxTheme) {
    spawnThemeImpactVfx(eng, target, dir, opts.vfxTheme, Boolean(opts.heavy));
  }
  eng.spawnDamageNumber(target.x, target.y - 98 * target.scale, finalDmg, {
    kind: opts.magic ? 'magic' : 'physical',
    isCrit,
    heavy: Boolean(opts.heavy || isCrit),
  });
  sound.playHit(Boolean(opts.heavy || isCrit));

  eng.combo++;
  eng.comboTimer = 3.0;
  if (eng.combo > eng.maxCombo) eng.maxCombo = eng.combo;
  if (opts.tag !== 'skillR' && opts.tag !== 'skillQ') {
    eng.energy = Math.min(eng.maxEnergy, eng.energy + (opts.heavy ? 8 : 5) * eng.stats.energyGainMult);
  }

  if (target.hp <= 0 && !target.isDummy) {
    eng.handleEnemyKilled(p, target, dir);
  }
  return finalDmg;
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}

function startLegendaryVisualAction(
  eng: StickmanGameEngine,
  p: Fighter,
  state: 'attack1' | 'attack2' | 'attack3' | 'skillE' | 'skillQ',
  duration: number
): void {
  p.currentAttack = null;
  p.state = state;
  p.stateTime = 0;
  p.stateDuration = duration;
  p.aiAnimTimer = duration;
  p.attackSpeedScale = Math.max(1, eng.stats.attackSpeedMult);
  p.slashSpawned = false;
  p.hitTargets.clear();
}

function artAimPoint(eng: StickmanGameEngine, p: Fighter): Vec2 {
  if (eng.hasMousePos) return eng.getMouseWorldPos();
  return { x: p.x + p.facing * 350, y: p.y - 48 };
}

export function startLegendaryArt(eng: StickmanGameEngine, id?: LegendaryHeroId): void {
  const heroId: LegendaryHeroId | null = id ?? (isLegendaryHeroId(eng.characterId) ? eng.characterId : null);
  const p = eng.player;
  if (!heroId || !p || p.state === 'death' || p.state === 'hit' || p.state === 'stunned' || p.legendaryCast ||
      eng.energy < LEGENDARY_ART.energy || (p.legendaryCooldown ?? 0) > 0) return;
  const aim = artAimPoint(eng, p);
  p.facing = aim.x >= p.x ? 1 : -1;
  p.legendaryAimAngle = Math.atan2(aim.y - (p.y - 54), aim.x - p.x);
  p.legendaryCast = aimArt(heroId, p.x, p.y - 48, p.facing, aim, eng.arena.arenaLeft + 48, eng.arena.arenaRight - 48);
  eng.energy = Math.max(0, eng.energy - LEGENDARY_ART.energy);
  p.legendaryCooldown = LEGENDARY_ART.cooldown;
  p.vx = 0;
  startLegendaryVisualAction(eng, p, 'skillE', LEGENDARY_ART.windup + LEGENDARY_ART.recovery);
  sound.playTelegraphWarning(true);
  const kit = LEGENDARY_KITS[heroId];
  eng.vfx.spawnAuraRing(p.x, p.y - 52, p.palette.glow, 92);
  eng.vfx.spawnFloatingText(p.x, p.y - 124, `${kit.name}!`, p.palette.bladeEdge, 22);
  const ART_CALLOUTS: Record<LegendaryHeroId, string> = {
    ruanguang: 'NHẬT CHẤN — THIÊN HỎA BÙNG NỔ!',
    onukatome: 'XUYÊN NGUYỆT — TIỄN QUANG PHÁ BĂNG!',
    shurunji: 'ẢNH TRẢM — TÀNG HÌNH ĐOẠN KHÔNG!',
    mogolle: 'HẤP TINH THIÊN HỎA — HỐ ĐEN BÙNG CHÁY!',
  };
  eng.pushEvent('combo', ART_CALLOUTS[heroId], p);
}

function releaseArt(eng: StickmanGameEngine, p: Fighter, cast: ArtZone): void {
  const targets = getLivingTargets(eng);
  const sc = eng.stats.vfxScale;

  if (cast.id === 'ruanguang') {
    eng.vfx.spawnAirPillar(cast.x, eng.arena.groundY, SOLAR_FIRE_PALETTE, sc * 1.35, true);
    eng.vfx.spawnGroundExplosion(cast.x, eng.arena.groundY, p.facing, SOLAR_FIRE_PALETTE, true, sc * 1.22);
    eng.vfx.spawnAuraRing(cast.x, cast.y, 0xfef08a, cast.radius * 1.25);
    eng.vfx.spawnAuraRing(cast.x, cast.y, 0xf97316, cast.radius * 1.05);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      eng.vfx.spawnBlinkBeam(
        cast.x,
        cast.y,
        cast.x + Math.cos(a) * cast.radius * 1.15,
        cast.y + Math.sin(a) * cast.radius * 0.72,
        0xf59e0b,
        0xfef9c3
      );
    }
    eng.combatFeel.addDirectionalImpact(p.facing, 0.35, 18, 12);
    eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.24);
    for (const t of targets) if (artHits(cast, t.x, t.y - 48)) {
      dealLegendaryHit(eng, p, t, {
        baseDmg: 96,
        heavy: true,
        posture: 85,
        tag: 'skillR',
        stunSec: 1.35,
        slowSec: 2.5,
        burnSec: 4.0,
        burnDps: 28,
        vfxTheme: 'solar',
      });
    }
    return;
  }

  if (cast.id === 'onukatome') {
    const dx = cast.endX - cast.x;
    const dy = cast.endY - cast.y;
    const angle = Math.atan2(dy, dx);
    const len = Math.hypot(dx, dy);
    p.legendaryAimAngle = angle;
    eng.vfx.spawnBlinkBeam(cast.x, cast.y, cast.endX, cast.endY, 0x38bdf8, 0xf0f9ff);
    eng.vfx.spawnBlinkBeam(cast.x, cast.y - 3, cast.endX, cast.endY - 3, 0x0284c7, 0xbae6fd);
    eng.vfx.spawnSonicShot(cast.x, cast.y, p.facing, len, ECLIPSE_FROST_PALETTE, sc * 1.35, true, true, angle);
    eng.vfx.spawnAuraRing(cast.x, cast.y, 0x7dd3fc, 95);
    eng.combatFeel.addDirectionalImpact(p.facing, -0.1, 14, 10);
    for (const t of targets) if (artHits(cast, t.x, t.y - 48)) {
      const farCrit = Math.hypot(t.x - cast.x, t.y - 48 - cast.y) >= 250;
      dealLegendaryHit(eng, p, t, {
        baseDmg: 88,
        heavy: true,
        posture: 48,
        tag: 'skillR',
        forceCrit: farCrit,
        critBonus: 0.25,
        pinEclipseSec: 8.0,
        freezeSec: 1.55,
        slowSec: 3.2,
        vfxTheme: 'eclipse',
      });
    }
    return;
  }

  if (cast.id === 'shurunji') {
    const startX = p.x;
    const endX = cast.endX;
    for (let i = 0; i < 5; i++) {
      const frac = i / 4;
      const sx = startX + (endX - startX) * frac;
      eng.vfx.spawnAfterimage(p.joints, 0xf43f5e, p.scale);
      eng.vfx.spawnAuraRing(sx, cast.y, 0xf43f5e, 68 + i * 8);
    }
    p.x = endX;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.36);
    eng.vfx.spawnBlinkBeam(cast.x, cast.y, endX, cast.y, 0xf43f5e, 0xfff1f2);
    eng.vfx.spawnBlinkBeam(cast.x, cast.y - 10, endX, cast.y + 8, 0x9f1239, 0xfda4af);
    eng.vfx.spawnXSlash((startX + endX) * 0.5, cast.y, p.facing, 138 * sc, p.palette, sc * 1.3, true);
    eng.vfx.spawnXSlash(endX, cast.y, p.facing, 118 * sc, p.palette, sc * 1.15, true);
    eng.combatFeel.addDirectionalImpact(p.facing, 0, 16, 11);
    eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.2);

    for (const t of targets) if (artHits(cast, t.x, t.y - 48)) {
      dealLegendaryHit(eng, p, t, {
        baseDmg: 96,
        heavy: true,
        posture: 52,
        tag: 'skillR',
        critBonus: 0.35,
        executeBelow45: true,
        stunSec: 0.9,
        slowSec: 2.6,
        vfxTheme: 'phantom',
        keepStealth: true,
      });
    }
    // Cloak Shurunji in Phantom Stealth hidden on both PvE and PvP maps!
    grantShurunjiStealth(eng, p, SHURUNJI_STEALTH_R_SEC);
    return;
  }

  // Mogolle: HẤP TINH THIÊN HỎA — blazing cosmic gravity vortex + stun + Astral Blaze!
  eng.vfx.spawnAirPillar(cast.x, eng.arena.groundY, ASTRAL_BLAZE_PALETTE, sc * 1.3, true);
  eng.vfx.spawnGroundExplosion(cast.x, eng.arena.groundY, p.facing, ASTRAL_BLAZE_PALETTE, true, sc * 1.2);
  eng.vfx.spawnAuraRing(cast.x, cast.y, 0xf97316, cast.radius * 1.25);
  eng.vfx.spawnAuraRing(cast.x, cast.y, 0xc084fc, cast.radius * 1.05);
  eng.vfx.spawnAuraRing(cast.x, cast.y, 0xfef08a, cast.radius * 0.65);
  for (let i = 0; i < 16; i++) {
    eng.vfx.spawnEmber(cast.x + (battleRandom() - 0.5) * cast.radius, cast.y + (battleRandom() - 0.5) * 90, i % 2 === 0 ? 0xf97316 : 0xfef08a);
  }
  eng.combatFeel.addDirectionalImpact(p.facing, 0.2, 16, 12);
  eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.22);

  for (const t of targets) if (artHits(cast, t.x, t.y - 48)) {
    if (t.invincibleTimer > 0) continue;
    const immune = t.isBoss || eng.isFighterControlImmune(t);
    if (!immune && !t.isDummy) {
      t.x = Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, t.x + (cast.x - t.x) * 0.72));
      t.vx = 0;
    }
    dealLegendaryHit(eng, p, t, {
      baseDmg: 84,
      magic: true,
      heavy: true,
      posture: 48,
      tag: 'skillR',
      stunSec: 1.25,
      slowSec: 3.2,
      burnSec: 4.2,
      burnDps: 28,
      blazeAstralSec: 8.0,
      vfxTheme: 'astral',
    });
  }
}

function executePendingLegendaryQ(eng: StickmanGameEngine, p: Fighter): void {
  const pending = p.legendaryQPending;
  if (!pending) return;
  p.legendaryQPending = undefined;
  const targets = getLivingTargets(eng);
  const sc = eng.stats.vfxScale;

  if (pending.id === 'onukatome') {
    const preSet = new Set(pending.preMarkedIds);
    const pinnedTargets = targets.filter((t) => (t.eclipsePinTimer ?? 0) > 0);
    const strikeList = pinnedTargets.length > 0 ? pinnedTargets : targets.slice(0, 1);

    eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.28);
    eng.combatFeel.addDirectionalImpact(p.facing, 0.45, 22, 15);
    sound.playUltimateBlast();

    for (const t of strikeList) {
      const prePinned = preSet.has(t.id);
      const dmg = prePinned ? 224 : 168;
      // Orbital Eclipse Star-Lance rain from sky onto pinned target!
      for (let i = -1; i <= 1; i++) {
        const ox = t.x + i * 24;
        eng.vfx.spawnBlinkBeam(ox, t.y - 440, ox, eng.arena.groundY, i === 0 ? 0x38bdf8 : 0x0284c7, 0xf0f9ff);
      }
      eng.vfx.spawnAirPillar(t.x, eng.arena.groundY, ECLIPSE_FROST_PALETTE, sc * 1.25, true);
      eng.vfx.spawnAuraRing(t.x, t.y - 48, 0x38bdf8, 138 * sc);
      eng.vfx.spawnAuraRing(t.x, t.y - 48, 0xf0f9ff, 92 * sc);
      if (prePinned) {
        eng.vfx.spawnFloatingText(t.x, t.y - 138, 'KÍCH NỔ GHIM +33%!', 0xbae6fd, 19);
      }
      dealLegendaryHit(eng, p, t, {
        baseDmg: dmg,
        heavy: true,
        posture: 72,
        tag: 'skillQ',
        forceCrit: true,
        freezeSec: 1.8,
        slowSec: 3.8,
        vfxTheme: 'eclipse',
      });
      // Consume Eclipse Pin after orbital detonation
      t.eclipsePinTimer = 0;
    }
    return;
  }

  // Mogolle: Blazing Supernova detonation on Singularity + all Astral Blaze marked targets!
  const preSet = new Set(pending.preMarkedIds);
  const cx = pending.aimX;
  const cy = pending.aimY;
  eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.34);
  eng.combatFeel.addDirectionalImpact(p.facing, 0.42, 24, 16);
  sound.playUltimateBlast();

  eng.vfx.spawnAirPillar(cx, eng.arena.groundY, ASTRAL_BLAZE_PALETTE, sc * 1.55, true);
  eng.vfx.spawnGroundExplosion(cx, eng.arena.groundY, p.facing, ASTRAL_BLAZE_PALETTE, true, sc * 1.45);
  for (let wave = 0; wave < 3; wave++) {
    eng.vfx.spawnAuraRing(cx, cy, wave === 0 ? 0xfef08a : wave === 1 ? 0xf97316 : 0xc084fc, (150 + wave * 95) * sc);
  }
  for (let i = 0; i < 24; i++) {
    eng.vfx.spawnEmber(cx + (battleRandom() - 0.5) * 320, cy + (battleRandom() - 0.5) * 140, i % 2 === 0 ? 0xf97316 : 0xfef08a);
  }

  for (const t of targets) {
    const inRadius = Math.hypot(t.x - cx, (t.y - 48) - cy) <= 440;
    const isBlazed = (t.astralBlazeTimer ?? 0) > 0;
    if (!inRadius && !isBlazed) continue;

    const preMarked = preSet.has(t.id);
    if (!t.isBoss && !eng.isFighterControlImmune(t) && !t.isDummy && inRadius) {
      t.x += (cx - t.x) * 0.58;
    }
    eng.vfx.spawnAirPillar(t.x, eng.arena.groundY, ASTRAL_BLAZE_PALETTE, sc * 1.1, false);
    if (preMarked) {
      eng.vfx.spawnFloatingText(t.x, t.y - 140, 'BÙNG CHÁY HỎA TINH +30%!', 0xfdba74, 19);
    }
    dealLegendaryHit(eng, p, t, {
      baseDmg: preMarked ? 232 : 178,
      magic: true,
      heavy: true,
      posture: 82,
      tag: 'skillQ',
      critBonus: 0.35,
      stunSec: 1.5,
      slowSec: 3.5,
      burnSec: 5.0,
      burnDps: 36,
      vfxTheme: 'astral',
    });
    t.astralBlazeTimer = 0;
  }
}

export function stepLegendaryCast(eng: StickmanGameEngine, p: Fighter, onGround: boolean, dt = 1 / 60): void {
  if (p.legendaryQPending) {
    p.legendaryQPending.timer -= dt;
    if (p.legendaryQPending.timer <= 0) {
      executePendingLegendaryQ(eng, p);
    }
  }

  const cast = p.legendaryCast;
  if (!cast) return;
  if (p.state !== 'skillE') {
    p.legendaryCast = undefined;
    return;
  }
  if (p.stateTime >= LEGENDARY_ART.windup) {
    p.legendaryCast = undefined;
    releaseArt(eng, p, cast);
    return;
  }
  if (onGround) p.vx = 0;
}

/**
 * Distinct Legendary Basic Attacks — completely bespoke animations & mechanics,
 * never falling back to generic B→SS Ronin/Veldris/Alkone swings!
 */
export function dispatchLegendaryBasicAttack(
  eng: StickmanGameEngine,
  aimWorld?: Vec2
): boolean {
  const id = eng.characterId;
  const p = eng.player;
  if (!p || !isLegendaryHeroId(id)) return false;

  const step = (p.legendaryComboStep ?? 0) % 3;
  p.legendaryComboStep = (step + 1) % 3;
  const attackState: 'attack1' | 'attack2' | 'attack3' = step === 0 ? 'attack1' : step === 1 ? 'attack2' : 'attack3';
  const sc = eng.stats.vfxScale;

  // 1. RUANGUANG: Ranged Solar Beams from Solar Halberd (18.4 m)!
  if (id === 'ruanguang') {
    const aim = resolveAimPoint(eng, p, aimWorld, 560);
    const dx = aim.x - p.x;
    const dy = aim.y - (p.y - 58);
    const len = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const angle = Math.atan2(uy, ux);
    p.facing = dx >= 0 ? 1 : -1;
    p.legendaryAimAngle = angle;

    const range = step === 2 ? 980 : 900;
    const corridor = step === 2 ? 68 : 48;
    const originX = p.x + ux * 54;
    const originY = p.y - 58 + uy * 26;
    const endX = originX + ux * range;
    const endY = originY + uy * range;

    startLegendaryVisualAction(eng, p, attackState, step === 2 ? 0.34 : 0.25);
    eng.attackCooldown = (step === 2 ? 0.34 : 0.25) / Math.max(0.9, eng.stats.attackSpeedMult);
    sound.playHeroBasicAttack('ruanguang', step === 2, step + 1);

    // Radiant multi-layered Solar Beam!
    eng.vfx.spawnBlinkBeam(originX, originY, endX, endY, step === 2 ? 0xdc2626 : 0xf59e0b, 0xfef9c3);
    eng.vfx.spawnBlinkBeam(originX, originY - 3, endX, endY - 3, 0xfbbf24, 0xffffff);
    eng.vfx.spawnSonicShot(originX, originY, p.facing, range, SOLAR_FIRE_PALETTE, sc * (step === 2 ? 1.25 : 0.92), step === 2, step === 2, angle);
    eng.vfx.spawnAuraRing(originX, originY, 0xfef08a, (step === 2 ? 82 : 52) * sc);
    for (let i = 0; i < (step === 2 ? 8 : 4); i++) {
      eng.vfx.spawnEmber(originX + ux * (60 + i * 75), originY + uy * (60 + i * 75), i % 2 === 0 ? 0xfef08a : 0xf97316);
    }

    const targets = getLivingTargets(eng);
    let hitAny = false;
    for (const t of targets) {
      if (pointToSegmentDist(t.x, t.y - 48, originX, originY, endX, endY) <= corridor) {
        hitAny = true;
        if (step === 2) {
          eng.vfx.spawnAirPillar(t.x, eng.arena.groundY, SOLAR_FIRE_PALETTE, sc * 0.88, false);
        }
        dealLegendaryHit(eng, p, t, {
          baseDmg: step === 2 ? 56 : step === 1 ? 42 : 36,
          heavy: step === 2,
          posture: step === 2 ? 32 : 16,
          tag: attackState,
          stunSec: step === 2 ? 0.75 : 0,
          burnSec: step === 2 ? 3.5 : 2.2,
          burnDps: step === 2 ? 24 : 14,
          knockbackX: step === 2 ? p.facing * 240 : p.facing * 80,
          vfxTheme: 'solar',
        });
      }
    }
    if (step === 2 && hitAny) {
      eng.combatFeel.addDirectionalImpact(p.facing, 0, 12, 8);
    }
    return true;
  }

  // 2. ONU-KATOME: Raised Longbow Star-Arrows, ultra-long range (23 m) + Frost Stacks + Eclipse Pin on hit 3!
  if (id === 'onukatome') {
    const aim = resolveAimPoint(eng, p, aimWorld, 720);
    const dx = aim.x - p.x;
    const dy = aim.y - (p.y - 60);
    const len = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const angle = Math.atan2(uy, ux);
    p.facing = dx >= 0 ? 1 : -1;
    p.legendaryAimAngle = angle;

    const range = 1150;
    // Arrow releases cleanly from the RAISED bow tip (chest/eye height), NOT the hip!
    const originX = p.x + ux * 46;
    const originY = p.y - 60 + uy * 34;
    const endX = originX + ux * range;
    const endY = originY + uy * range;

    startLegendaryVisualAction(eng, p, attackState, step === 2 ? 0.30 : 0.23);
    eng.attackCooldown = (step === 2 ? 0.28 : 0.21) / Math.max(0.9, eng.stats.attackSpeedMult);
    sound.playHeroBasicAttack('onukatome', step === 2, step + 1);

    eng.vfx.spawnBlinkBeam(originX, originY, endX, endY, step === 2 ? 0x0284c7 : 0x38bdf8, 0xf0f9ff);
    if (step === 2) {
      eng.vfx.spawnBlinkBeam(originX, originY - 2, endX, endY - 2, 0x7dd3fc, 0xffffff);
    }
    eng.vfx.spawnSonicShot(originX, originY, p.facing, range, ECLIPSE_FROST_PALETTE, sc * (step === 2 ? 1.1 : 0.78), step === 2, false, angle);
    eng.vfx.spawnAuraRing(originX, originY, 0x7dd3fc, (step === 2 ? 68 : 42) * sc);

    const targets = getLivingTargets(eng);
    for (const t of targets) {
      if (pointToSegmentDist(t.x, t.y - 48, originX, originY, endX, endY) <= (step === 2 ? 56 : 44)) {
        const dist = Math.hypot(t.x - p.x, t.y - p.y);
        dealLegendaryHit(eng, p, t, {
          baseDmg: step === 2 ? 50 : step === 1 ? 39 : 35,
          heavy: step === 2,
          posture: step === 2 ? 26 : 14,
          tag: attackState,
          critBonus: dist > 200 ? 0.25 : 0.05,
          slowSec: step === 2 ? 2.6 : 1.5,
          frostStacks: step === 2 ? 2 : 1,
          pinEclipseSec: step === 2 ? 7.0 : 0,
          vfxTheme: 'eclipse',
        });
        if (step === 2) {
          eng.vfx.spawnFloatingText(t.x, t.y - 110, 'GHIM NHẬT THỰC!', 0x7dd3fc, 15);
        }
      }
    }
    return true;
  }

  // 3. MOGOLLE: Raised Astral Codex, long-range (20 m) Blazing Star-Comets that ignite & explode on enemies!
  if (id === 'mogolle') {
    const aim = resolveAimPoint(eng, p, aimWorld, 640);
    const dx = aim.x - p.x;
    const dy = aim.y - (p.y - 62);
    const len = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const angle = Math.atan2(uy, ux);
    p.facing = dx >= 0 ? 1 : -1;
    p.legendaryAimAngle = angle;

    const range = 1000;
    const originX = p.x + ux * 48;
    const originY = p.y - 64 + uy * 26;
    let impactX = originX + ux * Math.min(range, Math.max(240, len));
    let impactY = originY + uy * Math.min(range, Math.max(240, len));

    // Snap impact onto closest enemy along the comet trajectory within 1000px
    const targets = getLivingTargets(eng);
    let primary: Fighter | null = null;
    let bestAlong = Infinity;
    for (const t of targets) {
      const tx = t.x;
      const ty = t.y - 48;
      const along = (tx - originX) * ux + (ty - originY) * uy;
      if (along < -20 || along > range) continue;
      const perp = pointToSegmentDist(tx, ty, originX, originY, originX + ux * range, originY + uy * range);
      if (perp <= 95 && along < bestAlong) {
        bestAlong = along;
        primary = t;
      }
    }
    if (primary) {
      impactX = primary.x;
      impactY = primary.y - 48;
    }

    startLegendaryVisualAction(eng, p, attackState, step === 2 ? 0.34 : 0.25);
    eng.attackCooldown = (step === 2 ? 0.32 : 0.24) / Math.max(0.9, eng.stats.attackSpeedMult);
    sound.playHeroBasicAttack('mogolle', step === 2, step + 1);

    // Blazing Astral Comet trail from raised Codex to impact point
    eng.vfx.spawnBlinkBeam(originX, originY, impactX, impactY, 0xf97316, 0xfef9c3);
    eng.vfx.spawnBlinkBeam(originX, originY - 3, impactX, impactY - 3, 0xc084fc, 0xfde047);
    eng.vfx.spawnAuraRing(originX, originY, 0xc084fc, 48 * sc);
    if (step === 2) {
      eng.vfx.spawnAirPillar(impactX, eng.arena.groundY, ASTRAL_BLAZE_PALETTE, sc * 0.95, false);
      eng.vfx.spawnGroundExplosion(impactX, eng.arena.groundY, p.facing, ASTRAL_BLAZE_PALETTE, false, sc * 0.95);
    } else {
      eng.vfx.spawnAuraRing(impactX, impactY, 0xf97316, 95 * sc);
      eng.vfx.spawnAuraRing(impactX, impactY, 0xc084fc, 74 * sc);
    }

    const splashRadius = step === 2 ? 148 : 112;
    for (const t of targets) {
      if (Math.hypot(t.x - impactX, (t.y - 48) - impactY) <= splashRadius) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: step === 2 ? 56 : step === 1 ? 42 : 36,
          magic: true,
          heavy: step === 2,
          posture: step === 2 ? 28 : 15,
          tag: attackState,
          slowSec: step === 2 ? 2.2 : 1.0,
          burnSec: step === 2 ? 4.0 : 3.0,
          burnDps: step === 2 ? 26 : 18,
          blazeAstralSec: 7.0,
          vfxTheme: 'astral',
        });
      }
    }
    return true;
  }

  // 4. SHURUNJI: Bespoke 3-hit Dimensional Twinblade slashes (distinct from B→SS)!
  const near = eng.findNearestEnemy(p.x);
  if (near && Math.abs(near.x - p.x) <= 290) {
    p.facing = near.x >= p.x ? 1 : -1;
    // Blink-step close on hit 1 & 3
    if (Math.abs(near.x - p.x) > 75 && (step === 0 || step === 2)) {
      const oldX = p.x;
      const targetX = Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, near.x - p.facing * 52));
      eng.vfx.spawnAfterimage(p.joints, 0xf43f5e, p.scale);
      eng.vfx.spawnBlinkBeam(oldX, p.y - 48, targetX, p.y - 48, 0xf43f5e, 0xfff1f2);
      p.x = targetX;
    }
  } else if (aimWorld) {
    p.facing = aimWorld.x >= p.x ? 1 : -1;
  }

  const reach = step === 2 ? 225 : 170;
  startLegendaryVisualAction(eng, p, attackState, step === 2 ? 0.28 : 0.2);
  eng.attackCooldown = (step === 2 ? 0.25 : 0.18) / Math.max(0.95, eng.stats.attackSpeedMult);
  p.vx = p.facing * (step === 2 ? 320 : 170);
  sound.playHeroBasicAttack('shurunji', step === 2, step + 1);

  if (step === 2) {
    eng.vfx.spawnXSlash(p.x + p.facing * 68, p.y - 52, p.facing, 118 * sc, p.palette, sc * 1.15, true);
    eng.vfx.spawnBlinkBeam(p.x, p.y - 52, p.x + p.facing * reach, p.y - 52, 0xf43f5e, 0xfff1f2);
  } else {
    eng.vfx.spawnSlash(
      p.x + p.facing * 42,
      p.y - 52,
      p.facing,
      96 * sc,
      step === 0 ? -1.8 : 1.4,
      step === 0 ? 1.2 : -1.5,
      p.palette,
      'arc',
      sc * 1.05
    );
  }

  const targets = getLivingTargets(eng);
  for (const t of targets) {
    const dx = (t.x - p.x) * p.facing;
    const dy = Math.abs((t.y - 48) - (p.y - 48));
    if (dx >= -45 && dx <= reach && dy <= 95) {
      dealLegendaryHit(eng, p, t, {
        baseDmg: step === 2 ? 54 : step === 1 ? 41 : 36,
        heavy: step === 2,
        posture: step === 2 ? 26 : 14,
        tag: attackState,
        critBonus: step === 2 ? 0.22 : 0.1,
        executeBelow45: true,
        slowSec: step === 2 ? 2.2 : 0,
        burnSec: step === 2 ? 2.5 : 0,
        burnDps: step === 2 ? 18 : 0,
        vfxTheme: 'phantom',
        allowAmbushBreak: true,
      });
    }
  }
  return true;
}

export function dispatchLegendarySkillE(eng: StickmanGameEngine): boolean {
  const id = eng.characterId;
  const p = eng.player;
  if (!p || !isLegendaryHeroId(id)) return false;
  const targets = getLivingTargets(eng);
  const sc = eng.stats.vfxScale;

  if (id === 'ruanguang') {
    const aim = resolveAimPoint(eng, p, undefined, 360);
    p.facing = aim.x >= p.x ? 1 : -1;
    p.legendaryAimAngle = p.facing === 1 ? 0 : Math.PI;
    const startX = p.x;
    const dashDist = 360;
    const targetX = Math.max(eng.arena.arenaLeft + 65, Math.min(eng.arena.arenaRight - 65, p.x + p.facing * dashDist));
    p.x = targetX;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.34);
    startLegendaryVisualAction(eng, p, 'skillE', 0.44);
    eng.skillECooldown = 5.2 * eng.getEffectiveCooldownMult();
    sound.playDash(true);

    // 3 Erupting Solar Pillars + Solar Meteor Trail!
    eng.vfx.spawnBlinkBeam(startX, p.y - 48, targetX, p.y - 48, 0xf59e0b, 0xfef9c3);
    eng.vfx.spawnBlinkBeam(startX, p.y - 36, targetX, p.y - 36, 0xdc2626, 0xfde047);
    for (let i = 0; i < 3; i++) {
      const px = startX + (targetX - startX) * ((i + 1) / 3);
      eng.vfx.spawnAirPillar(px, eng.arena.groundY, SOLAR_FIRE_PALETTE, sc * 0.95, i === 2);
    }
    eng.vfx.spawnGroundExplosion(targetX, eng.arena.groundY, p.facing, SOLAR_FIRE_PALETTE, true, sc * 1.15);
    eng.vfx.spawnAuraRing(targetX, p.y - 48, 0xfef08a, 185 * sc);
    eng.vfx.spawnFloatingText(targetX, p.y - 122, 'LIỆT NHẬT XUNG KÍCH!', 0xfef08a, 22);
    eng.combatFeel.addDirectionalImpact(p.facing, -0.25, 16, 11);

    for (const t of targets) {
      const minX = Math.min(startX, targetX) - 95;
      const maxX = Math.max(startX, targetX) + 95;
      if (t.x >= minX && t.x <= maxX && Math.abs(t.y - p.y) <= 135) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 86,
          heavy: true,
          posture: Math.round(t.maxGuardHp * 0.7),
          tag: 'skillE',
          stunSec: 1.25,
          slowSec: 2.6,
          burnSec: 4.0,
          burnDps: 26,
          knockbackX: p.facing * 260,
          knockbackY: -300,
          vfxTheme: 'solar',
        });
      }
    }
    return true;
  }

  if (id === 'onukatome') {
    const aim = resolveAimPoint(eng, p, undefined, 680);
    const dx = aim.x - p.x;
    const dy = aim.y - (p.y - 60);
    const baseAngle = Math.atan2(dy, dx);
    p.facing = dx >= 0 ? 1 : -1;
    p.legendaryAimAngle = baseAngle;

    // Agile backstep blink
    const retreatX = Math.max(eng.arena.arenaLeft + 65, Math.min(eng.arena.arenaRight - 65, p.x - p.facing * 155));
    eng.vfx.spawnAfterimage(p.joints, 0x38bdf8, p.scale);
    p.x = retreatX;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.3);
    startLegendaryVisualAction(eng, p, 'skillE', 0.42);
    eng.skillECooldown = 5.4 * eng.getEffectiveCooldownMult();
    sound.playDash(true);

    const originX = p.x + Math.cos(baseAngle) * 44;
    const originY = p.y - 60 + Math.sin(baseAngle) * 32;
    const fanRange = 980;
    eng.vfx.spawnAuraRing(originX, originY, 0x38bdf8, 128 * sc);
    eng.vfx.spawnFloatingText(p.x, p.y - 122, 'ẢNH BỘ GHIM TIỄN!', 0x7dd3fc, 22);

    const hitCountByTarget = new Map<number, number>();
    const fanAngles = [-0.24, -0.12, 0, 0.12, 0.24];
    for (const offset of fanAngles) {
      const ang = baseAngle + offset;
      const ex = originX + Math.cos(ang) * fanRange;
      const ey = originY + Math.sin(ang) * fanRange;
      eng.vfx.spawnBlinkBeam(originX, originY, ex, ey, 0x38bdf8, 0xf0f9ff);
      for (const t of targets) {
        if (pointToSegmentDist(t.x, t.y - 48, originX, originY, ex, ey) <= 58) {
          const prev = hitCountByTarget.get(t.id) ?? 0;
          if (prev >= 2) continue; // Cap at 2 arrows per target for clean burst balance
          hitCountByTarget.set(t.id, prev + 1);
          dealLegendaryHit(eng, p, t, {
            baseDmg: prev === 0 ? 48 : 30,
            heavy: prev === 0,
            posture: prev === 0 ? 30 : 12,
            tag: 'skillE',
            critBonus: 0.22,
            slowSec: 3.5,
            frostStacks: 2,
            pinEclipseSec: 8.0,
            vfxTheme: 'eclipse',
          });
        }
      }
    }
    for (const [tid] of hitCountByTarget) {
      const t = targets.find((x) => x.id === tid);
      if (t) eng.vfx.spawnFloatingText(t.x, t.y - 114, 'ĐÃ GHIM!', 0x7dd3fc, 16);
    }
    return true;
  }

  if (id === 'shurunji') {
    const chosen = [...targets]
      .filter((t) => Math.hypot(t.x - p.x, t.y - p.y) <= 540)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))
      .slice(0, 4);
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.42);
    startLegendaryVisualAction(eng, p, 'skillE', 0.44);
    eng.skillECooldown = 4.8 * eng.getEffectiveCooldownMult();
    sound.playDash(true);
    eng.vfx.spawnFloatingText(p.x, p.y - 122, 'TỐC BIẾN LIÊN TRẢM!', 0xfda4af, 22);

    if (chosen.length === 0) {
      const oldX = p.x;
      p.x = Math.max(eng.arena.arenaLeft + 65, Math.min(eng.arena.arenaRight - 65, p.x + p.facing * 280));
      eng.vfx.spawnBlinkBeam(oldX, p.y - 48, p.x, p.y - 48, 0xf43f5e, 0xfff1f2);
      eng.vfx.spawnXSlash(p.x, p.y - 52, p.facing, 112 * sc, p.palette, sc, true);
    } else {
      let prevX = p.x;
      let prevY = p.y - 48;
      for (const t of chosen) {
        eng.vfx.spawnAfterimage(p.joints, 0xf43f5e, p.scale);
        eng.vfx.spawnBlinkBeam(prevX, prevY, t.x, t.y - 48, 0xf43f5e, 0xfff1f2);
        prevX = t.x;
        prevY = t.y - 48;
        p.facing = t.x >= p.x ? 1 : -1;
        for (let k = 0; k < 2; k++) {
          dealLegendaryHit(eng, p, t, {
            baseDmg: 50,
            heavy: k === 1,
            posture: 24,
            tag: 'skillE',
            critBonus: 0.35,
            executeBelow45: true,
            slowSec: 2.5,
            vfxTheme: 'phantom',
            keepStealth: true,
          });
        }
      }
      const last = chosen[chosen.length - 1];
      p.x = Math.max(eng.arena.arenaLeft + 65, Math.min(eng.arena.arenaRight - 65, last.x + p.facing * 72));
    }
    grantShurunjiStealth(eng, p, SHURUNJI_STEALTH_E_SEC);
    return true;
  }

  // Mogolle: HỎA TINH LĂNG KÍNH — sweeping 950px blazing cosmic prism beam!
  const aim = resolveAimPoint(eng, p, undefined, 620);
  const dx = aim.x - p.x;
  const dy = aim.y - (p.y - 60);
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const angle = Math.atan2(uy, ux);
  p.facing = dx >= 0 ? 1 : -1;
  p.legendaryAimAngle = angle;

  startLegendaryVisualAction(eng, p, 'skillE', 0.46);
  eng.skillECooldown = 5.6 * eng.getEffectiveCooldownMult();
  sound.playDash(true);

  const originX = p.x + ux * 46;
  const originY = p.y - 62 + uy * 24;
  const beamRange = 950;
  const endX = originX + ux * beamRange;
  const endY = originY + uy * beamRange;
  const pullCenterX = originX + ux * Math.min(340, Math.max(180, len));

  eng.vfx.spawnBlinkBeam(originX, originY, endX, endY, 0xf97316, 0xfef9c3);
  eng.vfx.spawnBlinkBeam(originX, originY - 5, endX, endY - 5, 0xc084fc, 0xfde047);
  eng.vfx.spawnSonicShot(originX, originY, p.facing, beamRange, ASTRAL_BLAZE_PALETTE, sc * 1.25, true, true, angle);
  eng.vfx.spawnAuraRing(pullCenterX, p.y - 48, 0xf97316, 175 * sc);
  eng.vfx.spawnAuraRing(pullCenterX, p.y - 48, 0xc084fc, 138 * sc);
  eng.vfx.spawnFloatingText(p.x, p.y - 122, 'HỎA TINH LĂNG KÍNH!', 0xfdba74, 22);

  for (const t of targets) {
    if (pointToSegmentDist(t.x, t.y - 48, originX, originY, endX, endY) <= 105) {
      if (!t.isBoss && !eng.isFighterControlImmune(t) && !t.isDummy) {
        t.x += (pullCenterX - t.x) * 0.48;
      }
      dealLegendaryHit(eng, p, t, {
        baseDmg: 78,
        magic: true,
        heavy: true,
        posture: 44,
        tag: 'skillE',
        slowSec: 3.4,
        burnSec: 4.2,
        burnDps: 26,
        blazeAstralSec: 8.0,
        vfxTheme: 'astral',
      });
    }
  }
  return true;
}

export function dispatchLegendarySkillQ(eng: StickmanGameEngine): boolean {
  const id = eng.characterId;
  const p = eng.player;
  if (!p || !isLegendaryHeroId(id)) return false;
  const targets = getLivingTargets(eng);
  const sc = eng.stats.vfxScale;
  eng.energy = 0;
  p.invincibleTimer = Math.max(p.invincibleTimer, 0.72);
  sound.playUltimateBlast();
  eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.3);

  if (id === 'ruanguang') {
    startLegendaryVisualAction(eng, p, 'skillQ', 0.68);
    eng.skillQCooldown = 12.0 * eng.getEffectiveCooldownMult();
    eng.playerShield = Math.max(eng.playerShield, Math.round(p.maxHp * 0.36));
    eng.playerMaxShield = Math.max(eng.playerMaxShield, eng.playerShield);

    eng.vfx.spawnAuraRing(p.x, p.y - 52, 0xfef08a, 340 * sc);
    eng.vfx.spawnAuraRing(p.x, p.y - 52, 0xf97316, 260 * sc);
    eng.vfx.spawnGroundExplosion(p.x, eng.arena.groundY, p.facing, SOLAR_FIRE_PALETTE, true, sc * 1.45);
    eng.vfx.spawnFloatingText(p.x, p.y - 134, 'LĨNH VỰC THÁI DƯƠNG!', 0xfef08a, 24);
    eng.combatFeel.addDirectionalImpact(p.facing, 0.35, 24, 16);

    for (let i = -3; i <= 3; i++) {
      const sx = p.x + i * 115;
      eng.vfx.spawnAirPillar(sx, eng.arena.groundY, SOLAR_FIRE_PALETTE, sc * 1.15, i === 0);
      eng.vfx.spawnBlinkBeam(sx, p.y - 420, sx, eng.arena.groundY, 0xf59e0b, 0xfef9c3);
    }
    for (const t of targets) {
      if (Math.abs(t.x - p.x) <= 460) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 190,
          heavy: true,
          posture: Math.round(t.maxGuardHp * 0.9),
          tag: 'skillQ',
          critBonus: 0.32,
          stunSec: 1.6,
          slowSec: 3.0,
          burnSec: 5.0,
          burnDps: 36,
          vfxTheme: 'solar',
        });
      }
    }
    return true;
  }

  if (id === 'onukatome') {
    const aim = resolveAimPoint(eng, p, undefined, 760);
    const dx = aim.x - p.x;
    const dy = aim.y - (p.y - 60);
    const len = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const angle = Math.atan2(uy, ux);
    p.facing = dx >= 0 ? 1 : -1;
    p.legendaryAimAngle = angle;

    startLegendaryVisualAction(eng, p, 'skillQ', 0.64);
    eng.skillQCooldown = 12.5 * eng.getEffectiveCooldownMult();

    // Snapshot targets ALREADY pinned by E / R / Basic-3 for +33% bonus detonation!
    const preMarkedIds = targets.filter((t) => (t.eclipsePinTimer ?? 0) > 0).map((t) => t.id);

    // Phase 1 (Pin): Aimed Starlight Pinning Beam from raised bow locks targets in sightline!
    const originX = p.x + ux * 46;
    const originY = p.y - 60 + uy * 32;
    const endX = originX + ux * 1180;
    const endY = originY + uy * 1180;
    eng.vfx.spawnBlinkBeam(originX, originY, endX, endY, 0x38bdf8, 0xf0f9ff);
    eng.vfx.spawnSonicShot(originX, originY, p.facing, 1180, ECLIPSE_FROST_PALETTE, sc * 1.15, true, false, angle);
    eng.vfx.spawnAuraRing(originX, originY, 0x7dd3fc, 135 * sc);
    eng.vfx.spawnFloatingText(p.x, p.y - 134, 'THIÊN HÀ QUỸ ĐẠO · GHIM!', 0x7dd3fc, 24);

    for (const t of targets) {
      const inBeam = pointToSegmentDist(t.x, t.y - 48, originX, originY, endX, endY) <= 130;
      const inCloseRing = Math.hypot(t.x - p.x, t.y - p.y) <= 220;
      if (inBeam || inCloseRing) {
        t.eclipsePinTimer = Math.max(t.eclipsePinTimer ?? 0, 8.0);
        eng.vfx.spawnAuraRing(t.x, t.y - 48, 0x38bdf8, 86);
        eng.vfx.spawnFloatingText(t.x, t.y - 108, 'KHÓA QUỸ ĐẠO!', 0xbae6fd, 16);
      }
    }

    // Phase 2 (Fire): After 0.22s lock-on pulse, orbital Star-Lances rain onto ALL pinned targets!
    p.legendaryQPending = {
      id: 'onukatome',
      timer: 0.22,
      aimX: aim.x,
      aimY: aim.y,
      preMarkedIds,
      stage: 0,
    };
    return true;
  }

  if (id === 'shurunji') {
    startLegendaryVisualAction(eng, p, 'skillQ', 0.66);
    eng.skillQCooldown = 11.5 * eng.getEffectiveCooldownMult();
    eng.vfx.spawnFloatingText(p.x, p.y - 134, 'TUYỆT SÁT CẮT KHÔNG GIAN!', 0xfda4af, 24);
    eng.vfx.spawnAuraRing(p.x, p.y - 52, 0xf43f5e, 330 * sc);
    eng.combatFeel.addDirectionalImpact(p.facing, 0, 24, 16);

    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const x1 = p.x + Math.cos(ang) * 280;
      const y1 = p.y - 58 + Math.sin(ang) * 145;
      const x2 = p.x - Math.cos(ang) * 280;
      const y2 = p.y - 58 - Math.sin(ang) * 145;
      eng.vfx.spawnBlinkBeam(x1, y1, x2, y2, i % 2 === 0 ? 0xf43f5e : 0x9f1239, 0xfff1f2);
    }
    eng.vfx.spawnXSlash(p.x, p.y - 52, p.facing, 180 * sc, p.palette, sc * 1.4, true);

    for (const t of targets) {
      if (Math.hypot(t.x - p.x, t.y - p.y) <= 420) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 192,
          heavy: true,
          posture: Math.round(t.maxGuardHp * 0.85),
          tag: 'skillQ',
          critBonus: 0.45,
          executeBelow45: true,
          stunSec: 1.4,
          slowSec: 3.0,
          vfxTheme: 'phantom',
          keepStealth: true,
        });
      }
    }
    grantShurunjiStealth(eng, p, SHURUNJI_STEALTH_Q_SEC);
    return true;
  }

  // Mogolle: SIÊU TÂN TINH HƯ KHÔNG — Astral Seal lock-on -> blazing Supernova detonation!
  const aim = resolveAimPoint(eng, p, undefined, 420);
  p.facing = aim.x >= p.x ? 1 : -1;
  p.legendaryAimAngle = Math.atan2(aim.y - (p.y - 60), aim.x - p.x);
  startLegendaryVisualAction(eng, p, 'skillQ', 0.68);
  eng.skillQCooldown = 13.0 * eng.getEffectiveCooldownMult();

  const preMarkedIds = targets.filter((t) => (t.astralBlazeTimer ?? 0) > 0).map((t) => t.id);
  const cx = Math.max(eng.arena.arenaLeft + 90, Math.min(eng.arena.arenaRight - 90, aim.x));
  const cy = Math.max(120, Math.min(eng.arena.groundY - 40, aim.y));

  // Phase 1: Seal & Gravity pull + ignite un-marked targets in zone!
  eng.vfx.spawnBlinkBeam(p.x, p.y - 62, cx, cy, 0xc084fc, 0xfef08a);
  eng.vfx.spawnAuraRing(cx, cy, 0xc084fc, 280 * sc);
  eng.vfx.spawnAuraRing(cx, cy, 0xf97316, 210 * sc);
  eng.vfx.spawnFloatingText(cx, cy - 88, 'ẤN SIÊU TÂN TINH!', 0xfdba74, 24);

  for (const t of targets) {
    if (Math.hypot(t.x - cx, (t.y - 48) - cy) <= 440) {
      t.astralBlazeTimer = Math.max(t.astralBlazeTimer ?? 0, 8.0);
      eng.vfx.spawnAuraRing(t.x, t.y - 48, 0xf97316, 84);
    }
  }

  // Phase 2: 0.24s later, massive blazing Supernova erupts on Singularity & all Astral-Blaze targets!
  p.legendaryQPending = {
    id: 'mogolle',
    timer: 0.24,
    aimX: cx,
    aimY: cy,
    preMarkedIds,
    stage: 0,
  };
  return true;
}
