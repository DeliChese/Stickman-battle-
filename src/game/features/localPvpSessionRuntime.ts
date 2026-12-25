import type { StickmanGameEngine } from '../engine';
import {
  PvpMatchStartPayload,
  PvpActionPacket,
  PvpVfxPacket,
  PVP_SLOT_COLORS,
  PVP_START_HALF_SPACING_PX,
  PvpHeroVisualMeta,
  PvpLiveFxItem,
} from './localPvpTypes';
import { computePvpMapSeed, getPvpFallbackClassicTheme } from './pvpMaps';
import { EXPANSION_MAP_BY_ID, isExpansionMapId } from '../../config/balanceRules';
import { sound } from '../audio';
import { LocalPvpDuel, type DuelSide } from './localPvpDuel';
import { localPvpClient } from './localPvpClient';
import { STEP_SECONDS } from './frameTiming';
import { CHARACTER_DEFINITIONS } from '../classes';
import { Text } from 'pixi.js';
import { DEFAULT_CLASSIC_WIDTH } from './arenaEnvironment';
import { computeRelicModifiers } from './relicsAndSave';
import { computeCursedBoonMods } from './expeditionMode';
import { computeHeroStatsWithLoadout } from './gearEngine';
import { buildPvpVisualMeta, collectPvpLiveFxSnapshot } from './pvpFxSnapshot';
import { buildHeroSkeletonOptions, buildHeroRenderOptions } from '../render/heroRenderOptions';
import { FighterRenderer } from '../fighterRenderer';
import { evaluateTargetPose, computeSkeleton } from '../rig';
import { isSonLam } from '../heroes/sonLamAttacks';
import { createTeamSupportBuffState } from '../heroes/supportTeamBus';

export function pvpSes_startLocalPvpMatch(
  eng: StickmanGameEngine,
  payload: PvpMatchStartPayload,
  createSecondary: () => StickmanGameEngine
): void {

  eng.releaseDuel();
  sound.stopAllSkillAudio(0.06);
  eng.prePvpSelection ??= { character: eng.characterId, arena: eng.arenaTheme };
  if (eng.pvpMatchPayload?.matchId !== payload.matchId) eng.pvpMatchReward = null;
  eng.pvpMatchPayload = payload;
  eng.mode = 'pvp_local';
  const mapSeed = computePvpMapSeed(payload.matchId, payload.arenaTheme);
  if (isExpansionMapId(payload.arenaTheme)) {
    eng.arenaTheme = getPvpFallbackClassicTheme(payload.arenaTheme);
    eng.arena.setTheme(eng.arenaTheme);
    eng.arena.setExpansionBackdrop(payload.arenaTheme, mapSeed);
  } else {
    eng.arenaTheme = payload.arenaTheme;
    eng.arena.setTheme(eng.arenaTheme);
  }
  const me = payload.mySlot === 'p1' ? payload.p1 : payload.p2;
  const opp = payload.mySlot === 'p1' ? payload.p2 : payload.p1;
  eng.characterId = me.heroId;
  eng.duelOpponentId = opp.heroId;
  eng.pvpSync.startMatch(payload);
  eng.camZoom = 1;
  eng.phase = 'playing';
  eng.paused = false;
  eng.pendingRelicChoices = null;
  eng.campaignVictory = null;
  eng.expansionVictory = null;
  pvpSes_startLocalPvpRound(eng, 1);
  if (!eng.secondary) {
    const peer = eng.otherSide = createSecondary();
    const host = payload.mySlot === 'p1';
    peer.startLocalPvpMatch({ ...payload, mySlot: host ? 'p2' : 'p1' });
    peer.attachFighterLayers();
    const anchor = host ? eng.chindMarks.container : eng.fighterLayer;
    if (anchor.parent === eng.world) {
      const index = eng.world.getChildIndex(anchor);
      eng.world.addChildAt(peer.world, host ? index + 1 : index);
    } else {
      eng.world.addChild(peer.world);
    }
    if (eng.app) {
      peer.sharedScreen = eng.app.screen;
      if (eng.screenFlash.parent === eng.app.stage) {
        const flashIndex = eng.app.stage.getChildIndex(eng.screenFlash);
        eng.app.stage.addChildAt(peer.screenFlash, host ? flashIndex + 1 : flashIndex);
      } else {
        eng.app.stage.addChild(peer.screenFlash);
      }
    }
    const first = host ? eng : peer;
    const second = host ? peer : eng;
    eng.duelPartner = peer;
    peer.duelPartner = eng;
    eng.duelSession = peer.duelSession = new LocalPvpDuel(payload.mySlot, payload.matchId,
      first.duelSide(), second.duelSide(), packet => localPvpClient.sendCombatPacket(packet),
      localPvpClient.getTransport() === 'webrtc' ? 2 : 0);
    eng.flushPendingPvpPackets(payload.matchId);
    if (eng.lobbyArt) eng.lobbyArt.visible = false;
    eng.arena.root.renderable = true;
    eng.wideMapCamera.dispose();
    eng.camX = eng.player.x;
    eng.camY = eng.arena.groundY - 125;
    eng.updateCamera(0);
    eng.arena.update(0, eng.camX, eng.clock, true, Infinity);
    eng.renderFighterFrame(eng.player);
    if (eng.otherSide?.player) eng.otherSide.renderFighterFrame(eng.otherSide.player);
    eng.renderScreenFlash(0);
    try { eng.app?.render(); } catch { /* ignore */ }
  }
  eng.syncBgmScene();
  eng.pushEvent('wave', `PVP LOCAL — ${me.name} VS ${opp.name}!`);
  eng.emitHud(true);
}

export function pvpSes_duelSide(eng: StickmanGameEngine) : DuelSide {

  return {
    sync: eng.pvpSync,
    fighter: () => eng.player,
    read: () => {
      const { x, y, vx, vy, facing, hp, maxHp, state, stateTime, stateDuration,
        stunTimer, invincibleTimer, slowTimer, dodgeDir, dodgeStyle, deathStyle,
        legendaryComboStep, ruanguangFCooldown, ruanguangFState, onuAmmo, onuReloadTimer } = eng.player;
      return { x, y, vx, vy, facing, hp, maxHp, state, stateTime, stateDuration,
        attackSlowTimer: eng.player.attackSlowTimer ?? 0,
        stunTimer, invincibleTimer, slowTimer, shield: eng.playerShield, energy: eng.energy,
        e: eng.skillECooldown, q: eng.skillQCooldown, dodge: eng.dodgeCooldown, attack: eng.attackCooldown,
        dodgeDir, dodgeStyle, deathStyle, denraiStealthed: eng.isPlayerStealthed(),
        legendaryComboStep, ruanguangFCooldown, ruanguangFState, onuAmmo, onuReloadTimer };
    },
    correct: ({ shield, energy, e, q, dodge, attack, ...body }) => {
      if (eng.player.state !== body.state) eng.player.currentAttack = null;
      Object.assign(eng.player, body);
      if (body.hp <= 0) eng.startLocalPvpKnockout(eng.player);
      eng.playerShield = shield;
      eng.energy = energy;
      eng.skillECooldown = e;
      eng.skillQCooldown = q;
      eng.dodgeCooldown = dodge;
      eng.attackCooldown = attack;
    },
    target: (actor, { shield, energy, e: _e, q: _q, dodge: _dodge, attack: _attack, ...body }) => {
      const target = eng.enemies[0];
      Object.assign(target, body, {
        scale: actor.scale, joints: actor.joints, takayoRemoteRobot: actor.takayoRemoteRobot,
        flashTimer: actor.flashTimer, burnTimer: actor.burnTimer,
        freezeTimer: actor.freezeTimer ?? 0,
        eclipsePinTimer: actor.eclipsePinTimer ?? 0,
        astralBlazeTimer: actor.astralBlazeTimer ?? 0,
        shurunjiStealthed: actor.stance === 'shurunji' ? Boolean(body.denraiStealthed) : false,
        shockTimer: actor.shockTimer ?? 0, shockDps: actor.shockDps ?? 0,
        electrifiedTimer: actor.electrifiedTimer,
        poisonTimer: actor.poisonTimer, atkDebuffTimer: actor.atkDebuffTimer,
        physVulnTimer: actor.physVulnTimer, combatWeakenTimer: actor.combatWeakenTimer,
      });
      eng.pvpSync.opponentEnergy = energy;
      eng.pvpSync.opponentShield = shield;
    },
    timeStopActive: () => eng.characterId === 'chronos' && eng.chronos.isTimeStopped() &&
      eng.player.hp > 0 && !eng.pvpSync.isInputLocked(),
    setTimeFrozen: (frozen) => { eng.lanTimeFrozen = frozen; },
    input: c => eng.replayDuelControl(c),
    step: draw => {
      eng.oceanorCarry = undefined;
      eng.step(STEP_SECONDS, draw);
    },
    oceanorCarry: () => eng.oceanorCarry,
    receiveOceanorCarry: ({ x, y, caughtDuringDodge }) => {
      const p = eng.player;
      const caughtDodger = caughtDuringDodge === true && p.state === 'dodge';
      if (p.hp <= 0 || (p.invincibleTimer > 0 && !caughtDodger) ||
        eng.isFighterControlImmune(p) || eng.isPlayerTimeFrozen()) return;
      if (caughtDodger) p.invincibleTimer = 0;
      p.x = x;
      p.y = y;
      p.vx = p.vy = 0;
      p.currentAttack = null;
      p.state = 'impaled';
      p.stateTime = 0;
      p.impaleTimer = 0.25;
      eng.terrain.clearFighterStanding(String(p.id));
    },
    finish: () => {
      if (eng.pvpSync.matchWinnerSlot && eng.pvpSync.roundTransitionTimer <= 0) {
        eng.phase = 'gameover';
        eng.emitHud(true);
      }
    },
  };
}

export function pvpSes_stopLocalPvpMatch(eng: StickmanGameEngine) : void {

  eng.releaseDuel();
  eng.pvpPlayerMarker?.destroy();
  eng.pvpPlayerMarker = undefined;
  eng.vfx.mirrorEnabled = false;
  eng.pvpSync.stop();
  eng.pvpVfx.clear();
  eng.pvpBridge.clear();
  eng.pvpMatchPayload = null;
  eng.pvpMatchReward = null;
  eng.terrain.clear();
  eng.mapPhysics.clear();
  eng.arenaEnv?.clear();
  eng.hazardManager.dispose();
  eng.entryPortal?.clear();
  eng.squadAi?.clear();
  eng.arena.setBattleWidth?.(DEFAULT_CLASSIC_WIDTH);
  eng.arena.setFloorElevation?.(null, eng.arenaTheme, false);
  eng.arena.setFlatFloorVisible(true);
  eng.arena.setOverrideScene(null);
  eng.arena.root.renderable = true;
  eng.wideMapCamera.dispose();
  eng.screenFlash.clear();
  eng.screenFlashAlpha = 0;
  eng.ultimateDimAlpha = 0;
  eng.highNoonSunsetAlpha = 0;
  eng.duelPartner = undefined;
  if (eng.prePvpSelection) {
    eng.characterId = eng.prePvpSelection.character;
    eng.arenaTheme = eng.prePvpSelection.arena;
    eng.arena.setTheme(eng.arenaTheme);
    eng.prePvpSelection = null;
  }
  if (eng.mode === 'pvp_local') {
    eng.mode = 'survival';
  }
  eng.virtualMoveX = 0;
  eng.virtualMoveY = 0;
  eng.virtualAimActive = false;
  eng.virtualAimWorld = null;
}

export function pvpSes_bindLocalPvpSyncCallbacks(eng: StickmanGameEngine) : void {

  eng.pvpSync.bindCallbacks({
    sendPacket: (packet) => eng.duelSession?.route(eng.pvpSync.mySlot, packet),
    onRemoteAction: (action: PvpActionPacket) => {
      const rival = eng.enemies[0];
      if (!rival) return;
      rival.state = action.state;
      rival.stateTime = 0;
      rival.stateDuration = Math.max(0.12, action.duration);
      rival.facing = action.facing;
      eng.lastRemotePvpState = action.state;
      eng.lastRemotePvpStateTime = 0;
      eng.spawnRemotePvpStateVfx(rival);
      if (eng.player) {
        const prevMirror = eng.vfx.mirrorEnabled;
        eng.vfx.mirrorEnabled = false;
        try {
          eng.pvpBridge.handleRemoteAction(
            action,
            rival,
            eng.player,
            eng.arena.groundY,
            eng.arena.arenaLeft,
            eng.arena.arenaRight,
            eng.clock,
            eng.getPvpBridgeVfxCallbacks(rival)
          );
        } finally {
          eng.vfx.mirrorEnabled = prevMirror;
        }
      }
    },
    onIncomingHit: (hit) => eng.handleIncomingPvpHit(hit),
    onRemoteVfx: (vfx: PvpVfxPacket) => {
      const rival = eng.enemies[0];
      const pal = rival?.palette ?? CHARACTER_DEFINITIONS[eng.duelOpponentId].palette;
      const prevMirror = eng.vfx.mirrorEnabled;
      eng.vfx.mirrorEnabled = false;
      try {
        if (vfx.kind === 'slash') {
          eng.vfx.spawnSlash(
            vfx.x,
            vfx.y,
            vfx.dir ?? 1,
            vfx.radius ?? 86,
            vfx.startAngle ?? -1.5,
            vfx.endAngle ?? 1.2,
            pal,
            vfx.style ?? 'arc',
            vfx.vfxScale ?? 1
          );
        } else if (vfx.kind === 'explosion') {
          eng.vfx.spawnGroundExplosion(
            vfx.x,
            vfx.y,
            vfx.dir ?? 1,
            pal,
            Boolean(vfx.heavy),
            vfx.vfxScale ?? 1
          );
        } else if (vfx.kind === 'dodge') {
          eng.vfx.spawnDodgeArc(vfx.x, vfx.y, vfx.dir ?? 1, {
            outer: pal.slashOuter,
            mid: pal.outline,
            core: pal.slashCore,
          });
        } else if (vfx.kind === 'aura') {
          eng.vfx.spawnAuraRing(vfx.x, vfx.y, vfx.color, vfx.radius ?? 76);
        } else if (vfx.kind === 'beam' && vfx.x2 !== undefined && vfx.y2 !== undefined) {
          eng.vfx.spawnBlinkBeam(vfx.x, vfx.y, vfx.x2, vfx.y2, vfx.color, vfx.coreColor ?? 0xffffff);
        } else if (vfx.kind === 'callout' && vfx.text) {
          eng.vfx.spawnFloatingText(vfx.x, vfx.y, vfx.text, vfx.color, 18);
        }
      } finally {
        eng.vfx.mirrorEnabled = prevMirror;
      }
    },
    onRemoteEvade: (x, y, perfect) => {
      eng.vfx.spawnAuraRing(x, y - 46, 0x38bdf8, perfect ? 112 : 68);
      eng.vfx.spawnFloatingText(x, y - 110, perfect ? 'PERFECT DODGE!' : 'EVADE!', 0x7dd3fc, 19);
      sound.playDash(true);
    },
    onRemoteParry: (x, y, counterDmg) => {
      eng.vfx.spawnAuraRing(x, y - 46, 0xfef08a, 125);
      eng.vfx.spawnFloatingText(x, y - 115, 'PARRY PHẢN ĐÒN!', 0xfef08a, 21);
      sound.playHit(true);
      if (counterDmg > 0 && eng.player && eng.player.hp > 0 && !eng.isDenraiStealthed(eng.player)) {
        const hpDmg = eng.absorbPlayerDamageWithShield(eng.mitigateRobotBonus(counterDmg, eng.player, true));
        eng.player.hp = Math.max(0, eng.player.hp - hpDmg);
        eng.player.flashTimer = 0.14;
        eng.spawnDamageNumber(eng.player.x, eng.player.y - 98, counterDmg, { kind: 'playerHit', heavy: true });
        if (eng.player.hp <= 0) {
          eng.startLocalPvpKnockout(eng.player);
          eng.pvpSync.notifyLocalPlayerKo();
        }
      }
    },
    onRemoteReflect: (dmg, x, y) => {
      if (dmg > 0 && eng.player && eng.player.hp > 0 && !eng.isTakayoRobot(eng.player) &&
        !eng.isDenraiStealthed(eng.player)) {
        const hpDmg = eng.absorbPlayerDamageWithShield(dmg);
        eng.player.hp = Math.max(1, eng.player.hp - hpDmg);
        eng.player.flashTimer = 0.1;
        eng.vfx.spawnFloatingText(x, y - 102, `PHẢN ${dmg}!`, 0x60a5fa, 17);
        eng.spawnDamageNumber(eng.player.x, eng.player.y - 96, dmg, { kind: 'playerHit', heavy: false });
      }
    },
    onRoundEndSynced: (_p1R, _p2R, _rn, banner, winnerSlot) => {
      sound.stopAllSkillAudio(0.1);
      eng.juraen.cancelELeapAim();
      eng.juraen.cancelQAim();
      eng.mujinkafu.drawingQ = false;
      eng.zhiming.drawingQ = false;
      eng.chindAimTimer = 0;
      if (eng.player.hp <= 0) eng.startLocalPvpKnockout(eng.player);
      eng.targetCamTilt = 0;
      eng.slowMoTimer = 0.45;
      eng.shakeIntensity = Math.max(eng.shakeIntensity, 20);
      sound.playUltimateBlast();
      eng.pushEvent('ko', banner);
      eng.grantLocalPvpWinReward(winnerSlot);
      eng.emitHud(true);
    },
    onNextRoundSynced: (nextRound) => {
      pvpSes_startLocalPvpRound(eng, nextRound);
    },
  });
}

export function pvpSes_startLocalPvpRound(eng: StickmanGameEngine, roundNumber: number) : void {

  const payload = eng.pvpMatchPayload;
  if (!payload) return;
  const isP1 = payload.mySlot === 'p1';
  eng.pvpPlayerMarker?.destroy();
  eng.pvpPlayerMarker = new Text({ text: isP1 ? 'P1' : 'P2', style: {
    fontFamily: 'sans-serif', fontSize: 25, fontWeight: 'bold',
    fill: PVP_SLOT_COLORS[payload.mySlot], stroke: { color: 0x080914, width: 5, join: 'round' },
  } });
  eng.pvpPlayerMarker.anchor.set(0.5, 1);
  eng.world.addChild(eng.pvpPlayerMarker);
  const me = isP1 ? payload.p1 : payload.p2;
  const opp = isP1 ? payload.p2 : payload.p1;
  const char = CHARACTER_DEFINITIONS[me.heroId];
  const oppDef = CHARACTER_DEFINITIONS[opp.heroId];

  const pvpMapId = payload.arenaTheme;
  const mapSeed = computePvpMapSeed(payload.matchId, pvpMapId);
  eng.terrain.clear();
  eng.mapPhysics.clear();
  eng.arenaEnv?.clear();
  eng.hazardManager.dispose();
  eng.entryPortal?.clear();
  eng.squadAi?.clear();

  // Copy exact Campaign map geography (width, floor elevation, platforms, hazards, physics) — zero monsters!
  eng.configureBattleArenaGeometry(pvpMapId, true);
  const arenaCenterX = (eng.arena.arenaLeft + eng.arena.arenaRight) * 0.5;
  if (isExpansionMapId(pvpMapId)) {
    eng.syncArenaFloorAndVoidState(true);
    const expCfg = EXPANSION_MAP_BY_ID[pvpMapId];
    if (expCfg) eng.hazardManager.setup(expCfg, eng.arena.groundY);
    eng.mapPhysics.setup(pvpMapId, eng.arena.groundY, eng.arena.arenaLeft, eng.arena.arenaRight, arenaCenterX);
  } else {
    eng.terrain.setupForTheme(pvpMapId, null, true, arenaCenterX, mapSeed);
    eng.syncArenaFloorAndVoidState(true);
    eng.mapPhysics.setup(pvpMapId, eng.arena.groundY, eng.arena.arenaLeft, eng.arena.arenaRight, arenaCenterX);
  }
  eng.activeModifier = null;
  eng.vfx.clear();
  eng.clock = 0;
  eng.nextId = 1;
  eng.screenFlash.clear();
  eng.screenFlashAlpha = eng.ultimateDimAlpha = eng.shakeIntensity = 0;
  eng.cinematicMotion.reset();
  eng.styleFinisher.reset('D');
  eng.duelAim = undefined;
  eng.keys.clear();
  eng.leftMouseDown = false;
  eng.virtualMoveX = eng.virtualMoveY = 0;
  eng.virtualAimActive = false;
  eng.virtualAimWorld = null;
  eng.hasMousePos = false;
  eng.clearFighters();
  eng.clearProjectiles();
  eng.hazards.clear();
  eng.duelAi.clearAll();
  eng.pvpVfx.clear();
  eng.pvpBridge.clear();
  eng.juraen.reset();
  eng.kazetsu.reset();
  eng.gnyx.reset();
  eng.mujinkafu.reset();
  eng.takayo.reset();
  eng.oceanor.reset();
  eng.huyiyang.reset();
  eng.kensei.reset();
  eng.moutte.reset();
  eng.sonLam.reset();
  eng.setAodawaTerrain([], true);
  eng.sonLamGraphics.clear();
  eng.nagozae.reset();
  eng.tfuneon.reset();
  eng.veldris.reset();
  eng.veldrisAimHoldTimer = 0;
  eng.kohano.reset();
  eng.kohanoBleedTargets.clear();
  eng.enader.reset();
  eng.takiiro.reset();
  eng.centone.reset();
  eng.pilera.reset();
  eng.mscapetank.reset();
  eng.lortencha.reset();
  eng.teamSupportBuffs = createTeamSupportBuffState();
  eng.liveAlly = null;
  eng.opponentLiveAlly = null;
  if (eng.player) eng.player.boeshokoCharge = 0;
  eng.clearPvpDecoys();
  eng.arena.setOverrideScene(null);
  eng.chindMarks.reset();

  eng.hitstopTimer = 0;
  eng.combatFeel.reset();
  eng.slowMoTimer = 0;
  eng.camTilt = 0;
  eng.targetCamTilt = 0;
  eng.world.rotation = 0;
  eng.targetZoom = 1;
  eng.chindAimTimer = 0;
  eng.chindGrabbedEnemy = null;
  eng.aetherStormTimer = 0;
  eng.aetherBeamTimer = 0;
  eng.alkoneBloodRageTimer = 0;
  eng.denraiStealthTimer = 0;
  eng.shurunjiStealthTimer = 0;
  eng.denraiAmmo = eng.denraiMaxAmmo;
  eng.denraiReloadTimer = 0;
  eng.energy = eng.characterId === 'chind' ? 80 : 50;
  eng.skillECooldown = 0;
  eng.skillQCooldown = 0;
  eng.dodgeCooldown = 0;
  eng.attackCooldown = 0;
  eng.combo = 0;
  eng.activeRelics = [];
  eng.relicMods = computeRelicModifiers([]);

  eng.cursedMods = computeCursedBoonMods([]);
  const myCircuitState = me.loadout?.circuitNodes?.length
    ? { unlockedNodes: me.loadout.circuitNodes, resetCount: 0 }
    : null;
  eng.stats = computeHeroStatsWithLoadout(me.heroId, me.loadout, me.loadout?.heroLevel, myCircuitState);
  const minSpawnX = eng.arena.arenaLeft + 260;
  const maxSpawnX = eng.arena.arenaRight - 260;
  const myStartX = Math.max(
    minSpawnX,
    Math.min(maxSpawnX, isP1 ? arenaCenterX - PVP_START_HALF_SPACING_PX : arenaCenterX + PVP_START_HALF_SPACING_PX)
  );
  const oppStartX = Math.max(
    minSpawnX,
    Math.min(maxSpawnX, isP1 ? arenaCenterX + PVP_START_HALF_SPACING_PX : arenaCenterX - PVP_START_HALF_SPACING_PX)
  );
  const myHp = eng.stats.maxHp;
  const oppCircuitState = opp.loadout?.circuitNodes?.length
    ? { unlockedNodes: opp.loadout.circuitNodes, resetCount: 0 }
    : null;
  const oppStats = computeHeroStatsWithLoadout(opp.heroId, opp.loadout, opp.loadout?.heroLevel, oppCircuitState);
  const oppHp = oppStats.maxHp;

  eng.chronos.reset(myStartX, eng.arena.groundY, myHp);
  eng.zhiming.reset(myStartX, eng.arena.groundY);
  eng.veldris.reset();
  eng.kohano.reset();
  eng.enader.reset();
  eng.takiiro.reset();
  eng.centone.reset();
  if (eng.player) eng.player.boeshokoCharge = 0;
  eng.clearPvpDecoys();
  eng.arena.setOverrideScene(null);

  eng.player = eng.createFighter({
    isPlayer: true,
    isBoss: false,
    isDummy: false,
    stance: eng.getCharacterStance(),
    hasDualKatanas: char.weaponStyle === 'dual_katana',
    hasSingleDagger: char.weaponStyle === 'throwing_daggers',
    hasLongsword: char.weaponStyle === 'longsword',
    hasRevolver: char.weaponStyle === 'revolver',
    hasMagicStaff: char.weaponStyle === 'magic_staff',
    name: me.name,
    x: myStartX,
    facing: isP1 ? 1 : -1,
    scale: 1.06,
    maxHp: myHp,
    armor: eng.stats.armor,
    magicArmor: eng.stats.magicArmor,
    maxGuardHp: 100,
    palette: char.palette,
    dodgeChance: 0,
    blockChance: 0,
  });
  eng.player.onuAmmo = 15;
  eng.player.onuReloadTimer = 0;
  eng.player.ruanguangFCooldown = 0;
  eng.player.ruanguangFState = null;
  eng.player.ruanguangFTimeout = false;
  eng.player.legendaryComboStep = 0;
  eng.refreshOpeningShield();

  const remoteOpp = eng.createFighter({
    isPlayer: false,
    isBoss: false,
    isDummy: false,
    archetype: 'duelist',
    stance: oppDef.id,
    hasDualKatanas: oppDef.weaponStyle === 'dual_katana',
    hasSingleDagger: oppDef.weaponStyle === 'throwing_daggers',
    hasLongsword: oppDef.weaponStyle === 'longsword',
    hasRevolver: oppDef.weaponStyle === 'revolver',
    hasMagicStaff: oppDef.weaponStyle === 'magic_staff',
    name: `${opp.name} (${oppDef.name})`,
    x: oppStartX,
    facing: isP1 ? -1 : 1,
    scale: 1.06,
    maxHp: oppHp,
    armor: oppStats.armor,
    magicArmor: oppStats.magicArmor,
    maxGuardHp: 110,
    palette: oppDef.palette,
    dodgeChance: 0,
    blockChance: 0,
  });
  // Snap fighters cleanly onto curved Campaign floor elevation or Map 5 floating Void rocks
  if (eng.terrain.isVoidFloatingMode()) {
    eng.snapFighterToVoidRockIfNeeded(eng.player);
    eng.snapFighterToVoidRockIfNeeded(remoteOpp);
  } else {
    eng.player.y = eng.aodawaFloorY(eng.player.x);
    remoteOpp.y = eng.aodawaFloorY(remoteOpp.x);
  }
  eng.chronos.reset(eng.player.x, eng.player.y, myHp);
  eng.zhiming.reset(eng.player.x, eng.player.y);
  eng.enemies = [remoteOpp];
  eng.opponentGear = {
    sourceKind: 'duel',
    name: `${opp.name} (${oppDef.name})`,
    subtitle: `HP ${oppHp} • ATK ${oppStats.effectiveAtk} • DEF ${oppStats.armor}/${oppStats.magicArmor} • CRIT ${Math.round(oppStats.critRate * 100)}%`,
    gearIds: opp.loadout
      ? [
          opp.loadout.slots.weapon,
          opp.loadout.slots.armor,
          opp.loadout.slots.mobility,
          opp.loadout.slots.core,
        ].filter((id): id is string => Boolean(id))
      : [],
    runeIds: opp.loadout
      ? [opp.loadout.runes.crimson, opp.loadout.runes.azure, opp.loadout.runes.amber].filter(
          (id): id is string => Boolean(id)
        )
      : [],
  };
  // Collision target only. The other player's actual rig lives on its own layer.
  remoteOpp.renderer.container.visible = false;
  eng.player.animClock = 0;
  eng.prevZhiMingDragonActive = false;
  eng.prevMujinkafuDrawingQ = false;

  const winsNeeded = eng.pvpSync.getWinsNeeded();
  const isFinal =
    eng.pvpSync.p1Rounds === winsNeeded - 1 &&
    eng.pvpSync.p2Rounds === winsNeeded - 1 &&
    winsNeeded > 1;
  eng.pvpSync.resetRound(
    roundNumber,
    isFinal ? `HIỆP QUYẾT ĐỊNH — ${me.name} VS ${opp.name}!` : `HIỆP ${roundNumber} — CHIẾN!`
  );
  eng.lastRemotePvpState = 'idle';
  eng.lastRemotePvpStateTime = 0;
  eng.vfx.mirrorEnabled = false;
  eng.camX = eng.player.x;
  eng.emitHud(true);
}

export function pvpSes_buildLocalPvpVisualMeta(eng: StickmanGameEngine) : PvpHeroVisualMeta {

  return buildPvpVisualMeta({
    characterId: eng.characterId,
    playerState: eng.player.state,
    playerTakayoRocketAngle: eng.player.takayoRocketAngle,
    playerBoeshokoCharge: eng.player.boeshokoCharge,
    chindAberration: eng.isChindAberration(),
    sakuraPetalCount: eng.sakuraPetals.length,
    alkoneBloodRageTimer: eng.alkoneBloodRageTimer,
    aetherStormTimer: eng.aetherStormTimer,
    denraiStealthTimer: eng.denraiStealthTimer,
    shurunjiStealthTimer: eng.shurunjiStealthTimer,
    ruanguangLeapF: eng.characterId === 'ruanguang' && eng.player?.ruanguangFState === 'leap',
    juraenForm: eng.juraen.form,
    juraenHasLance: eng.juraen.hasLance,
    tfuneonStance: eng.tfuneon.stance,
    tfuneonFortifying: eng.tfuneon.isFortifying(),
    kenseiParryActive: eng.kensei.isParryActive(),
    kenseiDomainActive: eng.kensei.isDomainActive(),
    chronosTimeStopped: eng.chronos.isTimeStopped(),
    takayoRobotActive: eng.takayo.isRobotActive(),
    zhimingDrunk: eng.zhiming.isDrunk(),
    enaderCityActive: eng.enader.cityActive,
    enaderSniperActive: eng.enader.sniperActive,
    enaderAimAngle: eng.enaderAimAngle,
    kohanoUltTimer: eng.kohano.ultTimer,
    kohanoLastSilencedTimer: eng.kohano.lastSilencedTimer,
    centoneOverdrive: eng.characterId === 'centone' && eng.centone.isOverdriveActive(),
    centoneAimAngle: eng.characterId === 'centone' ? eng.centone.aimAngle : 0,
    takiiroRBuffTimer: eng.takiiro.rBuffTimer,
    takiiroPulling: eng.takiiro.pullE !== null,
    takiiroMeteorActive: eng.takiiro.meteorQ !== null,
  });
}

export function pvpSes_syncPvpDecoys(eng: StickmanGameEngine, fx: PvpLiveFxItem[]) : void {

  const g = eng.pvpDecoyHpGfx;
  g.clear();
  const npcIds = new Set<number>();
  const enaderDef = CHARACTER_DEFINITIONS.enader;
  const enaderSkel = buildHeroSkeletonOptions('enader');

  for (const item of fx) {
    if (item.k === 'enaderNpc') {
      npcIds.add(item.id);
      let fr = eng.pvpEnaderNpcRenderers.get(item.id);
      if (!fr) {
        fr = new FighterRenderer();
        eng.pvpEnaderNpcRenderers.set(item.id, fr);
        eng.pvpDecoyLayer.addChild(fr.container);
      }
      const st = item.mv ? 'run' : 'idle';
      const stTime = (eng.clock + item.id * 0.19) % 0.72;
      const pose = evaluateTargetPose(st, stTime, 0.72, eng.clock + item.id * 0.13, 0, 'enader', false, false);
      const joints = computeSkeleton(item.x, item.y, item.f, pose, 1.0, enaderSkel);
      fr.container.alpha = 0.96;
      fr.render(joints, item.x, eng.arena.groundY, item.y, item.f, enaderDef.palette, 1.0, {
        ...buildHeroRenderOptions('enader', {
          state: st,
          clock: eng.clock + item.id * 0.13,
          facing: item.f,
          flashWhite: item.fl,
          energyAura: item.fl ? 0.5 : 0.08,
        }),
        enaderAimAngle: item.f === 1 ? 0 : Math.PI,
      });
      const ratio = Math.max(0, item.hp / Math.max(1, item.maxHp));
      g.roundRect(item.x - 24, item.y - 108, 48, 5, 2).fill({ color: 0x020617, alpha: 0.84 });
      g.roundRect(item.x - 23, item.y - 107, 46 * ratio, 3, 1.5).fill({
        color: ratio > 0.45 ? 0x22d3ee : 0xf43f5e,
        alpha: 0.96,
      });
    }
  }

  for (const [id, fr] of eng.pvpEnaderNpcRenderers.entries()) {
    if (!npcIds.has(id)) {
      eng.pvpDecoyLayer.removeChild(fr.container);
      fr.container.destroy({ children: true });
      eng.pvpEnaderNpcRenderers.delete(id);
    }
  }
}

export function pvpSes_collectLocalPvpLiveFx(eng: StickmanGameEngine) : { fx: PvpLiveFxItem[]; domainSlow: number; domainColor: number } {

  const p = eng.player;
  if (!p) return { fx: [], domainSlow: 1, domainColor: 0xf97316 };
  const sonLamEffects =
    eng.characterId === 'moutte'
      ? eng.moutte.visuals(eng.moutteCenter(p))
      : isSonLam(eng.characterId)
      ? [
          ...eng.sonLam.visuals(eng.characterId, eng.sonLamTargets()),
          ...(p.state === 'achikoAimQ' ? [eng.achikoAimEffect(p)] : []),
        ]
      : undefined;
  return collectPvpLiveFxSnapshot({
    characterId: eng.characterId,
    clock: eng.clock,
    player: p,
    sonLamEffects,
    flyingSwords: eng.flyingSwords,
    fireWaves: eng.fireWaves,
    thrownDaggers: eng.thrownDaggers,
    triangleDaggers: eng.triangleDaggers,
    bullets: eng.bullets,
    tossedCoins: eng.tossedCoins,
    chindFireChainTimer: eng.chindFireChainTimer,
    chindFireEndX: eng.chindFireEndX,
    chindFireEndY: eng.chindFireEndY,
    sakuraPetals: eng.sakuraPetals,
    magicPouches: eng.magicPouches,
    aetherBeamTimer: eng.aetherBeamTimer,
    aetherBeamAngle: eng.aetherBeamAngle,
    stormStrikes: eng.stormStrikes,
    kazetsuFx: eng.characterId === 'kazetsu' ? eng.kazetsu.getPvpFxState() : undefined,
    gnyxFx:
      eng.characterId === 'gnyx'
        ? {
            puppetRespawnTimer: eng.gnyx.puppetRespawnTimer,
            puppetX: eng.gnyx.puppetX,
            puppetY: eng.gnyx.puppetY,
            stageTimer: eng.gnyx.stageTimer,
          }
        : undefined,
    juraenFx: eng.characterId === 'juraen' ? eng.juraen.getPvpFxState() : undefined,
    mujinkafuFx:
      eng.characterId === 'mujinkafu'
        ? { drawingQ: eng.mujinkafu.drawingQ, afterimage: eng.mujinkafu.afterimage }
        : undefined,
    oceanorFx: eng.characterId === 'oceanor' ? eng.oceanor.getPvpFxState() : undefined,
    huyiyangFx: eng.characterId === 'huyiyang' ? eng.huyiyang.getPvpFxState() : undefined,
    kenseiFx:
      eng.characterId === 'kensei'
        ? { domainTimer: eng.kensei.domainTimer, waves: eng.kensei.getPvpWaves() }
        : undefined,
    chronosFx:
      eng.characterId === 'chronos'
        ? { timeStopped: eng.chronos.isTimeStopped(), bolts: eng.chronos.getPvpBolts() }
        : undefined,
    nagozaeFx:
      eng.characterId === 'nagozae'
        ? { clones: eng.nagozae.clones, ...eng.nagozae.getPvpFxState() }
        : undefined,
    zhimingFx:
      eng.characterId === 'zhiming'
        ? {
            littleDragonPts: eng.zhiming.getPvpLittleDragonPts(),
            drawingQ: eng.zhiming.drawingQ,
            breathTimer: eng.zhiming.breathTimer,
            breathAngle: eng.zhiming.getPvpBreathAngle(),
            breathEmpowered: eng.zhiming.breathEmpowered,
          }
        : undefined,
    tfuneonBullets: eng.characterId === 'tfuneon' ? eng.tfuneon.getPvpBullets() : undefined,
    kohanoFx:
      eng.characterId === 'kohano'
        ? {
            lastSilencedTimer: eng.kohano.lastSilencedTimer,
            silencedTargetPos: eng.kohano.silencedTargetPos,
            choke: eng.kohano.choke,
          }
        : undefined,
    enaderFx:
      eng.characterId === 'enader'
        ? {
            npcs: eng.enader.npcs,
            bullets: eng.enader.bullets,
            sniperActive: eng.enader.sniperActive,
            sniperLockedLine: eng.enader.sniperLockedLine,
            sniperTelegraphTimer: eng.enader.sniperTelegraphTimer,
            sniperAimTarget: eng.enader.sniperAimTarget,
            sniperTrails: eng.enader.sniperTrails,
          }
        : undefined,
    takiiroFx:
      eng.characterId === 'takiiro'
        ? {
            beams: eng.takiiro.beams,
            pullE: eng.takiiro.pullE,
            sphereSeq: eng.takiiro.sphereSeq,
            meteorQ: eng.takiiro.meteorQ,
          }
        : undefined,
  });
}
