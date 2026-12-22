import type { Fighter, MagicPouch, StormStrike } from '../engineTypes';
import type { HeadHurtbox } from '../features/hurtboxes';
import { segmentHitsHead } from '../features/hurtboxes';
import type { FighterPalette } from '../types';

export interface AetherCombatHost {
  readonly player: Fighter;
  readonly magicPouches: MagicPouch[];
  readonly stormStrikes: StormStrike[];
  readonly groundY: number;
  readonly effectiveDamageMult: number;
  readonly vfxScale: number;
  shakeIntensity: number;
  targetableEnemies(): Fighter[];
  fighterHead(f: Fighter): HeadHurtbox;
  applyMagicDamage(
    attacker: Fighter,
    target: Fighter,
    rawDmg: number,
    heavy: boolean,
    keepStun: boolean,
    magicPenPct?: number,
    extraTag?: string
  ): void;
  playPouchThrow(): void;
  playThunderStrike(): void;
  spawnAuraRing(x: number, y: number, color: number, radius: number): void;
  spawnImpact(
    x: number,
    y: number,
    facing: 1 | -1,
    palette: FighterPalette,
    heavy: boolean,
    scale: number
  ): void;
  spawnGroundExplosion(
    x: number,
    y: number,
    facing: 1 | -1,
    palette: FighterPalette,
    heavy: boolean,
    scale: number
  ): void;
}

export const AETHER_STORM_STRIKE_RADIUS = 74;
export const AETHER_STORM_STUN_SEC = 1.2;
export const AETHER_STORM_BOSS_SLOW_SEC = 1.8;

export function spawnAetherMagicPouchAction(
  host: AetherCombatHost,
  f: Fighter,
  isAerial: boolean
): void {
  host.playPouchThrow();
  const ox = f.joints.handL.x + f.facing * 14;
  const oy = f.joints.handL.y;
  const dmg = Math.round((isAerial ? 26 : 24) * host.effectiveDamageMult);
  host.magicPouches.push({
    x: ox,
    y: oy,
    vx: f.facing * (isAerial ? 660 : 780),
    vy: isAerial ? 260 : -155,
    rot: 0,
    damage: dmg,
    life: 1.2,
    trail: [{ x: ox, y: oy }],
  });
}

export function updateAetherMagicPouches(host: AetherCombatHost, dt: number): void {
  const p = host.player;
  for (let i = host.magicPouches.length - 1; i >= 0; i--) {
    const mp = host.magicPouches[i];
    const previous = { x: mp.x, y: mp.y };
    mp.life -= dt;
    mp.vy += 480 * dt;
    mp.x += mp.vx * dt;
    mp.y += mp.vy * dt;
    mp.rot += 11 * dt;
    mp.trail.push({ x: mp.x, y: mp.y });
    if (mp.trail.length > 8) mp.trail.shift();

    let exploded = false;
    for (const e of host.targetableEnemies()) {
      if (e.state === 'death' || e.invincibleTimer > 0) continue;
      if (
        (Math.abs(e.x - mp.x) < 44 && Math.abs(e.y - 48 * e.scale - mp.y) < 58) ||
        segmentHitsHead(host.fighterHead(e), previous, mp, 8)
      ) {
        exploded = true;
        break;
      }
    }

    if (exploded || mp.y >= host.groundY - 4 || mp.life <= 0) {
      const ex = mp.x;
      const ey = Math.min(host.groundY - 8, mp.y);
      host.spawnAuraRing(ex, ey, 0x38bdf8, 86 * host.vfxScale);
      host.spawnImpact(ex, ey, p.facing, p.palette, false, host.vfxScale * 0.9);
      for (const e of host.targetableEnemies()) {
        if (e.state === 'death' || e.invincibleTimer > 0) continue;
        const center = { x: ex, y: ey };
        const splash = 82 * host.vfxScale;
        if (
          Math.hypot(e.x - ex, e.y - 48 * e.scale - ey) <= splash ||
          segmentHitsHead(host.fighterHead(e), center, center, splash)
        ) {
          host.applyMagicDamage(p, e, mp.damage, false, false, 0);
        }
      }
      host.magicPouches.splice(i, 1);
    }
  }
}

export function updateAetherStormStrikes(host: AetherCombatHost, dt: number): void {
  const p = host.player;
  for (let i = host.stormStrikes.length - 1; i >= 0; i--) {
    const st = host.stormStrikes[i];
    st.timer += dt;

    if (st.phase === 'telegraph') {
      if (st.timer >= st.telegraphDuration) {
        st.phase = 'strike';
        st.timer = 0;
        host.playThunderStrike();
        host.shakeIntensity = Math.max(host.shakeIntensity, 13);
        host.spawnAuraRing(st.x, host.groundY - 4, 0x38bdf8, 128);
        host.spawnGroundExplosion(st.x, host.groundY, p.facing, p.palette, false, 0.95);

        const strikeDmg = Math.round(32 * host.effectiveDamageMult);
        for (const e of host.targetableEnemies()) {
          if (e.state === 'death' || st.hitIds.has(e.id)) continue;
          if (Math.abs(e.x - st.x) <= AETHER_STORM_STRIKE_RADIUS && e.invincibleTimer <= 0) {
            st.hitIds.add(e.id);
            if (!e.isBoss) {
              e.currentAttack = null;
              e.pendingEnemyAttack = null;
              e.telegraphTimer = 0;
              e.state = 'stunned';
              e.stateTime = 0;
              e.stunTimer = Math.max(e.stunTimer, AETHER_STORM_STUN_SEC);
            } else {
              e.slowTimer = Math.max(e.slowTimer, AETHER_STORM_BOSS_SLOW_SEC);
            }
            e.electrifiedTimer = Math.min(4.5, e.electrifiedTimer + 1.8);
            e.aiCooldown += 0.3;
            host.applyMagicDamage(
              p,
              e,
              strikeDmg,
              true,
              true,
              0,
              e.isBoss ? 'SÉT CHẬM (TÊ)' : 'SÉT STUN 1.2s! (TÊ)'
            );
          }
        }
      }
    } else if (st.timer >= st.strikeDuration) {
      host.stormStrikes.splice(i, 1);
    }
  }
}
