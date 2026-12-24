import { denraiReloadProgress } from '../heroes/denrai';
import { partyHud } from './soloParty';
import type { StickmanGameEngine } from '../engine';
import { HeroHudLazyReaders, buildActiveHeroHud } from './heroHudRegistry';
import { PIXELS_PER_METER } from '../arena';
import { ENADER_CONFIG } from '../heroes/enader';
import { TAKIIRO_CONFIG } from '../heroes/takiiro';
import { Fighter, ARENA_CENTER_X } from '../engineTypes';
import { CHARACTER_DEFINITIONS } from '../classes';
import { TAKAYO_ROBOT_E_CD } from '../heroes/takayo';
import { MOUTTE } from '../heroes/moutte';
import { cloneLoadout, EMPTY_LOADOUT } from './gearCatalog';
import { ARENA_MODIFIERS } from './expeditionMode';
import { isSpecializationMaterialUnlocked } from './heroCircuitGrid';
import { buildActiveMapDebuffHudItems } from './hazardManager';
import { sound } from '../audio';
import { tx } from '../../i18n/i18n';
import { evaluateEarnedCrossModeSeals } from './rescueMode';

export function hudRt_buildLazyHeroHudReaders(eng: StickmanGameEngine) : HeroHudLazyReaders {

  return {
    ronin: () => ({
      roninDmgResistTimer: Number(eng.roninDmgResistTimer.toFixed(1)),
      roninSwordIntent: eng.roninSwordIntent,
      roninAimingQTimer: Number(eng.roninAimingQTimer.toFixed(1)),
      roninSpeedBoostTimer: Number(eng.roninSpeedBoostTimer.toFixed(1)),
    }),
    alkone: () => {
      const maxDaggerTimer = eng.triangleDaggers.reduce((m, d) => Math.max(m, d.life), 0);
      return {
        alkoneBloodRageTimer: Number(eng.alkoneBloodRageTimer.toFixed(1)),
        alkoneRageStacks: eng.alkoneRageStacks,
        alkoneActiveDaggers: eng.triangleDaggers.length,
        alkoneDaggersCollected: eng.alkoneDaggersCollected,
        alkoneDaggerTimer: Number(maxDaggerTimer.toFixed(1)),
        alkoneEmpoweredStabReady: eng.alkonePrimedStabTimer > 0,
        alkoneBasicStrikes: eng.alkoneBasicStrikes,
        alkoneBlinkCooldown: Number(eng.alkoneBlinkCooldown.toFixed(1)),
        alkoneBloodEdgeTimer: Number(eng.alkoneBloodEdgeTimer.toFixed(1)),
      };
    },
    denrai: () => {
      const coinInfo = eng.tossedCoins.length > 0 ? eng.getCoinAngleInfo(eng.tossedCoins[0]) : null;
      return {
        denraiAmmo: eng.denraiAmmo,
        denraiMaxAmmo: eng.denraiMaxAmmo,
        denraiReloading: eng.denraiReloadTimer > 0,
        denraiReloadProgress: denraiReloadProgress(eng.denraiReloadTimer, eng.stats.cooldownMult),
        denraiStealthTimer: Number(eng.denraiStealthTimer.toFixed(1)),
        denraiFocusTimer: Number(eng.denraiFocusTimer.toFixed(1)),
        denraiCoinActive: coinInfo !== null,
        denraiCoinAngleDeg: coinInfo ? Math.round(coinInfo.deg) : 90,
        denraiCoinZone: coinInfo ? coinInfo.zone : 'deflect',
      };
    },
    chind: () => ({
      chindAberrationActive: eng.isChindAberration(),
      chindAimingE: eng.player?.state === 'chindAimE',
      chindAimTimer: Number(eng.chindAimTimer.toFixed(1)),
      chindSubstituteTimer: Number(eng.chindSubstituteTimer.toFixed(1)),
      chindBlossomPetals: eng.sakuraPetals.length,
      chindNearbyPetals: eng.countNearbySakuraPetals(),
      chindPetalRecallActive: eng.chindPetalRecallActive,
      chindSwordMode: eng.sakuraPetals.length > 0,
      chindGrabCooldown: Number(eng.chindGrabCooldown.toFixed(1)),
      chindBleedMarksMax: eng.chindMarks.getMaxMarks(),
      chindWeakenedEnemies: eng.enemies.filter((e) => e.state !== 'death' && e.combatWeakenTimer > 0).length,
    }),
    aether: () => ({
      aetherBeamTimer: Number(eng.aetherBeamTimer.toFixed(1)),
      aetherStormTimer: Number(eng.aetherStormTimer.toFixed(1)),
      aetherAltitudeMeters: eng.player
        ? Number((Math.max(0, eng.arena.groundY - eng.player.y) / PIXELS_PER_METER).toFixed(1))
        : 0,
    }),
    kazetsu: () => ({
      kazetsuWind: Math.round(eng.kazetsu.wind),
      kazetsuWindPrimedTimer: Number(eng.kazetsu.primedTimer.toFixed(1)),
      kazetsuStormActive: eng.kazetsu.isStormActive(),
      kazetsuPostQSpeedTimer: Number(eng.kazetsu.postQSpeedTimer.toFixed(1)),
    }),
    gnyx: () => ({
      gnyxPuppetHp: Math.ceil(eng.gnyx.puppetHp),
      gnyxPuppetMaxHp: eng.gnyx.puppetMaxHp,
      gnyxPuppetRespawnTimer: Number(eng.gnyx.puppetRespawnTimer.toFixed(1)),
      gnyxPuppetMode: eng.gnyx.mode,
      gnyxChainPullTimer: Number(eng.gnyx.chainPullTimer.toFixed(1)),
      gnyxStageTimer: Number(eng.gnyx.stageTimer.toFixed(1)),
      gnyxLinkedCount: eng.gnyx.linkedEnemyIds.size,
    }),
    juraen: () => ({
      juraenForm: eng.juraen.form,
      juraenHasLance: eng.juraen.hasLance,
      juraenAimingE: eng.juraen.aimingE,
      juraenAimingQ: eng.juraen.aimingQ,
      juraenAimQTimer: Number(eng.juraen.aimQTimer.toFixed(1)),
      juraenAmmo: eng.juraen.ammo,
      juraenMaxAmmo: eng.juraen.maxAmmo,
      juraenHeat: Math.round(eng.juraen.heat),
      juraenOverheatTimer: Number(eng.juraen.overheatTimer.toFixed(1)),
      juraenLeapAttackSpeedTimer: Math.ceil(eng.juraen.leapAttackSpeedTimer * 10) / 10,
      juraenTransformCooldown: Number(eng.juraen.transformCooldown.toFixed(1)),
      juraenSprintTimer: Math.ceil(eng.juraen.sprintTimer * 10) / 10,
      juraenSprintCooldown: Math.ceil(eng.juraen.sprintCooldown * 10) / 10,
    }),
    mujinkafu: () => ({
      mujinkafuMana: Math.round(eng.mujinkafu.mana),
      mujinkafuMaxMana: eng.mujinkafu.maxMana,
      mujinkafuTotalMarks: eng.mujinkafu.getTotalMarks(),
      mujinkafuPerfectSheatheReady: eng.mujinkafu.isPerfectSheatheReady(),
      mujinkafuAfterimageTimer: Number(eng.mujinkafu.getAfterimageTimer().toFixed(1)),
      mujinkafuDrawingQ: eng.mujinkafu.drawingQ,
      mujinkafuDrawTimer: Number(eng.mujinkafu.drawTimer.toFixed(1)),
      mujinkafuDrawStrokes: eng.mujinkafu.strokes.length,
    }),
    takayo: () => ({
      takayoRobotTimer: Number(eng.takayo.robotTimer.toFixed(1)),
      takayoVisionTimer: Number(eng.takayo.visionTimer.toFixed(1)),
      takayoDebuffedEnemies: eng.enemies.filter((e) => e.state !== 'death' && e.atkDebuffTimer > 0).length,
    }),
    oceanor: () => ({
      oceanorSharkActive: eng.oceanor.isSharkActive(),
      oceanorSharkPhase: eng.oceanor.getSharkPhase(),
      oceanorSoakedCount: eng.oceanor.getSoakedCount(),
    }),
    huyiyang: () => ({
      huyiyangThrowCount: eng.huyiyang.throwCount,
      huyiyangPowderTargets: eng.huyiyang.getPowderTargetsCount(),
      huyiyangUltActive: eng.huyiyang.isUltActive(),
      huyiyangUltMode: eng.huyiyang.getUltMode(),
      huyiyangChargingQ: eng.huyiyang.chargeStanceActive,
      huyiyangChargePower: Math.round(eng.huyiyang.chargePower * 100),
      huyiyangChargeMode: eng.huyiyang.getChargeMode(),
    }),
    kensei: () => ({
      kenseiQiStacks: eng.kensei.qiStacks,
      kenseiParryActive: eng.kensei.isParryActive(),
      kenseiDomainTimer: Number(eng.kensei.domainTimer.toFixed(1)),
    }),
    chronos: () => ({
      chronosGhostReady: eng.chronos.getPastSnapshot() !== null,
      chronosRewindHealPreview: eng.player ? eng.chronos.getRewindHealPreview(eng.player.hp) : 0,
      chronosTimeStopTimer: Number(eng.chronos.timeStopTimer.toFixed(1)),
      chronosStoredDamageTotal: eng.chronos.getTotalStoredDamage(),
    }),
    nagozae: () => ({
      nagozaeCloneCount: eng.nagozae.getCloneCount(),
      nagozaeSwapReady: eng.nagozae.isSwapReady(),
      nagozaeUltActive: eng.nagozae.isUltActive(),
    }),
    zhiming: () => ({
      zhimingWineTargets: eng.zhiming.getWineTargetCount(),
      zhimingMaxFireStacks: eng.zhiming.getMaxFireStacks(),
      zhimingBreathActive: eng.zhiming.breathTimer > 0,
      zhimingBreathEmpowered: eng.zhiming.breathEmpowered,
      zhimingDrunkTimer: Number(eng.zhiming.drunkTimer.toFixed(1)),
      zhimingHangoverTimer: Number(eng.zhiming.hangoverTimer.toFixed(1)),
      zhimingDrawingQ: eng.zhiming.drawingQ,
      zhimingDrawTimer: Number(eng.zhiming.drawTimer.toFixed(1)),
      zhimingDrawBonusPct: Math.round(eng.zhiming.drawStyleBonus * 100),
      zhimingDragonActive: eng.zhiming.greatDragon.active,
    }),
    tfuneon: () => ({
      tfuneonStance: eng.tfuneon.stance,
      tfuneonAmmo: eng.tfuneon.ammo,
      tfuneonMaxAmmo: eng.tfuneon.maxAmmo,
      tfuneonReloading: eng.tfuneon.reloadTimer > 0,
      tfuneonFortifying: eng.tfuneon.isFortifying(),
      tfuneonRage: Math.round(eng.tfuneon.rage),
      tfuneonEmpoweredTimer: Number(eng.tfuneon.empoweredTimer.toFixed(1)),
      tfuneonArmorBuffTimer: Number(eng.tfuneon.armorBuffTimer.toFixed(1)),
      tfuneonSmgHeat: Math.round(eng.tfuneon.smgHeat),
      tfuneonSmgActive: eng.tfuneon.smgActive,
    }),
    veldris: () => ({
      veldrisShotCount: eng.veldris.shotCount,
      veldrisEmpowered: eng.veldris.isNextShotPierce(),
      veldrisMaxMarks: eng.veldris.getMaxMarkStacks(),
      veldrisMarkedCount: eng.veldris.getMarkedCount(),
      veldrisSatelliteActive: eng.veldris.isOrbitalActive(),
    }),
    kohano: () => ({
      kohanoEscapeReady: eng.kohano.escapeWindowTimer > 0,
      kohanoEscapeWindowTimer: Number(eng.kohano.escapeWindowTimer.toFixed(1)),
      kohanoBlinkCooldown: Number(eng.kohano.blinkCooldown.toFixed(1)),
      kohanoUltTimer: Number(eng.kohano.ultTimer.toFixed(1)),
      kohanoChoking: Boolean(eng.kohano.choke && !eng.kohano.choke.resolved),
      kohanoChokeChargePct: eng.kohano.choke ? Math.round(eng.kohano.choke.chargeRatio * 100) : 0,
      kohanoChokeResistPct: eng.kohano.choke ? Math.round(eng.kohano.choke.resistMeter) : 0,
      kohanoSilenceRemaining: Number(eng.kohano.lastSilencedTimer.toFixed(1)),
      kohanoShadowCritTimer: Number(eng.kohano.shadowCritTimer.toFixed(1)),
    }),
    enader: () => ({
      enaderAmmo: eng.enader.ammo,
      enaderMaxAmmo: ENADER_CONFIG.pistolMagSize,
      enaderReloading: eng.enader.reloadTimer > 0,
      enaderReloadTimer: Number(eng.enader.reloadTimer.toFixed(1)),
      enaderCityActive: eng.enader.cityActive,
      enaderNpcAlive: eng.enader.npcs.length,
      enaderNpcTotal: ENADER_CONFIG.npcCount,
      enaderStealthTimer: Number(eng.enader.stealthTimer.toFixed(1)),
      enaderSniperActive: eng.enader.sniperActive,
      enaderSniperUnlocked: eng.enader.sniperUnlocked,
      enaderSniperFireCd: Number(eng.enader.sniperFireCooldown.toFixed(1)),
      enaderNpcSpeedTimer: Number(eng.enader.npcKillSpeedTimer.toFixed(1)),
    }),
    takiiro: () => {
      const top = eng.takiiro.getTopPassiveHudState();
      return {
        takiiroPassiveStacks: top.stacks,
        takiiroShredRemaining: Number(top.shredRemaining.toFixed(1)),
        takiiroShredPct: top.shredPct,
        takiiroPullWarning: eng.takiiro.pullE?.phase === 'warning',
        takiiroRBuffRemaining: Number(eng.takiiro.rBuffTimer.toFixed(1)),
        takiiroRCooldown: Number(eng.takiiro.rCooldown.toFixed(1)),
        takiiroSphereIcd: Number(eng.takiiro.sphereIcd.toFixed(1)),
        takiiroSphereUses: eng.takiiro.sphereTriggersUsed,
        takiiroSphereMaxUses: TAKIIRO_CONFIG.rSphereMaxTriggers,
        takiiroQActive: eng.takiiro.meteorQ !== null,
        takiiroQRemaining: eng.takiiro.meteorQ
          ? Number(Math.max(0, eng.takiiro.meteorQ.duration - eng.takiiro.meteorQ.timer).toFixed(1))
          : 0,
        takiiroQShield: eng.takiiro.meteorQ?.shieldActive ? Math.ceil(eng.playerShield) : 0,
      };
    },
    centone: () => ({
      centoneResonance:
        !!eng.player &&
        eng.targetableEnemies().some(
          (t) => eng.centone.isInResonance(eng.player.x, t.x) && Math.abs(t.y - eng.player.y) < 90
        ),
      centoneHarmonicStacks: eng.centone.harmonicStacks,
      centoneOverdriveRemaining: Number(eng.centone.overdriveTimer.toFixed(1)),
      centoneRCooldown: Number(eng.centone.rCooldown.toFixed(1)),
    }),
    boeshoko: () => ({
      boeshokoCharge: eng.player?.boeshokoCharge ?? 0,
    }),
    moutte: () => ({
      aiming: eng.moutte.aiming,
      aimRemaining: eng.moutte.aimRemaining,
      lockRemaining: eng.moutte.lockRemaining,
    }),
    futugo: () => ({ pill: eng.sonLam.hud('futugo') }),
    aodawa: () => ({ pill: eng.sonLam.hud('aodawa'), aodawaAimingQ: eng.isAodawaPlacing() }),
    achiko: () => ({ pill: eng.sonLam.hud('achiko'), achikoAimingQ: eng.player?.state === 'achikoAimQ' }),
    pilera: () => ({
      pileraPylonRemaining: eng.pilera.pylon.active ? Number(eng.pilera.pylon.timer.toFixed(1)) : 0,
      pileraObeliskRemaining: eng.pilera.obelisk.active ? Number(eng.pilera.obelisk.timer.toFixed(1)) : 0,
      supportHasteRemaining: Number(eng.teamSupportBuffs.hasteTimer.toFixed(1)),
    }),
    mscapetank: () => {
      const deployCheck = eng.mscapetank.canActivateTankQ();
      return {
        mscapetankTankRemaining: Number(eng.mscapetank.tankModeTimer.toFixed(1)),
        mscapetankTankMaxTimer: Number(eng.mscapetank.tankModeMaxTimer.toFixed(1)),
        mscapetankTankCooldown: Number(eng.mscapetank.tankCooldown.toFixed(1)),
        mscapetankTankArmorPct: Math.round(eng.mscapetank.getArmorRatio() * 100),
        mscapetankTankIntegrity: eng.mscapetank.getIntegrityState(),
        mscapetankOverloadTimer: Number(eng.mscapetank.overloadTimer.toFixed(1)),
        mscapetankCanDeployTank: deployCheck.ok,
        mscapetankWallRemaining: eng.mscapetank.wall.active ? Number(eng.mscapetank.wall.timer.toFixed(1)) : 0,
        mscapetankShieldCharges: eng.mscapetank.shieldChargeStacks,
        supportHasteRemaining: Number(eng.teamSupportBuffs.hasteTimer.toFixed(1)),
      };
    },
    lortencha: () => ({
      lortenchaLanternRemaining: eng.lortencha.field.active ? Number(eng.lortencha.field.timer.toFixed(1)) : 0,
      lortenchaMarkedCount: eng.lortencha.marks.size,
      supportHasteRemaining: Number(eng.teamSupportBuffs.hasteTimer.toFixed(1)),
    }),
    ruanguang: () => ({
      ruanguangSolarShield: Math.ceil(eng.playerShield),
      ruanguangFCooldown: Number((eng.player?.ruanguangFCooldown ?? 0).toFixed(1)),
      ruanguangFState: eng.player?.ruanguangFState ?? null,
      ruanguangComboStep: eng.player?.legendaryComboStep ?? 0,
    }),
    onukatome: () => ({
      eclipsePinnedCount: eng.enemies.filter((e) => e.state !== 'death' && (e.eclipsePinTimer ?? 0) > 0).length,
      onuAmmo: eng.player?.onuAmmo ?? 15,
      onuReloadTimer: Number((eng.player?.onuReloadTimer ?? 0).toFixed(1)),
    }),
    shurunji: () => ({
      shurunjiStealthTimer: Number(eng.shurunjiStealthTimer.toFixed(1)),
    }),
    mogolle: () => ({
      astralBlazeCount: eng.enemies.filter((e) => e.state !== 'death' && (e.astralBlazeTimer ?? 0) > 0).length,
    }),
  };
}

export function hudRt_emitHud(eng: StickmanGameEngine, force: boolean) : void {

  if (eng.secondary) return;
  if (!eng.player && !force) return;
  if (force) eng.hudMetaCache.markDirty();
  let boss: Fighter | null = null;
  let alive = 0;
  for (const e of eng.enemies) {
    if (e.state === 'death') continue;
    alive += 1;
    if (!boss && e.isBoss) boss = e;
  }
  if (!boss && eng.mode === 'elite_battle') {
    boss = eng.enemies.find((e) => e.state !== 'death' && e.isEliteCommander) ?? null;
  }
  const curCharDef = CHARACTER_DEFINITIONS[eng.characterId];
  const baseCdE =
    eng.characterId === 'takayo' && eng.takayo.isRobotActive()
      ? TAKAYO_ROBOT_E_CD
      : eng.characterId === 'mscapetank' && eng.mscapetank.isTankModeActive()
      ? 4.2
      : curCharDef.stats.baseCdE;
  const baseCdQ = curCharDef.stats.baseCdQ;

  const energyVal = Math.floor(eng.energy);
  const attackCdVal = Number(eng.attackCooldown.toFixed(2));
  const comboStepVal = eng.getComboStepNumber();
  const isAirborneVal = eng.player ? eng.isAirborne(eng.player) : false;
  const skillQCdVal = Number(eng.skillQCooldown.toFixed(1));
  const silencedByKohanoRemaining = Number(
    Math.max(
      eng.duelPartner?.kohano.lastSilencedTimer ?? 0,
      eng.pvpSync?.opponentMeta?.kohanoSilenceRemaining ?? 0
    ).toFixed(1)
  );

  const activeHeroHud = buildActiveHeroHud(
    {
      characterId: eng.characterId,
      accentHex: curCharDef.accentHex,
      comboStep: comboStepVal,
      isAirborne: isAirborneVal,
      attackCooldown: attackCdVal,
      ultReady: eng.characterId === 'kensei' || (energyVal >= eng.maxEnergy && skillQCdVal <= 0),
      legendaryEnergy: energyVal,
      legendaryCooldown: eng.player?.legendaryCooldown ?? 0,
      combatResolveTimer: eng.player?.combatResolveTimer ?? 0,
      combatResolveCooldown: eng.player?.combatResolveCooldown ?? 0,
      silencedByKohanoRemaining,
    },
    hudRt_buildLazyHeroHudReaders(eng)
  );
  const meta = eng.readMetaHudSlice();
  const skillLockState = eng.enemyTraits.getSkillLockHudState();
  const pillarCounts = eng.terrain.getIntactPillarCounts();

  eng.onHudUpdate({
    minimap: eng.buildMinimap(),
    phase: eng.phase,
    paused: eng.mode === 'pvp_local' ? eng.duelSession?.paused ?? false : eng.paused,
    mode: eng.mode,
    trainingDummyMode: eng.trainingDummyMode,
    trainingSandbox: eng.mode === 'training' && eng.trainingSandbox,
    trainingTelemetry:
      eng.mode === 'training' && eng.phase === 'playing'
        ? eng.trainingTelemetry.getSnapshot(eng.clock)
        : null,
    characterId: eng.characterId,
    souls: eng.souls,
    emeralds: eng.emeralds,
    circuitCores: eng.circuitCores,
    crimsonRubies: eng.crimsonRubies,
    circuitForges: eng.circuitForges,
    circuitLineTickets: eng.circuitLineTickets,
    mapPhysicsAlert:
      eng.phase === 'playing'
        ? (eng.arenaEnv?.isQuakeWarning()
            ? eng.arenaEnv.getActiveAlert()
            : eng.mapPhysics.getHudAlert() ?? eng.arenaEnv?.getActiveAlert() ?? null)
        : null,
    playerHp: Math.ceil(eng.player?.hp ?? eng.stats.maxHp),
    playerMaxHp: eng.player?.maxHp ?? eng.stats.maxHp,
    playerShield: Math.ceil(eng.playerShield + (eng.characterId === 'moutte' ? eng.moutte.shield : 0)),
    playerMaxShield: Math.ceil(eng.playerMaxShield + (eng.characterId === 'moutte' && eng.moutte.shieldTime ? eng.player.maxHp * MOUTTE.shieldRatio : 0)),
    playerArmor: eng.getEffectivePlayerArmor(),
    playerMagicArmor: eng.getEffectivePlayerMagicArmor(),
    activeLoadout: eng.pvpMatchPayload
      ? cloneLoadout(eng.pvpMatchPayload[eng.pvpMatchPayload.mySlot].loadout ?? EMPTY_LOADOUT)
      : eng.getHeroLoadout(eng.characterId),
    playerHeroLevel: eng.stats.heroLevel,
    metaRevision: meta.metaRevision,
    heroLoadouts: meta.heroLoadouts,
    circuitLibrary: meta.circuitLibrary,
    heroCircuits: meta.heroCircuits,
    heroLevels: meta.heroLevels,
    heroCopies: meta.heroCopies,
    heroShards: meta.heroShards,
    heroGachaPity: meta.heroGachaPity,
    emeraldGachaPity: meta.emeraldGachaPity,
    inventory: meta.inventory,
    gachaPity: meta.gachaPity,
    shopRotation: meta.shopRotation,
    opponentGear: eng.opponentGear,
    playerPosMeters: Math.round(((eng.player?.x ?? ARENA_CENTER_X) - eng.arena.arenaLeft) / PIXELS_PER_METER),
    energy: energyVal,
    maxEnergy: eng.maxEnergy,
    attackCooldown: attackCdVal,
    attackMaxCooldown: Number(eng.attackMaxCooldown.toFixed(2)),
    comboStep: comboStepVal,
    isAirborne: isAirborneVal,
    skillECooldown: Number(eng.skillECooldown.toFixed(1)),
    skillEMaxCooldown: Number((baseCdE * eng.stats.cooldownMult).toFixed(1)),
    skillQCooldown: skillQCdVal,
    skillQMaxCooldown: Number((baseCdQ * eng.stats.cooldownMult).toFixed(1)),
    dodgeCooldown: Number(eng.dodgeCooldown.toFixed(1)),
    dodgeMaxCooldown: Number((eng.baseDodgeCooldown * eng.stats.cooldownMult).toFixed(1)),
    deflectCooldown: Number(eng.combatFeel.deflectCooldown.toFixed(2)),
    deflectActive: eng.combatFeel.isDeflectActive(),
    counterCritTimer: Number(eng.combatFeel.counterCritTimer.toFixed(1)),
    statusPills: [...activeHeroHud.statusPills, ...eng.environmentStatusPills()],
    skillHint: activeHeroHud.skillHint,
    duelOpponentId: eng.mode === 'pvp_local' ? eng.pvpSync.opponentHeroId : eng.duelOpponentId,
    duelPlayerRounds: eng.mode === 'pvp_local' ? eng.pvpSync.getMyRounds() : eng.duelAi.playerRounds,
    duelAiRounds: eng.mode === 'pvp_local' ? eng.pvpSync.getOpponentRounds() : eng.duelAi.aiRounds,
    duelRoundNumber: eng.mode === 'pvp_local' ? eng.pvpSync.roundNumber : eng.duelAi.roundNumber,
    duelRoundBanner:
      eng.mode === 'pvp_local'
        ? eng.pvpSync.roundBanner
        : eng.mode === 'duel'
        ? eng.duelAi.roundBanner
        : null,
    duelOpponentName:
      (eng.mode === 'duel' || eng.mode === 'pvp_local') && eng.enemies[0] ? eng.enemies[0].name : null,
    duelOpponentHp:
      (eng.mode === 'duel' || eng.mode === 'pvp_local') && eng.enemies[0] ? Math.ceil(eng.enemies[0].hp) : 0,
    duelOpponentMaxHp:
      (eng.mode === 'duel' || eng.mode === 'pvp_local') && eng.enemies[0] ? eng.enemies[0].maxHp : 0,
    duelOpponentEnergy:
      eng.mode === 'pvp_local'
        ? Math.round(eng.pvpSync.opponentEnergy)
        : eng.mode === 'duel'
        ? Math.round(eng.duelAi.energy)
        : 0,
    duelOpponentStatus:
      eng.mode === 'pvp_local'
        ? eng.pvpSync.opponentStatusTag
        : eng.mode === 'duel'
        ? eng.duelAi.statusLabel
        : null,
    duelWinner:
      eng.mode === 'pvp_local'
        ? eng.pvpSync.matchWinnerSlot
          ? eng.pvpSync.matchWinnerSlot === eng.pvpSync.mySlot
            ? 'player'
            : 'ai'
          : null
        : eng.mode === 'duel'
        ? eng.duelAi.matchWinner
        : null,
    pvpLocalRoomId: eng.mode === 'pvp_local' && eng.pvpSync.active ? eng.pvpSync.roomId : null,
    pvpLocalSlot: eng.mode === 'pvp_local' && eng.pvpSync.active ? eng.pvpSync.mySlot : null,
    pvpLocalPlayerName: eng.mode === 'pvp_local' && eng.pvpSync.active ? eng.pvpSync.myName : null,
    pvpLocalOpponentName: eng.mode === 'pvp_local' && eng.pvpSync.active ? eng.pvpSync.opponentName : null,
    pvpLocalBestOf: eng.pvpSync.bestOf,
    pvpLocalMatchReward: eng.pvpMatchReward,
    pvpLocalCountdown:
      eng.mode === 'pvp_local' && eng.pvpSync.roundCountdownTimer > 0
        ? Math.ceil(eng.pvpSync.roundCountdownTimer)
        : 0,
    pvpLocalPingMs: eng.pvpPingMs,
    pvpLocalDisconnected: eng.mode === 'pvp_local' && eng.pvpSync.disconnected,
    pvpLocalOpponentShield: eng.mode === 'pvp_local' ? Math.round(eng.pvpSync.opponentShield) : 0,
    pvpLocalTeamMode: eng.mode === 'pvp_local' ? eng.pvpSync.teamMode : '1v1',
    pvpLocalPartnerHeroId: eng.mode === 'pvp_local' ? eng.pvpSync.myPartnerHeroId : null,
    pvpLocalOpponentPartnerHeroId: eng.mode === 'pvp_local' ? eng.pvpSync.opponentPartnerHeroId : null,
    liveAlly:
      eng.liveAlly && eng.phase === 'playing'
        ? {
            active: true,
            heroId: eng.liveAlly.heroId,
            name: CHARACTER_DEFINITIONS[eng.liveAlly.heroId]?.name ?? eng.liveAlly.heroId,
            role: CHARACTER_DEFINITIONS[eng.liveAlly.heroId]?.role ?? 'fighter',
            hp: Math.ceil(eng.liveAlly.fighter.hp),
            maxHp: eng.liveAlly.fighter.maxHp,
            shield: Math.ceil(eng.liveAlly.shield),
            energy: Math.floor(eng.liveAlly.energy),
            maxEnergy: 100,
            alive: eng.liveAlly.alive && eng.liveAlly.fighter.hp > 0,
            stance: eng.liveAlly.stance,
            statusLabel: tx(eng.liveAlly.statusLabel),
            tankModeActive: eng.liveAlly.heroId === 'mscapetank' && eng.liveAlly.tankModeTimer > 0,
          }
        : null,
    coop: eng.coopCombat?.buildHudSnapshot(eng.coopAlly?.hp ?? 0, eng.coopAlly?.maxHp ?? 1) ?? null,
    combo: eng.combo,
    comboTimer: eng.comboTimer,
    maxCombo: eng.maxCombo,
    wave: eng.wave,
    defeated: eng.defeated,
    enemiesAlive: alive,
    bossName: boss ? tx(boss.name) : null,
    bossHp: boss ? Math.ceil(boss.hp) : 0,
    bossMaxHp: boss ? boss.maxHp : 0,
    bossPhase2: Boolean(boss && boss.hp / boss.maxHp <= 0.5),
    bossIsElite: Boolean(boss && !boss.isBoss && boss.isEliteCommander),
    bossCallout: eng.activeBossCallout
      ? {
          id: eng.activeBossCallout.id,
          speakerName: tx(eng.activeBossCallout.speakerName),
          textKey: eng.activeBossCallout.textKey,
          accentHex: eng.activeBossCallout.accentHex,
        }
      : null,
    bossGuardRatio: boss ? Math.max(0, Math.min(1, boss.guardHp / Math.max(1, boss.maxGuardHp))) : 0,
    bossStaggered: Boolean(boss && boss.staggerTimer > 0),
    arenaTheme: eng.arenaTheme,
    activeRelics: [...eng.activeRelics],
    pendingRelicChoices: eng.pendingRelicChoices,
    pendingMutationChoices: eng.pendingMutationChoices,
    bestWave: eng.bestWave,
    bestBossKills: eng.bestBossKills,
    bestExpeditionAct: eng.bestExpeditionAct,
    bestExpeditionStage: eng.bestExpeditionStage,
    highestStyleRank: eng.highestStyleRank,
    style: eng.styleFinisher.getHudSnapshot(),
    finisherReady: Boolean(eng.styleFinisher.readyTarget),
    finisherTargetName: eng.styleFinisher.readyTarget ? tx(eng.styleFinisher.readyTarget.name) : null,
    finisherActive: eng.styleFinisher.finisher.active,
    activeModifier: eng.activeModifier,
    activeModifierLabel: eng.activeModifier ? tx(ARENA_MODIFIERS[eng.activeModifier].name) : null,
    activeModifierDesc: eng.activeModifier ? tx(ARENA_MODIFIERS[eng.activeModifier].shortDesc) : null,
    terrainPillarsIntact: pillarCounts.intact,
    terrainPillarsTotal: pillarCounts.total,
    terrainSeed: eng.campaignJourney.active ? eng.campaignJourney.seed : eng.terrain.currentSeed,
    voidLives: eng.voidLives,
    voidMaxLives: eng.voidMaxLives,
    expedition: eng.expedition.getHudSnapshot(),
    campaignMapId: eng.campaignMapId,
    campaignStage: eng.campaignStage,
    campaignProgress: meta.campaignProgress,
    campaignVictory: eng.campaignVictory,
    expansionVictory: eng.expansionVictory,
    eliteVictory: eng.eliteVictory,
    activeEliteContract: eng.activeEliteContract ? { ...eng.activeEliteContract } : null,
    campaignJourney: eng.campaignJourney.getHud(),
    party: partyHud(eng),
    partyReserve: eng.party?.preset ?? null,
    partyPresets: eng.party?.presets ?? [],
    activePartyPresetIndex: eng.party?.activePresetIndex ?? 0,
    activeExpansionStage: eng.activeExpansionMap
      ? { mapId: eng.activeExpansionMap.id, stage: eng.activeExpansionStage } : null,
    specializationMaterialsUnlocked: isSpecializationMaterialUnlocked(eng.campaignProgress),
    runMaterialDrop: { ...eng.runMaterialDrop },
    expansionProgress: meta.expansionProgress,
    selectedDifficultyMode: eng.expansionProgress.selectedDifficultyMode,
    activeMapDebuffs: buildActiveMapDebuffHudItems(
      eng.activeExpansionMap,
      eng.phase === 'lobby' ? eng.expansionProgress.selectedDifficultyMode :
        eng.activeExpansionMap ? eng.activeExpansionMode : eng.runDifficulty,
      eng.lastToxicCloudPlayerFlag,
      eng.mode
    ).map((d) => ({ ...d, labelVi: tx(d.labelVi), valueText: tx(d.valueText) })),
    hazardAlert: eng.lastHazardAlert.label
      ? { ...eng.lastHazardAlert, label: tx(eng.lastHazardAlert.label) }
      : eng.lastHazardAlert,
    skillLockActive: skillLockState.active,
    skillLockLabel: skillLockState.label ? tx(skillLockState.label) : skillLockState.label,
    skillLockRemaining: skillLockState.remainingSec,
    lockedSkills: skillLockState.lockedSkills,
    bestiaryProgress: meta.bestiaryProgress,
    language: eng.language,
    storyProgress: meta.storyProgress,
    eliteProgress: meta.eliteProgress,
    celestialGate: eng.celestialGate,
    recentCelestialStoneDrop: eng.recentCelestialStoneDrop,
    rescueProgress: eng.rescueProgress,
    activeRescueMission: eng.activeRescueRun
      ? {
          heroId: eng.activeRescueRun.heroId,
          targetHeroName: CHARACTER_DEFINITIONS[eng.activeRescueRun.heroId]?.name ?? eng.activeRescueRun.heroId,
          tier: eng.activeRescueRun.mission.tier,
          callToTeamSummaryVi: eng.activeRescueRun.mission.callToTeam.summaryVi,
          callToTeamSummaryEn: eng.activeRescueRun.mission.callToTeam.summaryEn,
          waveIndex: eng.activeRescueRun.waveIndex,
          totalWaves: eng.activeRescueRun.mission.enemyWaves.length + 1,
          elapsedSeconds: eng.activeRescueRun.elapsedSeconds,
          maxTimeSec: eng.activeRescueRun.mission.callToTeam.maxClearSeconds ?? 0,
          maxCombo: Math.max(eng.activeRescueRun.maxCombo, eng.maxCombo),
          minMaxCombo: eng.activeRescueRun.mission.callToTeam.minMaxCombo ?? 0,
          perfectCount: eng.activeRescueRun.perfectCount,
          minPerfectCount: eng.activeRescueRun.mission.callToTeam.minPerfectParryOrDodge ?? 0,
          bossBreakCount: eng.activeRescueRun.bossBreakCount,
          minBossBreaks: eng.activeRescueRun.mission.callToTeam.minBossBreaks ?? 0,
        }
      : null,
    rescueVictory: eng.rescueVictory,
    earnedCrossModeSeals: evaluateEarnedCrossModeSeals({
      expansionProgress: meta.expansionProgress,
      celestialGate: eng.celestialGate,
      bestExpeditionAct: eng.bestExpeditionAct,
      bestExpeditionStage: eng.bestExpeditionStage,
      bestWave: eng.bestWave,
      bestBossKills: eng.bestBossKills,
      highestStyleRank: eng.highestStyleRank,
      eliteProgress: meta.eliteProgress,
    }),
    matchSummary:
      eng.phase === 'gameover' || eng.campaignVictory || eng.expansionVictory || eng.eliteVictory || eng.rescueVictory
        ? eng.matchSummary.buildSnapshot(eng.getMatchSummaryLabels())
        : null,
    fps: eng.frameMonitor.stats.fps,
    frameStats: eng.frameMonitor.stats,
    showRig: eng.showRig,
    muted: sound.muted,
    bgmMuted: sound.bgmMuted,
    bgmLabel: sound.getCurrentBgmLabel(),
    bgmTrackCount: sound.getSceneTrackCount(
      eng.phase === 'lobby'
        ? 'lobby'
        : boss !== null
        ? 'boss'
        : eng.mode === 'duel' || eng.mode === 'pvp_local'
        ? 'duel'
        : 'battle'
    ),
    lastEvent: eng.lastEvent,
  });
}
