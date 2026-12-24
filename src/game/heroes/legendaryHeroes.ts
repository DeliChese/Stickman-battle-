import { battleRandom } from '../features/duelRandom';
import { isLegendaryRescueHeroId, type LegendaryHeroId } from '../features/rescueMode';
import { aimArt, artHits, LEGENDARY_ART, LEGENDARY_KITS, type ArtZone } from './legendaryArts';
import type { StickmanGameEngine } from '../engine';
import type { CharacterId, Vec2 } from '../types';
import type { Fighter } from '../engineTypes';
import { PLAYER_ATTACKS } from '../attacks';
import { CHARACTER_DEFINITIONS } from '../classes';
import { sound } from '../audio';

export type { LegendaryHeroId };
export const isLegendaryHeroId = isLegendaryRescueHeroId;

function getLivingTargets(eng: StickmanGameEngine): Fighter[] {
  const list: Fighter[] = [];
  for (const e of eng.enemies) {
    if (!e.killed && e.state !== 'death' && e.hp > 0 && !eng.isDenraiStealthed(e) && !(e.invincibleTimer > 0)) list.push(e);
  }
  return list;
}

function resolveAimPoint(eng: StickmanGameEngine, p: Fighter, clickWorld?: Vec2, defaultDist = 420): Vec2 {
  if (clickWorld) return clickWorld;
  if (eng.hasMousePos && eng.phase === 'playing') return eng.getMouseWorldPos();
  return { x: p.x + p.facing * defaultDist, y: p.y - 48 };
}

function dealLegendaryHit(
  eng: StickmanGameEngine,
  attacker: Fighter,
  target: Fighter,
  opts: {
    baseDmg: number;
    guardDmg: number;
    knockbackX: number;
    knockbackY: number;
    isMagic?: boolean;
    guaranteedCrit?: boolean;
    executeBonusUnder45?: boolean;
    slowSec?: number;
    label?: string;
    color?: number;
    energyGain?: number;
  }
): void {
  const def = CHARACTER_DEFINITIONS[attacker.stance as CharacterId];
  const atkScale = Math.max(1, eng.stats.baseAtk / 28) * eng.stats.damageMult;
  let dmg = Math.round(opts.baseDmg * atkScale);
  if (opts.executeBonusUnder45 && target.hp / Math.max(1, target.maxHp) <= 0.45) {
    dmg = Math.round(dmg * 1.25);
  }
  const critRoll = opts.guaranteedCrit || battleRandom() < eng.stats.critRate;
  if (critRoll) {
    dmg = Math.round(dmg * Math.max(1.6, eng.stats.critDamage));
  }

  // Armor/magic armor penetration built into SSS / SSS Max kits
  const penPct = def?.stats.armorPenPct ?? 0.22;
  const resistRaw = opts.isMagic ? target.magicArmor : target.armor;
  const effectiveResist = Math.max(0, resistRaw * (1 - penPct));
  const mitig = 100 / (100 + effectiveResist);
  const trueDmgProc = battleRandom() < (def?.stats.trueDamageChance ?? 0.22);
  const finalDmg = Math.max(1, Math.round(trueDmgProc ? dmg : dmg * mitig));

  eng.withDamageBucket(eng.inferPlayerDamageBucket(), () => eng.subtractFighterHp(target, finalDmg));
  target.flashTimer = 0.14;

  const prevGuard = target.guardHp;
  target.guardHp = Math.max(0, target.guardHp - opts.guardDmg);
  if (prevGuard > 0 && target.guardHp <= 0) {
    if (target.isBoss) target.slowTimer = Math.max(target.slowTimer, 1.8);
    else if (!eng.isFighterControlImmune(target)) target.staggerTimer = Math.max(target.staggerTimer, 2.1);
    eng.vfx.spawnFloatingText(target.x, target.y - 151, 'PHÁ GIÁP THẾ!', 0xfde047, 19);
    eng.pushEvent('guardBreak', 'PHÁ GIÁP THẾ!', target);
    // RuanGuang passive: heal 4% HP on guard break
    if (eng.characterId === 'ruanguang' && attacker.isPlayer) {
      eng.healFighter(attacker, Math.max(12, Math.round(attacker.maxHp * 0.04)));
    }
  }

  if (opts.slowSec && opts.slowSec > 0) {
    target.slowTimer = Math.max(target.slowTimer, target.isBoss ? Math.min(opts.slowSec, 1.8) : opts.slowSec);
  }

  if (!target.isBoss && !eng.isFighterControlImmune(target)) {
    if (Math.abs(opts.knockbackX) > 10) target.vx = opts.knockbackX;
    if (opts.knockbackY < -40) target.vy = opts.knockbackY;
  }

  const dir: 1 | -1 = target.x >= attacker.x ? 1 : -1;
  eng.vfx.spawnImpact(target.x, target.y - 46, dir, attacker.palette, critRoll, 1.15);
  eng.spawnDamageNumber(target.x, target.y - 90, finalDmg, {
    kind: opts.isMagic ? 'magic' : 'physical',
    isCrit: critRoll,
    heavy: finalDmg >= 70,
  });
  if (opts.label && critRoll && !(prevGuard > 0 && target.guardHp <= 0)) {
    eng.vfx.spawnFloatingText(target.x, target.y - 145, opts.label, opts.color ?? 0xfde047, 15);
  }

  if (attacker.isPlayer) {
    eng.combo += 1;
    eng.maxCombo = Math.max(eng.maxCombo, eng.combo);
    eng.comboTimer = 3.2;
    const gain = (opts.energyGain ?? 7) * eng.stats.energyGainMult;
    eng.energy = Math.min(eng.maxEnergy, eng.energy + gain);
  }

  if (target.hp <= 0 && !target.isDummy) {
    eng.handleEnemyKilled(attacker, target, dir);
  }
}

export function startLegendaryArt(eng: StickmanGameEngine): void {
  const id = eng.characterId;
  const p = eng.player;
  if (!isLegendaryHeroId(id) || !p || p.hp <= 0 || p.killed || p.currentAttack ||
      p.state === 'dodge' || p.state === 'block' || eng.isPlayerActionLocked(p) ||
      eng.energy < LEGENDARY_ART.energy || (p.legendaryCooldown ?? 0) > 0) return;

  const aim = resolveAimPoint(eng, p, undefined, 260);
  if (Math.abs(aim.x - p.x) > 8) p.facing = aim.x > p.x ? 1 : -1;
  p.legendaryCast = aimArt(id, p.x, p.y - 48, p.facing, aim, eng.arena.arenaLeft + 48, eng.arena.arenaRight - 48);
  eng.energy -= LEGENDARY_ART.energy;
  p.legendaryCooldown = LEGENDARY_ART.cooldown;
  p.state = 'skillE';
  p.stateTime = 0;
  p.stateDuration = LEGENDARY_ART.windup + LEGENDARY_ART.recovery;
  p.vx = 0;
  eng.applySkillHpCost();
}

function releaseArt(eng: StickmanGameEngine, p: Fighter, zone: ArtZone): void {
  const { id, x, y, endX, endY, radius } = zone;
  const { slashMid, slashCore } = p.palette;
  if (id === 'ruanguang') {
    eng.vfx.spawnAuraRing(x, y, slashMid, radius);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      eng.vfx.spawnBlinkBeam(x + Math.cos(a) * 65, y + Math.sin(a) * 65,
        x + Math.cos(a) * radius, y + Math.sin(a) * radius, slashMid, slashCore);
    }
  } else if (id === 'mogolle') {
    eng.vfx.spawnAuraRing(x, y, slashMid, radius);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      eng.vfx.spawnBlinkBeam(x + Math.cos(a) * radius, y + Math.sin(a) * radius, x, y, slashMid, slashCore);
    }
  } else if (id === 'onukatome') {
    eng.vfx.spawnBlinkBeam(x, y, endX, endY, slashMid, slashCore);
    eng.vfx.spawnAuraRing((x + endX) / 2, (y + endY) / 2, slashMid, 30);
  } else {
    eng.vfx.spawnAfterimage(p.joints, slashMid, p.scale);
    p.x = endX;
    for (const dy of [-radius, radius]) eng.vfx.spawnBlinkBeam(x, y + dy, endX, y - dy, slashMid, slashCore);
  }

  const kit = LEGENDARY_KITS[id];
  for (const target of getLivingTargets(eng)) {
    if (!artHits(zone, target.x, target.y - 48)) continue;
    const pull = id === 'mogolle' && !target.isBoss && !eng.isFighterControlImmune(target);
    if (pull) target.x += (x - target.x) * 0.6;
    dealLegendaryHit(eng, p, target, {
      baseDmg: id === 'mogolle' ? 26 : id === 'shurunji' ? 39 : 32,
      guardDmg: id === 'ruanguang' ? 60 : 18,
      knockbackX: id === 'ruanguang' ? Math.sign(target.x - x) * 210 : 0,
      knockbackY: 0, energyGain: 0, isMagic: id === 'mogolle',
      guaranteedCrit: id === 'onukatome' && Math.hypot(target.x - x, target.y - 48 - y) >= 300,
      executeBonusUnder45: id === 'shurunji',
      slowSec: id === 'mogolle' ? 1.4 : undefined,
      label: kit.name, color: slashMid,
    });
  }
}

// E, Q and R resolve directly, without a generic AttackSpec driving recovery.
export function stepLegendaryCast(eng: StickmanGameEngine, p: Fighter, grounded: boolean): void {
  const cast = p.legendaryCast;
  if (cast) {
    if (p.state !== 'skillE' || p.hp <= 0 || p.killed || cast.id !== p.stance) {
      p.legendaryCast = undefined;
    } else if (p.stateTime >= LEGENDARY_ART.windup) {
      p.legendaryCast = undefined;
      eng.withDamageBucket('skillSpecial', () => releaseArt(eng, p, cast));
    }
  }
  if (!p.currentAttack && (p.state === 'skillE' || p.state === 'skillQ') && p.stateTime >= p.stateDuration) {
    p.state = grounded ? 'idle' : 'fall';
    p.stateTime = 0;
  }
}

export function dispatchLegendaryBasicAttack(eng: StickmanGameEngine, clickWorld?: Vec2): boolean {
  const id = eng.characterId;
  if (!isLegendaryHeroId(id)) return false;
  const p = eng.player;
  if (!p || p.state === 'dodge') return true;
  if (eng.attackCooldown > 0) return true;

  const aim = resolveAimPoint(eng, p, clickWorld);
  const facing: 1 | -1 = Math.abs(aim.x - p.x) > 8 ? (aim.x >= p.x ? 1 : -1) : p.facing;
  p.facing = facing;
  const targets = getLivingTargets(eng);

  if (id === 'ruanguang') {
    // Solar Halberd melee combo + solar crescent wave on combo 3
    if (p.currentAttack && p.currentAttack.nextCombo) {
      if (p.stateTime >= p.currentAttack.cancelAfter / p.attackSpeedScale) {
        const nextCombo = p.currentAttack.nextCombo;
        eng.beginAttack(p, PLAYER_ATTACKS[nextCombo], facing);
        if (nextCombo === 'attack3') {
          eng.vfx.spawnAuraRing(p.x + facing * 90, p.y - 48, 0xf59e0b, 145);
          for (const t of targets) {
            if (Math.abs(t.x - (p.x + facing * 120)) <= 165 && Math.abs(t.y - p.y) <= 130) {
              dealLegendaryHit(eng, p, t, {
                baseDmg: 34,
                guardDmg: 36,
                knockbackX: facing * 260,
                knockbackY: -120,
                label: 'HỎA DƯƠNG',
                color: 0xfde047,
                energyGain: 6,
              });
            }
          }
        }
      } else {
        p.bufferedAttack = true;
        p.bufferedAttackFacing = facing;
      }
      return true;
    }
    const air = eng.isAirborne(p);
    eng.beginAttack(p, air ? PLAYER_ATTACKS.airAttack : PLAYER_ATTACKS.attack1, facing);
    eng.vfx.spawnAuraRing(p.x + facing * 56, p.y - 46, 0xfbbf24, 88);
    return true;
  }

  if (id === 'shurunji') {
    // Ultra-fast Phantom Twinblade combo with micro step-in & execute passive
    const nearest = targets
      .filter((t) => Math.abs(t.x - p.x) <= 210 && Math.abs(t.y - p.y) <= 120)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (nearest && Math.abs(nearest.x - p.x) > 58) {
      const oldX = p.x;
      p.x = Math.max(eng.arena.arenaLeft + 48, Math.min(eng.arena.arenaRight - 48, nearest.x - facing * 46));
      eng.vfx.spawnBlinkBeam(oldX, p.y - 48, p.x, p.y - 48, 0xf43f5e, 0xfff1f2);
    }
    const air = eng.isAirborne(p);
    eng.beginAttack(p, air ? PLAYER_ATTACKS.airAttack : PLAYER_ATTACKS.attack1, facing);
    eng.attackCooldown = 0.22 / Math.max(0.8, p.attackSpeedScale);
    for (const t of targets) {
      if (Math.abs(t.x - (p.x + facing * 64)) <= 120 && Math.abs(t.y - p.y) <= 115) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 31,
          guardDmg: 24,
          knockbackX: facing * 130,
          knockbackY: -60,
          executeBonusUnder45: true,
          label: 'ĐOẠN KHÔNG',
          color: 0xfb7185,
          energyGain: 7,
        });
      }
    }
    sound.playSlash(1);
    return true;
  }

  if (id === 'onukatome') {
    // Piercing Eclipse Arrow along 360° aim ray (16m = 800px)
    const startX = p.x + facing * 26;
    const startY = p.y - 52;
    const dx = aim.x - startX;
    const dy = aim.y - startY;
    const len = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const rangePx = 780 * eng.stats.reachMult;
    const endX = startX + ux * rangePx;
    const endY = startY + uy * rangePx;

    eng.vfx.spawnBlinkBeam(startX, startY, endX, endY, 0x38bdf8, 0xf0f9ff);
    eng.vfx.spawnAuraRing(startX, startY, 0x7dd3fc, 44);
    p.state = 'attack1';
    p.stateTime = 0;
    p.stateDuration = 0.24;
    eng.attackCooldown = 0.28 / Math.max(0.8, p.attackSpeedScale);
    sound.playSlash(2);

    for (const t of targets) {
      const tx = t.x - startX;
      const ty = t.y - 48 - startY;
      const proj = tx * ux + ty * uy;
      if (proj < -15 || proj > rangePx) continue;
      const perp = Math.abs(tx * -uy + ty * ux);
      if (perp <= 56) {
        const farBonus = proj >= 200 ? 1.25 : 1.0;
        dealLegendaryHit(eng, p, t, {
          baseDmg: Math.round(32 * farBonus),
          guardDmg: 22,
          knockbackX: Math.sign(ux || facing) * 140,
          knockbackY: -40,
          label: proj >= 200 ? 'TINH TIỄN!' : undefined,
          color: 0x7dd3fc,
          energyGain: 7,
        });
      }
    }
    return true;
  }

  // mogolle — Astral Codex Homing Star-Orb AoE
  const startX = p.x + facing * 28;
  const startY = p.y - 56;
  const targetHit =
    targets
      .filter((t) => Math.hypot(t.x - aim.x, t.y - 48 - aim.y) <= 260)
      .sort((a, b) => Math.hypot(a.x - aim.x, a.y - aim.y) - Math.hypot(b.x - aim.x, b.y - aim.y))[0] ??
    targets
      .filter((t) => Math.sign(t.x - p.x || facing) === facing && Math.abs(t.x - p.x) <= 720)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];

  const impactX = targetHit ? targetHit.x : Math.max(eng.arena.arenaLeft + 40, Math.min(eng.arena.arenaRight - 40, startX + facing * 420));
  const impactY = targetHit ? targetHit.y - 48 : startY;

  eng.vfx.spawnBlinkBeam(startX, startY, impactX, impactY, 0xc084fc, 0xfef9c3);
  eng.vfx.spawnAuraRing(impactX, impactY, 0xc084fc, 118);
  p.state = 'attack1';
  p.stateTime = 0;
  p.stateDuration = 0.28;
  eng.attackCooldown = 0.34 / Math.max(0.8, p.attackSpeedScale);
  sound.playLightningBeam();

  for (const t of targets) {
    if (Math.hypot(t.x - impactX, t.y - 48 - impactY) <= 135) {
      dealLegendaryHit(eng, p, t, {
        baseDmg: 35,
        guardDmg: 24,
        knockbackX: facing * 135,
        knockbackY: -50,
        isMagic: true,
        label: 'TINH TÚ',
        color: 0xe9d5ff,
        energyGain: 9,
      });
    }
  }
  return true;
}

export function dispatchLegendarySkillE(eng: StickmanGameEngine): boolean {
  const id = eng.characterId;
  if (!isLegendaryHeroId(id)) return false;
  const p = eng.player;
  if (!p || p.currentAttack || p.state === 'dodge' || eng.isPlayerActionLocked(p)) return true;

  const def = CHARACTER_DEFINITIONS[id];
  if (eng.phase === 'playing') {
    eng.skillECooldown = def.stats.baseCdE * eng.getEffectiveCooldownMult();
    eng.applySkillHpCost();
  }

  const aim = resolveAimPoint(eng, p);
  const facing: 1 | -1 = Math.abs(aim.x - p.x) > 10 ? (aim.x >= p.x ? 1 : -1) : p.facing;
  p.facing = facing;
  const targets = getLivingTargets(eng);

  if (id === 'ruanguang') {
    // Liệt Nhật Xung Kích — Blazing Solar Halberd Dash Cleave
    const oldX = p.x;
    const destX = Math.max(eng.arena.arenaLeft + 60, Math.min(eng.arena.arenaRight - 60, p.x + facing * 310));
    p.x = destX;
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.32);
    p.state = 'skillE';
    p.stateTime = 0;
    p.stateDuration = 0.44;
    eng.vfx.spawnBlinkBeam(oldX, p.y - 48, destX, p.y - 48, 0xf59e0b, 0xfef9c3);
    eng.vfx.spawnAuraRing(destX, p.y - 48, 0xdc2626, 170);
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 12);
    sound.playSlash(4);

    const minX = Math.min(oldX, destX) - 70;
    const maxX = Math.max(oldX, destX) + 90;
    for (const t of targets) {
      if (t.x >= minX && t.x <= maxX && Math.abs(t.y - p.y) <= 145) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 74,
          guardDmg: Math.max(80, Math.round(t.maxGuardHp * 0.65)),
          knockbackX: facing * 320,
          knockbackY: -220,
          guaranteedCrit: true,
          label: 'LIỆT NHẬT!',
          color: 0xfde047,
          energyGain: 14,
        });
      }
    }
    eng.pushEvent('wave', 'RUANGUANG · LIỆT NHẬT XUNG KÍCH!');
    return true;
  }

  if (id === 'onukatome') {
    // Ảnh Bộ Liên Tiễn — Blink backstep + 5-arrow fan volley piercing & slowing
    const oldX = p.x;
    p.x = Math.max(eng.arena.arenaLeft + 56, Math.min(eng.arena.arenaRight - 56, p.x - facing * 175));
    p.invincibleTimer = Math.max(p.invincibleTimer, 0.32);
    p.state = 'skillE';
    p.stateTime = 0;
    p.stateDuration = 0.4;
    eng.vfx.spawnBlinkBeam(oldX, p.y - 48, p.x, p.y - 48, 0x38bdf8, 0xe0f2fe);
    eng.vfx.spawnAuraRing(oldX, p.y - 48, 0x38bdf8, 92);

    const angles = [-0.22, -0.11, 0, 0.11, 0.22];
    const baseAngle = facing === 1 ? 0 : Math.PI;
    for (const offset of angles) {
      const a = baseAngle + offset;
      eng.vfx.spawnBlinkBeam(p.x, p.y - 52, p.x + Math.cos(a) * 680, p.y - 52 + Math.sin(a) * 680, 0x38bdf8, 0xf0f9ff);
    }
    sound.playBlink();

    for (const t of targets) {
      const dx = (t.x - p.x) * facing;
      if (dx >= -40 && dx <= 700 && Math.abs(t.y - p.y) <= 210) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 66,
          guardDmg: 48,
          knockbackX: facing * 210,
          knockbackY: -90,
          slowSec: 2.6,
          label: 'LIÊN TIỄN!',
          color: 0x7dd3fc,
          energyGain: 13,
        });
      }
    }
    eng.pushEvent('wave', 'ONU-KATOME · ẢNH BỘ LIÊN TIỄN!');
    return true;
  }

  if (id === 'shurunji') {
    // Tốc Biến Liên Trảm — Chain-blink through up to 4 targets with 3 critical phantom cuts
    const candidates = targets
      .filter((t) => Math.abs(t.x - p.x) <= 520)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))
      .slice(0, 4);

    p.invincibleTimer = Math.max(p.invincibleTimer, 0.42);
    p.state = 'skillE';
    p.stateTime = 0;
    p.stateDuration = 0.42;
    let prevX = p.x;
    let prevY = p.y - 48;

    if (candidates.length === 0) {
      const destX = Math.max(eng.arena.arenaLeft + 56, Math.min(eng.arena.arenaRight - 56, p.x + facing * 340));
      p.x = destX;
      eng.vfx.spawnBlinkBeam(prevX, prevY, destX, p.y - 48, 0xf43f5e, 0xfff1f2);
    } else {
      for (const t of candidates) {
        eng.vfx.spawnBlinkBeam(prevX, prevY, t.x, t.y - 48, 0xf43f5e, 0xfff1f2);
        eng.vfx.spawnAuraRing(t.x, t.y - 48, 0xf43f5e, 108);
        dealLegendaryHit(eng, p, t, {
          baseDmg: 78,
          guardDmg: 56,
          knockbackX: facing * 190,
          knockbackY: -120,
          guaranteedCrit: true,
          executeBonusUnder45: true,
          label: 'LIÊN TRẢM!',
          color: 0xfb7185,
          energyGain: 12,
        });
        prevX = t.x;
        prevY = t.y - 48;
      }
      const last = candidates[candidates.length - 1];
      p.x = Math.max(eng.arena.arenaLeft + 56, Math.min(eng.arena.arenaRight - 56, last.x + facing * 64));
    }
    eng.shakeIntensity = Math.max(eng.shakeIntensity, 11);
    sound.playBlink();
    eng.pushEvent('wave', 'SHURUNJI · TỐC BIẾN LIÊN TRẢM!');
    return true;
  }

  // mogolle — Chùm Lăng Kính Trọng Lực (14m piercing gravity beam + pull + slow)
  const startX = p.x + facing * 30;
  const startY = p.y - 54;
  const endX = Math.max(eng.arena.arenaLeft + 30, Math.min(eng.arena.arenaRight - 30, startX + facing * 700));
  const focalX = startX + facing * 280;
  p.state = 'skillE';
  p.stateTime = 0;
  p.stateDuration = 0.48;
  eng.vfx.spawnBlinkBeam(startX, startY - 10, endX, startY - 10, 0xa855f7, 0xfef9c3);
  eng.vfx.spawnBlinkBeam(startX, startY, endX, startY, 0xc084fc, 0xffffff);
  eng.vfx.spawnBlinkBeam(startX, startY + 10, endX, startY + 10, 0x7e22ce, 0xfef9c3);
  eng.vfx.spawnAuraRing(focalX, startY, 0xc084fc, 155);
  eng.shakeIntensity = Math.max(eng.shakeIntensity, 10);
  sound.playLightningBeam();

  const minX = Math.min(startX, endX) - 40;
  const maxX = Math.max(startX, endX) + 40;
  for (const t of targets) {
    if (t.x >= minX && t.x <= maxX && Math.abs(t.y - p.y) <= 155) {
      if (!t.isBoss && !eng.isFighterControlImmune(t)) {
        t.x = t.x + (focalX - t.x) * 0.45;
      }
      dealLegendaryHit(eng, p, t, {
        baseDmg: 72,
        guardDmg: 54,
        knockbackX: Math.sign(focalX - t.x || facing) * 120,
        knockbackY: -80,
        isMagic: true,
        slowSec: 3.0,
        label: 'LĂNG KÍNH!',
        color: 0xe9d5ff,
        energyGain: 15,
      });
    }
  }
  eng.pushEvent('wave', 'MOGOLLE · CHÙM LĂNG KÍNH TRỌNG LỰC!');
  return true;
}

export function dispatchLegendarySkillQ(eng: StickmanGameEngine): boolean {
  const id = eng.characterId;
  if (!isLegendaryHeroId(id)) return false;
  const p = eng.player;
  if (!p || p.currentAttack || p.state === 'dodge' || eng.isPlayerActionLocked(p)) return true;
  if (eng.phase === 'playing' && (eng.energy < eng.maxEnergy || eng.skillQCooldown > 0)) return true;

  const def = CHARACTER_DEFINITIONS[id];
  if (eng.phase === 'playing') {
    eng.energy = 0;
    eng.skillQCooldown = def.stats.baseCdQ * eng.getEffectiveCooldownMult();
    eng.applySkillHpCost();
  }

  p.invincibleTimer = Math.max(p.invincibleTimer, 1.15);
  p.state = 'skillQ';
  p.stateTime = 0;
  p.stateDuration = 0.85;
  eng.slowMoTimer = Math.max(eng.slowMoTimer, 0.24);
  eng.shakeIntensity = Math.max(eng.shakeIntensity, 18);
  const targets = getLivingTargets(eng);

  if (id === 'ruanguang') {
    // Lĩnh Vực Thái Dương — 32% HP Solar Shield + 5 Solar Pillars + Massive Cataclysm
    const shieldGain = Math.round(p.maxHp * 0.32);
    eng.playerShield = Math.max(eng.playerShield, shieldGain);
    eng.playerMaxShield = Math.max(eng.playerMaxShield, eng.playerShield);
    eng.vfx.spawnAuraRing(p.x, p.y - 52, 0xfbbf24, 340);
    eng.vfx.spawnAuraRing(p.x, p.y - 52, 0xdc2626, 240);
    for (let i = -2; i <= 2; i++) {
      const px = Math.max(eng.arena.arenaLeft + 60, Math.min(eng.arena.arenaRight - 60, p.x + i * 165));
      eng.vfx.spawnBlinkBeam(px, eng.arena.groundY - 520, px, eng.arena.groundY, 0xf59e0b, 0xfef9c3);
      eng.vfx.spawnAuraRing(px, eng.arena.groundY - 34, 0xfbbf24, 150);
    }
    sound.playAbyssRoar();

    for (const t of targets) {
      if (Math.abs(t.x - p.x) <= 520) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 158,
          guardDmg: Math.max(150, Math.round(t.maxGuardHp * 0.85)),
          knockbackX: Math.sign(t.x - p.x || p.facing) * 380,
          knockbackY: -260,
          guaranteedCrit: true,
          label: 'THÁI DƯƠNG CHÍ TÔN!',
          color: 0xfef08a,
          energyGain: 0,
        });
      }
    }
    eng.pushEvent('finisher', 'RUANGUANG [SSS MAX] · LĨNH VỰC THÁI DƯƠNG!');
    return true;
  }

  if (id === 'onukatome') {
    // Thiên Hà Quỹ Đạo — 9 Orbital Eclipse Starlight Pillars locking all targets
    const strikeXs: number[] = [];
    if (targets.length > 0) {
      for (let i = 0; i < 9; i++) {
        const tgt = targets[i % targets.length];
        strikeXs.push(tgt.x + ((i % 3) - 1) * 42);
      }
    } else {
      for (let i = 0; i < 9; i++) {
        strikeXs.push(p.x + p.facing * (90 + i * 75));
      }
    }
    for (const sx of strikeXs) {
      const clampedX = Math.max(eng.arena.arenaLeft + 48, Math.min(eng.arena.arenaRight - 48, sx));
      eng.vfx.spawnBlinkBeam(clampedX - 36, eng.arena.groundY - 560, clampedX, eng.arena.groundY, 0x38bdf8, 0xf0f9ff);
      eng.vfx.spawnAuraRing(clampedX, eng.arena.groundY - 36, 0x7dd3fc, 128);
    }
    sound.playUltimateBlast();

    for (const t of targets) {
      dealLegendaryHit(eng, p, t, {
        baseDmg: 146,
        guardDmg: Math.max(120, Math.round(t.maxGuardHp * 0.72)),
        knockbackX: Math.sign(t.x - p.x || p.facing) * 260,
        knockbackY: -210,
        guaranteedCrit: true,
        slowSec: 3.0,
        label: 'THIÊN HÀ QUỸ ĐẠO!',
        color: 0xbae6fd,
        energyGain: 0,
      });
    }
    eng.pushEvent('finisher', 'ONU-KATOME [SSS] · THIÊN HÀ QUỸ ĐẠO!');
    return true;
  }

  if (id === 'shurunji') {
    // Tuyệt Sát Cắt Không Gian — 7 crisscrossing crimson-obsidian space-split cuts
    const center = targets[0]?.x ?? p.x + p.facing * 200;
    const cy = (targets[0]?.y ?? p.y) - 64;
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI + 0.18;
      const r = 340;
      eng.vfx.spawnBlinkBeam(
        center - Math.cos(angle) * r,
        cy - Math.sin(angle) * r * 0.55,
        center + Math.cos(angle) * r,
        cy + Math.sin(angle) * r * 0.55,
        0xf43f5e,
        0xfff1f2
      );
    }
    eng.vfx.spawnAuraRing(center, cy, 0xf43f5e, 320);
    sound.playSlash(4);

    for (const t of targets) {
      if (Math.abs(t.x - center) <= 460) {
        dealLegendaryHit(eng, p, t, {
          baseDmg: 168,
          guardDmg: Math.max(150, Math.round(t.maxGuardHp * 0.85)),
          knockbackX: Math.sign(t.x - center || p.facing) * 300,
          knockbackY: -240,
          guaranteedCrit: true,
          executeBonusUnder45: true,
          label: 'TRẢM KHÔNG GIAN!',
          color: 0xfb7185,
          energyGain: 0,
        });
      }
    }
    eng.pushEvent('finisher', 'SHURUNJI [SSS MAX] · TUYỆT SÁT CẮT KHÔNG GIAN!');
    return true;
  }

  // mogolle — Siêu Tân Tinh Hư Không (Celestial Singularity pull + 3 Supernova shockwaves)
  const center = targets[0]?.x ?? Math.max(eng.arena.arenaLeft + 120, Math.min(eng.arena.arenaRight - 120, p.x + p.facing * 260));
  const cy = p.y - 78;
  eng.vfx.spawnAuraRing(center, cy, 0x7e22ce, 360);
  eng.vfx.spawnAuraRing(center, cy, 0xc084fc, 250);
  eng.vfx.spawnAuraRing(center, cy, 0xfef08a, 145);
  sound.playAbyssRoar();

  for (const t of targets) {
    if (Math.abs(t.x - center) <= 480) {
      if (!t.isBoss && !eng.isFighterControlImmune(t)) {
        t.x = center + (t.x - center) * 0.25;
      }
      dealLegendaryHit(eng, p, t, {
        baseDmg: 152,
        guardDmg: Math.max(135, Math.round(t.maxGuardHp * 0.78)),
        knockbackX: Math.sign(t.x - center || p.facing) * 280,
        knockbackY: -250,
        isMagic: true,
        guaranteedCrit: true,
        slowSec: 3.2,
        label: 'SIÊU TÂN TINH!',
        color: 0xfef08a,
        energyGain: 0,
      });
    }
  }
  eng.pushEvent('finisher', 'MOGOLLE [SSS] · SIÊU TÂN TINH HƯ KHÔNG!');
  return true;
}
