import { denraiReloadProgress } from '../heroes/denrai';
import type { StickmanGameEngine } from '../engine';
import { Fighter, LOBBY_CAM_X } from '../engineTypes';
import { isSonLam, isSonLamAction } from '../heroes/sonLamAttacks';
import { CHARACTER_DEFINITIONS } from '../classes';
import { resolveCameraFocus, resolveCameraTargetZoom, clampCameraForExpandedVision, renderScreenFlashOverlays } from './cameraAndFlash';
import { DRAWN_ULTIMATE_RANGE_MULT } from '../heroes/mujinkafu';
import { ZHIMING_Q_VISION_MULT } from '../heroes/zhiming';
import { MOUTTE } from '../heroes/moutte';
import { defaultGameplayZoom } from './minimap';
import { TAKIIRO_CONFIG } from '../heroes/takiiro';

export function rndRt_renderFighterFrame(
  eng: StickmanGameEngine,
  f: Fighter,
  renderState = f.state,
  chindSwordDrawnArg?: boolean,
  isJuraenCannonArg?: boolean,
  denraiUsingIkAim = false,
  veldrisUsingIkAim = false,
): void {
  const chindSwordDrawn = chindSwordDrawnArg ?? (f.isPlayer && f.stance === 'chind' && eng.sakuraPetals.length > 0);
  const isJuraenCannon = isJuraenCannonArg ?? (f.isPlayer && f.stance === 'juraen' && eng.juraen.form === 'cannon');

  const progress = f.stateDuration > 0 ? Math.min(1, f.stateTime / f.stateDuration) : 0;
  const energyAura =
    f.state === 'skillQ' || f.state === 'airSkillQ'
      ? 1
      : f.isPlayer && eng.energy >= eng.maxEnergy
      ? 0.42
      : f.isBoss
      ? 0.35
      : 0;

  const jugglePhase =
    f.stance === 'alkone' && f.state === 'idle' ? (f.animClock * 0.78) % 1 : undefined;

  f.renderer.render(
    f.joints,
    f.x,
    eng.aodawaFloorY(f.x),
    f.y,
    f.facing,
    f.palette,
    f.scale,
    {
      flashWhite: f.flashTimer > 0,
      invincible: f.invincibleTimer > 0 && f.state === 'dodge',
      isBlocking: f.state === 'block' || (f.isPlayer && eng.combatFeel.isDeflectActive()),
      isStunned: f.state === 'stunned',
      isStaggered: f.staggerTimer > 0,
      playerDeflectPerfect: f.isPlayer && eng.combatFeel.isPerfectWindow(),
      playerCounterCrit: f.isPlayer && eng.combatFeel.counterCritTimer > 0,
      guardRatio: f.guardHp / Math.max(1, f.maxGuardHp),
      telegraph: f.telegraphTimer > 0 ? Math.min(1, f.telegraphTimer / Math.max(0.16, f.telegraphMax)) : 0,
      telegraphKind: f.telegraphKind,
      clearHighNoonSight: !f.isPlayer && eng.player?.state === 'denraiHighNoon',
      bladeTrailR: f.bladeTrailR,
      bladeTrailL: f.bladeTrailL,
      scarfNodes: f.scarfNodes.length >= 2 ? f.scarfNodes : undefined,
      hasCowboyHat: f.stance === 'denrai',
      hasRevolver: f.hasRevolver,
      gunSpinning: f.stance === 'denrai' && (f.state === 'idle' || f.state === 'denraiReload') && !(f.isPlayer && eng.denraiAimHoldTimer > 0),
      reloadProgress: f.isPlayer && f.stance === 'denrai'
        ? denraiReloadProgress(eng.denraiReloadTimer, eng.stats.cooldownMult) : undefined,
      highNoonAim: f.denraiHighNoonPoint,
      highNoonShots: f.denraiHighNoonShotsFired,
      revolverWorldAimAngle: denraiUsingIkAim ? eng.denraiAimAngle : undefined,
      spineEntityId: f.isPlayer ? eng.characterId : f.archetype,
      sonLamHero: isSonLam(f.stance) ? f.stance : undefined,
      sonLamAimAngle: f.stance === 'achiko' && isSonLamAction(f.state)
        ? (f.isPlayer ? eng.sonLam : eng.duelSonLam).getAimAngle(f) : undefined,
      weaponHero: f.stance,
      legendaryCast: f.legendaryCast,
      legendaryAimAngle: f.legendaryAimAngle,
      ruanguangLeapF: f.stance === 'ruanguang' && f.ruanguangFState === 'leap',
      eclipsePinned: (f.eclipsePinTimer ?? 0) > 0,
      astralBlazing: (f.astralBlazeTimer ?? 0) > 0,
      attackProgress: progress,
      boeshokoCharged: Boolean(f.boeshokoCharge),
      centoneHarmonicStacks: f.stance === 'centone' && f.isPlayer ? eng.centone.harmonicStacks : 0,
      centoneOverdriveActive: f.stance === 'centone' && f.isPlayer && eng.centone.isOverdriveActive(),
      centoneAimAngle: f.stance === 'centone' && f.isPlayer ? eng.centone.aimAngle : undefined,
      msCapetankTankActive:
        f.stance === 'mscapetank' &&
        (f.isPlayer
          ? eng.mscapetank.isTankModeActive()
          : (eng.liveAlly?.fighter === f && eng.liveAlly.tankModeTimer > 0) ||
            (eng.opponentLiveAlly?.fighter === f && eng.opponentLiveAlly.tankModeTimer > 0) ||
            f.state === 'mscapetankCannon' ||
            f.state === 'mscapetankTransformQ'),
      msCapetankShieldCharge: f.stance === 'mscapetank' && f.isPlayer ? eng.mscapetank.shieldChargeStacks : 0,
      msCapetankTurretAngle: f.stance === 'mscapetank' && f.isPlayer ? eng.mscapetank.turretAngle : undefined,
      msCapetankAimAngle: f.stance === 'mscapetank' && f.isPlayer ? eng.mscapetank.aimAngle : undefined,
      msCapetankHatchOpen: f.stance === 'mscapetank' && f.isPlayer ? eng.mscapetank.hatchOpen : 1,
      msCapetankRecoil: f.stance === 'mscapetank' && f.isPlayer ? eng.mscapetank.recoil : 0,
      msCapetankTreadPhase: f.stance === 'mscapetank' && f.isPlayer ? eng.mscapetank.treadPhase : 0,
      msCapetankIntegrity: f.stance === 'mscapetank' && f.isPlayer ? eng.mscapetank.getIntegrityState() : 'normal',
      msCapetankArmorRatio: f.stance === 'mscapetank' && f.isPlayer ? eng.mscapetank.getArmorRatio() : 1,
      msCapetankOverload: f.stance === 'mscapetank' && f.isPlayer && eng.mscapetank.overloadTimer > 0,
      msCapetankHullPitch: f.stance === 'mscapetank' && f.isPlayer ? eng.mscapetank.hullPitch : 0,
      pileraPylonActive: f.stance === 'pilera' && f.isPlayer && eng.pilera.pylon.active,
      lortenchaFieldActive: f.stance === 'lortencha' && f.isPlayer && eng.lortencha.field.active,
      fighterState: renderState,
      isStealthed: eng.isDenraiStealthed(f),
      isPoisoned: f.poisonTimer > 0,
      hasBlackCloak: f.stance === 'chind',
      hasScabbard: f.stance === 'chind',
      scabbardEmpty: chindSwordDrawn,
      hasRectMask: f.stance === 'chind',
      hasLightArmor: f.stance === 'ronin',
      hasWindHeadband: f.stance === 'kazetsu',
      windPrimed:
        f.stance === 'kazetsu' &&
        (f.isPlayer ? eng.kazetsu.isWindPrimed() : eng.duelAi.isBuffActive('kazetsu')),
      hasPuppetThreads: f.stance === 'gnyx',
      gnyxStageActive:
        f.stance === 'gnyx' &&
        (f.isPlayer ? eng.gnyx.isStageActive() : eng.duelAi.isBuffActive('gnyx')),
      hasHollowScabbard: f.stance === 'mujinkafu',
      mujinkafuBladeFlash:
        f.stance === 'mujinkafu' &&
        Boolean(
          (f.currentAttack &&
            f.stateTime >= f.currentAttack.activeStart / f.attackSpeedScale &&
            f.stateTime <= (f.currentAttack.activeStart + 0.09) / f.attackSpeedScale) ||
            (!f.isPlayer && f.aiAnimTimer > 0 && f.stateTime < 0.14)
        ),
      mujinkafuDrawingQ: f.isPlayer && eng.characterId === 'mujinkafu' && eng.mujinkafu.drawingQ,
      hasGunLance: f.stance === 'juraen',
      juraenForm:
        f.stance === 'juraen'
          ? f.isPlayer
            ? eng.juraen.form
            : eng.duelAi.juraenForm
          : undefined,
      juraenHasLance:
        f.stance === 'juraen'
          ? f.isPlayer
            ? eng.juraen.hasLance
            : eng.duelAi.juraenHasLance
          : undefined,
      juraenAmmo: f.stance === 'juraen' ? (f.isPlayer ? eng.juraen.ammo : 4) : undefined,
      juraenHeat: f.stance === 'juraen' ? (f.isPlayer ? eng.juraen.heat : 30) : undefined,
      juraenOverheated: f.stance === 'juraen' && f.isPlayer && eng.juraen.overheatTimer > 0,
      juraenAimAngle:
        f.stance === 'juraen' &&
        (isJuraenCannon ||
          f.state === 'juraenCannonShot' ||
          f.state === 'juraenAirCannon' ||
          f.state === 'juraenThrowQ' ||
          f.state === 'juraenSkillEBlast' ||
          f.state === 'juraenSkillQ' ||
          f.state === 'juraenSkillQDash')
          ? f.state === 'juraenAirCannon'
            ? f.facing === 1
              ? 0.42
              : Math.PI - 0.42
            : f.facing === 1
            ? 0
            : Math.PI
          : undefined,
      hasLongsword: f.hasLongsword,
      hasMagicStaff: f.hasMagicStaff,
      staffAngle: f.isPlayer && f.state === 'aetherBeamE' ? eng.aetherBeamAngle : undefined,
      staffPlanted:
        f.stance === 'aether' &&
        (f.state === 'aetherStormQ' && f.stateTime >= f.stateDuration * 0.36),
      hasMageHood: f.stance === 'aether',
      aetherShieldActive:
        f.stance === 'aether' &&
        (f.isPlayer ? eng.aetherStormTimer > 0 : eng.duelAi.isBuffActive('aether')),
      isSlowed: Boolean(f.slowTimer || f.attackSlowTimer || f.aodawaSlamSlow || f.bossControlSlowTimer || f.aodawaWeaken),
      isFrozen: (f.freezeTimer ?? 0) > 0,
      frostStacks: f.frostStacks ?? 0,
      mutantForm: f.mutantForm,
      sniperAimLine:
        f.archetype === 'pressure_sniper' &&
        f.pendingEnemyAttack?.state === 'enemySniperCritShot' &&
        f.sniperAimX !== undefined &&
        f.sniperAimY !== undefined
          ? {
              toX: f.sniperAimX,
              toY: f.sniperAimY,
              locked: f.telegraphTimer <= 0.3,
              progress: Math.max(0, Math.min(1, 1 - f.telegraphTimer / Math.max(0.01, f.telegraphMax))),
            }
          : undefined,
      isElectrified: f.electrifiedTimer > 0 || (f.shockTimer ?? 0) > 0,
      isAtkDebuffed: Boolean(f.atkDebuffTimer || f.aodawaWeaken),
      isBurning: f.burnTimer > 0,
      enemyArchetype: !f.isPlayer && !f.isDummy ? f.archetype : undefined,
      enemyFrenzyActive:
        !f.isPlayer &&
        !f.isDummy &&
        f.hp / Math.max(1, f.maxHp) <= 0.5 &&
        (f.isBoss || f.archetype === 'berserker'),
      hasMechaGauntlets: f.stance === 'takayo',
      takayoRobotActive:
        f.stance === 'takayo' && (f.isPlayer ? eng.takayo.isRobotActive() : eng.duelAi.isBuffActive('takayo')),
      takayoRocketProgress: f.state === 'takayoRocketPunchE' ? f.stateTime / f.stateDuration : undefined,
      hasTrident: f.stance === 'oceanor',
      oceanorSharkActive:
        f.stance === 'oceanor' && (f.isPlayer ? eng.oceanor.isSharkActive() : eng.duelAi.isBuffActive('oceanor')),
      hasFirecrackerKit: f.stance === 'huyiyang',
      huyiyangTripleReady: f.isPlayer && eng.characterId === 'huyiyang' && eng.huyiyang.throwCount >= 2,
      huyiyangChargingQ:
        f.isPlayer &&
        eng.characterId === 'huyiyang' &&
        (eng.huyiyang.chargeStanceActive || eng.huyiyang.isPendingThrowRelease()),
      huyiyangChargePower:
        f.isPlayer && eng.characterId === 'huyiyang' ? eng.huyiyang.chargePower : 0,
      huyiyangChargeAimAngle:
        f.isPlayer && eng.characterId === 'huyiyang'
          ? eng.huyiyang.chargeStanceActive && eng.hideHuyiyangAimPreview()
            ? undefined
            : eng.huyiyang.chargeStanceActive ? eng.huyiyang.chargeAimAngle : eng.huyiyangThrowAimAngle
          : undefined,
      huyiyangFuseProgress:
        f.isPlayer && eng.characterId === 'huyiyang' && eng.attackCooldown > 0
          ? Math.max(0, Math.min(1, 1 - eng.attackCooldown / Math.max(0.01, eng.attackMaxCooldown)))
          : 1,
      hasNodachiParry: f.stance === 'kensei',
      kenseiDomainActive:
        f.stance === 'kensei' && (f.isPlayer ? eng.kensei.isDomainActive() : eng.duelAi.isBuffActive('kensei')),
      hasChronoClock: f.stance === 'chronos',
      chronosTimeStopActive:
        f.stance === 'chronos' && (f.isPlayer ? eng.chronos.isTimeStopped() : eng.duelAi.isBuffActive('chronos')),
      hasShadowKunai: f.stance === 'nagozae',
      hasDragonWineSword: f.stance === 'zhiming',
      zhimingSwordDrawn:
        f.stance === 'zhiming' &&
        (f.state === 'zhimingAttack1' ||
          f.state === 'zhimingAttack2' ||
          f.state === 'zhimingAttack3' ||
          f.state === 'zhimingAttack4' ||
          f.state === 'zhimingAir1' ||
          f.state === 'zhimingDragonQ'),
      zhimingDrunk: f.isPlayer && eng.characterId === 'zhiming' && eng.zhiming.isDrunk(),
      zhimingHangover: f.isPlayer && eng.characterId === 'zhiming' && eng.zhiming.isHangover(),
      zhimingDrinking: f.state === 'zhimingAirDrinkE',
      hasSwatShield: f.stance === 'tfuneon',
      tfuneonStance: f.stance === 'tfuneon' ? (f.isPlayer ? eng.tfuneon.stance : 'melee') : undefined,
      tfuneonWeaponMode:
        f.stance === 'tfuneon'
          ? f.isPlayer
            ? eng.tfuneon.smgActive || f.state === 'tfuneonSmgSprayQ'
              ? 'smg'
              : f.state === 'tfuneonShockE' || eng.tfuneon.activeBaton === 'electric'
              ? 'electric_baton'
              : eng.tfuneon.stance === 'melee' ||
                f.state === 'tfuneonCloseCrushQ' ||
                f.state === 'tfuneonAirHeadbashE' ||
                f.state === 'tfuneonFortifyE'
              ? 'steel_baton'
              : 'rifle'
            : f.state === 'tfuneonSmgSprayQ'
            ? 'smg'
            : f.state === 'tfuneonShockE'
            ? 'electric_baton'
            : 'steel_baton'
          : undefined,
      tfuneonFortifying:
        f.stance === 'tfuneon' && (f.isPlayer ? eng.tfuneon.isFortifying() : f.state === 'tfuneonFortifyE'),
      tfuneonEmpowered: f.stance === 'tfuneon' && f.isPlayer && eng.tfuneon.empoweredTimer > 0,
      tfuneonSmgHeat: f.stance === 'tfuneon' && f.isPlayer ? eng.tfuneon.smgHeat : 0,
      tfuneonAimAngle: f.stance === 'tfuneon' && f.isPlayer ? eng.tfuneon.aimAngle : undefined,
      hasRailbow: f.stance === 'veldris',
      veldrisAimAngle:
        f.stance === 'veldris' && f.isPlayer && veldrisUsingIkAim ? eng.veldrisAimAngle : undefined,
      veldrisEmpowered: f.stance === 'veldris' && f.isPlayer && eng.veldris.isNextShotPierce(),
      veldrisShotCount: f.stance === 'veldris' && f.isPlayer ? eng.veldris.shotCount : 0,
      hasKohanoGear: f.stance === 'kohano',
      hasEnaderGear: f.stance === 'enader',
      enaderSniperMode: f.stance === 'enader' && f.isPlayer && eng.enader.sniperActive,
      enaderAimAngle: f.stance === 'enader' && f.isPlayer ? eng.enaderAimAngle : undefined,
      hasTakiiroGear: f.stance === 'takiiro',
      takiiroSpatialActive: f.stance === 'takiiro' && f.isPlayer && eng.takiiro.isSpatialRActive(),
      takiiroPulling: f.stance === 'takiiro' && f.isPlayer && eng.takiiro.pullE !== null,
      takiiroUltActive: f.stance === 'takiiro' && f.isPlayer && eng.takiiro.meteorQ !== null,
      aetherFlightAltitudeFrac:
        f.isPlayer && eng.characterId === 'aether' && eng.aetherStormTimer > 0
          ? Math.max(0, Math.min(1, (eng.arena.groundY - f.y) / 360))
          : -1,
      aberrationActive: f.isPlayer && eng.isChindAberration(),
      substituteActive: f.isPlayer && eng.characterId === 'chind' && eng.chindSubstituteTimer > 0,
      hatGlint:
        f.stance === 'denrai' &&
        (f.isPlayer ? eng.denraiHatGlintTimer > 0 : eng.duelAi.isBuffActive('denrai')),
      eyeCrossFlash: f.isPlayer ? Math.min(1, eng.alkoneEyeFlashTimer / 0.36) : 0,
      hasBackwardsCap: f.stance === 'alkone',
      juggleDaggerPhase: jugglePhase,
      dmgResistActive:
        f.stance === 'ronin' &&
        (f.isPlayer ? eng.roninDmgResistTimer > 0 : eng.duelAi.isBuffActive('ronin')),
      bloodRageActive:
        f.stance === 'alkone' &&
        (f.isPlayer ? eng.alkoneBloodRageTimer > 0 : eng.duelAi.isBuffActive('alkone')),
      empoweredBlades:
        Boolean(f.currentAttack) ||
        energyAura > 0.3 ||
        (f.isPlayer && (eng.alkonePrimedStabTimer > 0 || eng.alkoneBloodRageTimer > 0)),
      vfxIntensity: f.isPlayer ? eng.stats.vfxScale : 1,
      showRig: eng.showRig,
      hpRatio: f.hp / f.maxHp,
      showHpBar: !f.isPlayer && f.state !== 'death' && !eng.enemyTraits.shouldHideHpBar(f.id),
      isBoss: f.isBoss,
      energyAura,
      clock: eng.clock,
    }
  );
}

export function rndRt_renderShowcaseSpotlight(eng: StickmanGameEngine) : void {

  const g = eng.showcaseSpotlightGfx;
  g.clear();
  if (!eng.player) return;
  const char = CHARACTER_DEFINITIONS[eng.characterId];
  const col = char.palette.outline;
  const core = char.palette.slashCore;
  const px = eng.player.x;
  const gy = eng.arena.groundY;
  const pulse = 0.82 + 0.18 * Math.sin(eng.clock * 2.8);

  // Volumetric overhead spotlight cone tailored to active hero color
  g.moveTo(px - 44, gy - 470)
    .lineTo(px + 44, gy - 470)
    .lineTo(px + 185, gy + 18)
    .lineTo(px - 185, gy + 18)
    .closePath()
    .fill({ color: col, alpha: 0.14 * pulse });

  g.moveTo(px - 22, gy - 470)
    .lineTo(px + 22, gy - 470)
    .lineTo(px + 112, gy + 12)
    .lineTo(px - 112, gy + 12)
    .closePath()
    .fill({ color: core, alpha: 0.11 * pulse });

  // Glowing elliptical pedestal pool & concentric rings under hero feet
  g.ellipse(px, gy + 4, 128, 22).fill({ color: col, alpha: 0.28 * pulse });
  g.ellipse(px, gy + 4, 78, 12).fill({ color: core, alpha: 0.22 * pulse });
  g.ellipse(px, gy + 4, 118, 19).stroke({ width: 2.2, color: col, alpha: 0.72 * pulse });
  g.ellipse(px, gy + 4, 146, 25).stroke({ width: 1.2, color: core, alpha: 0.35 * pulse });
}

export function rndRt_updateCamera(eng: StickmanGameEngine, rawDt: number) : void {

  if (!eng.app) return;
  const w = eng.app.screen.width;
  const h = eng.app.screen.height;

  const lobby = eng.phase === 'lobby';
  const solo = lobby && (eng.showcaseMode || eng.lobbyIdleTimer > 1.35);
  if (eng.lobbyArt) {
    const art = eng.lobbyArt;
    art.visible = lobby;
    eng.arena.root.renderable = !lobby;
    if (lobby) {
      art.scale.set(Math.max(w / art.texture.width, h / art.texture.height));
      art.position.set(w / 2, h / 2);
    }
  }
  if (lobby && eng.enemies[0]) eng.enemies[0].renderer.container.visible = !solo;

  const nearest = !lobby && !eng.styleFinisher.finisher.active ? eng.findNearestEnemy(eng.player.x) : null;
  const { focusX, focusY } = resolveCameraFocus({
    phase: eng.phase,
    soloLobby: solo,
    lobbyCamX: LOBBY_CAM_X,
    groundY: eng.arena.groundY,
    playerX: eng.player.x,
    playerY: eng.player.y,
    playerFacing: eng.player.facing,
    finisherActive: eng.styleFinisher.finisher.active,
    finisherTargetX: eng.styleFinisher.finisher.targetX,
    finisherTargetY: eng.styleFinisher.finisher.targetY,
    nearestEnemyX: nearest ? nearest.x : null,
    cinematicFocusWeight: eng.cinematicMotion.cameraState.focusWeight,
  });

  const huyiyangWideView = eng.characterId === 'huyiyang' && eng.player.hp > 0 &&
    (eng.huyiyang.chargeStanceActive || eng.huyiyang.isUltActive());
  eng.camX += (focusX - eng.camX) * (1 - Math.exp(-7 * rawDt));
  eng.camY += (focusY - eng.camY) * (1 - Math.exp(-6.5 * rawDt));
  const baseScale = Math.max(0.66, Math.min(1.02, w / 1420));
  const effectiveTargetZoom = resolveCameraTargetZoom({
    phase: eng.phase,
    soloLobby: solo,
    showcaseMode: eng.showcaseMode,
    screenWidth: w,
    screenHeight: h,
    baseScale,
    targetZoom: eng.targetZoom,
    characterId: eng.characterId,
    playerState: eng.player.state,
    finisherActive: eng.styleFinisher.finisher.active,
    aodawaLeaping: Boolean(eng.player.aodawaLeap),
    juraenWideE: eng.juraen.aimingE || eng.juraen.isLeaping(),
    achikoWideQ:
      eng.player.state === 'achikoAimQ' ||
      eng.player.state === 'achikoSkillQ' ||
      Boolean(eng.sonLam.quickdraw),
    roninWideQ: eng.roninAimingQTimer > 0 || eng.roninQPostFireTimer > 0,
    huyiyangWideView,
    denraiFocusActive: eng.denraiFocusTimer > 0,
    denraiStealthActive: eng.isPlayerStealthed(),
    takayoVisionBoost: eng.takayo.hasVisionBoost(),
    aetherStormActive: eng.aetherStormTimer > 0,
    takiiroUltVisionActive: eng.takiiro.isUltVisionActive(),
    msCapetankWideTank: eng.characterId === 'mscapetank' && eng.mscapetank.isTankModeActive(),
    ruanguangWideF: eng.characterId === 'ruanguang' && eng.player.ruanguangFState === 'leap',
  });
  eng.camZoom += (effectiveTargetZoom - eng.camZoom) * (1 - Math.exp(-6.5 * rawDt));
  eng.camTilt += (eng.targetCamTilt - eng.camTilt) * (1 - Math.exp(-7.5 * rawDt));

  const enaderVisionDivisor =
    eng.phase === 'playing' && eng.characterId === 'enader'
      ? Math.max(1, eng.cinematicMotion.cameraState.enaderVisionDivisor)
      : 1;
  const takiiroVisionDivisor =
    eng.phase === 'playing' && eng.characterId === 'takiiro'
      ? Math.max(1, eng.cinematicMotion.cameraState.takiiroVisionDivisor)
      : 1;
  const expandedVisionDivisor = Math.max(enaderVisionDivisor, takiiroVisionDivisor);

  const mujinkafuDrawnUlt = eng.mujinkafu.drawingQ || eng.player.state === 'mujinkafuUltSheathe';
  const zhimingDrawnUlt = eng.zhiming.drawingQ || eng.zhiming.greatDragon.active;
  const drawnMult = Math.max(
    mujinkafuDrawnUlt ? DRAWN_ULTIMATE_RANGE_MULT : 1,
    zhimingDrawnUlt ? ZHIMING_Q_VISION_MULT : 1
  );
  const zoom = baseScale * eng.camZoom /
    drawnMult /
    (eng.phase === 'playing' && eng.moutte.hasVision ? MOUTTE.vision : 1) /
    expandedVisionDivisor;

  let shakeX = 0;
  let shakeY = 0;
  if (eng.shakeIntensity > 0.2) {
    shakeX = (Math.random() - 0.5) * 2 * eng.shakeIntensity;
    shakeY = (Math.random() - 0.5) * 2 * eng.shakeIntensity;
    eng.shakeIntensity *= Math.pow(0.82, rawDt * 60);
  } else {
    eng.shakeIntensity = 0;
  }

  const anchorX =
    eng.phase === 'lobby' && eng.showcaseMode ? (w >= 960 ? w * 0.26 : w * 0.5) : w * 0.5;
  const anchorY = lobby
    ? h * (eng.showcaseMode ? 0.615 : 0.734) - (eng.arena.groundY - eng.camY) * zoom
    : h * 0.58;

  if (
    eng.phase === 'playing' &&
    eng.wideMapCamera.isActive() &&
    eng.activeExpansionMap &&
    eng.activeExpansionMap.worldWidth > w
  ) {
    const baseWideZoom = eng.characterId === 'huyiyang'
      ? Math.min(1, eng.camZoom / defaultGameplayZoom(eng.targetZoom))
      : eng.characterId === 'takiiro' && !eng.takiiro.isUltVisionActive()
      ? 1 / TAKIIRO_CONFIG.defaultVisionMult
      : eng.characterId === 'ruanguang'
      ? 1 / (1.1 * (eng.player.ruanguangFState === 'leap' ? 1.3 : 1))
      : eng.characterId === 'onukatome'
      ? 1 / 1.2
      : eng.characterId === 'mogolle'
      ? 1 / 1.1
      : 1;
    const wideZoom = baseWideZoom / expandedVisionDivisor;
    eng.world.scale.set(wideZoom);
    eng.world.rotation = 0;
    eng.world.pivot.y = 0;
    eng.world.position.y = shakeY + eng.lastFeelOffsets.shakeY + eng.lastFeelOffsets.punchY +
      (1 - wideZoom) * eng.arena.groundY;
    eng.wideMapCamera.update(eng.world, eng.player.x, w, rawDt, wideZoom);
    return;
  }

  if (eng.phase === 'playing' && expandedVisionDivisor > 1.005) {
    eng.camX = clampCameraForExpandedVision(
      eng.camX,
      w,
      zoom,
      eng.arena.arenaLeft,
      eng.arena.arenaRight
    );
  }

  eng.world.pivot.set(eng.camX, eng.camY);
  eng.world.position.set(
    anchorX + shakeX + eng.lastFeelOffsets.shakeX + eng.lastFeelOffsets.punchX,
    anchorY + shakeY + eng.lastFeelOffsets.shakeY + eng.lastFeelOffsets.punchY
  );
  eng.world.scale.set(zoom);
  eng.world.rotation = eng.camTilt;
}

export function rndRt_renderScreenFlash(eng: StickmanGameEngine, rawDt: number) : void {

  const screen = eng.app?.screen ?? eng.sharedScreen;
  if (!screen) return;
  const decay = renderScreenFlashOverlays(eng.screenFlash, screen.width, screen.height, {
    rawDt,
    clock: eng.clock,
    phase: eng.phase,
    characterId: eng.characterId,
    secondary: eng.secondary,
    ultimateDimAlpha: eng.ultimateDimAlpha,
    cinematicFlashAlpha: eng.cinematicMotion.cameraState.flashAlpha,
    cinematicFlashColor: eng.cinematicMotion.cameraState.flashColor,
    enaderVisionDivisor: eng.cinematicMotion.cameraState.enaderVisionDivisor,
    takiiroVisionDivisor: eng.cinematicMotion.cameraState.takiiroVisionDivisor,
    mujinkafuDrawingQ: eng.mujinkafu.drawingQ,
    mujinkafuDrawTimer: eng.mujinkafu.drawTimer,
    chronosTimeStopped: eng.chronos.isTimeStopped(),
    chronosTimeStopTimer: eng.chronos.timeStopTimer,
    zhimingDrawingQ: eng.zhiming.drawingQ,
    zhimingDrawTimer: eng.zhiming.drawTimer,
    zhimingGreatDragonActive: eng.zhiming.greatDragon.active,
    highNoonSunsetAlpha: eng.highNoonSunsetAlpha,
    screenFlashAlpha: eng.screenFlashAlpha,
    screenFlashColor: eng.screenFlashColor,
    renderStyleFinisherOverlay: (g, w, h) => eng.styleFinisher.renderScreenOverlay(g, w, h),
    virtualAimReticle:
      eng.virtualAimActive && eng.virtualAimWorld && eng.player
        ? {
            playerPos: { x: eng.player.x, y: eng.player.y },
            aimWorld: eng.virtualAimWorld,
            accentColor: CHARACTER_DEFINITIONS[eng.characterId].palette.outline,
            world: {
              x: eng.world.x,
              y: eng.world.y,
              pivotX: eng.world.pivot.x,
              pivotY: eng.world.pivot.y,
              scaleX: eng.world.scale.x,
              rotation: eng.world.rotation,
            },
          }
        : null,
  });
  eng.ultimateDimAlpha = decay.nextUltimateDimAlpha;
  eng.highNoonSunsetAlpha = decay.nextHighNoonSunsetAlpha;
  eng.highNoonDiagonalSlash = 0;
  eng.screenFlashAlpha = decay.nextScreenFlashAlpha;
}
