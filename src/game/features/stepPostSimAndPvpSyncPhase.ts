import type { StickmanGameEngine } from '../engine';
import { CHARACTER_DEFINITIONS } from '../classes';
import { BOESHOKO_SHOCK_BASIC_DPS } from '../heroes/boeshoko';
import { advanceHudEmitThrottle } from './simulationPipeline';
import type { StepPhaseContext } from './stepTimeAndWorldPhase';

export function runStepPostSimAndPvpSyncPhase(eng: StickmanGameEngine, ctx: StepPhaseContext): void {
  const { dt, rawDt, draw, pvpRemote, pvpRemoteBefore } = ctx;
  // Local Realtime PvP: Delta-Hit Extraction + 30Hz State Stream + Round Authority!
  if (eng.mode === 'pvp_local' && eng.phase === 'playing' && eng.player) {
    if (eng.player.hp <= 0) eng.startLocalPvpKnockout(eng.player);
    if (pvpRemote && pvpRemoteBefore) {
      const dealtDmg = Math.max(0, Math.round(pvpRemoteBefore.hp - pvpRemote.hp));
      const newStun = pvpRemote.stunTimer > pvpRemoteBefore.stunTimer + 0.05 ? pvpRemote.stunTimer : 0;
      const newFreeze = (pvpRemote.freezeTimer ?? 0) > (pvpRemoteBefore.freezeTimer ?? 0) + 0.05 ? (pvpRemote.freezeTimer ?? 0) : 0;
      const newSlow = pvpRemote.slowTimer > pvpRemoteBefore.slowTimer + 0.05 ? pvpRemote.slowTimer : 0;
      const newAttackSlow = (pvpRemote.attackSlowTimer ?? 0) > (pvpRemoteBefore.attackSlowTimer ?? 0) + 0.05
        ? pvpRemote.attackSlowTimer : 0;
      const newBurn = pvpRemote.burnTimer > pvpRemoteBefore.burnTimer + 0.05 ? pvpRemote.burnTimer : 0;
      const newShock =
        (pvpRemote.shockTimer ?? 0) > pvpRemoteBefore.shockTimer + 0.05 ||
        ((pvpRemote.shockTimer ?? 0) > 0 && (pvpRemote.shockDps ?? 0) > pvpRemoteBefore.shockDps)
          ? (pvpRemote.shockTimer ?? 0)
          : 0;
      const newPoison = pvpRemote.poisonTimer > pvpRemoteBefore.poisonTimer + 0.05 ? pvpRemote.poisonTimer : 0;
      const newAtkDebuff = pvpRemote.atkDebuffTimer > pvpRemoteBefore.atkDebuffTimer + 0.05 ? pvpRemote.atkDebuffTimer : 0;
      const newPhysVuln = pvpRemote.physVulnTimer > pvpRemoteBefore.physVulnTimer + 0.05 ? pvpRemote.physVulnTimer : 0;
      const newWeaken = pvpRemote.combatWeakenTimer > pvpRemoteBefore.combatWeakenTimer + 0.05 ? pvpRemote.combatWeakenTimer : 0;

      if (dealtDmg > 0 || newStun > 0 || newFreeze > 0) {
        const hitDir: 1 | -1 = pvpRemote.x >= eng.player.x ? 1 : -1;
        const kbX =
          Math.abs(pvpRemote.vx - pvpRemoteBefore.vx) > 25
            ? pvpRemote.vx
            : hitDir * (dealtDmg >= 35 ? 240 : 120);
        const kbY = pvpRemote.vy < pvpRemoteBefore.vy - 30 ? pvpRemote.vy : dealtDmg >= 42 ? -180 : 0;
        const dmgType = CHARACTER_DEFINITIONS[eng.characterId].stats.damageType;
        eng.pvpSync.sendHit({
          dmg: dealtDmg,
          heavy: dealtDmg >= 34 || newStun > 0 || newFreeze > 0,
          isCrit: dealtDmg >= Math.round(eng.stats.baseAtk * 1.45),
          isPhysical: dmgType !== 'magic',
          dir: hitDir,
          kbX,
          kbY,
          stunSec: newStun,
          freezeSec: newFreeze,
          slowSec: newSlow,
          attackSlowSec: newAttackSlow,
          burnDps: newBurn > 0 ? pvpRemote.burnDps : 0,
          burnSec: newBurn,
          shockSec: newShock,
          shockDps: newShock > 0 ? (pvpRemote.shockDps ?? BOESHOKO_SHOCK_BASIC_DPS) : 0,
          poisonSec: newPoison,
          atkDebuffSec: newAtkDebuff,
          physVulnSec: newPhysVuln,
          combatWeakenSec: newWeaken,
          shots: eng.pvpShots.length ? eng.pvpShots : undefined,
          achikoBleed: eng.pvpAchikoBleed,
          moutteLockedHit: eng.pvpMoutteLockedHit || undefined,
          aodawaTrueDamage: eng.pvpAodawaTrueDamage || undefined,
          aodawaImpact: eng.pvpAodawaImpact,
          denraiHighNoonPoint: eng.player.state === 'denraiHighNoon' ? eng.player.denraiHighNoonPoint : undefined,
        });
        // Keep remote HP >= 1 locally until defender confirms authoritative K.O.
        pvpRemote.hp = Math.max(1, pvpRemote.hp);
      }
    }

    if (eng.pvpSync.shouldSendLocalState(rawDt, eng.player.state, true)) {
      const liveFx = eng.collectLocalPvpLiveFx();
      eng.pvpSync.sendLocalState(
        eng.player,
        eng.playerShield + eng.moutte.shield,
        eng.energy,
        eng.buildLocalPvpVisualMeta(),
        eng.pvpBridge.isModularHero(eng.characterId)
          ? liveFx.fx.filter((it) => it.k === 'drawPath')
          : liveFx.fx,
        liveFx.domainSlow,
        liveFx.domainColor
      );
    }
  }

  eng.vfx.update(dt, draw || eng.hitstopTimer > 0);
  if (draw && eng.pvpPlayerMarker) {
    const head = eng.player.joints.head;
    eng.pvpPlayerMarker.visible = !eng.hasActivePvpDecoys() && !eng.isDenraiHiddenFromViewer(eng.player);
    eng.pvpPlayerMarker.position.set(head.x + (eng.pvpMatchPayload?.mySlot === 'p1' ? -25 : 25), head.y - 28 * eng.player.scale);
  }
  if (eng.secondary) {
    eng.renderScreenFlash(rawDt);
    return;
  }
  if (eng.mode === 'pvp_local') {
    const targetScene = eng.hasAnyEnaderCityActive() ? 'enader_city' : null;
    if (eng.arena.getOverrideScene() !== targetScene) {
      eng.arena.setOverrideScene(targetScene);
    }
  }
  eng.updateCamera(rawDt);
  // Allow for tilt and shake. The off-centre lobby preview uses the full backdrop.
  const screen = eng.app?.screen;
  const halfWidth = screen && eng.phase === 'playing'
    ? (screen.width / 2 + screen.height * Math.abs(Math.sin(eng.world.rotation)) + 80) / eng.world.scale.x
    : Infinity;
  eng.arena.update(dt, eng.camX, eng.clock, draw, halfWidth);
  eng.renderScreenFlash(rawDt);

  const hudTick = advanceHudEmitThrottle(eng.hudThrottle, rawDt, eng.mode, draw, eng.secondary);
  eng.hudThrottle = hudTick.nextAccumulator;
  if (hudTick.shouldEmit) {
    eng.emitHud(false);
  }
}
