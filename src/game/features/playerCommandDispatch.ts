import { startLegendaryArt, startRuanguangLeapF, isLegendaryHeroId } from '../heroes/legendaryHeroes';
import type { StickmanGameEngine } from '../engine';
import type { Vec2 } from '../types';
import { PLAYER_ATTACKS } from '../attacks';
import { sound } from '../audio';
import { ARENA_CENTER_X, MIN_AIR_Y } from '../engineTypes';
import { ACHIKO_E } from '../heroes/achiko';
import { KOHANO_CONFIG } from '../heroes/kohano';
import { buildMsCapetankCallbacks } from '../heroes/supportHeroesRuntime';
import { hasCombatResolve } from './combatResolve';

/**
 * Player Command Dispatch & Virtual Controls API.
 * Preserves every public `virtual*` / `setVirtual*` handler actively used by
 * Local PvP DuelControl replay, desktop R/F shortcuts, HUD extra buttons, and hero tests.
 */
export function cmdsetVirtualMove(eng: StickmanGameEngine, x: -1 | 0 | 1, y: -1 | 0 | 1): void {
  if (eng.captureDuel({ kind: 'move', x, y })) return;
  eng.virtualMoveX = x;
  eng.virtualMoveY = y;
}

export function computeAimWorldFromVector(eng: StickmanGameEngine, dx?: number, dy?: number, reachArg?: number): Vec2 {
  const reach = reachArg ?? eng.juraenAimReach();
  if (!eng.player) return { x: ARENA_CENTER_X, y: eng.arena.groundY - 50 };
  const mag = dx !== undefined && dy !== undefined ? Math.hypot(dx, dy) : 0;
  if (mag > 0.14 && dx !== undefined && dy !== undefined) {
    const nx = dx / mag;
    const ny = dy / mag;
    const dist = reach * Math.min(1.35, Math.max(0.55, mag));
    return {
      x: Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, eng.player.x + nx * dist)),
      y: Math.max(MIN_AIR_Y + 25, Math.min(eng.arena.groundY - 4, eng.player.y - 48 + ny * dist)),
    };
  }
  const nearest = eng.findNearestEnemy(eng.player.x);
  if (nearest) {
    return { x: nearest.x, y: nearest.y - 46 };
  }
  return {
    x: eng.player.x + eng.player.facing * 290,
    y: eng.player.y - 48,
  };
}

export function syncMouseScreenFromWorld(eng: StickmanGameEngine, worldPt: Vec2): void {
  if (eng.duelSession) eng.duelAim = worldPt;
  const zoom = eng.world.scale.x || 1;
  const dx = worldPt.x - eng.world.pivot.x;
  const dy = worldPt.y - eng.world.pivot.y;
  const cos = Math.cos(eng.world.rotation);
  const sin = Math.sin(eng.world.rotation);
  eng.mouseScreenX = eng.world.x + (dx * cos - dy * sin) * zoom;
  eng.mouseScreenY = eng.world.y + (dx * sin + dy * cos) * zoom;
  eng.hasMousePos = true;
}

export function cmdsetVirtualAim(eng: StickmanGameEngine, dx: number, dy: number, active: boolean): void {
  if (eng.captureDuel({ kind: 'aim', x: dx, y: dy, active })) return;
  eng.virtualAimActive = active;
  if (!active) {
    eng.virtualAimWorld = null;
    return;
  }
  const worldPt = computeAimWorldFromVector(eng, dx, dy);
  eng.virtualAimWorld = worldPt;
  syncMouseScreenFromWorld(eng, worldPt);
}

export function cmdvirtualAttack(eng: StickmanGameEngine, aimDx?: number, aimDy?: number): void {
  if (eng.captureDuel({ kind: 'attack', x: aimDx, y: aimDy })) return;
  if (eng.isPlayerTimeFrozen()) return;
  if (eng.phase !== 'playing' || eng.paused) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;
  const worldPt = computeAimWorldFromVector(eng, aimDx, aimDy);
  syncMouseScreenFromWorld(eng, worldPt);
  if (eng.characterId === 'moutte' && (eng.moutte.lockRemaining > 0
    ? eng.fireMoutteQ() : eng.moutte.aiming && eng.lockMoutteTarget(worldPt))) return;
  eng.tryPlayerAttack(worldPt);
}

export function cmdvirtualJump(eng: StickmanGameEngine): void {
  if (eng.captureDuel({ kind: 'jump' })) return;
  if (eng.phase !== 'playing' || eng.paused) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;
  eng.tryJump();
}

export function cmdvirtualDodge(eng: StickmanGameEngine, aimDx?: number, aimDy?: number): void {
  if (eng.captureDuel({ kind: 'dodge', x: aimDx, y: aimDy })) return;
  if (eng.phase !== 'playing' || eng.paused) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;
  if (eng.characterId === 'chind' && eng.sakuraPetals.length > 0) {
    const worldPt = computeAimWorldFromVector(eng, aimDx, aimDy);
    syncMouseScreenFromWorld(eng, worldPt);
    eng.performChindPetalBlinkToPetal(worldPt);
    return;
  }
  eng.tryDodge();
}

export function cmdvirtualDeflect(eng: StickmanGameEngine): void {
  if (eng.captureDuel({ kind: 'deflect' })) return;
  if (eng.phase !== 'playing' || eng.paused) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;
  eng.tryDeflect();
}

export function cmdvirtualSkillEDown(eng: StickmanGameEngine, aimDx?: number, aimDy?: number): void {
  if (eng.captureDuel({ kind: 'eDown', x: aimDx, y: aimDy })) return;
  if (eng.phase !== 'playing' || eng.paused) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;
  if (eng.characterId === 'aodawa') {
    eng.trySonLamAction('aodawa', 'e', computeAimWorldFromVector(eng, aimDx, aimDy, eng.aodawaLeapRange()));
    return;
  }
  const reach = eng.characterId === 'achiko' ? ACHIKO_E.range : eng.juraenAimReach(true);
  const worldPt = computeAimWorldFromVector(eng, aimDx, aimDy, reach);
  syncMouseScreenFromWorld(eng, worldPt);
  if (eng.characterId === 'gnyx') {
    eng.gnyx.beginHoldE(eng.skillECooldown, eng.phase);
    return;
  }
  if (eng.characterId === 'tfuneon' && eng.player) {
    if (eng.isAirborne(eng.player)) {
      eng.trySkillE();
    } else {
      eng.tfuneon.holdingE = true;
      eng.tfuneon.holdETimer = 0;
    }
    return;
  }
  eng.trySkillE();
}

export function cmdvirtualSkillEUp(eng: StickmanGameEngine, aimDx?: number, aimDy?: number): void {
  if (eng.captureDuel({ kind: 'eUp', x: aimDx, y: aimDy })) return;
  if (eng.phase !== 'playing' || eng.paused || !eng.player) return;
  const worldPt = computeAimWorldFromVector(eng, aimDx, aimDy);
  syncMouseScreenFromWorld(eng, worldPt);
  if (eng.characterId === 'tfuneon' && eng.tfuneon.holdingE) {
    const wasHold = eng.tfuneon.holdETimer >= 0.25;
    eng.tfuneon.holdingE = false;
    eng.tfuneon.holdETimer = 0;
    if (wasHold) {
      eng.tfuneon.stopFortify();
      if (eng.player.state === 'tfuneonFortifyE') {
        eng.player.currentAttack = null;
        eng.player.state = 'idle';
      }
    } else {
      eng.trySkillE();
    }
    return;
  }
  if (eng.characterId === 'gnyx' && eng.gnyx.holdingE) {
    const gnyxMaxE = 6.0 * eng.getEffectiveCooldownMult();
    const didCast = eng.gnyx.releaseHoldE(
      eng.player.x,
      eng.player.y,
      worldPt,
      eng.arena.groundY,
      eng.arena.arenaLeft,
      eng.arena.arenaRight,
      gnyxMaxE,
      {
        setSkillECooldown: (cd) => {
          eng.skillECooldown = cd;
        },
        spawnAuraRing: (x, y, color, radius) => eng.vfx.spawnAuraRing(x, y, color, radius),
        spawnFloatingText: (x, y, text, color, size) => eng.vfx.spawnFloatingText(x, y, text, color, size),
        pushEvent: (label) => eng.pushEvent('gnyx', label),
        playDash: () => sound.playGNyxPuppetYank(),
      }
    );
    if (didCast) {
      eng.beginAttack(eng.player, PLAYER_ATTACKS.gnyxSkillE);
    }
  }
}

export function cmdvirtualSkillQ(eng: StickmanGameEngine, aimDx?: number, aimDy?: number): void {
  if (eng.captureDuel({ kind: 'q', x: aimDx, y: aimDy })) return;
  if (eng.phase !== 'playing' || eng.paused) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;
  const worldPt = computeAimWorldFromVector(eng, aimDx, aimDy);
  syncMouseScreenFromWorld(eng, worldPt);
  eng.trySkillQ();
}

export function cmdvirtualSkillR(eng: StickmanGameEngine): void {
  if (eng.captureDuel({ kind: 'r' })) return;
  if (eng.isPlayerTimeFrozen()) return;
  if (eng.phase !== 'playing' || eng.paused || !eng.player) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;
  if (isLegendaryHeroId(eng.characterId)) startLegendaryArt(eng);
  else if (eng.characterId === 'chind') eng.tryChindGrabThrow();
  else if (eng.characterId === 'alkone') eng.tryAlkoneBlinkToDagger();
  else if (eng.characterId === 'juraen') eng.tryJuraenTransform();
  else if (eng.characterId === 'mujinkafu') eng.tryMujinkafuSheathe();
  else if (eng.characterId === 'tfuneon') {
    if (eng.tfuneon.isFortifying()) {
      eng.tfuneon.stopFortify();
      if (eng.player.state === 'tfuneonFortifyE') {
        eng.player.currentAttack = null;
        eng.player.state = 'idle';
      }
    } else {
      const mw = computeAimWorldFromVector(eng);
      eng.tfuneon.startFortify(eng.buildTFuneonCtx(mw));
      eng.beginAttack(eng.player, PLAYER_ATTACKS.tfuneonFortifyE);
    }
  } else if (eng.characterId === 'zhiming' && eng.zhiming.drawingQ) {
    const mw = computeAimWorldFromVector(eng);
    eng.zhiming.finalizeDrawQ(eng.buildZhiMingCtx(mw), false);
  } else if (eng.characterId === 'gnyx') {
    eng.gnyx.toggleMode(
      (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
      (label) => eng.pushEvent('gnyx', label)
    );
  } else if (eng.characterId === 'kohano' && eng.player) {
    if (eng.kohano.consumeEscapeWindow(eng.stats.heroLevel)) {
      eng.player.invincibleTimer = Math.max(eng.player.invincibleTimer, 0.36);
      eng.player.vx = -eng.player.facing * KOHANO_CONFIG.rEscapeSpeed;
      eng.player.vy = KOHANO_CONFIG.rEscapeVy;
      eng.kohano.addAfterimage(eng.player.x, eng.player.y, eng.player.facing, 0x38bdf8, true);
      eng.beginAttack(eng.player, PLAYER_ATTACKS.kohanoEscapeR);
      sound.playDash();
      eng.pushEvent('kohano', 'R: BẬT NGƯỢC THOÁT THÂN!');
    }
  } else if (eng.characterId === 'takiiro' && eng.player) {
    if (eng.takiiro.isSpatialRActive()) {
      if (eng.takiiro.canTriggerSphereSlam()) {
        const near = eng.findNearestEnemy(eng.player.x);
        if (near && Math.abs(near.x - eng.player.x) <= 235) {
          eng.player.facing = near.x >= eng.player.x ? 1 : -1;
          const started = eng.takiiro.startSphereSlam(
            eng.player.x,
            eng.player.y,
            eng.player.facing,
            {
              id: near.id,
              x: near.x,
              y: near.y,
              hp: near.hp,
              maxHp: near.maxHp,
              isBoss: near.isBoss,
              isDummy: near.isDummy,
              state: near.state,
            },
            eng.arena.groundY,
            eng.stats.heroLevel
          );
          if (started) {
            eng.beginAttack(eng.player, PLAYER_ATTACKS.takiiroSphereSlam);
            sound.playSkillE();
            eng.vfx.spawnAuraRing(near.x, near.y - 46, 0x4ade80, 96);
            eng.pushEvent(
              'takiiro',
              near.isBoss
                ? 'R: NGHIỀN CẦU ĐÁ!'
                : 'R: QUẢ CẦU ĐÁ HẮC DIỆN THẠCH!'
            );
          }
        } else {
          eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 114, 'ÁP SÁT ĐỊCH ĐỂ ĐẬP CẦU ĐÁ!', 0x4ade80, 14);
        }
      }
    } else if (eng.takiiro.activateSpatialR()) {
      eng.beginAttack(eng.player, PLAYER_ATTACKS.takiiroSpatialR);
      sound.playUltimateCharge();
      eng.vfx.spawnAuraRing(eng.player.x, eng.player.y - 46, 0x22c55e, 145);
      eng.vfx.spawnAuraRing(eng.player.x, eng.player.y - 46, 0xa855f7, 108);
      eng.pushEvent('takiiro', 'R: KHÔNG GIAN LỰC TRƯỜNG!');
    } else if (eng.takiiro.rCooldown > 0) {
      eng.vfx.spawnFloatingText(
        eng.player.x,
        eng.player.y - 114,
        `LỰC TRƯỜNG [R] HỒI ${eng.takiiro.rCooldown.toFixed(1)}s`,
        0x94a3b8,
        14
      );
    }
  } else if (eng.characterId === 'enader' && eng.player) {
    if (!eng.enader.cityActive) {
      eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 114, 'CẦN BẬT [E] ẢO ẢNH THÀNH PHỐ!', 0x22d3ee, 14);
    } else if (!eng.enader.sniperUnlocked) {
      eng.vfx.spawnFloatingText(eng.player.x, eng.player.y - 114, 'ĐANG DÙNG SÚNG LỤC (BẬT [Q] MỞ SNIPER)', 0x22d3ee, 14);
    } else {
      const nextMode = eng.enader.toggleWeaponMode();
      if (nextMode) {
        if (
          nextMode === 'pistol' &&
          (eng.player.state === 'enaderSniperQ' || eng.player.state === 'enaderSniperFire')
        ) {
          eng.player.currentAttack = null;
          eng.player.state = eng.isFighterGrounded(eng.player) ? 'idle' : 'fall';
        }
        sound.playUiClick();
        eng.vfx.spawnAuraRing(eng.player.x, eng.player.y - 48, nextMode === 'sniper' ? 0xf59e0b : 0x22d3ee, 56);
        eng.vfx.spawnFloatingText(
          eng.player.x,
          eng.player.y - 116,
          nextMode === 'pistol' ? 'R: CHUYỂN SÚNG LỤC!' : 'R: CHUYỂN SNIPER!',
          nextMode === 'pistol' ? 0x22d3ee : 0xfacc15,
          15
        );
        eng.pushEvent(
          'enader',
          nextMode === 'pistol'
            ? 'R: CHUYỂN SÚNG LỤC (NẠP -30% · TỐC +14%)'
            : 'R: CHUYỂN SÚNG TỈA SCOUTER'
        );
      }
    }
  } else if (eng.characterId === 'centone' && eng.player) {
    if (eng.player.currentAttack || eng.player.state === 'dodge' || eng.isPlayerActionLocked(eng.player)) return;
    if (!eng.centone.canCastR()) {
      eng.vfx.spawnFloatingText(
        eng.player.x,
        eng.player.y - 114,
        `HÒA TẤU [R] HỒI ${eng.centone.rCooldown.toFixed(1)}s`,
        0xc084fc,
        14
      );
      return;
    }
    const aim = eng.phase === 'playing' && eng.hasMousePos
      ? eng.getMouseWorldPos()
      : { x: eng.player.x + eng.player.facing * 420, y: eng.player.y - 48 };
    const aimAngle = eng.centone.setAimFromTarget(eng.player.x, eng.player.y - 48, aim.x, aim.y, eng.player.facing);
    const facing: 1 | -1 = Math.abs(aim.x - eng.player.x) > 8 ? (aim.x >= eng.player.x ? 1 : -1) : eng.player.facing;
    if (eng.centone.castOverdriveR(aimAngle, eng.getEffectiveCooldownMult(), eng.stats.heroLevel)) {
      eng.beginAttack(eng.player, PLAYER_ATTACKS.centoneSkillR, facing);
      sound.playSignature('centone', 'skill_q');
      eng.vfx.spawnAuraRing(eng.player.x, eng.player.y - 46, 0x78fff4, 115);
      eng.pushEvent('centone', 'R: ĐẠI HÒA TẤU PHÁ GIÁP · QUÁ TẢI ÂM TẦN!');
    }
  } else if (eng.characterId === 'mscapetank' && eng.player) {
    if (eng.mscapetank.isTankModeActive()) {
      eng.mscapetank.ejectTank(buildMsCapetankCallbacks(eng), 'manual', eng.getEffectiveCooldownMult());
      eng.player.currentAttack = null;
      eng.player.state = eng.isFighterGrounded(eng.player) ? 'idle' : 'fall';
      eng.player.invincibleTimer = Math.max(eng.player.invincibleTimer, 0.35);
      eng.emitHud(true);
    } else {
      const pct = Math.round(eng.mscapetank.getArmorRatio() * 100);
      eng.vfx.spawnFloatingText(
        eng.player.x,
        eng.player.y - 114,
        `GIÁP XE TĂNG ${pct}%`,
        pct <= 35 ? 0xf59e0b : 0x7dd3fc,
        14
      );
    }
  }
}

export function cmdvirtualSkillF(eng: StickmanGameEngine): void {
  if (eng.captureDuel({ kind: 'f' })) return;
  if (eng.isPlayerTimeFrozen()) return;
  if (eng.phase !== 'playing' || eng.paused) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;
  if (eng.characterId === 'ruanguang') startRuanguangLeapF(eng);
  else if (eng.characterId === 'chind') eng.toggleChindPetalRecall();
  else if (eng.characterId === 'juraen') eng.tryJuraenSprint();
  else if (eng.characterId === 'kohano' && eng.player) {
    const mw = eng.hasMousePos
      ? eng.getMouseWorldPos()
      : { x: eng.player.x + eng.player.facing * 260, y: eng.player.y - 48 };
    const dest = eng.kohano.triggerBlink(
      eng.player.x,
      eng.player.y,
      eng.player.facing,
      mw,
      eng.arena.arenaRight - eng.arena.arenaLeft,
      eng.getEffectiveCooldownMult(),
      eng.stats.heroLevel
    );
    if (dest) {
      eng.player.x = dest.x;
      eng.player.facing = dest.facing;
      eng.player.invincibleTimer = Math.max(eng.player.invincibleTimer, 0.2);
      eng.beginAttack(eng.player, PLAYER_ATTACKS.kohanoBlinkF);
      sound.playDash();
      eng.vfx.spawnAuraRing(dest.x, eng.player.y - 46, 0x38bdf8, 52);
      eng.pushEvent('kohano', 'F: TỐC BIẾN!');
    }
  } else if (hasCombatResolve(eng.characterId)) eng.activateCombatResolve();
}
