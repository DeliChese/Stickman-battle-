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

/** Rebalanced combat resonance multiplier across all 4 Legendary kits (trimmed inflation). */
export const LEGENDARY_POWER_BOOST = 0.9;

export const SHURUNJI_STEALTH_E_SEC = 2.0;
export const SHURUNJI_STEALTH_R_SEC = 2.8;
export const SHURUNJI_STEALTH_Q_SEC = 2.5;

export const RUANGUANG_COMBO_PAUSE_SEC = 0.7;
export const RUANGUANG_HIT5_GUARD_BREAK_PCT = 0.15;
export const RUANGUANG_F_COOLDOWN = 22.0;
export const RUANGUANG_F_EXPLOSION_RADIUS = 250; // 5m * 50px/m
export const RUANGUANG_F_LEAP_WINDOW = 7.0;
export const RUANGUANG_F_HOVER_OFFSET_Y = 268; // matches Ronin mid-air Q hover height

export const ONU_MAX_ARROWS = 15;
export const ONU_RELOAD_SEC = 3.0;

const ASTRAL_BLAZE_PALETTE: FighterPalette = {
  core: 0x120624, coreShadow: 0x070212, coreHighlight: 0x2e1065,
  outline: 0xf97316, glow: 0xf59e0b,
  slashOuter: 0x9333ea, slashMid: 0xf97316, slashCore: 0xfef9c3,
  eye: 0xfef08a, aura: 0xc084fc, bladeEdge: 0xfef08a, bladeHilt: 0x3b0764,
  scarfPrimary: 0x6d28d9, scarfTrim: 0xfde047,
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
      eng.vfx.spawnLegendaryBurst('solar_corona', tx, eng.arena.groundY, 92 * sc, sc * 0.85);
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
    eng.vfx.spawnLegendaryBurst('dimensional_rift', tx - dir * 52, ty + 28, heavy ? 22 : 14, sc, {
      x2: tx + dir * 58,
      y2: ty - 34,
      duration: heavy ? 0.52 : 0.36,
    });
    eng.vfx.spawnImpactFlareAsset(tx, ty, 0xf43f5e, heavy ? 0.42 : 0.28);
    eng.vfx.spawnAuraRing(tx, ty, 0xf43f5e, (heavy ? 98 : 58) * sc);
  } else if (theme === 'astral') {
    // Swirling cosmic vortex flare right on the enemy (no generic sky pillar!)
    eng.vfx.spawnImpactFlareAsset(tx, ty, 0xf97316, heavy ? 0.44 : 0.3);
    eng.vfx.spawnAuraRing(tx, ty, 0xf97316, (heavy ? 116 : 74) * sc);
    eng.vfx.spawnAuraRing(tx, ty, 0xc084fc, (heavy ? 92 : 58) * sc);
    for (let i = 0; i < (heavy ? 8 : 5); i++) {
      const col = i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0xf97316 : 0xc084fc;
      eng.vfx.spawnEmber(tx + (battleRandom() - 0.5) * 52, ty + (battleRandom() - 0.5) * 44, col);
    }
    if (heavy) {
      eng.vfx.spawnLegendaryBurst('astral_singularity', tx, ty, 88 * sc, sc * 0.8);
    }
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
    // Outward ground-level Solar Corona Nova (unique to Ruanguang — NO vertical sky pillar!)
    eng.vfx.spawnLegendaryBurst('solar_corona', cast.x, eng.arena.groundY, cast.radius * 1.15, sc * 1.15);
    eng.vfx.spawnAuraRing(cast.x, cast.y, 0xfef08a, cast.radius * 1.25);
    eng.vfx.spawnAuraRing(cast.x, cast.y, 0xf97316, cast.radius * 1.0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      eng.vfx.spawnLegendaryArrow(
        cast.x,
        cast.y,
        cast.x + Math.cos(a) * cast.radius * 1.25,
        cast.y + Math.sin(a) * cast.radius * 0.55,
        'solar',
        false,
        0.28
      );
    }
    eng.combatFeel.addDirectionalImpact(p.facing, 0.3, 16, 10);
    eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.2);
    for (const t of targets) if (artHits(cast, t.x, t.y - 48)) {
      dealLegendaryHit(eng, p, t, {
        baseDmg: 86,
        heavy: true,
        posture: 72,
        tag: 'skillR',
        stunSec: 1.2,
        slowSec: 2.3,
        burnSec: 3.6,
        burnDps: 22,
        vfxTheme: 'solar',
      });
    }
    return;
  }

  if (cast.id === 'onukatome') {
    const dx = cast.endX - cast.x;
    const dy = cast.endY - cast.y;
    const angle = Math.atan2(dy, dx);
    p.legendaryAimAngle = angle;
    // Giant flying crystalline Eclipse Piercing Arrow (matches Achiko's bow feel!)
    eng.vfx.spawnLegendaryArrow(cast.x, cast.y, cast.endX, cast.endY, 'eclipse', true, 0.34);
    eng.vfx.spawnAuraRing(cast.x, cast.y, 0x7dd3fc, 92);
    eng.combatFeel.addDirectionalImpact(p.facing, -0.1, 13, 9);
    for (const t of targets) if (artHits(cast, t.x, t.y - 48)) {
      const farCrit = Math.hypot(t.x - cast.x, t.y - 48 - cast.y) >= 250;
      dealLegendaryHit(eng, p, t, {
        baseDmg: 80,
        heavy: true,
        posture: 44,
        tag: 'skillR',
        forceCrit: farCrit,
        critBonus: 0.2,
        pinEclipseSec: 7.5,
        freezeSec: 1.4,
        slowSec: 3.0,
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
      eng.vfx.spawnAuraRing(sx, cast.y, 0xf43f5e, 64 + i * 7);
    }
    p.x = endX;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.34);
    // Persistent dark-crimson Spatial-Tear corridor scar ripped open along dash path!
    eng.vfx.spawnLegendaryBurst('dimensional_rift', cast.x, cast.y, 46, sc * 1.1, {
      x2: endX,
      y2: cast.y,
      duration: 0.64,
    });
    eng.vfx.spawnXSlash((startX + endX) * 0.5, cast.y, p.facing, 134 * sc, p.palette, sc * 1.25, true);
    eng.vfx.spawnXSlash(endX, cast.y, p.facing, 114 * sc, p.palette, sc * 1.1, true);
    eng.combatFeel.addDirectionalImpact(p.facing, 0, 14, 10);
    eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.18);

    for (const t of targets) if (artHits(cast, t.x, t.y - 48)) {
      dealLegendaryHit(eng, p, t, {
        baseDmg: 86,
        heavy: true,
        posture: 48,
        tag: 'skillR',
        critBonus: 0.3,
        executeBelow45: true,
        stunSec: 0.85,
        slowSec: 2.4,
        vfxTheme: 'phantom',
        keepStealth: true,
      });
    }
    // Cloak Shurunji in Phantom Stealth hidden on both PvE and PvP maps!
    grantShurunjiStealth(eng, p, SHURUNJI_STEALTH_R_SEC);
    return;
  }

  // Mogolle: HẤP TINH THIÊN HỎA — inward-pulling black-hole gravity vortex (NO vertical sky pillar!)
  eng.vfx.spawnLegendaryBurst('astral_singularity', cast.x, cast.y, cast.radius * 1.1, sc * 1.15);
  eng.vfx.spawnAuraRing(cast.x, cast.y, 0xf97316, cast.radius * 1.15);
  eng.vfx.spawnAuraRing(cast.x, cast.y, 0xc084fc, cast.radius * 0.92);
  for (let i = 0; i < 14; i++) {
    eng.vfx.spawnEmber(cast.x + (battleRandom() - 0.5) * cast.radius, cast.y + (battleRandom() - 0.5) * 90, i % 2 === 0 ? 0xf97316 : 0xfef08a);
  }
  eng.combatFeel.addDirectionalImpact(p.facing, 0.2, 14, 10);
  eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.18);

  for (const t of targets) if (artHits(cast, t.x, t.y - 48)) {
    if (t.invincibleTimer > 0) continue;
    const immune = t.isBoss || eng.isFighterControlImmune(t);
    if (!immune && !t.isDummy) {
      t.x = Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, t.x + (cast.x - t.x) * 0.72));
      t.vx = 0;
    }
    dealLegendaryHit(eng, p, t, {
      baseDmg: 76,
      magic: true,
      heavy: true,
      posture: 44,
      tag: 'skillR',
      stunSec: 1.15,
      slowSec: 3.0,
      burnSec: 3.8,
      burnDps: 22,
      blazeAstralSec: 7.5,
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

  if (pending.id === 'shurunji') {
    // Shurunji Q Phase 2: All carved dimensional rift scars snap shut for real bonus slash damage!
    eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.22);
    eng.combatFeel.addDirectionalImpact(p.facing, 0, 18, 12);
    for (const t of targets) {
      if (Math.hypot(t.x - pending.aimX, t.y - pending.aimY) <= 420) {
        eng.vfx.spawnLegendaryBurst('dimensional_rift', t.x - 68, t.y - 84, 24, sc, {
          x2: t.x + 68,
          y2: t.y - 12,
          duration: 0.44,
        });
        eng.vfx.spawnFloatingText(t.x, t.y - 130, 'VẾT CẮT NỔ!', 0xfda4af, 17);
        dealLegendaryHit(eng, p, t, {
          baseDmg: 58,
          heavy: true,
          posture: 26,
          tag: 'skillQ',
          critBonus: 0.3,
          executeBelow45: true,
          vfxTheme: 'phantom',
          keepStealth: true,
        });
      }
    }
    return;
  }

  if (pending.id === 'onukatome') {
    const preSet = new Set(pending.preMarkedIds);
    const hitSet = new Set(pending.qHitIds ?? []);
    // Strict skillshot rule: ONLY enemies physically hit by the Q piercing arrow receive converging follow-up arrows!
    const strikeList = targets.filter((t) => hitSet.has(t.id));
    if (strikeList.length === 0) return;

    eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.24);
    eng.combatFeel.addDirectionalImpact(p.facing, 0.35, 18, 12);
    sound.playUltimateBlast();

    for (const t of strikeList) {
      const prePinned = preSet.has(t.id);
      const dmg = prePinned ? 196 : 148;
      // Converging angled Frost-Moon Arrows (NOT vertical sky pillars!) into a crescent Eclipse sigil!
      const tx = t.x;
      const ty = t.y - 48;
      const angles = [-2.55, -2.15, -0.95, -0.58];
      for (let i = 0; i < angles.length; i++) {
        const a = angles[i];
        eng.vfx.spawnLegendaryArrow(
          tx + Math.cos(a) * 380,
          ty + Math.sin(a) * 320,
          tx,
          ty,
          'eclipse',
          i === 1,
          0.3
        );
      }
      eng.vfx.spawnLegendaryBurst('eclipse_convergence', tx, ty, 138 * sc, sc * 1.15);
      if (prePinned) {
        eng.vfx.spawnFloatingText(t.x, t.y - 138, 'KÍCH NỔ GHIM +32%!', 0xbae6fd, 19);
      }
      dealLegendaryHit(eng, p, t, {
        baseDmg: dmg,
        heavy: true,
        posture: 64,
        tag: 'skillQ',
        forceCrit: true,
        freezeSec: 1.65,
        slowSec: 3.4,
        vfxTheme: 'eclipse',
      });
      // Consume Eclipse Pin after convergence detonation
      t.eclipsePinTimer = 0;
    }
    return;
  }

  // Mogolle: Contracting Astrolabe -> 360° spherical Supernova implosion (NO vertical sky pillars!)
  const preSet = new Set(pending.preMarkedIds);
  const cx = pending.aimX;
  const cy = pending.aimY;
  eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.28);
  eng.combatFeel.addDirectionalImpact(p.facing, 0.35, 20, 14);
  sound.playUltimateBlast();

  eng.vfx.spawnLegendaryBurst('supernova_implosion', cx, cy, 220 * sc, sc * 1.25);
  for (let i = 0; i < 20; i++) {
    eng.vfx.spawnEmber(cx + (battleRandom() - 0.5) * 300, cy + (battleRandom() - 0.5) * 140, i % 2 === 0 ? 0xf97316 : 0xc084fc);
  }

  for (const t of targets) {
    const inRadius = Math.hypot(t.x - cx, (t.y - 48) - cy) <= 440;
    const isBlazed = (t.astralBlazeTimer ?? 0) > 0;
    if (!inRadius && !isBlazed) continue;

    const preMarked = preSet.has(t.id);
    if (!t.isBoss && !eng.isFighterControlImmune(t) && !t.isDummy && inRadius) {
      t.x += (cx - t.x) * 0.58;
    }
    eng.vfx.spawnLegendaryBurst('astral_singularity', t.x, t.y - 48, 95 * sc, sc * 0.9);
    if (preMarked) {
      eng.vfx.spawnFloatingText(t.x, t.y - 140, 'BÙNG CHÁY HỎA TINH +28%!', 0xfdba74, 19);
    }
    dealLegendaryHit(eng, p, t, {
      baseDmg: preMarked ? 202 : 158,
      magic: true,
      heavy: true,
      posture: 72,
      tag: 'skillQ',
      critBonus: 0.28,
      stunSec: 1.35,
      slowSec: 3.2,
      burnSec: 4.5,
      burnDps: 28,
      vfxTheme: 'astral',
    });
    t.astralBlazeTimer = 0;
  }
}

function detonateRuanguangDiveF(eng: StickmanGameEngine, p: Fighter, cx: number, cy: number): void {
  const sc = eng.stats.vfxScale;
  const r = RUANGUANG_F_EXPLOSION_RADIUS; // 5m = 250px sphere
  const groundY = eng.arena.groundY;
  const blastY = Math.min(groundY - 12, Math.max(120, cy));

  p.ruanguangFState = null;
  p.ruanguangFTimeout = false;
  p.ruanguangFTimer = 0;
  p.ruanguangFDiveFrom = undefined;
  p.ruanguangFDiveTarget = undefined;
  p.vx = 0;
  p.vy = 0;
  p.x = Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, cx));
  p.y = Math.min(groundY, blastY + 12);

  startLegendaryVisualAction(eng, p, 'attack3', 0.42);
  eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, 0.32);
  eng.combatFeel.addDirectionalImpact(p.facing, 0.45, 22, 16);
  sound.playUltimateBlast();

  // Blazing 5m spherical solar detonation!
  eng.vfx.spawnLegendaryBurst('solar_sphere_nova', p.x, blastY, r * sc, sc * 1.15);
  eng.vfx.spawnLegendaryBurst('solar_corona', p.x, groundY, r * 1.15 * sc, sc * 1.1);
  eng.vfx.spawnAuraRing(p.x, blastY, 0xfef08a, r * sc);
  eng.vfx.spawnFloatingText(p.x, p.y - 138, 'NHẬT DƯƠNG BÙNG NỔ 5M!', 0xfef08a, 24);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    eng.vfx.spawnEmber(
      p.x + Math.cos(a) * r * 0.45,
      blastY + Math.sin(a) * r * 0.45,
      i % 2 === 0 ? 0xfef08a : 0xf97316
    );
  }

  const targets = getLivingTargets(eng);
  for (const t of targets) {
    const dist = Math.hypot(t.x - p.x, (t.y - 48) - blastY);
    if (dist <= r) {
      // Hot sun effect IMMEDIATELY ignites & burns enemies inside the 5m sphere!
      const immediateBurn = Math.max(18, Math.round(34 * Math.max(1, eng.stats.effectiveAtk / 42) * LEGENDARY_POWER_BOOST));
      t.burnTimer = Math.max(t.burnTimer, 5.0);
      t.burnDps = Math.max(t.burnDps, immediateBurn);
      t.burnOwner = 'ruanguang';
      eng.vfx.spawnFloatingText(t.x, t.y - 116, 'THIÊU ĐỐT NGAY!', 0xfb923c, 16);
      dealLegendaryHit(eng, p, t, {
        baseDmg: 142,
        heavy: true,
        posture: Math.round(t.maxGuardHp * 0.45),
        tag: 'skillF',
        stunSec: 1.25,
        slowSec: 2.8,
        burnSec: 5.0,
        burnDps: 34,
        knockbackX: (t.x >= p.x ? 1 : -1) * 260,
        knockbackY: -280,
        vfxTheme: 'solar',
      });
    }
  }
}

function detonateRuanguangTimeoutF(eng: StickmanGameEngine, p: Fighter, cx: number, cy: number): void {
  const sc = eng.stats.vfxScale;
  const r = RUANGUANG_F_EXPLOSION_RADIUS; // 5m = 250px stun shockwave
  const groundY = eng.arena.groundY;
  const landY = Math.min(groundY, cy);

  p.ruanguangFState = null;
  p.ruanguangFTimeout = false;
  p.ruanguangFTimer = 0;
  p.ruanguangFDiveFrom = undefined;
  p.ruanguangFDiveTarget = undefined;
  p.vx = 0;
  p.vy = 0;
  p.x = Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, cx));
  p.y = landY;

  startLegendaryVisualAction(eng, p, 'attack3', 0.36);
  eng.combatFeel.addDirectionalImpact(p.facing, 0.35, 18, 12);
  sound.playUltimateBlast();

  eng.vfx.spawnLegendaryBurst('solar_corona', p.x, landY, r * 1.05 * sc, sc);
  eng.vfx.spawnAuraRing(p.x, landY - 12, 0xfef08a, r * sc);
  eng.vfx.spawnAuraRing(p.x, landY - 12, 0x4ade80, r * 0.72 * sc);
  eng.vfx.spawnFloatingText(p.x, p.y - 134, 'ĐÁP ĐẤT CHOÁNG 5M · HOÀN 50% CD F!', 0x4ade80, 20);
  eng.pushEvent('combo', 'HẾT 7s — ĐÁP ĐẤT CHOÁNG 5M & HOÀN 50% CD CHIÊU F!', p);

  const targets = getLivingTargets(eng);
  for (const t of targets) {
    const dist = Math.hypot(t.x - p.x, (t.y - 48) - (landY - 24));
    if (dist <= r) {
      dealLegendaryHit(eng, p, t, {
        baseDmg: 86,
        heavy: true,
        posture: Math.round(t.maxGuardHp * 0.25),
        tag: 'skillF_timeout',
        stunSec: 1.7,
        slowSec: 2.2,
        knockbackX: (t.x >= p.x ? 1 : -1) * 180,
        knockbackY: -220,
        vfxTheme: 'solar',
      });
    }
  }
}

export function startRuanguangLeapF(eng: StickmanGameEngine): boolean {
  const p = eng.player;
  if (!p || eng.characterId !== 'ruanguang') return false;
  if (p.ruanguangFState === 'leap') {
    return fireRuanguangDiveF(eng);
  }
  if (p.ruanguangFState === 'diving') return true;
  if (p.state === 'death' || p.state === 'stunned' || (p.ruanguangFCooldown ?? 0) > 0) return false;

  p.ruanguangFCooldown = RUANGUANG_F_COOLDOWN * eng.getEffectiveCooldownMult();
  p.ruanguangFState = 'leap';
  p.ruanguangFTimeout = false;
  p.ruanguangFTimer = RUANGUANG_F_LEAP_WINDOW;
  p.ruanguangFHintTimer = 0;
  p.currentAttack = null;
  p.legendaryCast = undefined;
  p.state = 'jump';
  p.stateTime = 0;
  p.stateDuration = RUANGUANG_F_LEAP_WINDOW;
  p.invincibleTimer = Math.max(p.invincibleTimer, 0.85);

  // Leap high backward & upward into Ronin-style mid-air solar hover (+30% vision while aiming!)
  p.vx = -p.facing * 260;
  p.vy = -780;
  p.x = Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, p.x - p.facing * 20));
  sound.playDash(true);
  eng.vfx.spawnAuraRing(p.x, p.y - 42, 0xfbbf24, 128 * eng.stats.vfxScale);
  eng.vfx.spawnFloatingText(p.x, p.y - 122, 'NHẬT DƯƠNG THĂNG (7s) — BẤM VỊ TRÍ!', 0xfef08a, 20);
  eng.pushEvent('combo', 'NHẬT DƯƠNG THĂNG (7s · +30% TẦM NHÌN) — BẤM VỊ TRÍ ĐỂ LAO HOẶC ĐÁP ĐẤT CHOÁNG 5M!', p);
  return true;
}

export function fireRuanguangDiveF(eng: StickmanGameEngine, aimWorld?: Vec2): boolean {
  const p = eng.player;
  if (!p || eng.characterId !== 'ruanguang' || p.ruanguangFState !== 'leap') return false;

  const fallbackEnemy = eng.findNearestEnemy(p.x);
  const rawAim = aimWorld ?? (eng.hasMousePos
    ? eng.getMouseWorldPos()
    : fallbackEnemy
      ? { x: fallbackEnemy.x, y: fallbackEnemy.y - 24 }
      : { x: p.x + p.facing * 320, y: eng.arena.groundY });

  const tx = Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, rawAim.x));
  const ty = Math.max(120, Math.min(eng.arena.groundY, rawAim.y));
  p.facing = tx >= p.x ? 1 : -1;
  p.legendaryAimAngle = Math.atan2(ty - p.y, tx - p.x);
  p.ruanguangFState = 'diving';
  p.ruanguangFTimeout = false;
  p.ruanguangFTimer = 0.28;
  p.ruanguangFDiveFrom = { x: p.x, y: p.y };
  p.ruanguangFDiveTarget = { x: tx, y: ty };
  p.invincibleTimer = Math.max(p.invincibleTimer, 0.48);
  sound.playTelegraphWarning(true);
  eng.vfx.spawnAuraRing(tx, Math.min(eng.arena.groundY, ty), 0xf97316, RUANGUANG_F_EXPLOSION_RADIUS * 0.7);
  eng.vfx.spawnFloatingText(p.x, p.y - 110, 'LAO THIÊN DƯƠNG!', 0xfef08a, 20);
  return true;
}

export function stepLegendaryCast(eng: StickmanGameEngine, p: Fighter, onGround: boolean, dt = 1 / 60): void {
  if ((p.legendaryComboResetTimer ?? 0) > 0) {
    p.legendaryComboResetTimer = Math.max(0, (p.legendaryComboResetTimer ?? 0) - dt);
    if (p.legendaryComboResetTimer <= 0) {
      p.legendaryComboStep = 0;
    }
  }
  // Pause Skill F cooldown decay while airborne aiming / timeout descending so 50% refund is exact!
  if ((p.ruanguangFCooldown ?? 0) > 0 && p.ruanguangFState !== 'leap' && !p.ruanguangFTimeout) {
    p.ruanguangFCooldown = Math.max(0, (p.ruanguangFCooldown ?? 0) - dt);
  }
  if ((p.ruanguangFHintTimer ?? 0) > 0) {
    p.ruanguangFHintTimer = Math.max(0, (p.ruanguangFHintTimer ?? 0) - dt);
  }
  if ((p.onuReloadTimer ?? 0) > 0) {
    p.onuReloadTimer = Math.max(0, (p.onuReloadTimer ?? 0) - dt);
    if (p.onuReloadTimer <= 0) {
      p.onuAmmo = ONU_MAX_ARROWS;
      eng.vfx.spawnFloatingText(p.x, p.y - 118, `ĐẦY ${ONU_MAX_ARROWS} TIỄN!`, 0x7dd3fc, 16);
    }
  }

  // RuanGuang Skill F: Ronin-style high mid-air hover (7s) with rotating solar rays!
  if (p.ruanguangFState === 'leap') {
    p.ruanguangFTimer = Math.max(0, (p.ruanguangFTimer ?? 0) - dt);
    const hoverY = eng.arena.groundY - RUANGUANG_F_HOVER_OFFSET_Y;
    p.y += (hoverY - p.y) * Math.min(1, dt * 8.5);
    p.vy = 0;
    p.vx *= 0.85;
    p.state = 'jump';
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.2);
    if (eng.hasMousePos && eng.phase === 'playing') {
      const mw = eng.getMouseWorldPos();
      if (Math.abs(mw.x - p.x) > 10) p.facing = mw.x >= p.x ? 1 : -1;
    }
    if (battleRandom() < 0.55) {
      const a = battleRandom() * Math.PI * 2;
      eng.vfx.spawnEmber(
        p.x + Math.cos(a) * (36 + battleRandom() * 34),
        p.y - 46 + Math.sin(a) * (36 + battleRandom() * 34),
        battleRandom() < 0.5 ? 0xfef08a : 0xf97316
      );
    }
    if ((p.ruanguangFHintTimer ?? 0) <= 0) {
      p.ruanguangFHintTimer = 0.75;
      eng.vfx.spawnAuraRing(p.x, p.y - 46, 0xfbbf24, 148 * eng.stats.vfxScale);
    }
    if (p.ruanguangFTimer <= 0) {
      // 7s expired without clicking -> descend straight down, stun 5m around landing, refund HALF of F cooldown!
      p.ruanguangFState = 'diving';
      p.ruanguangFTimeout = true;
      p.ruanguangFTimer = 0.24;
      p.ruanguangFDiveFrom = { x: p.x, y: p.y };
      p.ruanguangFDiveTarget = { x: p.x, y: eng.arena.groundY };
      p.ruanguangFCooldown = 0.5 * RUANGUANG_F_COOLDOWN * eng.getEffectiveCooldownMult();
      p.invincibleTimer = Math.max(p.invincibleTimer, 0.42);
      sound.playTelegraphWarning(true);
    }
    return;
  }
  if (p.ruanguangFState === 'diving' && p.ruanguangFDiveFrom && p.ruanguangFDiveTarget) {
    p.ruanguangFTimer = Math.max(0, (p.ruanguangFTimer ?? 0) - dt);
    const total = p.ruanguangFTimeout ? 0.24 : 0.28;
    const prog = Math.min(1, 1 - p.ruanguangFTimer / total);
    const ease = prog * prog;
    p.x = p.ruanguangFDiveFrom.x + (p.ruanguangFDiveTarget.x - p.ruanguangFDiveFrom.x) * ease;
    p.y = p.ruanguangFDiveFrom.y + (p.ruanguangFDiveTarget.y - p.ruanguangFDiveFrom.y) * ease;
    p.vx = 0;
    p.vy = 0;
    eng.vfx.spawnEmber(p.x, p.y - 36, 0xf97316);
    eng.vfx.spawnEmber(p.x, p.y - 44, 0xfef08a);
    if (prog >= 1) {
      if (p.ruanguangFTimeout) {
        detonateRuanguangTimeoutF(eng, p, p.ruanguangFDiveTarget.x, p.ruanguangFDiveTarget.y);
      } else {
        detonateRuanguangDiveF(eng, p, p.ruanguangFDiveTarget.x, p.ruanguangFDiveTarget.y);
      }
    }
    return;
  }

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

  // If RuanGuang is airborne aiming Skill F, clicking LMB dives straight to the clicked point!
  if (id === 'ruanguang' && p.ruanguangFState === 'leap') {
    return fireRuanguangDiveF(eng, aimWorld);
  }

  const sc = eng.stats.vfxScale;

  // 1. RUANGUANG: Melee Solar Halberd 5-Hit Combo (0.7s recovery & +15% Guard Break ONLY on Hit 5 overhead slam!)
  if (id === 'ruanguang') {
    const comboIdx = (p.legendaryComboResetTimer ?? 0) > 0
      ? ((p.legendaryComboStep ?? 0) + 1) % 5
      : 0;
    const isFifthHit = comboIdx === 4;
    const attackState: 'attack1' | 'attack2' | 'attack3' =
      isFifthHit ? 'attack3' : comboIdx % 2 === 0 ? 'attack1' : 'attack2';

    const aim = resolveAimPoint(eng, p, aimWorld, 180);
    p.facing = aim.x >= p.x ? 1 : -1;
    p.legendaryAimAngle = p.facing === 1 ? 0 : Math.PI;

    const reaches = [210, 215, 240, 225, 248];
    const reach = reaches[comboIdx];
    const dur = isFifthHit ? 0.42 : comboIdx === 3 ? 0.29 : 0.25;
    startLegendaryVisualAction(eng, p, attackState, dur);
    // Keep legendaryComboStep equal to the active swing index (0..4) so animation & PvP mirror match exactly!
    p.legendaryComboStep = comboIdx;
    if (isFifthHit) {
      // Reset back to 0 on next attack, hop slightly upward into overhead slam, & enforce EXACT 0.7s pause!
      p.legendaryComboResetTimer = 0;
      eng.attackCooldown = RUANGUANG_COMBO_PAUSE_SEC;
      if (p.y >= eng.arena.groundY - 40) {
        p.vy = Math.min(p.vy, -340);
      }
    } else {
      p.legendaryComboResetTimer = 1.6;
      eng.attackCooldown = (comboIdx === 3 ? 0.24 : 0.20) / Math.max(0.9, eng.stats.attackSpeedMult);
    }
    p.vx = p.facing * (isFifthHit ? 260 : comboIdx === 3 ? 310 : comboIdx === 0 ? 220 : 150);
    sound.playHeroBasicAttack('ruanguang', isFifthHit, comboIdx + 1);

    if (isFifthHit) {
      eng.vfx.spawnLegendaryBurst('solar_overhead_slam', p.x + p.facing * 26, p.y, 178 * sc, sc * 1.15, {
        x2: p.x + p.facing * 200,
        duration: 0.44,
      });
      eng.vfx.spawnAuraRing(p.x + p.facing * 125, p.y - 18, 0xfef08a, 128 * sc);
      eng.combatFeel.addDirectionalImpact(p.facing, 0.35, 16, 11);
    } else {
      const arcs: [number, number][] = [
        [-1.35, 0.95],
        [1.15, -1.35],
        [-0.35, 0.35],
        [1.65, -1.45],
      ];
      const [a0, a1] = arcs[comboIdx];
      eng.vfx.spawnSlash(
        p.x + p.facing * 44,
        p.y - 54,
        p.facing,
        (comboIdx === 2 ? 128 : 112) * sc,
        a0,
        a1,
        p.palette,
        comboIdx === 2 ? 'pierce' : 'arc',
        sc * (comboIdx === 2 ? 1.18 : 1.05)
      );
    }

    const targets = getLivingTargets(eng);
    const dmgByStep = [32, 35, 40, 42, 62];
    const basePostureByStep = [12, 14, 16, 18, 28];
    let hitAny = false;
    for (const t of targets) {
      const dx = (t.x - p.x) * p.facing;
      const dy = Math.abs((t.y - 48) - (p.y - 48));
      if (dx >= -52 && dx <= reach && dy <= 115) {
        hitAny = true;
        // +15% max posture/guard break ONLY on the 5th overhead slam hit!
        const postureDmg = isFifthHit
          ? basePostureByStep[comboIdx] + Math.round(t.maxGuardHp * RUANGUANG_HIT5_GUARD_BREAK_PCT)
          : basePostureByStep[comboIdx];
        if (isFifthHit) {
          eng.vfx.spawnLegendaryBurst('solar_corona', t.x, eng.arena.groundY, 108 * sc, sc * 0.95);
          eng.vfx.spawnFloatingText(t.x, t.y - 122, 'BỔ THIÊN DƯƠNG +15% PHÁ GIÁP!', 0xfef08a, 16);
        }
        dealLegendaryHit(eng, p, t, {
          baseDmg: dmgByStep[comboIdx],
          heavy: isFifthHit,
          posture: postureDmg,
          tag: attackState,
          stunSec: isFifthHit ? 0.72 : 0,
          burnSec: isFifthHit ? 3.5 : 1.8,
          burnDps: isFifthHit ? 22 : 10,
          knockbackX: isFifthHit ? p.facing * 260 : p.facing * 85,
          knockbackY: isFifthHit ? -180 : 0,
          vfxTheme: 'solar',
        });
      }
    }
    if (isFifthHit && hitAny) {
      eng.combatFeel.addDirectionalImpact(p.facing, 0.25, 15, 10);
    }
    return true;
  }

  const step = (p.legendaryComboStep ?? 0) % 3;
  p.legendaryComboStep = (step + 1) % 3;
  const attackState: 'attack1' | 'attack2' | 'attack3' = step === 0 ? 'attack1' : step === 1 ? 'attack2' : 'attack3';

  // 2. ONU-KATOME: Raised Longbow Star-Arrows, slower cadence + 15-arrow clip / 3.0s reload!
  if (id === 'onukatome') {
    if ((p.onuReloadTimer ?? 0) > 0) {
      if ((p.ruanguangFHintTimer ?? 0) <= 0) {
        p.ruanguangFHintTimer = 0.45;
        eng.vfx.spawnFloatingText(p.x, p.y - 114, `NẠP TIỄN ${(p.onuReloadTimer ?? 0).toFixed(1)}s`, 0x7dd3fc, 15);
      }
      return true;
    }

    const ammoBefore = p.onuAmmo ?? ONU_MAX_ARROWS;
    const ammoAfter = Math.max(0, ammoBefore - 1);
    p.onuAmmo = ammoAfter;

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

    startLegendaryVisualAction(eng, p, attackState, step === 2 ? 0.38 : 0.30);
    // Slower fire rate + 3.0s reload cooldown after 15 consecutive basic arrows!
    if (ammoAfter <= 0) {
      p.onuReloadTimer = ONU_RELOAD_SEC;
      eng.attackCooldown = ONU_RELOAD_SEC;
      eng.vfx.spawnFloatingText(p.x, p.y - 122, `HẾT 15 TIỄN · NẠP ${ONU_RELOAD_SEC.toFixed(0)}s!`, 0x38bdf8, 17);
    } else {
      eng.attackCooldown = (step === 2 ? 0.44 : 0.34) / Math.max(0.85, eng.stats.attackSpeedMult);
    }
    sound.playHeroBasicAttack('onukatome', step === 2, step + 1);

    // Animated feathered crystalline Eclipse Arrow flight!
    eng.vfx.spawnLegendaryArrow(originX, originY, endX, endY, 'eclipse', step === 2, step === 2 ? 0.34 : 0.24);
    eng.vfx.spawnAuraRing(originX, originY, 0x7dd3fc, (step === 2 ? 64 : 40) * sc);

    const targets = getLivingTargets(eng);
    for (const t of targets) {
      if (pointToSegmentDist(t.x, t.y - 48, originX, originY, endX, endY) <= (step === 2 ? 54 : 42)) {
        const dist = Math.hypot(t.x - p.x, t.y - p.y);
        dealLegendaryHit(eng, p, t, {
          baseDmg: step === 2 ? 46 : step === 1 ? 36 : 32,
          heavy: step === 2,
          posture: step === 2 ? 22 : 12,
          tag: attackState,
          critBonus: dist > 200 ? 0.2 : 0.04,
          slowSec: step === 2 ? 2.4 : 1.4,
          frostStacks: step === 2 ? 2 : 1,
          pinEclipseSec: step === 2 ? 6.5 : 0,
          vfxTheme: 'eclipse',
        });
        if (step === 2) {
          eng.vfx.spawnFloatingText(t.x, t.y - 110, 'GHIM NHẬT THỰC!', 0x7dd3fc, 15);
        }
      }
    }
    return true;
  }

  // 3. MOGOLLE: Raised Astral Codex, long-range (20 m) Blazing Star-Comets that implode radially (no sky pillar!)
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

    startLegendaryVisualAction(eng, p, attackState, step === 2 ? 0.36 : 0.28);
    eng.attackCooldown = (step === 2 ? 0.32 : 0.24) / Math.max(0.9, eng.stats.attackSpeedMult);
    sound.playHeroBasicAttack('mogolle', step === 2, step + 1);

    eng.vfx.spawnBlinkBeam(originX, originY, impactX, impactY, 0xf97316, 0xfef9c3);
    eng.vfx.spawnBlinkBeam(originX, originY - 3, impactX, impactY - 3, 0xc084fc, 0xfde047);
    eng.vfx.spawnAuraRing(originX, originY, 0xc084fc, 48 * sc);
    if (step === 2) {
      eng.vfx.spawnLegendaryBurst('astral_singularity', impactX, impactY, 128 * sc, sc);
    } else {
      eng.vfx.spawnAuraRing(impactX, impactY, 0xf97316, 92 * sc);
      eng.vfx.spawnAuraRing(impactX, impactY, 0xc084fc, 70 * sc);
    }

    const splashRadius = step === 2 ? 142 : 108;
    for (const t of targets) {
      if (Math.hypot(t.x - impactX, (t.y - 48) - impactY) <= splashRadius) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: step === 2 ? 50 : step === 1 ? 38 : 33,
          magic: true,
          heavy: step === 2,
          posture: step === 2 ? 24 : 13,
          tag: attackState,
          slowSec: step === 2 ? 2.0 : 1.0,
          burnSec: step === 2 ? 3.5 : 2.6,
          burnDps: step === 2 ? 21 : 15,
          blazeAstralSec: 6.5,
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
    eng.vfx.spawnLegendaryBurst('dimensional_rift', p.x, p.y - 52, 34, sc, {
      x2: p.x + p.facing * reach,
      y2: p.y - 52,
      duration: 0.56,
    });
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
    eng.vfx.spawnLegendaryBurst('dimensional_rift', p.x + p.facing * 18, p.y - (step === 0 ? 78 : 26), 18, sc * 0.9, {
      x2: p.x + p.facing * reach,
      y2: p.y - (step === 0 ? 28 : 78),
      duration: 0.4,
    });
  }

  const targets = getLivingTargets(eng);
  for (const t of targets) {
    const dx = (t.x - p.x) * p.facing;
    const dy = Math.abs((t.y - 48) - (p.y - 48));
    if (dx >= -45 && dx <= reach && dy <= 95) {
      dealLegendaryHit(eng, p, t, {
        baseDmg: step === 2 ? 48 : step === 1 ? 37 : 33,
        heavy: step === 2,
        posture: step === 2 ? 22 : 12,
        tag: attackState,
        critBonus: step === 2 ? 0.18 : 0.08,
        executeBelow45: true,
        slowSec: step === 2 ? 2.0 : 0,
        // Every Shurunji slash carves a lingering spatial wound dealing real slash damage over time!
        burnSec: step === 2 ? 2.8 : 1.8,
        burnDps: step === 2 ? 18 : 12,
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

    // Horizontal Melee Solar Halberd Dash + 3 radial Solar Corona bursts (pure melee, NO bow arrow!)
    eng.vfx.spawnSlash(targetX, p.y - 54, p.facing, 138 * sc, -1.65, 1.15, p.palette, 'arc', sc * 1.25);
    for (let i = 0; i < 3; i++) {
      const px = startX + (targetX - startX) * ((i + 1) / 3);
      eng.vfx.spawnLegendaryBurst('solar_corona', px, eng.arena.groundY, (95 + i * 22) * sc, sc * 0.95);
    }
    eng.vfx.spawnAuraRing(targetX, p.y - 48, 0xfef08a, 175 * sc);
    eng.vfx.spawnFloatingText(targetX, p.y - 122, 'LIỆT NHẬT XUNG KÍCH!', 0xfef08a, 22);
    eng.combatFeel.addDirectionalImpact(p.facing, -0.22, 14, 10);

    for (const t of targets) {
      const minX = Math.min(startX, targetX) - 95;
      const maxX = Math.max(startX, targetX) + 95;
      if (t.x >= minX && t.x <= maxX && Math.abs(t.y - p.y) <= 135) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 76,
          heavy: true,
          posture: Math.round(t.maxGuardHp * 0.62),
          tag: 'skillE',
          stunSec: 1.15,
          slowSec: 2.4,
          burnSec: 3.6,
          burnDps: 22,
          knockbackX: p.facing * 240,
          knockbackY: -260,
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
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.28);
    startLegendaryVisualAction(eng, p, 'skillE', 0.42);
    eng.skillECooldown = 5.4 * eng.getEffectiveCooldownMult();
    sound.playDash(true);

    const originX = p.x + Math.cos(baseAngle) * 44;
    const originY = p.y - 60 + Math.sin(baseAngle) * 32;
    const fanRange = 980;
    eng.vfx.spawnAuraRing(originX, originY, 0x38bdf8, 120 * sc);
    eng.vfx.spawnFloatingText(p.x, p.y - 122, 'ẢNH BỘ GHIM TIỄN!', 0x7dd3fc, 22);

    const hitCountByTarget = new Map<number, number>();
    const fanAngles = [-0.24, -0.12, 0, 0.12, 0.24];
    for (const offset of fanAngles) {
      const ang = baseAngle + offset;
      const ex = originX + Math.cos(ang) * fanRange;
      const ey = originY + Math.sin(ang) * fanRange;
      // 5 real animated flying Eclipse Arrows!
      eng.vfx.spawnLegendaryArrow(originX, originY, ex, ey, 'eclipse', offset === 0, 0.28);
      for (const t of targets) {
        if (pointToSegmentDist(t.x, t.y - 48, originX, originY, ex, ey) <= 58) {
          const prev = hitCountByTarget.get(t.id) ?? 0;
          if (prev >= 2) continue;
          hitCountByTarget.set(t.id, prev + 1);
          dealLegendaryHit(eng, p, t, {
            baseDmg: prev === 0 ? 44 : 26,
            heavy: prev === 0,
            posture: prev === 0 ? 26 : 10,
            tag: 'skillE',
            critBonus: 0.18,
            slowSec: 3.2,
            frostStacks: 2,
            pinEclipseSec: 7.5,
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
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.38);
    startLegendaryVisualAction(eng, p, 'skillE', 0.44);
    eng.skillECooldown = 4.8 * eng.getEffectiveCooldownMult();
    sound.playDash(true);
    eng.vfx.spawnFloatingText(p.x, p.y - 122, 'TỐC BIẾN LIÊN TRẢM!', 0xfda4af, 22);

    if (chosen.length === 0) {
      const oldX = p.x;
      p.x = Math.max(eng.arena.arenaLeft + 65, Math.min(eng.arena.arenaRight - 65, p.x + p.facing * 280));
      eng.vfx.spawnLegendaryBurst('dimensional_rift', oldX, p.y - 48, 30, sc, {
        x2: p.x,
        y2: p.y - 48,
        duration: 0.5,
      });
      eng.vfx.spawnXSlash(p.x, p.y - 52, p.facing, 112 * sc, p.palette, sc, true);
    } else {
      let prevX = p.x;
      let prevY = p.y - 48;
      for (const t of chosen) {
        eng.vfx.spawnAfterimage(p.joints, 0xf43f5e, p.scale);
        eng.vfx.spawnLegendaryBurst('dimensional_rift', prevX, prevY, 28, sc, {
          x2: t.x,
          y2: t.y - 48,
          duration: 0.54,
        });
        prevX = t.x;
        prevY = t.y - 48;
        p.facing = t.x >= p.x ? 1 : -1;
        for (let k = 0; k < 2; k++) {
          dealLegendaryHit(eng, p, t, {
            baseDmg: 44,
            heavy: k === 1,
            posture: 20,
            tag: 'skillE',
            critBonus: 0.3,
            executeBelow45: true,
            slowSec: 2.3,
            burnSec: 2.6,
            burnDps: 16,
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
    eng.playerShield = Math.max(eng.playerShield, Math.round(p.maxHp * 0.28));
    eng.playerMaxShield = Math.max(eng.playerMaxShield, eng.playerShield);

    // Rising Sun Domain directly behind Ruanguang (NO 7 vertical sky pillars!)
    eng.vfx.spawnLegendaryBurst('rising_sun_domain', p.x, eng.arena.groundY, 260 * sc, sc * 1.15);
    eng.vfx.spawnLegendaryBurst('solar_corona', p.x, eng.arena.groundY, 340 * sc, sc * 1.1);
    eng.vfx.spawnFloatingText(p.x, p.y - 134, 'LĨNH VỰC THÁI DƯƠNG!', 0xfef08a, 24);
    eng.combatFeel.addDirectionalImpact(p.facing, 0.3, 20, 14);
    eng.vfx.spawnAuraRing(p.x, p.y - 52, 0xfef08a, 340 * sc);
    eng.vfx.spawnAuraRing(p.x, p.y - 52, 0xf97316, 440 * sc);
    for (const t of targets) {
      if (Math.abs(t.x - p.x) <= 460) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 168,
          heavy: true,
          posture: Math.round(t.maxGuardHp * 0.8),
          tag: 'skillQ',
          critBonus: 0.25,
          stunSec: 1.45,
          slowSec: 2.8,
          burnSec: 4.4,
          burnDps: 28,
          vfxTheme: 'solar',
        });
      }
    }
    return true;
  }

  if (id === 'onukatome') {
    const aim = eng.hasMousePos
      ? eng.getMouseWorldPos()
      : { x: p.x + p.facing * 760, y: p.y - 60 };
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

    const preMarkedIds = targets.filter((t) => (t.eclipsePinTimer ?? 0) > 0).map((t) => t.id);

    // Phase 1 (Pin): Giant feathered Frost-Eclipse Arrow pins targets along sightline!
    const originX = p.x + ux * 46;
    const originY = p.y - 60 + uy * 32;
    const endX = originX + ux * 1180;
    const endY = originY + uy * 1180;
    eng.vfx.spawnLegendaryArrow(originX, originY, endX, endY, 'eclipse', true, 0.36);
    eng.vfx.spawnAuraRing(originX, originY, 0x7dd3fc, 125 * sc);
    eng.vfx.spawnFloatingText(p.x, p.y - 134, 'THIÊN HÀ QUỸ ĐẠO · GHIM!', 0x7dd3fc, 24);

    const qHitIds: number[] = [];
    for (const t of targets) {
      const inBeam = pointToSegmentDist(t.x, t.y - 48, originX, originY, endX, endY) <= 85;
      if (inBeam) {
        qHitIds.push(t.id);
        t.eclipsePinTimer = Math.max(t.eclipsePinTimer ?? 0, 8.0);
        eng.vfx.spawnAuraRing(t.x, t.y - 48, 0x38bdf8, 86);
        eng.vfx.spawnFloatingText(t.x, t.y - 108, 'TRÚNG QUỸ ĐẠO!', 0xbae6fd, 16);
      }
    }

    if (qHitIds.length === 0) {
      eng.vfx.spawnFloatingText(p.x + ux * 110, p.y - 106, 'TRƯỢT!', 0x94a3b8, 16);
    } else {
      p.legendaryQPending = {
        id: 'onukatome',
        timer: 0.22,
        aimX: aim.x,
        aimY: aim.y,
        preMarkedIds,
        qHitIds,
        stage: 0,
      };
    }
    return true;
  }

  if (id === 'shurunji') {
    startLegendaryVisualAction(eng, p, 'skillQ', 0.66);
    eng.skillQCooldown = 11.5 * eng.getEffectiveCooldownMult();
    eng.vfx.spawnFloatingText(p.x, p.y - 134, 'TUYỆT SÁT CẮT KHÔNG GIAN!', 0xfda4af, 24);
    eng.vfx.spawnAuraRing(p.x, p.y - 52, 0xf43f5e, 310 * sc);
    eng.combatFeel.addDirectionalImpact(p.facing, 0, 20, 14);

    // Carve 9 persistent dark-crimson Dimensional Rift scars that snap shut for bonus slash damage!
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const x1 = p.x + Math.cos(ang) * 280;
      const y1 = p.y - 58 + Math.sin(ang) * 145;
      const x2 = p.x - Math.cos(ang) * 280;
      const y2 = p.y - 58 - Math.sin(ang) * 145;
      eng.vfx.spawnLegendaryBurst('dimensional_rift', x1, y1, 26, sc, {
        x2,
        y2,
        duration: 0.66,
      });
    }
    eng.vfx.spawnXSlash(p.x, p.y - 52, p.facing, 175 * sc, p.palette, sc * 1.35, true);

    for (const t of targets) {
      if (Math.hypot(t.x - p.x, t.y - p.y) <= 420) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 132,
          heavy: true,
          posture: Math.round(t.maxGuardHp * 0.72),
          tag: 'skillQ',
          critBonus: 0.35,
          executeBelow45: true,
          stunSec: 1.25,
          slowSec: 2.8,
          burnSec: 3.0,
          burnDps: 20,
          vfxTheme: 'phantom',
          keepStealth: true,
        });
      }
    }
    // Queue Phase 2 dimensional-rift detonation so the carved slashes visibly CUT & DEAL bonus damage!
    p.legendaryQPending = {
      id: 'shurunji',
      timer: 0.28,
      aimX: p.x,
      aimY: p.y,
      preMarkedIds: [],
      stage: 0,
    };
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
