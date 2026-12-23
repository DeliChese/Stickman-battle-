import type { StickmanGameEngine } from '../engine';
import type { Fighter } from '../engineTypes';
import type { FighterState, Vec2 } from '../types';
import { sound } from '../audio';
import { CHARACTER_DEFINITIONS } from '../classes';
import { boxHitsHead } from '../features/hurtboxes';
import { drawSonLamEffect } from '../render/sonLamEffects';
import { MOUTTE, type MoutteController } from './moutte';

export function moutte_moutteCenter(eng: StickmanGameEngine, f: Fighter): Vec2 {
  return { x: f.x, y: f.y - 57 * f.scale };
}

export function moutte_mouttePoseOverride(eng: StickmanGameEngine, f: Fighter, aiming: boolean, release?: number): { state: FighterState; time: number } | undefined {
  if (f.stance !== 'moutte' || eng.isPlayerActionLocked(f) || f.state === 'dodge' || f.state === 'block') return;
  if (release !== undefined) return { state: 'moutteSkillQ', time: release };
  if (aiming && !f.currentAttack) return { state: 'moutteAimQ', time: 0 };
  return undefined;
}

export function moutte_lockMoutteTarget(eng: StickmanGameEngine, point: Vec2): boolean {
  const p = eng.player;
  if (p.hp <= 0 || eng.energy < eng.maxEnergy) return false;
  const origin = moutte_moutteCenter(eng, p);
  const target = eng.targetableEnemies().filter((f) => f.hp > 0 && !f.killed && f.state !== 'death' &&
    Math.hypot(f.x - origin.x, moutte_moutteCenter(eng, f).y - origin.y) <= MOUTTE.range &&
    ((Math.abs(f.x - point.x) <= 33 * f.scale && point.y >= f.y - 116 * f.scale && point.y <= f.y + 8 * f.scale) ||
      boxHitsHead(eng.fighterHead(f), point.x, point.y, 2, 2)))
    .sort((a, b) => Math.hypot(a.x - point.x, moutte_moutteCenter(eng, a).y - point.y) -
      Math.hypot(b.x - point.x, moutte_moutteCenter(eng, b).y - point.y))[0];
  if (!target || !eng.moutte.lock(origin, { ...moutte_moutteCenter(eng, target), id: target.id })) return false;
  p.facing = eng.getPointFacing(p, target) ?? p.facing;
  sound.playBlink();
  eng.emitHud(true);
  return true;
}

export function moutte_fireMoutteQ(eng: StickmanGameEngine): boolean {
  const p = eng.player;
  if (p.hp <= 0 || eng.isPlayerActionLocked(p) || eng.energy < eng.maxEnergy) return false;
  const target = eng.moutte.fire();
  if (!target) return false;
  p.facing = eng.getPointFacing(p, target) ?? p.facing;
  eng.energy = 0;
  eng.skillQCooldown = CHARACTER_DEFINITIONS.moutte.stats.baseCdQ * eng.getEffectiveCooldownMult();
  eng.applySkillHpCost();
  sound.playBlink();
  eng.emitHud(true);
  return true;
}

export function moutte_activateMoutte(eng: StickmanGameEngine, f: Fighter, state: FighterState): void {
  if (!f.isPlayer && eng.mode !== 'duel') return;
  const kit = f.isPlayer ? eng.moutte : eng.duelMoutte;
  const origin = moutte_moutteCenter(eng, f);
  const ctx = f.isPlayer ? eng.buildSonLamContext() : eng.buildDuelSonLamContext(f);
  const targets = moutte_moutteTargets(eng, f);
  const aim = f.isPlayer ? (kit.aim ?? { x: f.x + f.facing * MOUTTE.basicRange, y: origin.y })
    : moutte_moutteCenter(eng, eng.player);
  if (state === 'moutteStrike' || state === 'moutteStrikeL') {
    const hand = state === 'moutteStrikeL' ? f.joints.handL : f.joints.handR;
    kit.strike(hand, aim, targets, (id) => {
      const target = ctx.targets.find((t) => t.id === id);
      if (!target || !ctx.hit(target, { power: MOUTTE.basicPower, skill: false, preserveMotion: true })) return false;
      ctx.energy(12);
      return true;
    });
  } else if (state === 'moutteSkillE') {
    const dir = eng.getPointFacing(f, aim) ?? f.facing;
    const x = ctx.clampX(f.x + dir * MOUTTE.blink);
    if (eng.stoneStopsBlink(f, x, f.y, f.isPlayer)) return;
    f.x = x;
    f.vx = 0;
    eng.terrain.clearFighterStanding(String(f.id));
    const destination = moutte_moutteCenter(eng, f);
    kit.blink(origin, destination, f.maxHp);
    eng.vfx.spawnBlinkBeam(origin.x, origin.y, destination.x, destination.y, f.palette.slashMid, f.palette.slashCore);
    sound.playBlink();
  } else if (!f.isPlayer && targets[0]) {
    kit.aiming = true;
    if (!kit.lock(origin, targets[0])) kit.aiming = false;
  }
}

export function moutte_updateMoutte(eng: StickmanGameEngine, f: Fighter, kit: MoutteController, dt: number, draw: boolean): void {
  if (f.hp <= 0 || f.state === 'death') {
    kit.reset();
    return;
  }
  if (kit.active) {
    if (!f.isPlayer && kit.lockRemaining > 0 && kit.lockRemaining <= MOUTTE.lockTime - 0.45) kit.fire();
    const ctx = f.isPlayer ? eng.buildSonLamContext() : eng.buildDuelSonLamContext(f);
    const handL = f.joints.handL;
    const handR = f.joints.handR;
    const launch = { x: (handL.x + handR.x) / 2 + f.facing * 7 * f.scale, y: (handL.y + handR.y) / 2 };
    const timedOut = kit.update(dt, launch, moutte_moutteTargets(eng, f), (id, kind, power) => {
      const target = ctx.targets.find((t) => t.id === id);
      return target ? ctx.hit(target, {
        power, skill: true, preserveMotion: true, crit: kind === 'e', heavy: kind === 'q',
        slow: kind === 'q' ? MOUTTE.birdSlow : kind === 'e' ? MOUTTE.dashSlow : undefined,
        undodgeable: kind === 'q',
      }) : false;
    }, { ...moutte_moutteCenter(eng, f), id: f.id }, (power) => {
      if (f.invincibleTimer > 0 || f.hp <= 1 || eng.phase === 'lobby') return;
      const baseAtk = f.isPlayer ? eng.stats.baseAtk : CHARACTER_DEFINITIONS.moutte.stats.baseAtk;
      const armor = f.isPlayer ? eng.getEffectivePlayerMagicArmor() : f.magicArmor;
      const damage = Math.max(1, Math.round(baseAtk * power * 100 / (100 + armor)));
      const hpDamage = f.isPlayer ? eng.absorbPlayerDamageWithShield(damage) : kit.absorb(damage);
      f.hp = Math.max(1, f.hp - hpDamage);
      eng.vfx.spawnAuraRing(f.x, f.y - 48, f.palette.slashMid, 36 * f.scale);
      if (hpDamage > 0) eng.spawnDamageNumber(f.x, f.y - 95, hpDamage, { kind: 'magic' });
    });
    if (timedOut && f.isPlayer) {
      eng.skillQCooldown = CHARACTER_DEFINITIONS.moutte.stats.baseCdQ * eng.getEffectiveCooldownMult() * 0.5;
      eng.vfx.spawnFloatingText(f.x, f.y - 116, 'SƯ ĐIỂU TAN BIẾN!', 0xffcd45, 17);
      eng.emitHud(true);
    }
  }
  if (draw) {
    for (const fx of kit.visuals(moutte_moutteCenter(eng, f))) drawSonLamEffect(eng.sonLamGraphics, fx, eng.clock);
  }
}

export function moutte_moutteTargets(eng: StickmanGameEngine, f: Fighter) {
  return (f.isPlayer ? eng.targetableEnemies() : [eng.player])
    .filter((target) => target.hp > 0 && !target.killed && target.state !== 'death' && !eng.isDenraiStealthed(target))
    .map((target) => ({ ...moutte_moutteCenter(eng, target), id: target.id, head: eng.fighterHead(target) }));
}

