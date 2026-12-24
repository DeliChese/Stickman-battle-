import { isLegendaryRescueHeroId } from './rescueMode';
import { fireRuanguangDiveF } from '../heroes/legendaryHeroes';
import type { StickmanGameEngine } from '../engine';
import type { Vec2 } from '../types';
import { PLAYER_ATTACKS } from '../attacks';
import { sound } from '../audio';
import { ARENA_CENTER_X, MIN_AIR_Y } from '../engineTypes';
import { roninStroke } from '../rig/roninPoses';
import type { DuelControl } from './localPvpDuel';
import { minimapEnemies, type MinimapSnapshot } from './minimap';

export function buildMinimapSnapshot(eng: StickmanGameEngine): MinimapSnapshot {
  const voidMode = eng.terrain.isVoidFloatingMode();
  const screen = eng.app?.screen ?? eng.sharedScreen;
  const scale = eng.world.scale.x || 1;
  return {
    visible: eng.minimapVisible, left: eng.arena.arenaLeft, right: eng.arena.arenaRight,
    top: 0, bottom: eng.arena.groundY + 290,
    player: {
      x: eng.player?.x ?? ARENA_CENTER_X,
      y: eng.player?.y ?? eng.arena.groundY,
      facing: eng.player?.facing ?? 1,
      stealthed: eng.isPlayerStealthed(),
    },
    ...(eng.coopCombat?.active && eng.coopAlly
      ? {
          ally: {
            x: eng.coopAlly.x,
            y: eng.coopAlly.y,
            facing: eng.coopAlly.facing,
            downed: eng.coopCombat.partnerDowned,
          },
        }
      : {}),
    enemies: minimapEnemies(eng.enemies.filter((f) => !eng.isDenraiHiddenFromViewer(f))),
    surfaces: voidMode
      ? eng.terrain.voidRocks.rocks.map((r) => ({ x: r.x - r.width / 2, y: r.y + r.dipOffset, width: r.width }))
      : [{ x: eng.arena.arenaLeft, y: eng.arena.groundY, width: eng.arena.arenaRight - eng.arena.arenaLeft },
        ...eng.terrain.platforms.map((p) => ({ x: p.x, y: p.y, width: p.width }))],
    camera: screen ? { x: eng.camX - eng.world.position.x / scale, y: eng.camY - eng.world.position.y / scale,
      width: screen.width / scale, height: screen.height / scale } : null,
  };
}

export function captureDuelInput(eng: StickmanGameEngine, c: DuelControl): boolean {
  return eng.phase === 'playing' && !!eng.duelSession?.capture(c);
}

export function inpreplayDuelControl(eng: StickmanGameEngine, c: DuelControl): void {
  if (eng.isPlayerTimeFrozen() && c.kind !== 'key' && c.kind !== 'move' && c.kind !== 'aim' &&
      !(c.kind === 'pointer' && c.op !== 'press')) return;
  switch (c.kind) {
    case 'key': {
      if (c.down) applyKeyDownInput(eng, c.code);
      else applyKeyUpInput(eng, c.code);
      break;
    }
    case 'pointer': {
      eng.syncMouseScreenFromWorld({ x: c.x, y: c.y });
      if (c.op === 'move') extendDuelStrokeInput(eng);
      else if (c.op === 'press') pressPointerInput(eng, c.button);
      else releasePointerInput(eng, c.button);
      break;
    }
    case 'move': eng.setVirtualMove(c.x, c.y); break;
    case 'aim': eng.setVirtualAim(c.x, c.y, c.active); break;
    case 'attack': eng.virtualAttack(c.x, c.y); break;
    case 'jump': eng.virtualJump(); break;
    case 'deflect': eng.virtualDeflect(); break;
    case 'dodge': eng.virtualDodge(c.x, c.y); break;
    case 'eDown': eng.virtualSkillEDown(c.x, c.y); break;
    case 'eUp': eng.virtualSkillEUp(c.x, c.y); break;
    case 'q': eng.virtualSkillQ(c.x, c.y); break;
    case 'r': eng.virtualSkillR(); break;
    case 'f': eng.virtualSkillF(); break;
  }
}

export function inphandleKeyDown(eng: StickmanGameEngine, e: KeyboardEvent): void {
  const code = e.code;
  const target = e.target;
  if (typeof HTMLElement !== 'undefined' && target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
      target.closest('dialog[open]') ||
      (eng.phase === 'lobby' && (code === 'Enter' || code === 'Space') &&
        target.closest('button, summary')))) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
    e.preventDefault();
  }

  if (e.repeat) return;
  if (code === 'KeyM') { eng.toggleMinimap(); return; }
  if (code === 'KeyN') { eng.toggleMute(); return; }
  if (code === 'Escape' && eng.mode === 'pvp_local' && eng.phase === 'playing' && eng.duelSession &&
    !eng.duelSession.applying &&
    (eng.duelSession.paused || (!eng.isAodawaPlacing() && !eng.huyiyang.chargeStanceActive))) {
    eng.setPaused(!eng.duelSession.paused);
    return;
  }
  if (captureDuelInput(eng, { kind: 'key', code, down: true })) return;
  applyKeyDownInput(eng, code);
}

export function applyKeyDownInput(eng: StickmanGameEngine, code: string): void {
  eng.keys.add(code);
  if (eng.isPlayerTimeFrozen()) return;

  if (code === 'KeyT') {
    eng.toggleRig();
    return;
  }
  if (code === 'Escape') {
    if (eng.phase === 'playing' && !eng.paused && eng.isAodawaPlacing()) {
      eng.cancelAodawaAim();
      return;
    }
    if (eng.phase === 'playing' && !eng.paused && eng.characterId === 'huyiyang' && eng.huyiyang.chargeStanceActive) {
      eng.cancelHuyiyangChargeQ(true);
      return;
    }
    if (eng.phase === 'playing' && eng.mode !== 'pvp_local') eng.setPaused(!eng.paused);
    return;
  }

  if (eng.phase === 'lobby' && code === 'Enter') {
    eng.startGame();
    return;
  }
  if (eng.phase === 'gameover' && (code === 'Enter' || code === 'Space')) {
    if (eng.mode !== 'pvp_local') {
      eng.restartGame();
    }
    return;
  }
  if (eng.phase !== 'playing' || eng.paused) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;

  if (code === 'Digit1' || code === 'Digit2') {
    eng.switchPartyHero(code === 'Digit1' ? 1 : 2);
    return;
  }
  if (code === 'KeyJ') {
    if (eng.hitstopTimer > 0) eng.combatFeel.queueInput('attack');
    else eng.tryPlayerAttack();
  } else if (code === 'KeyK' || code === 'KeyC') {
    if (eng.hitstopTimer > 0) eng.combatFeel.queueInput('deflect');
    else eng.tryDeflect();
  } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
    if (eng.hitstopTimer > 0 && !(eng.characterId === 'ronin' && eng.player.currentAttack && roninStroke(eng.player.currentAttack.state))) eng.combatFeel.queueInput('dodge');
    else eng.tryDodge();
  } else if (code === 'KeyE') {
    if (eng.characterId === 'gnyx') {
      eng.gnyx.beginHoldE(eng.skillECooldown, eng.phase);
    } else if (eng.characterId === 'tfuneon') {
      if (eng.player) {
        if (eng.isAirborne(eng.player)) {
          eng.trySkillE();
        } else {
          eng.tfuneon.holdingE = true;
          eng.tfuneon.holdETimer = 0;
        }
      }
    } else {
      eng.trySkillE();
    }
  } else if (code === 'KeyQ') {
    eng.trySkillQ();
  } else if (code === 'KeyR') {
    if (eng.characterId === 'chind') eng.tryChindGrabThrow();
    else if (eng.characterId === 'alkone') eng.tryAlkoneBlinkToDagger();
    else if (eng.characterId === 'juraen') eng.tryJuraenTransform();
    else if (eng.characterId === 'mujinkafu') eng.tryMujinkafuSheathe();
    else if (eng.characterId === 'tfuneon' && eng.player) {
      if (eng.tfuneon.isFortifying()) {
        eng.tfuneon.stopFortify();
        if (eng.player.state === 'tfuneonFortifyE') {
          eng.player.currentAttack = null;
          eng.player.state = 'idle';
        }
      } else {
        const mw = eng.hasMousePos ? eng.getMouseWorldPos() : { x: eng.player.x + eng.player.facing * 260, y: eng.player.y - 48 };
        eng.tfuneon.startFortify(eng.buildTFuneonCtx(mw));
        eng.beginAttack(eng.player, PLAYER_ATTACKS.tfuneonFortifyE);
      }
    } else if (eng.characterId === 'zhiming' && eng.zhiming.drawingQ) {
      const mw = eng.hasMousePos ? eng.getMouseWorldPos() : { x: eng.player.x + eng.player.facing * 320, y: eng.player.y - 60 };
      eng.zhiming.finalizeDrawQ(eng.buildZhiMingCtx(mw), false);
    } else if (eng.characterId === 'gnyx') {
      eng.gnyx.toggleMode(
        (x, y, t, c, s) => eng.vfx.spawnFloatingText(x, y, t, c, s),
        (label) => eng.pushEvent('gnyx', label)
      );
    } else if (
      isLegendaryRescueHeroId(eng.characterId) ||
      eng.characterId === 'kohano' ||
      eng.characterId === 'takiiro' ||
      eng.characterId === 'enader' ||
      eng.characterId === 'centone'
    ) {
      eng.virtualSkillR();
    }
  } else if (code === 'KeyF') {
    eng.coopKeyFDown = true;
    eng.virtualSkillF();
  } else if (code === 'KeyX') {
    eng.tryFinisher();
  } else if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') {
    eng.tryJump();
  }
}

export function inphandleKeyUp(eng: StickmanGameEngine, e: KeyboardEvent): void {
  if (e.code === 'KeyM' || e.code === 'KeyN') return;
  if (captureDuelInput(eng, { kind: 'key', code: e.code, down: false })) return;
  applyKeyUpInput(eng, e.code);
}

export function applyKeyUpInput(eng: StickmanGameEngine, code: string): void {
  eng.keys.delete(code);
  if (code === 'KeyF') eng.coopKeyFDown = false;
  if (eng.isPlayerTimeFrozen()) {
    if (code === 'KeyE') {
      eng.tfuneon.holdingE = false;
      eng.gnyx.holdingE = false;
    }
    return;
  }
  if (code === 'KeyE' && eng.characterId === 'tfuneon' && eng.tfuneon.holdingE && eng.player) {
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
  }
  if (code === 'KeyE' && eng.characterId === 'gnyx' && eng.gnyx.holdingE && eng.player) {
    const gnyxMaxE = 6.0 * eng.getEffectiveCooldownMult();
    const didCast = eng.gnyx.releaseHoldE(
      eng.player.x,
      eng.player.y,
      eng.hasMousePos
        ? eng.getMouseWorldPos()
        : { x: eng.player.x + eng.player.facing * 320, y: eng.arena.groundY - 10 },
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

export function inphandleMouseMove(eng: StickmanGameEngine, e: MouseEvent): void {
  if (!eng.app) return;
  if (capturePointerInput(eng, 'move', e.clientX, e.clientY)) return;
  const rect = eng.app.canvas.getBoundingClientRect();
  eng.mouseScreenX = e.clientX - rect.left;
  eng.mouseScreenY = e.clientY - rect.top;
  eng.hasMousePos = true;
  extendDuelStrokeInput(eng);
}

export function extendDuelStrokeInput(eng: StickmanGameEngine): void {
  if (eng.characterId === 'mujinkafu' && eng.mujinkafu.drawingQ && eng.leftMouseDown) {
    eng.mujinkafu.extendDrawStroke(eng.getMouseWorldPos());
  }
  if (eng.characterId === 'zhiming' && eng.zhiming.drawingQ && eng.leftMouseDown) {
    eng.zhiming.onPointerMoveQ(eng.getMouseWorldPos());
  }
}

export function capturePointerInput(eng: StickmanGameEngine, op: 'move' | 'press' | 'release', x: number, y: number, button = 0): boolean {
  if (!eng.duelSession || !eng.app) return false;
  const rect = eng.app.canvas.getBoundingClientRect();
  const pt = screenToWorldPos(eng, x - rect.left, y - rect.top, false);
  return captureDuelInput(eng, { kind: 'pointer', op, button, ...pt });
}

export function inpgetMouseWorldPos(eng: StickmanGameEngine, clampToArena = true): Vec2 {
  if (eng.duelSession && eng.duelAim) {
    const { x, y } = eng.duelAim;
    return { x: clampToArena ? Math.max(55, Math.min(eng.arena.arenaRight - 55, x)) : x, y };
  }
  const point = screenToWorldPos(eng, eng.mouseScreenX, eng.mouseScreenY, clampToArena);
  if (eng.campaignJourney?.active) point.x = eng.campaignJourney.constrainX(point.x, 55);
  return point;
}

export function screenToWorldPos(eng: StickmanGameEngine, x: number, y: number, clampToArena: boolean): Vec2 {
  const zoom = eng.world.scale.x || 1;
  const dx = (x - eng.world.x) / zoom;
  const dy = (y - eng.world.y) / zoom;
  const cos = Math.cos(-eng.world.rotation);
  const sin = Math.sin(-eng.world.rotation);
  const wx = eng.world.pivot.x + dx * cos - dy * sin;
  const wy = eng.world.pivot.y + dx * sin + dy * cos;
  return {
    x: clampToArena ? Math.max(eng.arena.arenaLeft + 55, Math.min(eng.arena.arenaRight - 55, wx)) : wx,
    y: Math.max(MIN_AIR_Y + 25, Math.min(eng.arena.groundY - 4, wy)),
  };
}

export function inphandleMouseDown(eng: StickmanGameEngine, e: MouseEvent): void {
  if (capturePointerInput(eng, 'press', e.clientX, e.clientY, e.button)) return;
  if (eng.phase !== 'playing' || eng.paused) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;
  if (eng.app) {
    const rect = eng.app.canvas.getBoundingClientRect();
    eng.mouseScreenX = e.clientX - rect.left;
    eng.mouseScreenY = e.clientY - rect.top;
    eng.hasMousePos = true;
  }
  pressPointerInput(eng, e.button);
}

export function pressPointerInput(eng: StickmanGameEngine, button: number): void {
  if (eng.isPlayerTimeFrozen()) return;
  if (eng.mode === 'pvp_local' && eng.pvpSync.isInputLocked()) return;
  if (button === 0 && eng.characterId === 'ruanguang' && eng.player?.ruanguangFState === 'leap') {
    fireRuanguangDiveF(eng, eng.getMouseWorldPos(false));
    return;
  }
  if (button === 0 && eng.characterId === 'moutte' && (eng.moutte.lockRemaining > 0
    ? eng.fireMoutteQ() : eng.moutte.aiming && eng.lockMoutteTarget(eng.getMouseWorldPos(false)))) return;
  if (eng.isAodawaPlacing()) {
    if (button === 0) eng.trySonLamAction('aodawa', 'basic', eng.getMouseWorldPos(false));
    if (button === 2) eng.cancelAodawaAim();
    return;
  }
  if (eng.characterId === 'mujinkafu' && eng.mujinkafu.drawingQ) {
    if (button === 0) {
      eng.leftMouseDown = true;
      eng.mujinkafu.beginDrawStroke(eng.getMouseWorldPos());
    } else if (button === 2) {
      eng.tryMujinkafuSheathe();
    }
    return;
  }
  if (eng.characterId === 'zhiming' && eng.zhiming.drawingQ) {
    if (button === 0) {
      eng.leftMouseDown = true;
      eng.zhiming.onPointerDownQ(eng.getMouseWorldPos());
    } else if (button === 2) {
      eng.zhiming.finalizeDrawQ(eng.buildZhiMingCtx(eng.getMouseWorldPos()), false);
    }
    return;
  }
  if (eng.characterId === 'huyiyang' && eng.huyiyang.chargeStanceActive) {
    if (button === 0) {
      eng.leftMouseDown = true;
      eng.huyiyang.beginChargeHold();
    } else if (button === 2) {
      eng.cancelHuyiyangChargeQ(true);
    }
    return;
  }
  if (button === 0) {
    eng.leftMouseDown = true;
    if (eng.hitstopTimer > 0) eng.combatFeel.queueInput('attack');
    else eng.tryPlayerAttack(eng.getMouseWorldPos());
  } else if (button === 2) {
    if (eng.characterId === 'chind' && eng.sakuraPetals.length > 0) {
      eng.performChindPetalBlinkToPetal(eng.getMouseWorldPos());
    } else if (eng.hitstopTimer > 0) {
      eng.combatFeel.queueInput('deflect');
    } else {
      eng.tryDeflect();
    }
  }
}

export function inphandleMouseUp(eng: StickmanGameEngine, e: MouseEvent): void {
  if (capturePointerInput(eng, 'release', e.clientX, e.clientY, e.button)) return;
  releasePointerInput(eng, e.button);
}

export function releasePointerInput(eng: StickmanGameEngine, button: number): void {
  if (button === 0) {
    eng.leftMouseDown = false;
    if (eng.isPlayerTimeFrozen()) return;
    if (eng.characterId === 'mujinkafu' && eng.mujinkafu.drawingQ) {
      eng.mujinkafu.endDrawStroke();
    }
    if (eng.characterId === 'zhiming' && eng.zhiming.drawingQ) {
      eng.zhiming.onPointerUpQ();
    }
    if (eng.characterId === 'huyiyang' && eng.huyiyang.chargeStanceActive && eng.huyiyang.isHoldingCharge) {
      eng.releaseHuyiyangChargedQ();
    }
  }
}
