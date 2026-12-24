import { tr } from '../../i18n/i18n';
import type { AttackSpec } from '../attacks';
import { PLAYER_ATTACKS } from '../attacks';
import type { Fighter, RevolverBullet, TossedCoin } from '../engineTypes';
import { MIN_AIR_Y } from '../engineTypes';
import type { HeadHurtbox } from '../features/hurtboxes';
import { segmentHitsHead } from '../features/hurtboxes';
import type { CharacterId, CoinZone, FighterPalette, GameMode, Vec2 } from '../types';

export const DENRAI_REVOLVER = {
  speed: 1620,
  lifetime: 0.85,
  shotDamage: 22,
  reloadSeconds: 0.78,
  lastShotMultiplier: 1.2,
};

const HIGH_NOON_RANGE_MULTIPLIER = 1.25;

export const DENRAI_Q = {
  range: DENRAI_REVOLVER.speed * DENRAI_REVOLVER.lifetime * HIGH_NOON_RANGE_MULTIPLIER,
  vision: HIGH_NOON_RANGE_MULTIPLIER,
  bodyRadius: 55,
  headRadius: 12,
  shots: 12,
  fireStart: 0.16,
  fireWindow: 0.56,
  recovery: 0.72,
  holster: 0.8,
  botShotDamage: 13,
};

export const DENRAI_E = {
  stealthSeconds: 2.4,
  vision: 1.2,
  moveMultiplier: 1.5,
  coinLaunchSpeed: 460,
  coinGravity: 290,
  coinLifetime: 3.4,
};

export function denraiHighNoonPath(from: Vec2, aim: Vec2, facing: 1 | -1) {
  const dx = aim.x - from.x;
  const dy = aim.y - from.y;
  const length = Math.hypot(dx, dy);
  const dirX = length > 0 ? dx / length : facing;
  const dirY = length > 0 ? dy / length : 0;
  return {
    from,
    to: { x: from.x + dirX * DENRAI_Q.range, y: from.y + dirY * DENRAI_Q.range },
  };
}

export interface DenraiCoinAngleInfo {
  deg: number;
  zone: CoinZone;
  reflectDirX: number;
  reflectDirY: number;
}

export interface DenraiCombatHost {
  readonly characterId: CharacterId;
  readonly mode: GameMode;
  readonly phase: 'lobby' | 'playing' | 'gameover' | 'victory';
  readonly player: Fighter;
  readonly bullets: RevolverBullet[];
  tossedCoins: TossedCoin[];
  readonly arenaLeft: number;
  readonly arenaRight: number;
  readonly groundY: number;
  readonly damageMult: number;
  readonly cooldownMult: number;
  readonly effectiveCooldownMult: number;
  readonly baseSkillQCooldown: number;
  readonly denraiMaxAmmo: number;
  readonly denraiAimAngle: number;
  denraiAmmo: number;
  denraiReloadTimer: number;
  denraiFocusTimer: number;
  denraiStealthTimer: number;
  skillQCooldown: number;
  shakeIntensity: number;
  nextEntityId(): number;
  isDenraiStealthed(f: Fighter): boolean;
  isTakayoRobot(f: Fighter): boolean;
  showFighterMovementVfx(f: Fighter): boolean;
  clearDuelAiDenraiStealth(): void;
  getPointFacing(f: Fighter, pt: Vec2): 1 | -1 | null;
  getHighNoonPath(f: Fighter, aim: Vec2, rightHand: boolean): { from: Vec2; to: Vec2 };
  getCoinAngleInfo(c: TossedCoin): DenraiCoinAngleInfo;
  findNearestEnemy(x: number): Fighter | null;
  targetableEnemies(): Fighter[];
  fighterHead(f: Fighter): HeadHurtbox;
  beginAttack(f: Fighter, spec: AttackSpec, facing?: 1 | -1): void;
  applyDirectDamage(
    attacker: Fighter,
    target: Fighter,
    damage: number,
    heavy: boolean,
    isSkill: boolean
  ): void;
  applyHit(attacker: Fighter, target: Fighter, spec: AttackSpec, blocked: boolean): void;
  resolveIncomingHit(attacker: Fighter, target: Fighter, spec: AttackSpec): void;
  trackPvpShot(target: Fighter, hpBefore: number, shot: { from: Vec2; to: Vec2 }): void;
  playGunshot(heavy: boolean): void;
  playCoinRicochet(): void;
  playBlock(): void;
  playHit(heavy: boolean): void;
  playHighNoonBell(): void;
  spawnBlinkBeam(x1: number, y1: number, x2: number, y2: number, outer: number, core: number): void;
  spawnAuraRing(x: number, y: number, color: number, radius: number): void;
  spawnImpact(
    x: number,
    y: number,
    facing: 1 | -1,
    palette: FighterPalette,
    heavy: boolean,
    scale: number
  ): void;
  spawnBlockClash(x: number, y: number, facing: 1 | -1): void;
  spawnDust(x: number, y: number, facing: number, count: number): void;
  spawnFloatingText(x: number, y: number, text: string, color: number, size: number): void;
  pushEvent(kind: string, label: string): void;
}

export function denraiReloadProgress(remaining: number, cooldownMult: number) {
  if (remaining <= 0) return undefined;
  return Math.max(0, 1 - remaining / Math.max(0.01, DENRAI_REVOLVER.reloadSeconds * cooldownMult));
}

export function startDenraiReloadAction(host: DenraiCombatHost): void {
  if (host.denraiReloadTimer > 0) return;
  host.denraiReloadTimer = DENRAI_REVOLVER.reloadSeconds * host.cooldownMult;
  host.player.state = 'denraiReload';
  host.player.stateTime = 0;
  host.player.stateDuration = host.denraiReloadTimer;
  host.spawnFloatingText(host.player.x, host.player.y - 102, tr('NẠP ĐẠN...', 'RELOADING...'), 0xfde68a, 17);
}

export function fireDenraiShotAction(host: DenraiCombatHost, f: Fighter, isAerial: boolean): void {
  if (host.denraiAmmo <= 0) {
    startDenraiReloadAction(host);
    return;
  }

  const isLastBulletCrit = host.denraiAmmo === 1;
  const showMuzzle = host.mode !== 'pvp_local' || !host.isDenraiStealthed(f);
  host.denraiAmmo--;
  const muzzleX = f.joints.handR.x + f.facing * 24 * f.scale;
  const muzzleY = f.joints.handR.y;

  if (host.tossedCoins.length > 0) {
    const coin = host.tossedCoins[0];
    const info = host.getCoinAngleInfo(coin);
    host.tossedCoins.splice(0, 1);

    const beamColor =
      info.zone === 'perfect' ? 0x22c55e : info.zone === 'danger' ? 0xf43f5e : 0xf59e0b;
    if (showMuzzle) host.spawnBlinkBeam(muzzleX, muzzleY, coin.x, coin.y, beamColor, 0xfef08a);
    host.playGunshot(true);

    if (info.zone === 'perfect') {
      host.playCoinRicochet();
      host.spawnAuraRing(coin.x, coin.y, 0x4ade80, 96);
      host.spawnImpact(coin.x, coin.y, f.facing, f.palette, true, 0.9);

      const target = host.findNearestEnemy(coin.x);
      if (target) {
        host.spawnBlinkBeam(coin.x, coin.y, target.x, target.y - 48, 0x22c55e, 0xfef08a);
        const baseAtk = 22 * host.damageMult;
        const venomDmg = Math.round(baseAtk * 1.25 * (isLastBulletCrit ? 1.35 : 1));
        target.poisonOwner = 'denrai';
        target.poisonTimer = 5.0;
        target.poisonTickAcc = 0;
        target.poisonTickCount = 0;
        host.denraiAmmo = Math.min(host.denraiMaxAmmo, host.denraiAmmo + 2);
        const maxQ = host.baseSkillQCooldown * host.effectiveCooldownMult;
        host.skillQCooldown = Math.max(0, host.skillQCooldown - maxQ * 0.2);

        host.applyDirectDamage(f, target, venomDmg, true, false);
        host.spawnFloatingText(
          target.x,
          target.y - 126 * target.scale,
          'VENOM +25%! (+2 ĐẠN)',
          0x4ade80,
          22
        );
        host.pushEvent('venom', 'PERFECT ANGLE — VENOM +25% & +2 ĐẠN!');
      }
    } else if (info.zone === 'danger' && !host.isDenraiStealthed(f)) {
      host.playBlock();
      host.playHit(true);
      host.spawnBlinkBeam(coin.x, coin.y, f.x, f.y - 50, 0xf43f5e, 0xfef08a);
      host.spawnImpact(f.x, f.y - 52, (f.facing * -1) as 1 | -1, f.palette, true, 0.85);

      const selfDmg = 18;
      f.hp = Math.max(1, f.hp - selfDmg);
      f.flashTimer = 0.16;
      f.vx = -f.facing * 240;
      f.state = 'hit';
      f.stateTime = 0;
      f.stateDuration = 0.34;
      f.currentAttack = null;
      host.shakeIntensity = Math.max(host.shakeIntensity, 12);
      host.spawnFloatingText(f.x, f.y - 114, `SELF RICOCHET! -${selfDmg}`, 0xf43f5e, 22);
      host.pushEvent('venom', 'SELF RICOCHET!!');
    } else if (info.zone !== 'danger') {
      host.playBlock();
      host.spawnBlockClash(coin.x, coin.y, f.facing);
      const speed = 1520;
      host.bullets.push({
        x: coin.x,
        y: coin.y,
        vx: info.reflectDirX * speed,
        vy: info.reflectDirY * speed,
        damage: Math.round(20 * host.damageMult),
        isCrit: false,
        isVenom: true,
        life: 0.72,
        trail: [{ x: coin.x, y: coin.y }],
      });
      host.spawnFloatingText(coin.x, coin.y - 24, `DEFLECTED (${Math.round(info.deg)}°)`, 0xfbbf24, 18);
    }

    if (host.denraiAmmo <= 0) startDenraiReloadAction(host);
    return;
  }

  const aimAngle = f.isPlayer
    ? host.denraiAimAngle
    : isAerial
    ? f.facing > 0
      ? 0.58
      : Math.PI - 0.58
    : f.facing > 0
    ? 0
    : Math.PI;
  const dirX = Math.cos(aimAngle);
  const dirY = Math.sin(aimAngle);
  const trueMuzzleX = f.joints.handR.x + dirX * 24 * f.scale;
  const trueMuzzleY = f.joints.handR.y + dirY * 24 * f.scale;

  host.playGunshot(isLastBulletCrit);
  if (showMuzzle) host.spawnImpact(trueMuzzleX, trueMuzzleY, f.facing, f.palette, isLastBulletCrit, 0.55);
  host.shakeIntensity = Math.max(host.shakeIntensity, isLastBulletCrit ? 9 : 4.5);

  const speed = DENRAI_REVOLVER.speed;
  const dmg = Math.round(
    DENRAI_REVOLVER.shotDamage *
      host.damageMult *
      (isLastBulletCrit ? DENRAI_REVOLVER.lastShotMultiplier : 1)
  );

  host.bullets.push({
    x: trueMuzzleX,
    y: trueMuzzleY,
    vx: dirX * speed,
    vy: dirY * speed,
    damage: dmg,
    isCrit: isLastBulletCrit,
    isVenom: false,
    life: DENRAI_REVOLVER.lifetime,
    trail: [{ x: trueMuzzleX, y: trueMuzzleY }],
  });

  if (host.denraiAmmo <= 0) startDenraiReloadAction(host);
}

export function updateDenraiBullets(host: DenraiCombatHost, dt: number): void {
  const p = host.player;
  for (let i = host.bullets.length - 1; i >= 0; i--) {
    const b = host.bullets[i];
    const shotOrigin = b.origin ?? (b.origin = { x: b.x, y: b.y });
    const previous = { x: b.x, y: b.y };
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 7) b.trail.shift();

    let hit = false;
    for (const e of host.targetableEnemies()) {
      if (e.hp <= 0 || e.killed || e.state === 'death' || e.invincibleTimer > 0) continue;
      const headHit = segmentHitsHead(host.fighterHead(e), previous, b, 6);
      const bodyHit = Math.abs(e.x - b.x) < 38 && Math.abs(e.y - 48 - b.y) < 58;
      if (headHit || bodyHit) {
        hit = true;
        const bulletSpec: AttackSpec = {
          ...PLAYER_ATTACKS.denraiShoot,
          damage: Math.round(b.damage / Math.max(0.01, host.damageMult)),
          heavy: b.isCrit,
          knockbackX: b.isCrit ? 360 : 120,
          knockbackY: b.isCrit ? -180 : -30,
        };
        if (b.isVenom && !host.isTakayoRobot(e)) {
          e.poisonOwner = 'denrai';
          e.poisonTimer = Math.max(e.poisonTimer, 3.0);
          e.poisonTickAcc = 0;
          e.poisonTickCount = 0;
        }
        const hpBeforeShot = e.hp;
        if (host.characterId === 'denrai' && host.denraiFocusTimer > 0) {
          const wasBlocking = e.state === 'block';
          host.applyHit(p, e, bulletSpec, false);
          if (wasBlocking) {
            host.spawnFloatingText(e.x, e.y - 124, 'XUYÊN KHIÊN!', 0xfef08a, 19);
          }
        } else {
          host.resolveIncomingHit(p, e, bulletSpec);
        }
        host.trackPvpShot(e, hpBeforeShot, { from: shotOrigin, to: { x: b.x, y: b.y } });
        break;
      }
    }

    if (
      hit ||
      b.life <= 0 ||
      b.y >= host.groundY ||
      b.y < MIN_AIR_Y - 120 ||
      b.x < host.arenaLeft ||
      b.x > host.arenaRight
    ) {
      if (!hit && b.y >= host.groundY) {
        host.spawnDust(b.x, host.groundY, 0, 4);
      }
      host.bullets.splice(i, 1);
    }
  }
}

export function startDenraiHighNoonAction(host: DenraiCombatHost, f: Fighter, point: Vec2): void {
  if (f.isPlayer) host.denraiStealthTimer = 0;
  else if (host.mode === 'duel') host.clearDuelAiDenraiStealth();
  const facing = host.getPointFacing(f, point) ?? f.facing;
  host.beginAttack(f, PLAYER_ATTACKS.denraiHighNoon, facing);
  f.denraiHighNoonPoint = point;
  f.vx = -facing * 740;
  f.vy = -280;
  host.playHighNoonBell();
  if (host.showFighterMovementVfx(f)) host.spawnDust(f.x, f.y, facing, 14);
  const { from, to } = host.getHighNoonPath(f, point, true);
  const marker = Math.hypot(point.x - from.x, point.y - from.y) <= DENRAI_Q.range ? point : to;
  host.spawnAuraRing(marker.x, marker.y, 0xfbbf24, DENRAI_Q.bodyRadius);
}

export function spawnDenraiCoinAction(host: DenraiCombatHost, f: Fighter): void {
  host.tossedCoins = [
    {
      id: host.nextEntityId(),
      x: f.x + f.facing * 64,
      y: f.y - 84,
      vx: f.facing * 125,
      vy: -DENRAI_E.coinLaunchSpeed,
      spinAngle: 0.3,
      spinSpeed: 5.2,
      life: DENRAI_E.coinLifetime,
      maxLife: DENRAI_E.coinLifetime,
    },
  ];
}

export function updateDenraiTossedCoins(host: DenraiCombatHost, dt: number): void {
  for (let i = host.tossedCoins.length - 1; i >= 0; i--) {
    const c = host.tossedCoins[i];
    c.life -= dt;
    c.vy += DENRAI_E.coinGravity * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.spinAngle += c.spinSpeed * dt;

    const info = host.getCoinAngleInfo(c);
    if (
      c.lobbyAutoShoot &&
      host.phase === 'lobby' &&
      c.life < c.maxLife - 0.35 &&
      info.zone === 'perfect'
    ) {
      c.lobbyAutoShoot = false;
      host.beginAttack(host.player, PLAYER_ATTACKS.denraiShoot);
    }

    if (c.life <= 0 || c.y >= host.groundY - 6) {
      host.spawnDust(c.x, Math.min(c.y, host.groundY), 0, 4);
      host.tossedCoins.splice(i, 1);
    }
  }
}

export function activateDenraiBackstepFocusAction(host: DenraiCombatHost): void {
  const wasActive = host.denraiFocusTimer > 0;
  host.denraiFocusTimer = 11.0;
  if (!wasActive && host.player) {
    if (host.showFighterMovementVfx(host.player)) {
      host.spawnAuraRing(host.player.x, host.player.y - 52, 0xf59e0b, 105);
      host.spawnFloatingText(
        host.player.x,
        host.player.y - 126,
        '+30% TẦM NHÌN & XUYÊN KHIÊN (11s)!',
        0xfef08a,
        18
      );
    }
    host.pushEvent('combo', 'LÙI LẠI — +30% TẦM NHÌN & ĐẠN XUYÊN KHIÊN (11s)!');
  }
}
