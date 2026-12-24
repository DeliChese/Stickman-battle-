import type { StickmanGameEngine } from '../engine';
import type { AttackSpec } from '../attacks';
import { PLAYER_ATTACKS } from '../attacks';
import type { CharacterId } from '../types';
import { sound } from '../audio';

import { battleRandom } from './duelRandom';
import { DUEL_BOT_BALANCE } from './pveBalance';


import { isSonLam, sonLamAttack, type SonLamId } from '../heroes/sonLamAttacks';
import { aodawaWallLimit } from '../heroes/aodawa';
import { SHARED_SKILL_KITS } from '../heroes/sharedSkills';
import { resolvePlayerStunResist } from './combatDamageResolver';












export function duelOpp_updateDuelOpponent(eng: StickmanGameEngine, dt: number, rawDt: number) : void {

  if (eng.duelAi.roundTransitionTimer > 0) {
    eng.duelAi.roundTransitionTimer = Math.max(0, eng.duelAi.roundTransitionTimer - rawDt);
    if (eng.duelAi.roundTransitionTimer <= 0) {
      if (eng.duelAi.matchWinner) {
        eng.phase = 'gameover';
        eng.persistSave();
        eng.emitHud(true);
      } else {
        eng.startNextDuelRound();
      }
    }
  }

  const rival = eng.enemies[0];
  if (rival) {
    const playerCastingUlt =
      eng.player.state === 'skillQ' ||
      eng.player.state === 'airSkillQ' ||
      eng.player.state === 'denraiHighNoon' ||
      eng.player.state === 'aetherStormQ' ||
      eng.player.state === 'kazetsuSkillQ' ||
      eng.player.state === 'gnyxSkillQ' ||
      eng.player.state === 'juraenAimQ' ||
      eng.player.state === 'mujinkafuUltDraw' ||
      eng.player.state === 'takayoTransformQ' ||
      eng.player.state === 'oceanorSkillQ' ||
      eng.player.state === 'huyiyangSkillQ' ||
      eng.player.state === 'kenseiSkillQ' ||
      eng.player.state === 'chronosTimeStopQ' ||
      eng.player.state === 'nagozaeSkillQ' ||
      eng.player.state === 'zhimingDrawQ' ||
      eng.player.state === 'zhimingDragonQ' ||
      eng.player.state === 'tfuneonCloseCrushQ' ||
      eng.player.state === 'tfuneonSmgSprayQ' ||
      eng.mujinkafu.drawingQ ||
      eng.zhiming.drawingQ;
    const playerHeavy = Boolean(eng.player.currentAttack?.heavy);
    eng.duelAi.update({
      dt,
      clock: eng.clock,
      groundY: eng.arena.groundY,
      arenaLeft: eng.arena.arenaLeft,
      arenaRight: eng.arena.arenaRight,
      player: {
        x: eng.player.x,
        y: eng.player.y,
        vx: eng.player.vx,
        vy: eng.player.vy,
        facing: eng.player.facing,
        hp: eng.player.hp,
        maxHp: eng.player.maxHp,
        scale: eng.player.scale,
        state: eng.player.state,
        stateTime: eng.player.stateTime,
        stateDuration: eng.player.stateDuration,
        invincibleTimer: eng.player.invincibleTimer,
        stunTimer: eng.player.stunTimer,
        onGround: eng.isFighterGrounded(eng.player),
      },
      playerHeroId: eng.characterId,
      playerHidden: eng.isPlayerStealthed(),
      playerCastingUlt,
      playerAttackingHeavy: playerHeavy,
      ai: {
        x: rival.x,
        y: rival.y,
        vx: rival.vx,
        vy: rival.vy,
        facing: rival.facing,
        hp: rival.hp,
        maxHp: rival.maxHp,
        scale: rival.scale,
        state: rival.state,
        stateTime: rival.stateTime,
        stateDuration: rival.stateDuration,
        invincibleTimer: rival.invincibleTimer,
        stunTimer: rival.stunTimer,
        onGround: eng.isFighterGrounded(rival),
      },
      setAiPosition: (x, y, vx, vy, facing) => {
        const speed = eng.controlMoveMultiplier(rival);
        const nextX = rival.x + (x - rival.x) * speed;
        const clearX = aodawaWallLimit(rival.x, nextX, y, eng.arena.groundY, eng.aodawaStoneSteps);
        rival.x = Math.max(eng.arena.arenaLeft + 65, Math.min(eng.arena.arenaRight - 65, clearX));
        rival.y = Math.min(eng.aodawaFloorY(rival.x), y);
        rival.vx = clearX === nextX ? vx * speed : 0;
        rival.vy = vy;
        rival.facing = facing;
        if (
          rival.aiAnimTimer <= 0 &&
          !rival.currentAttack &&
          rival.state === 'idle' &&
          Math.abs(vx) > 40 &&
          eng.isFighterGrounded(rival)
        ) {
          rival.state = 'run';
        }
      },
      setAiState: (st, dur, invinc) => {
        rival.currentAttack = null;
        rival.state = st;
        rival.stateTime = 0;
        rival.stateDuration = dur;
        rival.aiAnimTimer = dur;
        if (invinc) rival.invincibleTimer = Math.max(rival.invincibleTimer, invinc);
      },
      triggerAiMelee: (heavy, kenseiBasic, comboStep) => {
        rival.aiAnimTimer = 0;
        rival.facing = eng.player.x >= rival.x ? 1 : -1;
        if (typeof comboStep === 'number') rival.legendaryComboStep = comboStep;
        if (isSonLam(rival.stance)) {
          eng.duelSonLam.prepare({ x: eng.player.x, y: eng.player.y - 48 });
          const attack = heavy && rival.stance === 'aodawa' ? PLAYER_ATTACKS.aodawaCleave :
            rival.stance === 'moutte' && eng.duelMoutte.nextUsesLeftHand() ? PLAYER_ATTACKS.moutteStrikeL :
            sonLamAttack(rival.stance, 'basic');
          eng.beginAttack(rival, { ...attack, nextCombo: undefined });
          return;
        }
        const heroSpecMap: Record<Exclude<CharacterId, SonLamId>, { light: AttackSpec; heavy: AttackSpec }> = {
          ronin: { light: PLAYER_ATTACKS.attack1, heavy: PLAYER_ATTACKS.attack4 },
          alkone: { light: PLAYER_ATTACKS.alkoneAttack1, heavy: PLAYER_ATTACKS.alkoneAttack4 },
          denrai: { light: PLAYER_ATTACKS.attack1, heavy: PLAYER_ATTACKS.attack3 },
          chind: { light: PLAYER_ATTACKS.chindAttack1, heavy: PLAYER_ATTACKS.chindAttack3 },
          aether: { light: PLAYER_ATTACKS.attack1, heavy: PLAYER_ATTACKS.attack3 },
          kazetsu: { light: PLAYER_ATTACKS.kazetsuAttack1, heavy: PLAYER_ATTACKS.kazetsuAttack4 },
          gnyx: { light: PLAYER_ATTACKS.gnyxAttack1, heavy: PLAYER_ATTACKS.gnyxAttack3 },
          juraen: eng.duelAi.juraenHasLance
            ? { light: PLAYER_ATTACKS.juraenLance1, heavy: PLAYER_ATTACKS.juraenLance3 }
            : { light: PLAYER_ATTACKS.juraenDagger1, heavy: PLAYER_ATTACKS.juraenDagger2 },
          mujinkafu: { light: PLAYER_ATTACKS.mujinkafuAtk1, heavy: PLAYER_ATTACKS.mujinkafuAtk3 },
          takayo: { light: PLAYER_ATTACKS.takayoAttack1, heavy: PLAYER_ATTACKS.takayoAttack4 },
          oceanor: { light: PLAYER_ATTACKS.oceanorAttack1, heavy: PLAYER_ATTACKS.oceanorAttack3 },
          huyiyang: { light: PLAYER_ATTACKS.huyiyangThrow, heavy: PLAYER_ATTACKS.huyiyangSkillE },
          kensei: { light: PLAYER_ATTACKS.kenseiAttack1, heavy: PLAYER_ATTACKS.kenseiAttack3 },
          chronos: { light: PLAYER_ATTACKS.chronosCast, heavy: PLAYER_ATTACKS.chronosRewindE },
          nagozae: { light: PLAYER_ATTACKS.nagozaeAttack1, heavy: PLAYER_ATTACKS.nagozaeAttack4 },
          zhiming: { light: PLAYER_ATTACKS.zhimingAttack1, heavy: PLAYER_ATTACKS.zhimingAttack4 },
          tfuneon: { light: PLAYER_ATTACKS.tfuneonBaton1, heavy: PLAYER_ATTACKS.tfuneonBaton3 },
          veldris: { light: PLAYER_ATTACKS.veldrisShoot, heavy: PLAYER_ATTACKS.veldrisPierceShot },
          kohano: { light: PLAYER_ATTACKS.kohanoAttack1, heavy: PLAYER_ATTACKS.kohanoAttack5 },
          enader: { light: PLAYER_ATTACKS.enaderPistol, heavy: PLAYER_ATTACKS.enaderSniperFire },
          centone: { light: PLAYER_ATTACKS.centoneAttack1, heavy: PLAYER_ATTACKS.centoneAttack3 },
          boeshoko: { light: PLAYER_ATTACKS.boeshokoAttack1, heavy: PLAYER_ATTACKS.boeshokoAttack3 },
          takiiro: { light: PLAYER_ATTACKS.takiiroFist1, heavy: PLAYER_ATTACKS.takiiroFist3 },
          pilera: { light: PLAYER_ATTACKS.pileraCast1, heavy: PLAYER_ATTACKS.pileraCast3 },
          mscapetank: { light: PLAYER_ATTACKS.mscapetankHit1, heavy: PLAYER_ATTACKS.mscapetankHit3 },
          lortencha: { light: PLAYER_ATTACKS.lortenchaSwing1, heavy: PLAYER_ATTACKS.lortenchaSwing3 },
          ruanguang: { light: PLAYER_ATTACKS.attack1, heavy: PLAYER_ATTACKS.attack3 },
          onukatome: { light: PLAYER_ATTACKS.attack1, heavy: PLAYER_ATTACKS.attack3 },
          shurunji: { light: PLAYER_ATTACKS.attack1, heavy: PLAYER_ATTACKS.attack3 },
          mogolle: { light: PLAYER_ATTACKS.attack1, heavy: PLAYER_ATTACKS.attack3 },
        };
        const picked = heroSpecMap[rival.stance];
        const visualSpec = kenseiBasic ? PLAYER_ATTACKS[kenseiBasic] : heavy ? picked.heavy : picked.light;
        const duelAttack: AttackSpec = {
          ...visualSpec,
          nextCombo: undefined,
          damage: heavy ? 24 : 15,
          knockbackX: heavy ? 320 : 140,
          knockbackY: heavy ? -150 : -45,
          hitstop: heavy ? 0.048 : 0.024,
          energyGain: 0,
        };
        eng.beginAttack(rival, duelAttack);
      },
      canCastQ: () => true,
      castSharedSkill: (slot, dir) => {
        if (rival.stance === 'centone' || rival.stance === 'boeshoko') {
          rival.aiAnimTimer = 0;
          eng.beginAttack(rival, PLAYER_ATTACKS[rival.stance + 'Skill' + slot], dir);
          return { label: slot, duration: rival.stateDuration };
        }
        if (slot === 'Q' && rival.stance === 'denrai') {
          rival.aiAnimTimer = 0;
          eng.startDenraiHighNoon(rival, { x: eng.player.x, y: eng.player.y - 48 * eng.player.scale });
          return { label: 'Q · DUAL HIGH NOON', duration: rival.stateDuration };
        }
        if (slot === 'E' && rival.stance === 'takayo' && eng.duelAi.newHeroes.isTakayoRobot()) {
          rival.aiAnimTimer = 0;
          eng.startTakayoRocketPunch(rival, { x: eng.player.x, y: eng.player.y - 49 * eng.player.scale });
          return { label: 'E · ĐẤM TÊN LỬA', duration: rival.stateDuration };
        }
        if (isSonLam(rival.stance)) {
          const action = slot === 'Q' ? 'q' : 'e';
          rival.aiAnimTimer = 0;
          rival.facing = dir;
          eng.duelSonLam.prepare({ x: eng.player.x, y: eng.player.y - 48 });
          eng.beginAttack(rival, sonLamAttack(rival.stance, action));
          if (rival.stance === 'aodawa' && action === 'e') eng.prepareAodawaLeap(rival, eng.player.x);
          return { label: action.toUpperCase(), duration: rival.stateDuration };
        }
        if (slot === 'Q') return null;
        const binding = SHARED_SKILL_KITS[eng.duelOpponentId]?.[slot];
        if (!binding) return null;
        rival.aiAnimTimer = 0;
        rival.facing = dir;
        binding.cast(rival, eng.buildSharedSkillEnv(rival, true));
        return { label: binding.label, duration: rival.stateDuration };
      },
      triggerAiDodge: (dir) => {
        rival.currentAttack = null;
        rival.state = 'dodge';
        rival.stateTime = 0;
        rival.stateDuration = 0.28;
        rival.invincibleTimer = 0.34;
        rival.facing = dir;
        rival.vx = dir * 680;
        eng.vfx.spawnDodgeArc(rival.x, rival.y, dir, {
          outer: rival.palette.slashOuter,
          mid: rival.palette.outline,
          core: rival.palette.slashCore,
        });
        eng.vfx.spawnFloatingText(rival.x, rival.y - 104, 'EVADE!', 0x7dd3fc, 17);
        sound.playDash(true);
      },
      damagePlayer: (rawDmg, kbX, kbY, heavy, stunSec, _tag) => {
        if (eng.player.hp <= 0 || eng.player.state === 'death' || eng.isDenraiStealthed(eng.player) ||
          eng.duelAi.roundTransitionTimer > 0) return;
        if (
          eng.characterId === 'kensei' &&
          eng.kensei.tryParryIncomingHit(
            rival.x,
            eng.buildKenseiCtx({ x: rival.x, y: rival.y - 48 })
          )
        ) {
          return;
        }
        if (eng.tryChindSubstitute()) return;
        if (eng.characterId === 'futugo') {
          const blocked = eng.sonLam.blockMelee(rival, eng.player, rawDmg);
          if (blocked.blocked) {
            sound.playBlock();
            eng.vfx.spawnAuraRing(blocked.x, blocked.y - 54, 0xc0f46f, 68);
            eng.vfx.spawnFloatingText(blocked.x, blocked.y - 118, 'BỤI GAI CHẮN!', 0xc0f46f, 17);
            if (blocked.reflectDamage > 0) {
              eng.applyNewHeroDirectDamage(rival.id, blocked.reflectDamage, (rival.x >= eng.player.x ? 1 : -1) * 120, -30, 0, false, {
                tag: 'GAI PHẢN!',
              });
            }
            return;
          }
        }
        if (eng.alkoneBloodRageTimer > 0) {
          rawDmg = Math.max(1, Math.round(rawDmg * 0.7));
          eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 108, 'HUYẾT NỘ -30% ST', 0xfda4af, 16);
        }
        const debuffScale = (rival.atkDebuffTimer > 0 ? 0.8 : 1.0) * (rival.combatWeakenTimer > 0 ? 0.7 : 1.0) *
          eng.aodawaAttackMultiplier(rival);
        const totalArmor = eng.getEffectivePlayerArmor();
        const red = 100 / (100 + Math.max(0, totalArmor));
        let dmg = Math.max(4, Math.round(rawDmg * DUEL_BOT_BALANCE.damage * eng.opponentGearDamageScale * debuffScale * red));
        let blockedTankStun = false;
        if (eng.characterId === 'mscapetank' && eng.mscapetank.isTankModeActive()) {
          const tankFilter = eng.mscapetank.filterIncomingTankDamage(dmg, true, false, {
            ownerX: eng.player.x,
            ownerY: eng.player.y,
            spawnFloatingText: (x, y, t, c, sz) => eng.vfx.spawnFloatingText(x, y, t, c, sz),
            addShake: (a) => { eng.shakeIntensity = Math.max(eng.shakeIntensity, a); },
          });
          blockedTankStun = tankFilter.blockedStun;
          dmg = tankFilter.hpDamage;
          if (dmg <= 0) {
            eng.player.flashTimer = 0.08;
            eng.shakeIntensity = Math.max(eng.shakeIntensity, heavy ? 8 : 4);
            eng.vfx.spawnImpact(eng.player.x, eng.player.y - 52, (Math.sign(kbX || 1) as 1 | -1), rival.palette, false, eng.stats.vfxScale * 0.85);
            return;
          }
        }
        if (eng.characterId === 'tfuneon') {
          const swatRes = eng.tfuneon.processIncomingDamage(
            dmg,
            eng.tfuneon.stance === 'melee',
            rival.x,
            eng.player.x,
            eng.player.y,
            (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
            (ev) => eng.pushEvent('tfuneon', ev)
          );
          dmg = Math.max(2, Math.round(dmg * swatRes.dmgMult));
          if (swatRes.reflectedDmg > 0) {
            eng.applyNewHeroDirectDamage(rival.id, swatRes.reflectedDmg, (rival.x >= eng.player.x ? 1 : -1) * 160, -50, 0, false, {
              tag: 'PHẢN 15%!',
            });
          }
        }
        const hpDmg = eng.absorbPlayerDamageWithShield(dmg);
        eng.player.hp = Math.max(0, eng.player.hp - hpDmg);
        eng.reflectGearDamage(hpDmg, rival);
        eng.player.flashTimer = 0.14;
        const duelKb = eng.computePlayerEdgeAwareKnockback(eng.player, kbX, kbY);
        const resistsCombatResolve = eng.resistsHitReaction(eng.player) || blockedTankStun;
        if (!resistsCombatResolve) {
          eng.player.vx = duelKb.vx;
          eng.player.vy = Math.min(eng.player.vy, duelKb.vy);
        }
        const resistsFlinch =
          blockedTankStun ||
          (eng.characterId === 'juraen' && eng.player.hp > 0 && eng.juraen.resistsChainHit(battleRandom));
        if (!resistsCombatResolve && stunSec && stunSec > 0 && eng.player.hp > 0 && !resistsFlinch) {
          const stunRes = resolvePlayerStunResist(stunSec, eng.stats.stunResistPct, battleRandom);
          if (stunRes.resisted || stunRes.stunSec <= 0) {
            eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, 'KHÁNG CHOÁNG!', 0x34d399, 16);
          } else {
            eng.player.currentAttack = null;
            eng.player.state = 'stunned';
            eng.player.stateTime = 0;
            eng.player.stunTimer = Math.max(eng.player.stunTimer, stunRes.stunSec);
            if (eng.characterId === 'juraen') {
              eng.juraen.cancelELeapAim();
              eng.juraen.cancelQAim();
            }
          }
        } else if (!resistsCombatResolve && heavy && eng.player.hp > 0 && !resistsFlinch) {
          eng.player.currentAttack = null;
          eng.player.state = 'hit';
          eng.player.stateTime = 0;
          eng.player.stateDuration = 0.32;
          if (eng.characterId === 'juraen') {
            eng.juraen.cancelELeapAim();
            eng.juraen.cancelQAim();
          }
        }
        eng.shakeIntensity = Math.max(eng.shakeIntensity, heavy ? 14 : 7);
        eng.vfx.spawnImpact(eng.player.x, eng.player.y - 52, (Math.sign(kbX || 1) as 1 | -1), rival.palette, heavy, eng.stats.vfxScale);
        eng.spawnDamageNumber(eng.player.x, eng.player.y - 98, dmg, { kind: 'playerHit', heavy });
        sound.playHit(heavy);
        if (eng.player.hp <= 0) {
          eng.handleDuelRoundEnd('ai');
        }
      },
      triggerPlayerPerfectDodge: () => {
        eng.slowMoTimer = 0.28;
        eng.energy = Math.min(eng.maxEnergy, eng.energy + 25 * eng.stats.energyGainMult);
        eng.vfx.spawnAuraRing(eng.player.x, eng.player.y - 46, 0x38bdf8, 125);
        eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 118, 'PERFECT DODGE! +25% NL', 0x7dd3fc, 20);
        eng.pushEvent('dodge', 'PERFECT DODGE!');
        sound.playDash(true);
      },
      spawnAuraRing: (x, y, c, r) => eng.vfx.spawnAuraRing(x, y, c, r),
      spawnFloatingText: (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
      addShake: (a) => {
        eng.shakeIntensity = Math.max(eng.shakeIntensity, a);
      },
      pushEvent: (label) => eng.pushEvent('combo', label),
      playSlash: (step) => sound.playHeroBasicAttack(eng.duelOpponentId, step >= 4, step),
      playShoot: (heavy) =>
        eng.duelOpponentId === 'juraen'
          ? sound.playJuraenPressureShot(heavy)
          : sound.playGunshot(heavy),
      playDash: () => sound.playDash(true),
      playBurst: () => sound.playHeroBurst(eng.duelOpponentId),
    });
  }
}
