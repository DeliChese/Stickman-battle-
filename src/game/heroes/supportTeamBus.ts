export const SUPPORT_SHIELD_CAP_RATIO = 0.35;
export const SUPPORT_BOSS_SLOW_PCT = 0.25;
export const SUPPORT_BOSS_MARK_SCALE = 0.7;

export interface SupportSpecMods {
  allyHealPowerPct: number;
  allyShieldPowerPct: number;
  auraRadiusPct: number;
  energySharePct: number;
  guardianMitigationPct: number;
}

export const DEFAULT_SUPPORT_SPEC_MODS: SupportSpecMods = {
  allyHealPowerPct: 0,
  allyShieldPowerPct: 0,
  auraRadiusPct: 0,
  energySharePct: 0,
  guardianMitigationPct: 0,
};

export interface TeamSupportBuffState {
  hasteTimer: number;
  hasteAtkSpeedPct: number;
  hasteMoveSpeedPct: number;
  pileraAuraTimer: number;
  pileraAuraMovePct: number;
  guardianLinkTimer: number;
  guardianRedirectRatio: number;
  guardianMitigationPct: number;
  guardianSourceX: number;
  guardianSourceY: number;
  cleanseFlashTimer: number;
  immortalTimer: number;
}

export function createTeamSupportBuffState(): TeamSupportBuffState {
  return {
    hasteTimer: 0,
    hasteAtkSpeedPct: 0,
    hasteMoveSpeedPct: 0,
    pileraAuraTimer: 0,
    pileraAuraMovePct: 0,
    guardianLinkTimer: 0,
    guardianRedirectRatio: 0,
    guardianMitigationPct: 0,
    guardianSourceX: 0,
    guardianSourceY: 0,
    cleanseFlashTimer: 0,
    immortalTimer: 0,
  };
}

export function stepTeamSupportBuffState(state: TeamSupportBuffState, dt: number): void {
  if (state.hasteTimer > 0) {
    state.hasteTimer = Math.max(0, state.hasteTimer - dt);
    if (state.hasteTimer <= 0) {
      state.hasteAtkSpeedPct = 0;
      state.hasteMoveSpeedPct = 0;
    }
  }
  if (state.pileraAuraTimer > 0) {
    state.pileraAuraTimer = Math.max(0, state.pileraAuraTimer - dt);
    if (state.pileraAuraTimer <= 0) {
      state.pileraAuraMovePct = 0;
    }
  }
  if (state.guardianLinkTimer > 0) {
    state.guardianLinkTimer = Math.max(0, state.guardianLinkTimer - dt);
    if (state.guardianLinkTimer <= 0) {
      state.guardianRedirectRatio = 0;
      state.guardianMitigationPct = 0;
    }
  }
  if (state.cleanseFlashTimer > 0) {
    state.cleanseFlashTimer = Math.max(0, state.cleanseFlashTimer - dt);
  }
  if (state.immortalTimer > 0) {
    state.immortalTimer = Math.max(0, state.immortalTimer - dt);
  }
}

export function applyTeamHaste(
  state: TeamSupportBuffState,
  durationSec: number,
  atkSpeedPct: number,
  moveSpeedPct: number
): void {
  state.hasteTimer = Math.max(state.hasteTimer, durationSec);
  state.hasteAtkSpeedPct = Math.max(state.hasteAtkSpeedPct, atkSpeedPct);
  state.hasteMoveSpeedPct = Math.max(state.hasteMoveSpeedPct, moveSpeedPct);
}

export function computeCappedSupportShieldGrant(
  currentShield: number,
  targetMaxHp: number,
  rawShieldAmount: number,
  allyShieldPowerPct = 0
): { nextShield: number; added: number; cap: number } {
  const cap = Math.max(1, Math.round(targetMaxHp * SUPPORT_SHIELD_CAP_RATIO));
  const scaled = Math.max(0, Math.round(rawShieldAmount * (1 + Math.max(0, allyShieldPowerPct))));
  const nextShield = Math.min(cap, Math.max(currentShield, currentShield + scaled));
  return {
    nextShield,
    added: Math.max(0, nextShield - currentShield),
    cap,
  };
}

export function computeScaledSupportHeal(
  baseHeal: number,
  allyHealPowerPct = 0,
  mapHealMult = 1
): number {
  return Math.max(1, Math.round(baseHeal * (1 + Math.max(0, allyHealPowerPct)) * Math.max(0.25, mapHealMult)));
}

export function computeScaledEnergyTransfer(baseEnergy: number, energySharePct = 0): number {
  return Math.max(1, Math.round(baseEnergy * (1 + Math.max(0, energySharePct))));
}

export function computeScaledAuraRadius(baseRadiusPx: number, auraRadiusPct = 0): number {
  return Math.round(baseRadiusPx * (1 + Math.max(0, auraRadiusPct)));
}

export const SUPPORT_MIN_WEAKEN_MULT = 0.75;

export function clampSupportWeakenMultipliers(
  atkReductionPct: number,
  defReductionPct: number
): { atkMult: number; defMult: number } {
  return {
    atkMult: Math.max(SUPPORT_MIN_WEAKEN_MULT, Math.min(1, Number((1 - atkReductionPct).toFixed(3)))),
    defMult: Math.max(SUPPORT_MIN_WEAKEN_MULT, Math.min(1, Number((1 - defReductionPct).toFixed(3)))),
  };
}

export function resolveGuardianDamageRedirect(
  incomingDamage: number,
  guardianActive: boolean,
  redirectRatio = 0.35,
  guardianMitigationPct = 0
): { allyDamage: number; tankRedirectedDamage: number } {
  if (!guardianActive || incomingDamage <= 1 || redirectRatio <= 0) {
    return { allyDamage: Math.max(0, Math.round(incomingDamage)), tankRedirectedDamage: 0 };
  }
  const safeRatio = Math.max(0, Math.min(0.45, redirectRatio));
  const rawRedirect = incomingDamage * safeRatio;
  const mitigatedRedirect = Math.max(
    1,
    Math.round(rawRedirect * Math.max(0.4, 1 - Math.max(0, guardianMitigationPct)))
  );
  const allyDamage = Math.max(1, Math.round(incomingDamage - rawRedirect));
  return {
    allyDamage,
    tankRedirectedDamage: mitigatedRedirect,
  };
}

export type LiveAllyStance = 'follow' | 'peel' | 'aggressive';

export interface LiveAllyRuntimeState<TFighter = unknown> {
  fighter: TFighter;
  heroId: import('../types').CharacterId;
  side: 'player' | 'opponent';
  shield: number;
  maxShield: number;
  energy: number;
  skillECooldown: number;
  skillQCooldown: number;
  attackCooldown: number;
  dodgeCooldown: number;
  deflectTimer: number;
  decisionTimer: number;
  stance: LiveAllyStance;
  statusLabel: string;
  tankModeTimer: number;
  pylonPulseTimer: number;
  hasteTimer: number;
  comboStep: number;
  comboResetTimer: number;
  alive: boolean;
}

