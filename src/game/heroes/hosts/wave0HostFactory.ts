import type { StickmanGameEngine } from '../../engine';
import type { Fighter, SakuraPetal, TossedCoin } from '../../engineTypes';
import type { CoinZone, HudSnapshot, Vec2 } from '../../types';

import { sound } from '../../audio';
import { evaluateDenraiCoinZone } from '../../features/engineCombatMath';
import { segmentDistance, segmentHitsHead } from '../../features/hurtboxes';

import type { SonLamShotPath } from '../sonLam';
import { DENRAI_Q, type DenraiCombatHost, activateDenraiBackstepFocusAction, denraiHighNoonPath, fireDenraiShotAction, spawnDenraiCoinAction, startDenraiHighNoonAction, startDenraiReloadAction, updateDenraiBullets, updateDenraiTossedCoins } from '../denrai';
import { type RoninCombatHost, fireRoninAimedSwordsAction, spawnRoninFireWavesAction, summonRoninTenSwordsAction, updateRoninFireWaves, updateRoninFlyingSwords } from '../ronin';
import { type AlkoneCombatHost, spawnAlkoneThrownDaggerAction, tryAlkoneBlinkToDaggerAction, updateAlkoneThrownDaggers, updateAlkoneTriangleDaggers } from '../alkone';
import { type ChindCombatHost, computeChindRadarAngle, countNearbySakuraPetalsFromList, findSafeSakuraPetalFromList, fireChindSpearEAction, performChindPetalBlinkSlashAction, performChindPetalBlinkToPetalAction, toggleChindPetalRecallAction, triggerChindSakuraShatterAction, tryChindGrabThrowAction, updateChindSakuraPetals } from '../chind';
import { type AetherCombatHost, spawnAetherMagicPouchAction, updateAetherMagicPouches, updateAetherStormStrikes } from '../aether';

export function w0_buildRoninHost(eng: StickmanGameEngine) : RoninCombatHost {

  return w0_createRoninHost(eng);
}

export function w0_createRoninHost(engine: StickmanGameEngine) : RoninCombatHost {

  return {
    player: engine.player,
    enemies: engine.enemies,
    flyingSwords: engine.flyingSwords,
    fireWaves: engine.fireWaves,
    arenaLeft: engine.arena.arenaLeft,
    arenaRight: engine.arena.arenaRight,
    groundY: engine.arena.groundY,
    phase: engine.phase,
    hasMousePos: engine.hasMousePos,
    damageMult: engine.stats.damageMult,
    effectiveDamageMult: engine.getEffectiveDamageMult(),
    vfxScale: engine.stats.vfxScale,
    get roninQSwordsFired() { return engine.roninQSwordsFired; },
    set roninQSwordsFired(v) { engine.roninQSwordsFired = v; },
    get roninAimingQTimer() { return engine.roninAimingQTimer; },
    set roninAimingQTimer(v) { engine.roninAimingQTimer = v; },
    get roninQAimTarget() { return engine.roninQAimTarget; },
    set roninQAimTarget(v) { engine.roninQAimTarget = v; },
    get roninQPostFireTimer() { return engine.roninQPostFireTimer; },
    set roninQPostFireTimer(v) { engine.roninQPostFireTimer = v; },
    get roninDmgResistTimer() { return engine.roninDmgResistTimer; },
    set roninDmgResistTimer(v) { engine.roninDmgResistTimer = v; },
    get roninSpeedBoostTimer() { return engine.roninSpeedBoostTimer; },
    set roninSpeedBoostTimer(v) { engine.roninSpeedBoostTimer = v; },
    get shakeIntensity() { return engine.shakeIntensity; },
    set shakeIntensity(v) { engine.shakeIntensity = v; },
    get screenFlashColor() { return engine.screenFlashColor; },
    set screenFlashColor(v) { engine.screenFlashColor = v; },
    get screenFlashAlpha() { return engine.screenFlashAlpha; },
    set screenFlashAlpha(v) { engine.screenFlashAlpha = v; },
    get targetZoom() { return engine.targetZoom; },
    set targetZoom(v) { engine.targetZoom = v; },
    getMouseWorldPos: () => engine.getMouseWorldPos(),
    targetableEnemies: () => engine.targetableEnemies(),
    fighterHead: (f) => engine.fighterHead(f),
    isFighterControlImmune: (f) => engine.isFighterControlImmune(f),
    isEnemyHardControlImmune: (f) => engine.isEnemyHardControlImmune(f),
    applyDirectDamage: (a, t, d, h, s) => engine.applyDirectDamage(a, t, d, h, s),
    healFighter: (f, amt) => engine.healFighter(f, amt),
    playSlash: (lvl) => sound.playSlash(lvl),
    playSkillE: () => sound.playSkillE(),
    playUltimateBlast: () => sound.playUltimateBlast(),
    spawnAuraRing: (x, y, c, r) => engine.vfx.spawnAuraRing(x, y, c, r),
    spawnImpact: (x, y, fac, pal, h, sc) => engine.vfx.spawnImpact(x, y, fac, pal, h, sc),
    spawnAirPillar: (x, y, pal, sc, ult) => engine.vfx.spawnAirPillar(x, y, pal, sc, ult),
    spawnGroundExplosion: (x, y, fac, pal, h, sc) => engine.vfx.spawnGroundExplosion(x, y, fac, pal, h, sc),
    spawnFloatingText: (x, y, txt, c, sz) => engine.vfx.spawnFloatingText(x, y, txt, c, sz),
    pushEvent: (k, l) => engine.pushEvent(k as NonNullable<HudSnapshot['lastEvent']>['type'], l),
  };
}

export function w0_buildAlkoneHost(eng: StickmanGameEngine) : AlkoneCombatHost {

  return w0_createAlkoneHost(eng);
}

export function w0_createAlkoneHost(engine: StickmanGameEngine) : AlkoneCombatHost {

  return {
    characterId: engine.characterId,
    player: engine.player,
    thrownDaggers: engine.thrownDaggers,
    get triangleDaggers() { return engine.triangleDaggers; },
    set triangleDaggers(v) { engine.triangleDaggers = v; },
    arenaLeft: engine.arena.arenaLeft,
    arenaRight: engine.arena.arenaRight,
    groundY: engine.arena.groundY,
    cooldownMult: engine.stats.cooldownMult,
    effectiveCooldownMult: engine.getEffectiveCooldownMult(),
    effectiveDamageMult: engine.getEffectiveDamageMult(),
    vfxScale: engine.stats.vfxScale,
    get alkoneDaggersCollected() { return engine.alkoneDaggersCollected; },
    set alkoneDaggersCollected(v) { engine.alkoneDaggersCollected = v; },
    get alkonePrimedStabTimer() { return engine.alkonePrimedStabTimer; },
    set alkonePrimedStabTimer(v) { engine.alkonePrimedStabTimer = v; },
    get alkoneBasicStrikes() { return engine.alkoneBasicStrikes; },
    set alkoneBasicStrikes(v) { engine.alkoneBasicStrikes = v; },
    get alkoneOverheatPending() { return engine.alkoneOverheatPending; },
    set alkoneOverheatPending(v) { engine.alkoneOverheatPending = v; },
    get alkoneBloodEdgeTimer() { return engine.alkoneBloodEdgeTimer; },
    set alkoneBloodEdgeTimer(v) { engine.alkoneBloodEdgeTimer = v; },
    get alkoneBlinkCooldown() { return engine.alkoneBlinkCooldown; },
    set alkoneBlinkCooldown(v) { engine.alkoneBlinkCooldown = v; },
    get alkoneBloodRageTimer() { return engine.alkoneBloodRageTimer; },
    set alkoneBloodRageTimer(v) { engine.alkoneBloodRageTimer = v; },
    get alkoneRageStacks() { return engine.alkoneRageStacks; },
    set alkoneRageStacks(v) { engine.alkoneRageStacks = v; },
    get attackCooldown() { return engine.attackCooldown; },
    set attackCooldown(v) { engine.attackCooldown = v; },
    get skillECooldown() { return engine.skillECooldown; },
    set skillECooldown(v) { engine.skillECooldown = v; },
    get shakeIntensity() { return engine.shakeIntensity; },
    set shakeIntensity(v) { engine.shakeIntensity = v; },
    nextEntityId: () => engine.nextId++,
    targetableEnemies: () => engine.targetableEnemies(),
    findNearestEnemy: (x) => engine.findNearestEnemy(x),
    fighterHead: (f) => engine.fighterHead(f),
    isPlayerActionLocked: (f) => engine.isPlayerActionLocked(f),
    isEnemyHardControlImmune: (f) => engine.isEnemyHardControlImmune(f),
    stoneStopsBlink: (f, dx, dy, notify) => engine.stoneStopsBlink(f, dx, dy, notify),
    beginAttack: (f, spec) => engine.beginAttack(f, spec),
    applyDirectDamage: (a, t, d, h, s) => engine.applyDirectDamage(a, t, d, h, s),
    healFighter: (f, amt) => engine.healFighter(f, amt),
    playBlink: () => sound.playBlink(),
    playUltimateBlast: () => sound.playUltimateBlast(),
    spawnBlinkBeam: (x1, y1, x2, y2, o, c) => engine.vfx.spawnBlinkBeam(x1, y1, x2, y2, o, c),
    spawnAuraRing: (x, y, c, r) => engine.vfx.spawnAuraRing(x, y, c, r),
    spawnDust: (x, y, fac, cnt) => engine.vfx.spawnDust(x, y, fac, cnt),
    spawnAfterimage: (j, c, sc) => engine.vfx.spawnAfterimage(j, c, sc),
    spawnXSlash: (x, y, fac, r, pal, sc, ult) => engine.vfx.spawnXSlash(x, y, fac, r, pal, sc, ult),
    spawnFloatingText: (x, y, txt, c, sz) => engine.vfx.spawnFloatingText(x, y, txt, c, sz),
    pushEvent: (k, l) => engine.pushEvent(k as NonNullable<HudSnapshot['lastEvent']>['type'], l),
  };
}

export function w0_buildDenraiHost(eng: StickmanGameEngine) : DenraiCombatHost {

  return w0_createDenraiHost(eng);
}

export function w0_createDenraiHost(engine: StickmanGameEngine) : DenraiCombatHost {

  return {
    characterId: engine.characterId,
    mode: engine.mode,
    phase: engine.phase,
    player: engine.player,
    bullets: engine.bullets,
    get tossedCoins() { return engine.tossedCoins; },
    set tossedCoins(v) { engine.tossedCoins = v; },
    arenaLeft: engine.arena.arenaLeft,
    arenaRight: engine.arena.arenaRight,
    groundY: engine.arena.groundY,
    damageMult: engine.stats.damageMult,
    cooldownMult: engine.stats.cooldownMult,
    effectiveCooldownMult: engine.getEffectiveCooldownMult(),
    baseSkillQCooldown: engine.baseSkillQCooldown,
    denraiMaxAmmo: engine.denraiMaxAmmo,
    denraiAimAngle: engine.denraiAimAngle,
    get denraiAmmo() { return engine.denraiAmmo; },
    set denraiAmmo(v) { engine.denraiAmmo = v; },
    get denraiReloadTimer() { return engine.denraiReloadTimer; },
    set denraiReloadTimer(v) { engine.denraiReloadTimer = v; },
    get denraiFocusTimer() { return engine.denraiFocusTimer; },
    set denraiFocusTimer(v) { engine.denraiFocusTimer = v; },
    get denraiStealthTimer() { return engine.denraiStealthTimer; },
    set denraiStealthTimer(v) { engine.denraiStealthTimer = v; },
    get skillQCooldown() { return engine.skillQCooldown; },
    set skillQCooldown(v) { engine.skillQCooldown = v; },
    get shakeIntensity() { return engine.shakeIntensity; },
    set shakeIntensity(v) { engine.shakeIntensity = v; },
    nextEntityId: () => engine.nextId++,
    isDenraiStealthed: (f) => engine.isDenraiStealthed(f),
    isTakayoRobot: (f) => engine.isTakayoRobot(f),
    showFighterMovementVfx: (f) => engine.showFighterMovementVfx(f),
    clearDuelAiDenraiStealth: () => { engine.duelAi.denraiStealthTimer = 0; },
    getPointFacing: (f, pt) => engine.getPointFacing(f, pt) ?? null,
    getHighNoonPath: (f, aim, rh) => engine.getDenraiHighNoonPath(f, aim, rh),
    getCoinAngleInfo: (c) => engine.getCoinAngleInfo(c),
    findNearestEnemy: (x) => engine.findNearestEnemy(x),
    targetableEnemies: () => engine.targetableEnemies(),
    fighterHead: (f) => engine.fighterHead(f),
    beginAttack: (f, spec, fac) => engine.beginAttack(f, spec, fac),
    applyDirectDamage: (a, t, d, h, s) => engine.applyDirectDamage(a, t, d, h, s),
    applyHit: (a, t, spec, blk) => engine.applyHit(a, t, spec, blk),
    resolveIncomingHit: (a, t, spec) => engine.resolveIncomingHit(a, t, spec),
    trackPvpShot: (t, hp, shot) => engine.trackPvpShot(t, hp, shot),
    playGunshot: (h) => sound.playGunshot(h),
    playCoinRicochet: () => sound.playCoinRicochet(),
    playBlock: () => sound.playBlock(),
    playHit: (h) => sound.playHit(h),
    playHighNoonBell: () => sound.playHighNoonBell(),
    spawnBlinkBeam: (x1, y1, x2, y2, o, c) => engine.vfx.spawnBlinkBeam(x1, y1, x2, y2, o, c),
    spawnAuraRing: (x, y, c, r) => engine.vfx.spawnAuraRing(x, y, c, r),
    spawnImpact: (x, y, fac, pal, h, sc) => engine.vfx.spawnImpact(x, y, fac, pal, h, sc),
    spawnBlockClash: (x, y, fac) => engine.vfx.spawnBlockClash(x, y, fac),
    spawnDust: (x, y, fac, cnt) => engine.vfx.spawnDust(x, y, fac, cnt),
    spawnFloatingText: (x, y, txt, c, sz) => engine.vfx.spawnFloatingText(x, y, txt, c, sz),
    pushEvent: (k, l) => engine.pushEvent(k as NonNullable<HudSnapshot['lastEvent']>['type'], l),
  };
}

export function w0_buildChindHost(eng: StickmanGameEngine) : ChindCombatHost {

  return w0_createChindHost(eng);
}

export function w0_createChindHost(engine: StickmanGameEngine) : ChindCombatHost {

  return {
    characterId: engine.characterId,
    phase: engine.phase,
    player: engine.player,
    enemies: engine.enemies,
    get sakuraPetals() { return engine.sakuraPetals; },
    set sakuraPetals(v) { engine.sakuraPetals = v; },
    arenaLeft: engine.arena.arenaLeft,
    arenaRight: engine.arena.arenaRight,
    groundY: engine.arena.groundY,
    clock: engine.clock,
    hasMousePos: engine.hasMousePos,
    effectiveDamageMult: engine.getEffectiveDamageMult(),
    effectiveDurationMult: engine.getEffectiveDurationMult(),
    effectiveCooldownMult: engine.getEffectiveCooldownMult(),
    vfxScale: engine.stats.vfxScale,
    get chindRadarPhase() { return engine.chindRadarPhase; },
    set chindRadarPhase(v) { engine.chindRadarPhase = v; },
    get chindAimTimer() { return engine.chindAimTimer; },
    set chindAimTimer(v) { engine.chindAimTimer = v; },
    get chindLockedAngle() { return engine.chindLockedAngle; },
    set chindLockedAngle(v) { engine.chindLockedAngle = v; },
    get chindFireEndX() { return engine.chindFireEndX; },
    set chindFireEndX(v) { engine.chindFireEndX = v; },
    get chindFireEndY() { return engine.chindFireEndY; },
    set chindFireEndY(v) { engine.chindFireEndY = v; },
    get chindFireChainTimer() { return engine.chindFireChainTimer; },
    set chindFireChainTimer(v) { engine.chindFireChainTimer = v; },
    get chindSubstituteTimer() { return engine.chindSubstituteTimer; },
    set chindSubstituteTimer(v) { engine.chindSubstituteTimer = v; },
    get chindPetalSlashPendingRetreat() { return engine.chindPetalSlashPendingRetreat; },
    set chindPetalSlashPendingRetreat(v) { engine.chindPetalSlashPendingRetreat = v; },
    get chindPetalSlashHitAny() { return engine.chindPetalSlashHitAny; },
    set chindPetalSlashHitAny(v) { engine.chindPetalSlashHitAny = v; },
    get chindPetalRecallActive() { return engine.chindPetalRecallActive; },
    set chindPetalRecallActive(v) { engine.chindPetalRecallActive = v; },
    get chindBlossomDash() { return engine.chindBlossomDash; },
    set chindBlossomDash(v) { engine.chindBlossomDash = v; },
    get chindGrabCooldown() { return engine.chindGrabCooldown; },
    set chindGrabCooldown(v) { engine.chindGrabCooldown = v; },
    get chindGrabbedEnemy() { return engine.chindGrabbedEnemy; },
    set chindGrabbedEnemy(v) { engine.chindGrabbedEnemy = v; },
    get dodgeCooldown() { return engine.dodgeCooldown; },
    set dodgeCooldown(v) { engine.dodgeCooldown = v; },
    get shakeIntensity() { return engine.shakeIntensity; },
    set shakeIntensity(v) { engine.shakeIntensity = v; },
    get screenFlashColor() { return engine.screenFlashColor; },
    set screenFlashColor(v) { engine.screenFlashColor = v; },
    get screenFlashAlpha() { return engine.screenFlashAlpha; },
    set screenFlashAlpha(v) { engine.screenFlashAlpha = v; },
    nextEntityId: () => engine.nextId++,
    getMoveInput: () => engine.getMoveInput(),
    getMouseWorldPos: () => engine.getMouseWorldPos(),
    targetableEnemies: () => engine.targetableEnemies(),
    findNearestEnemy: (x) => engine.findNearestEnemy(x),
    fighterHead: (f) => engine.fighterHead(f),
    isPlayerActionLocked: (f) => engine.isPlayerActionLocked(f),
    isFighterControlImmune: (f) => engine.isFighterControlImmune(f),
    isEnemyHardControlImmune: (f) => engine.isEnemyHardControlImmune(f),
    stoneStopsBlink: (f, dx, dy, notify) => engine.stoneStopsBlink(f, dx, dy, notify),
    recordPendingBlinkPath: (x1, y1, x2, y2) => engine.chindMarks.recordPendingBlinkPath(x1, y1, x2, y2),
    pathCrossesAnyEnemy: (x1, y1, x2, y2, enemies) =>
      engine.chindMarks.pathCrossesAnyEnemy(x1, y1, x2, y2, enemies),
    beginAttack: (f, spec, fac) => engine.beginAttack(f, spec, fac),
    applyDirectDamage: (a, t, d, h, s) => engine.applyDirectDamage(a, t, d, h, s),
    emitHud: (force) => engine.emitHud(force),
    playFireSpear: () => sound.playFireSpear(),
    playSakuraBurst: () => sound.playSakuraBurst(),
    playBlink: () => sound.playBlink(),
    playDash: (h) => sound.playDash(h),
    spawnBlinkBeam: (x1, y1, x2, y2, o, c) => engine.vfx.spawnBlinkBeam(x1, y1, x2, y2, o, c),
    spawnAuraRing: (x, y, c, r) => engine.vfx.spawnAuraRing(x, y, c, r),
    spawnGroundExplosion: (x, y, fac, pal, h, sc) => engine.vfx.spawnGroundExplosion(x, y, fac, pal, h, sc),
    spawnFloatingText: (x, y, txt, c, sz) => engine.vfx.spawnFloatingText(x, y, txt, c, sz),
    pushEvent: (k, l) => engine.pushEvent(k as NonNullable<HudSnapshot['lastEvent']>['type'], l),
  };
}

export function w0_buildAetherHost(eng: StickmanGameEngine) : AetherCombatHost {

  return w0_createAetherHost(eng);
}

export function w0_createAetherHost(engine: StickmanGameEngine) : AetherCombatHost {

  return {
    player: engine.player,
    magicPouches: engine.magicPouches,
    stormStrikes: engine.stormStrikes,
    groundY: engine.arena.groundY,
    effectiveDamageMult: engine.getEffectiveDamageMult(),
    vfxScale: engine.stats.vfxScale,
    get shakeIntensity() { return engine.shakeIntensity; },
    set shakeIntensity(v) { engine.shakeIntensity = v; },
    targetableEnemies: () => engine.targetableEnemies(),
    fighterHead: (f) => engine.fighterHead(f),
    applyMagicDamage: (a, t, raw, h, ks, pen, tag) =>
      engine.applyMagicDamage(a, t, raw, h, ks, pen, tag),
    playPouchThrow: () => sound.playPouchThrow(),
    playThunderStrike: () => sound.playThunderStrike(),
    spawnAuraRing: (x, y, c, r) => engine.vfx.spawnAuraRing(x, y, c, r),
    spawnImpact: (x, y, fac, pal, h, sc) => engine.vfx.spawnImpact(x, y, fac, pal, h, sc),
    spawnGroundExplosion: (x, y, fac, pal, h, sc) => engine.vfx.spawnGroundExplosion(x, y, fac, pal, h, sc),
  };
}

export function w0_fireRoninAimedSwords(eng: StickmanGameEngine, targetPt: Vec2) : void {

  fireRoninAimedSwordsAction(w0_buildRoninHost(eng), targetPt);
}

export function w0_summonRoninTenSwords(eng: StickmanGameEngine, f: Fighter) : void {

  summonRoninTenSwordsAction(w0_buildRoninHost(eng), f);
}

export function w0_updateFlyingSwords(eng: StickmanGameEngine, dt: number) : void {

  updateRoninFlyingSwords(w0_buildRoninHost(eng), dt);
}

export function w0_spawnAlkoneThrownDagger(eng: StickmanGameEngine, f: Fighter) : void {

  spawnAlkoneThrownDaggerAction(w0_buildAlkoneHost(eng), f);
}

export function w0_updateThrownDaggers(eng: StickmanGameEngine, dt: number) : void {

  updateAlkoneThrownDaggers(w0_buildAlkoneHost(eng), dt);
}

export function w0_updateTriangleDaggers(eng: StickmanGameEngine, dt: number) : void {

  updateAlkoneTriangleDaggers(w0_buildAlkoneHost(eng), dt);
}

export function w0_tryAlkoneBlinkToDagger(eng: StickmanGameEngine) : void {

  tryAlkoneBlinkToDaggerAction(w0_buildAlkoneHost(eng));
}

export function w0_startDenraiReload(eng: StickmanGameEngine) : void {

  startDenraiReloadAction(w0_buildDenraiHost(eng));
}

export function w0_getCoinAngleInfo(eng: StickmanGameEngine, c: TossedCoin) : {
    deg: number;
    zone: CoinZone;
    reflectDirX: number;
    reflectDirY: number;
  } {

  const p = eng.player;
  const nearest = eng.findNearestEnemy(c.x);
  return evaluateDenraiCoinZone({
    spinAngle: c.spinAngle,
    coinX: c.x,
    coinY: c.y,
    playerX: p.x,
    playerY: p.y,
    playerFacing: p.facing,
    nearestEnemyPos: nearest ? { x: nearest.x, y: nearest.y } : null,
  });
}

export function w0_fireDenraiShot(eng: StickmanGameEngine, f: Fighter, isAerial: boolean) : void {

  fireDenraiShotAction(w0_buildDenraiHost(eng), f, isAerial);
}

export function w0_updateBullets(eng: StickmanGameEngine, dt: number) : void {

  updateDenraiBullets(w0_buildDenraiHost(eng), dt);
}

export function w0_getDenraiHighNoonPath(eng: StickmanGameEngine, f: Fighter, aim: Vec2, rightHand: boolean) : SonLamShotPath {

  const hand = rightHand ? f.joints.handR : f.joints.handL;
  return denraiHighNoonPath({ x: hand.x + f.facing * 24, y: hand.y }, aim, f.facing);
}

export function w0_highNoonHits(eng: StickmanGameEngine, target: Fighter, { from, to }: SonLamShotPath) : boolean {

  const torso = { x: target.x, y: target.y - 48 * target.scale };
  return segmentDistance(torso, from, to) <= DENRAI_Q.bodyRadius * target.scale ||
    segmentHitsHead(eng.fighterHead(target), from, to, DENRAI_Q.headRadius);
}

export function w0_startDenraiHighNoon(eng: StickmanGameEngine, f: Fighter, point: Vec2) : void {

  startDenraiHighNoonAction(w0_buildDenraiHost(eng), f, point);
}

export function w0_spawnDenraiCoin(eng: StickmanGameEngine, f: Fighter) : void {

  spawnDenraiCoinAction(w0_buildDenraiHost(eng), f);
}

export function w0_updateTossedCoins(eng: StickmanGameEngine, dt: number) : void {

  updateDenraiTossedCoins(w0_buildDenraiHost(eng), dt);
}

export function w0_getChindRadarAngle(eng: StickmanGameEngine) : number {

  return computeChindRadarAngle(eng.chindRadarPhase);
}

export function w0_fireChindSpearE(eng: StickmanGameEngine) : void {

  fireChindSpearEAction(w0_buildChindHost(eng));
}

export function w0_tryChindSubstitute(eng: StickmanGameEngine) : boolean {

  if (eng.characterId !== 'chind' || eng.chindSubstituteTimer <= 0) return false;
  w0_triggerChindSakuraShatter(eng);
  return true;
}

export function w0_clearChindPetalsOnHit(eng: StickmanGameEngine) : void {

  if (eng.characterId !== 'chind' || eng.sakuraPetals.length === 0) return;
  eng.sakuraPetals = [];
  eng.chindPetalSlashPendingRetreat = false;
  eng.chindPetalSlashHitAny = false;
  eng.chindPetalRecallActive = false;
  eng.chindBlossomDash = null;
  const p = eng.player;
  eng.vfx.spawnAuraRing(p.x, p.y - 48, 0xf43f5e, 145);
  eng.pushEvent('chind', 'TRÚNG ĐÒN — MẤT HOA ANH ĐÀO');
}

export function w0_triggerChindSakuraShatter(eng: StickmanGameEngine) : void {

  triggerChindSakuraShatterAction(w0_buildChindHost(eng));
}

export function w0_findSafeSakuraPetal(eng: StickmanGameEngine) : SakuraPetal | null {

  if (eng.sakuraPetals.length === 0) return null;
  const living = eng.enemies.filter((e) => e.state !== 'death');
  const anchorEnemy = eng.findNearestEnemy(eng.player.x);
  return findSafeSakuraPetalFromList(
    eng.sakuraPetals,
    anchorEnemy ? anchorEnemy.x : eng.player.x,
    living,
    eng.arena.groundY
  );
}

export function w0_performChindPetalBlinkSlash(eng: StickmanGameEngine, clickWorld?: Vec2) : void {

  performChindPetalBlinkSlashAction(w0_buildChindHost(eng), clickWorld);
}

export function w0_performChindPetalBlinkToPetal(eng: StickmanGameEngine, clickWorld?: Vec2) : void {

  performChindPetalBlinkToPetalAction(w0_buildChindHost(eng), clickWorld);
}

export function w0_buildChinDMarksCtx(eng: StickmanGameEngine) {

  const p = eng.player;
  return {
    playerX: p.x,
    playerY: p.y,
    enemies: eng.targetableEnemies().map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      isBoss: e.isBoss,
      isDummy: e.isDummy,
      state: e.state,
      combatWeakenTimer: e.combatWeakenTimer,
    })),
    damageMult: eng.getEffectiveDamageMult(),
    vfxScale: eng.stats.vfxScale,
    clock: eng.clock,
    dealMarkDamage: (
      enemyId: number,
      rawDmg: number,
      kbX: number,
      kbY: number,
      stunSec: number,
      heavy: boolean,
      guardBreak: boolean,
      tag?: string
    ) => {
      eng.applyNewHeroDirectDamage(enemyId, rawDmg, kbX, kbY, stunSec, heavy, { isPhysical: true, guardBreak, tag });
    },
    applyCombatWeaken: (enemyId: number, durationSec: number, shockSec: number) => {
      const en = eng.enemies.find((e) => e.id === enemyId && e.state !== 'death');
      if (!en || eng.isTakayoRobot(en)) return;
      en.combatWeakenTimer = Math.max(en.combatWeakenTimer, durationSec);
      en.electrifiedTimer = Math.max(en.electrifiedTimer, shockSec);
      if (en.isBoss) en.slowTimer = Math.max(en.slowTimer, 2.2);
    },
    addShake: (a: number) => {
      eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
    },
    triggerScreenFlash: (color: number, alpha: number) => {
      eng.screenFlashColor = color;
      eng.screenFlashAlpha = Math.max(eng.screenFlashAlpha, alpha);
    },
    spawnAuraRing: (x: number, y: number, c: number, r: number) => eng.vfx.spawnAuraRing(x, y, c, r),
    spawnFloatingText: (x: number, y: number, t: string, c: number, s: number) => eng.vfx.spawnFloatingText(x, y, t, c, s),
    pushEvent: (label: string) => eng.pushEvent('chind', label),
    playSlash: (_heavy: boolean) => sound.playChindPetalSlash(),
    playBurst: () => sound.playSakuraBurst(),
  };
}

export function w0_completeChindPetalSlashRetreat(eng: StickmanGameEngine) : void {

  if (!eng.chindPetalSlashPendingRetreat) return;
  eng.chindPetalSlashPendingRetreat = false;
  // 7★ Manual Blossom Rule: ZERO petal drain, ZERO auto-retreat (press RMB to blink to another petal!)
  eng.chindMarks.resolvePetalSlashOutcome(eng.chindPetalSlashHitAny, w0_buildChinDMarksCtx(eng));
}

export function w0_tryChindGrabThrow(eng: StickmanGameEngine) : void {

  tryChindGrabThrowAction(w0_buildChindHost(eng));
}

export function w0_toggleChindPetalRecall(eng: StickmanGameEngine) : void {

  toggleChindPetalRecallAction(w0_buildChindHost(eng));
}

export function w0_countNearbySakuraPetals(eng: StickmanGameEngine) : number {

  if (eng.sakuraPetals.length === 0 || !eng.player) return 0;
  const nearest = eng.findNearestEnemy(eng.player.x);
  return countNearbySakuraPetalsFromList(eng.sakuraPetals, nearest ? nearest.x : eng.player.x);
}

export function w0_updateSakuraPetals(eng: StickmanGameEngine, dt: number) : void {

  updateChindSakuraPetals(w0_buildChindHost(eng), dt);
}

export function w0_activateDenraiBackstepFocus(eng: StickmanGameEngine) : void {

  activateDenraiBackstepFocusAction(w0_buildDenraiHost(eng));
}

export function w0_spawnRoninFireWave(eng: StickmanGameEngine, f: Fighter) : void {

  spawnRoninFireWavesAction(w0_buildRoninHost(eng), f);
}

export function w0_updateFireWaves(eng: StickmanGameEngine, dt: number) : void {

  updateRoninFireWaves(w0_buildRoninHost(eng), dt);
}

export function w0_spawnAetherMagicPouch(eng: StickmanGameEngine, f: Fighter, isAerial: boolean) : void {

  spawnAetherMagicPouchAction(w0_buildAetherHost(eng), f, isAerial);
}

export function w0_updateMagicPouches(eng: StickmanGameEngine, dt: number) : void {

  updateAetherMagicPouches(w0_buildAetherHost(eng), dt);
}

export function w0_updateStormStrikes(eng: StickmanGameEngine, dt: number) : void {

  updateAetherStormStrikes(w0_buildAetherHost(eng), dt);
}
