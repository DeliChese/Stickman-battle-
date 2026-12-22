import type { GameMode } from '../types';

/**
 * Canonical fixed-step simulation phase order for `StickmanGameEngine.step`.
 * Preserving this exact order protects PvP LAN determinism, Co-op LAN sync,
 * and secondary-engine HUD suppression.
 */
export const SIMULATION_PIPELINE_PHASES = [
  'clock_and_hitstop',
  'input_and_aim',
  'hero_controllers',
  'physics_and_terrain',
  'enemy_ai_and_squad',
  'combat_and_hazards',
  'mode_coordinator',
  'render_and_vfx',
  'throttled_hud_emit',
] as const;

export type SimulationPipelinePhase = (typeof SIMULATION_PIPELINE_PHASES)[number];

export type SimulationPhaseHandlers = Partial<Record<SimulationPipelinePhase, () => void>>;

export interface SimulationPipelineRunOptions {
  /** Secondary PvP mirror engine must never emit HUD snapshots or mutate primary camera. */
  isSecondary?: boolean;
  /** Skip render/HUD phases during headless catch-up ticks (`draw === false`). */
  draw?: boolean;
}

export const HUD_EMIT_INTERVAL_DEFAULT_SEC = 0.05;
export const HUD_EMIT_INTERVAL_PVP_SEC = 0.08;

/**
 * Returns the canonical HUD snapshot throttle interval (20 Hz PvE, 12.5 Hz PvP LAN).
 */
export function resolveHudEmitInterval(mode: GameMode): number {
  return mode === 'pvp_local' ? HUD_EMIT_INTERVAL_PVP_SEC : HUD_EMIT_INTERVAL_DEFAULT_SEC;
}

/**
 * Evaluates whether the HUD throttle accumulator should emit on this rendered frame.
 */
export function advanceHudEmitThrottle(
  currentAccumulator: number,
  rawDt: number,
  mode: GameMode,
  draw: boolean,
  isSecondary = false
): { nextAccumulator: number; shouldEmit: boolean } {
  if (isSecondary) {
    return { nextAccumulator: currentAccumulator, shouldEmit: false };
  }
  const accumulated = currentAccumulator + rawDt;
  const interval = resolveHudEmitInterval(mode);
  if (draw && accumulated >= interval) {
    return { nextAccumulator: 0, shouldEmit: true };
  }
  return { nextAccumulator: accumulated, shouldEmit: false };
}

/**
 * Executes registered simulation phase handlers in strict deterministic order.
 * Returns the list of phases that actually ran for telemetry/regression assertions.
 */
export function runOrderedSimulationPhases(
  handlers: SimulationPhaseHandlers,
  options: SimulationPipelineRunOptions = {}
): SimulationPipelinePhase[] {
  const isSecondary = options.isSecondary ?? false;
  const draw = options.draw ?? true;
  const executed: SimulationPipelinePhase[] = [];

  for (const phase of SIMULATION_PIPELINE_PHASES) {
    if (phase === 'throttled_hud_emit' && (isSecondary || !draw)) {
      continue;
    }
    const handler = handlers[phase];
    if (handler) {
      handler();
      executed.push(phase);
    }
  }

  return executed;
}

/**
 * Validates that a phase sequence matches a strictly ordered subsequence of
 * `SIMULATION_PIPELINE_PHASES` (guards against accidental phase inversions).
 */
export function isValidSimulationPhaseOrder(phases: readonly SimulationPipelinePhase[]): boolean {
  let lastIndex = -1;
  for (const phase of phases) {
    const idx = SIMULATION_PIPELINE_PHASES.indexOf(phase);
    if (idx === -1 || idx <= lastIndex) return false;
    lastIndex = idx;
  }
  return true;
}
