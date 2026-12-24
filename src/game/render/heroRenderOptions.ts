import { isSonLam } from '../heroes/sonLamAttacks';
import { CHARACTER_DEFINITIONS } from '../classes';
import { CharacterId, FighterState, Vec2 } from '../types';

export function createHeroScarfNodes(x: number, y: number, facing: 1 | -1, count = 6): Vec2[] {
  const nodes: Vec2[] = [];
  for (let i = 0; i < count; i++) {
    nodes.push({ x: x - facing * i * 7, y: y - 48 + i * 2 });
  }
  return nodes;
}

export function stepHeroScarfNodes(
  nodes: Vec2[],
  neck: Vec2,
  facing: 1 | -1,
  scale: number,
  vx: number,
  clock: number,
  dt: number
): void {
  if (nodes.length < 2) return;
  nodes[0].x = neck.x;
  nodes[0].y = neck.y + 2;

  const segLen = 9.5 * scale;
  const windX = -facing * (28 + Math.min(90, Math.abs(vx) * 0.25)) + Math.sin(clock * 5.2) * 14;
  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const cur = nodes[i];
    cur.x += windX * dt * 2.2;
    cur.y += (32 + Math.cos(clock * 6.5 + i * 0.8) * 18) * dt * 1.4;

    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    if (dist > segLen) {
      cur.x = prev.x + (dx / dist) * segLen;
      cur.y = prev.y + (dy / dist) * segLen;
    }
  }
}

export function buildHeroSkeletonOptions(
  heroId: CharacterId,
  opts?: { chindSwordDrawn?: boolean }
) {
  const char = CHARACTER_DEFINITIONS[heroId];
  return {
    hasDualKatanas: char.weaponStyle === 'dual_katana',
    hasSingleDagger: char.weaponStyle === 'throwing_daggers' || Boolean(opts?.chindSwordDrawn),
    hasLongsword: char.weaponStyle === 'longsword',
    hasSingleKatana: heroId === 'kazetsu',
    bladeLengthMult: 0.98,
    bladeCurvature: 6.2,
  };
}

export interface BuildHeroRenderParams {
  state: FighterState;
  clock: number;
  facing: 1 | -1;
  scarfNodes?: Vec2[];
  bladeTrailR?: Vec2[];
  bladeTrailL?: Vec2[];
  chindSwordDrawn?: boolean;
  flashWhite?: boolean;
  invincible?: boolean;
  energyAura?: number;
  vfxIntensity?: number;
  attackProgress?: number;
  previewVariant?: number;
  boeshokoCharged?: boolean;
}

/**
 * Produces the exact FighterRenderer.render(...) options object used by the live Lobby & Engine
 * so all heroes render 100% identically in cutscenes and hero reveal frames.
 */
export function buildHeroRenderOptions(heroId: CharacterId, params: BuildHeroRenderParams) {
  const char = CHARACTER_DEFINITIONS[heroId];
  const st = params.state;
  const isAttacking =
    st !== 'idle' &&
    st !== 'walk' &&
    st !== 'run' &&
    st !== 'jump' &&
    st !== 'fall' &&
    st !== 'hit' &&
    st !== 'stunned' &&
    st !== 'knockback' &&
    st !== 'death';

  return {
    flashWhite: Boolean(params.flashWhite),
    invincible: Boolean(params.invincible),
    isBlocking: st === 'block',
    isStunned: st === 'stunned',
    guardRatio: 1,
    telegraph: 0,
    bladeTrailR: params.bladeTrailR ?? [],
    bladeTrailL: params.bladeTrailL ?? [],
    scarfNodes: params.scarfNodes && params.scarfNodes.length >= 2 ? params.scarfNodes : undefined,
    hasCowboyHat: heroId === 'denrai',
    hasRevolver: char.weaponStyle === 'revolver',
    previewVariant: params.previewVariant,
    gunSpinning: heroId === 'denrai' && (st === 'idle' || st === 'denraiReload'),
    spineEntityId: heroId,
    sonLamHero: isSonLam(heroId) ? heroId : undefined,
    weaponHero: heroId,
    attackProgress: params.attackProgress ?? 0,
    boeshokoCharged: Boolean(params.boeshokoCharged),
    fighterState: st,
    isStealthed: false,
    isPoisoned: false,
    hasBlackCloak: heroId === 'chind',
    hasScabbard: heroId === 'chind',
    scabbardEmpty: Boolean(params.chindSwordDrawn),
    hasRectMask: heroId === 'chind',
    aberrationActive: false,
    hasLightArmor: heroId === 'ronin',
    hasWindHeadband: heroId === 'kazetsu',
    windPrimed: heroId === 'kazetsu' && isAttacking,
    hasPuppetThreads: heroId === 'gnyx',
    gnyxStageActive: heroId === 'gnyx' && isAttacking,
    hasHollowScabbard: heroId === 'mujinkafu',
    mujinkafuBladeFlash: heroId === 'mujinkafu' && isAttacking,
    hasGunLance: heroId === 'juraen',
    juraenForm: 'lance' as const,
    juraenHasLance: true,
    hasLongsword: char.weaponStyle === 'longsword',
    hasMagicStaff: char.weaponStyle === 'magic_staff',
    hasMageHood: heroId === 'aether',
    aetherShieldActive: false,
    isSlowed: false,
    isBurning: false,
    hasMechaGauntlets: heroId === 'takayo',
    takayoRobotActive: false,
    hasTrident: heroId === 'oceanor',
    hasFirecrackerKit: heroId === 'huyiyang',
    hasNodachiParry: heroId === 'kensei',
    kenseiDomainActive: false,
    hasChronoClock: heroId === 'chronos',
    hasShadowKunai: heroId === 'nagozae',
    hasDragonWineSword: heroId === 'zhiming',
    zhimingSwordDrawn: heroId === 'zhiming' && isAttacking,
    zhimingDrunk: false,
    zhimingDrinking: false,
    hasSwatShield: heroId === 'tfuneon',
    tfuneonStance: 'melee' as const,
    tfuneonWeaponMode: heroId === 'tfuneon' ? ('steel_baton' as const) : undefined,
    tfuneonFortifying: false,
    hasRailbow: heroId === 'veldris',
    veldrisEmpowered: heroId === 'veldris' && isAttacking,
    hasKohanoGear: heroId === 'kohano',
    hasEnaderGear: heroId === 'enader',
    enaderSniperMode: heroId === 'enader' && (st === 'enaderSniperQ' || st === 'enaderSniperFire'),
    hasTakiiroGear: heroId === 'takiiro',
    takiiroSpatialActive:
      heroId === 'takiiro' &&
      (st === 'takiiroSpatialR' ||
        st === 'takiiroFist1' ||
        st === 'takiiroFist2' ||
        st === 'takiiroFist3' ||
        st === 'takiiroAirFist' ||
        st === 'takiiroSphereSlam'),
    takiiroPulling: heroId === 'takiiro' && st === 'takiiroPullE',
    takiiroUltActive: heroId === 'takiiro' && st === 'takiiroMeteorQ',
    hasBackwardsCap: heroId === 'alkone',
    juggleDaggerPhase: heroId === 'alkone' && st === 'idle' ? (params.clock * 0.78) % 1 : undefined,
    empoweredBlades: isAttacking,
    vfxIntensity: params.vfxIntensity ?? 1,
    showRig: false,
    hpRatio: 1,
    showHpBar: false,
    isBoss: false,
    energyAura: params.energyAura ?? 0,
    clock: params.clock,
  };
}
