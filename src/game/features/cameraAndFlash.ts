import type { Graphics } from 'pixi.js';
import type { CharacterId, FighterState, Vec2 } from '../types';
import { defaultGameplayZoom } from './minimap';
import { AODAWA_BASIC, AODAWA_E } from '../heroes/aodawa';
import { ACHIKO_Q } from '../heroes/achiko';
import { JURAEN_E_VISION_MULT } from '../heroes/juraen';
import { HUYIYANG_Q_VISION } from '../heroes/huyiyang';
import { DENRAI_E, DENRAI_Q } from '../heroes/denrai';
import { TAKIIRO_CONFIG, drawTakiiroUltHudOverlay } from '../heroes/takiiro';
import { ENADER_CONFIG, drawEnaderCityHudOverlay } from '../heroes/enader';
import { MUJINKAFU_Q_DRAW_DURATION } from '../heroes/mujinkafu';
import { CHRONOS_TIME_STOP_SECONDS } from '../heroes/chronos';
import { ZHIMING_Q_DRAW_DURATION } from '../heroes/zhiming';

export interface CameraFocusInput {
  phase: 'lobby' | 'playing' | 'gameover' | 'victory';
  soloLobby: boolean;
  lobbyCamX: number;
  groundY: number;
  playerX: number;
  playerY: number;
  playerFacing: 1 | -1;
  finisherActive: boolean;
  finisherTargetX: number;
  finisherTargetY: number;
  nearestEnemyX: number | null;
  cinematicFocusWeight: number;
}

export function resolveCameraFocus(input: CameraFocusInput): { focusX: number; focusY: number } {
  let focusX = input.playerX + input.playerFacing * 50;
  let focusY: number;

  if (input.phase === 'lobby') {
    if (input.soloLobby) {
      focusX = input.playerX;
      focusY = input.groundY - 94;
    } else {
      focusX = input.lobbyCamX;
      focusY = input.groundY - 110;
    }
    return { focusX, focusY };
  }

  if (input.finisherActive) {
    return {
      focusX: input.finisherTargetX,
      focusY: input.finisherTargetY - 68,
    };
  }

  if (input.nearestEnemyX !== null && Math.abs(input.nearestEnemyX - input.playerX) < 580) {
    focusX = input.playerX * 0.68 + input.nearestEnemyX * 0.32;
  }
  const airLift = Math.max(0, input.groundY - input.playerY) * 0.34;
  focusY = input.groundY - 125 - airLift;

  if (input.cinematicFocusWeight > 0.005) {
    focusX = focusX + (input.playerX - focusX) * input.cinematicFocusWeight;
    focusY = focusY + (input.playerY - 78 - focusY) * input.cinematicFocusWeight;
  }

  return { focusX, focusY };
}

export interface CameraTargetZoomInput {
  phase: 'lobby' | 'playing' | 'gameover' | 'victory';
  soloLobby: boolean;
  showcaseMode: boolean;
  screenWidth: number;
  screenHeight: number;
  baseScale: number;
  targetZoom: number;
  characterId: CharacterId;
  playerState: FighterState;
  finisherActive: boolean;
  aodawaLeaping: boolean;
  juraenWideE: boolean;
  achikoWideQ: boolean;
  roninWideQ: boolean;
  huyiyangWideView: boolean;
  denraiFocusActive: boolean;
  denraiStealthActive: boolean;
  takayoVisionBoost: boolean;
  aetherStormActive: boolean;
  takiiroUltVisionActive: boolean;
  msCapetankWideTank?: boolean;
  ruanguangWideF?: boolean;
}

export function resolveCameraTargetZoom(input: CameraTargetZoomInput): number {
  let effectiveTargetZoom = input.targetZoom;

  if (input.soloLobby) {
    effectiveTargetZoom =
      Math.min(input.screenHeight / (input.showcaseMode ? 540 : 345), input.screenWidth / 500) /
      input.baseScale;
  } else if (input.phase === 'playing') {
    if (input.finisherActive) {
      effectiveTargetZoom = 1.32;
    } else {
      if (input.playerState === 'aodawaSkillE' && input.aodawaLeaping) {
        effectiveTargetZoom /= AODAWA_E.vision;
      }
      if (input.characterId === 'juraen' && input.juraenWideE) {
        effectiveTargetZoom /= JURAEN_E_VISION_MULT;
      }
      if (input.characterId === 'achiko' && input.achikoWideQ) {
        effectiveTargetZoom = Math.min(effectiveTargetZoom, 1 / ACHIKO_Q.widerView);
      }
      if (input.characterId === 'ronin' && input.roninWideQ) {
        effectiveTargetZoom = Math.min(effectiveTargetZoom, 0.71);
      }
      if (input.huyiyangWideView) {
        effectiveTargetZoom /= HUYIYANG_Q_VISION;
      }
      if (input.characterId === 'denrai') {
        const vision = Math.max(
          input.denraiFocusActive ? 1.3 : 1,
          input.denraiStealthActive ? DENRAI_E.vision : 1,
          input.playerState === 'denraiHighNoon' ? DENRAI_Q.vision : 1
        );
        effectiveTargetZoom = Math.min(effectiveTargetZoom, 1 / vision);
      }
      if (input.characterId === 'takayo' && input.takayoVisionBoost && !input.aetherStormActive) {
        effectiveTargetZoom = Math.min(effectiveTargetZoom, 0.82);
      }
      if (input.characterId === 'mscapetank' && input.msCapetankWideTank) {
        effectiveTargetZoom /= 1.6;
      }
      if (input.characterId === 'ruanguang' && input.ruanguangWideF) {
        effectiveTargetZoom /= 1.3;
      }
    }
  }

  if (input.phase !== 'lobby') {
    effectiveTargetZoom = defaultGameplayZoom(effectiveTargetZoom);
  }
  if (input.characterId === 'aodawa' && input.phase === 'playing') {
    effectiveTargetZoom /= AODAWA_BASIC.vision;
  }
  if (input.characterId === 'takiiro' && input.phase === 'playing' && !input.takiiroUltVisionActive) {
    effectiveTargetZoom /= TAKIIRO_CONFIG.defaultVisionMult;
  }
  if (input.phase === 'playing') {
    if (input.characterId === 'ruanguang') {
      effectiveTargetZoom /= 1.1;
    } else if (input.characterId === 'onukatome') {
      effectiveTargetZoom /= 1.2;
    } else if (input.characterId === 'mogolle') {
      effectiveTargetZoom /= 1.1;
    }
  }

  return effectiveTargetZoom;
}

export function clampCameraForExpandedVision(
  camX: number,
  screenWidth: number,
  zoom: number,
  arenaLeft: number,
  arenaRight: number
): number {
  const arenaW = arenaRight - arenaLeft;
  const halfViewW = (screenWidth * 0.5) / Math.max(0.1, zoom);
  if (halfViewW * 2 >= arenaW) {
    return (arenaLeft + arenaRight) * 0.5;
  }
  return Math.max(arenaLeft + halfViewW, Math.min(arenaRight - halfViewW, camX));
}

export interface WorldTransformSnapshot {
  x: number;
  y: number;
  pivotX: number;
  pivotY: number;
  scaleX: number;
  rotation: number;
}

export function computeWorldToScreenPoint(
  wx: number,
  wy: number,
  world: WorldTransformSnapshot
): Vec2 {
  const zoom = world.scaleX || 1;
  const dx = wx - world.pivotX;
  const dy = wy - world.pivotY;
  const cos = Math.cos(world.rotation);
  const sin = Math.sin(world.rotation);
  return {
    x: world.x + (dx * cos - dy * sin) * zoom,
    y: world.y + (dx * sin + dy * cos) * zoom,
  };
}

export interface ScreenFlashRenderInput {
  rawDt: number;
  clock: number;
  phase: 'lobby' | 'playing' | 'gameover' | 'victory';
  characterId: CharacterId;
  secondary: boolean;
  ultimateDimAlpha: number;
  cinematicFlashAlpha: number;
  cinematicFlashColor: number;
  enaderVisionDivisor: number;
  takiiroVisionDivisor: number;
  mujinkafuDrawingQ: boolean;
  mujinkafuDrawTimer: number;
  chronosTimeStopped: boolean;
  chronosTimeStopTimer: number;
  zhimingDrawingQ: boolean;
  zhimingDrawTimer: number;
  zhimingGreatDragonActive: boolean;
  highNoonSunsetAlpha: number;
  screenFlashAlpha: number;
  screenFlashColor: number;
  renderStyleFinisherOverlay: (g: Graphics, w: number, h: number) => void;
  virtualAimReticle: {
    playerPos: Vec2;
    aimWorld: Vec2;
    accentColor: number;
    world: WorldTransformSnapshot;
  } | null;
}

export interface ScreenFlashDecayResult {
  nextUltimateDimAlpha: number;
  nextHighNoonSunsetAlpha: number;
  nextScreenFlashAlpha: number;
}

export function renderScreenFlashOverlays(
  g: Graphics,
  w: number,
  h: number,
  input: ScreenFlashRenderInput
): ScreenFlashDecayResult {
  g.clear();

  let nextUltimateDimAlpha = input.ultimateDimAlpha;
  if (nextUltimateDimAlpha > 0.01) {
    g.rect(0, 0, w, h).fill({ color: 0x05020a, alpha: nextUltimateDimAlpha });
    nextUltimateDimAlpha = Math.max(0, nextUltimateDimAlpha - input.rawDt * 1.15);
  }

  if (input.cinematicFlashAlpha > 0.005) {
    g.rect(0, 0, w, h).fill({
      color: input.cinematicFlashColor,
      alpha: input.cinematicFlashAlpha,
    });
  }

  if (input.phase === 'playing' && input.characterId === 'enader' && input.enaderVisionDivisor > 1.01) {
    const visionAlpha = Math.max(
      0,
      Math.min(1, (input.enaderVisionDivisor - 1) / (ENADER_CONFIG.cityVisionZoomDivisor - 1))
    );
    drawEnaderCityHudOverlay(g, w, h, visionAlpha, input.clock);
  }

  if (input.phase === 'playing' && input.characterId === 'takiiro' && input.takiiroVisionDivisor > 1.01) {
    const visionAlpha = Math.max(
      0,
      Math.min(1, (input.takiiroVisionDivisor - 1) / (TAKIIRO_CONFIG.qVisionZoomDivisor - 1))
    );
    drawTakiiroUltHudOverlay(g, w, h, visionAlpha, input.clock);
  }

  if (input.characterId === 'mujinkafu' && input.mujinkafuDrawingQ) {
    g.rect(0, 0, w, h).fill({ color: 0x05060a, alpha: 0.52 });
    g.rect(14, 14, w - 28, h - 28).stroke({ width: 3, color: 0xf8fafc, alpha: 0.85 });
    const frac = Math.max(0, Math.min(1, input.mujinkafuDrawTimer / MUJINKAFU_Q_DRAW_DURATION));
    g.rect(18, 18, (w - 36) * frac, 5).fill({ color: 0xffffff, alpha: 0.94 });
  }

  if (input.characterId === 'chronos' && input.chronosTimeStopped) {
    g.rect(0, 0, w, h).fill({ color: 0x081a2c, alpha: 0.32 });
    g.rect(14, 14, w - 28, h - 28).stroke({ width: 3, color: 0xfbbf24, alpha: 0.72 });
    const frac = Math.max(0, Math.min(1, input.chronosTimeStopTimer / CHRONOS_TIME_STOP_SECONDS));
    g.rect(18, 18, (w - 36) * frac, 5).fill({ color: 0x38bdf8, alpha: 0.92 });
  }

  if (input.characterId === 'zhiming' && input.zhimingDrawingQ) {
    g.rect(0, 0, w, h).fill({ color: 0x1a0804, alpha: 0.42 });
    g.rect(14, 14, w - 28, h - 28).stroke({ width: 3, color: 0xfacc15, alpha: 0.88 });
    const frac = Math.max(0, Math.min(1, input.zhimingDrawTimer / ZHIMING_Q_DRAW_DURATION));
    g.rect(18, 18, (w - 36) * frac, 5).fill({ color: 0xf97316, alpha: 0.95 });
  } else if (input.characterId === 'zhiming' && input.zhimingGreatDragonActive) {
    g.rect(0, 0, w, h).fill({ color: 0x0c0402, alpha: 0.3 });
  }

  let nextHighNoonSunsetAlpha = input.highNoonSunsetAlpha;
  if (nextHighNoonSunsetAlpha > 0.01) {
    g.rect(0, 0, w, h).fill({ color: 0x451205, alpha: nextHighNoonSunsetAlpha * 0.58 });
    const barH = h * 0.1 * Math.min(1, nextHighNoonSunsetAlpha * 2.2);
    g.rect(0, 0, w, barH).fill({ color: 0x050308, alpha: 0.92 });
    g.rect(0, h - barH, w, barH).fill({ color: 0x050308, alpha: 0.92 });
    nextHighNoonSunsetAlpha = Math.max(0, nextHighNoonSunsetAlpha - input.rawDt * 0.52);
  }

  let nextScreenFlashAlpha = input.screenFlashAlpha;
  if (nextScreenFlashAlpha > 0.01) {
    g.rect(0, 0, w, h).fill({ color: input.screenFlashColor, alpha: nextScreenFlashAlpha });
    nextScreenFlashAlpha = Math.max(0, nextScreenFlashAlpha - input.rawDt * 2.4);
  }

  input.renderStyleFinisherOverlay(g, w, h);

  if (!input.secondary && input.phase === 'playing' && input.virtualAimReticle) {
    const { playerPos, aimWorld, accentColor, world } = input.virtualAimReticle;
    const from = computeWorldToScreenPoint(playerPos.x, playerPos.y - 52, world);
    const to = computeWorldToScreenPoint(aimWorld.x, aimWorld.y, world);
    g.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: 3, color: accentColor, alpha: 0.72 });
    g.circle(to.x, to.y, 18).stroke({ width: 2.5, color: accentColor, alpha: 0.92 });
    g.circle(to.x, to.y, 5).fill({ color: 0xffffff, alpha: 0.95 });
  }

  return {
    nextUltimateDimAlpha,
    nextHighNoonSunsetAlpha,
    nextScreenFlashAlpha,
  };
}
