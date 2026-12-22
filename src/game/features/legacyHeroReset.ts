import type { Fighter } from '../engineTypes';
import type { Vec2 } from '../types';

export interface ChindBlossomDashState {
  startX: number;
  startY: number;
  destX: number;
  destY: number;
  timer: number;
  duration: number;
}

/**
 * Canonical state contract for the 5 Wave-0 legacy heroes (Ronin, Alkone, Denrai, ChinD, Aether)
 * whose timers/flags live directly on `StickmanGameEngine`.
 *
 * Centralizing their reset guarantees zero cross-match, hero-switch, Training, or PvP round leakage.
 */
export interface LegacyWave0HeroState {
  // Ronin
  roninConnected: boolean;
  roninDmgResistTimer: number;
  roninSwordIntent: number;
  roninAimingQTimer: number;
  roninQSwordsFired: boolean;
  roninQAimTarget: Vec2 | null;
  roninQPostFireTimer: number;
  roninSpeedBoostTimer: number;

  // Alkone
  alkoneBloodEdgeTimer: number;
  alkoneBloodRageTimer: number;
  alkoneBloodRageElapsed: number;
  alkoneRageStacks: number;
  alkoneUltConnected: boolean;
  alkoneDaggersCollected: number;
  alkonePrimedStabTimer: number;
  alkoneEyeFlashTimer: number;
  alkoneBasicStrikes: number;
  alkoneOverheatPending: boolean;
  alkoneBlinkCooldown: number;

  // Denrai
  denraiFocusTimer: number;
  denraiRetreatAcc: number;
  denraiAmmo: number;
  denraiReloadTimer: number;
  denraiStealthTimer: number;
  denraiHatGlintTimer: number;
  denraiAimHoldTimer: number;
  highNoonSunsetAlpha: number;
  highNoonDiagonalSlash: number;

  // ChinD
  chindAimTimer: number;
  chindRadarPhase: number;
  chindLockedAngle: number;
  chindFireChainTimer: number;
  chindFireEndX: number;
  chindFireEndY: number;
  chindSubstituteTimer: number;
  chindGrabCooldown: number;
  chindGrabbedEnemy: Fighter | null;
  chindLobbyAutoFireE: boolean;
  chindPetalSlashPendingRetreat: boolean;
  chindPetalSlashHitAny: boolean;
  chindBlossomDash: ChindBlossomDashState | null;
  chindPetalRecallActive: boolean;

  // Aether
  aetherBeamTimer: number;
  aetherBeamAngle: number;
  aetherBeamTickAcc: number;
  aetherBeamHitIds: Set<number>;
  aetherBeamBurstDone: boolean;
  aetherStormTimer: number;
  aetherStormStrikeAcc: number;
  aetherStormCloudAlpha: number;
}

export const DEFAULT_DENRAI_MAX_AMMO = 6;
export const RONIN_Q_UNFIRED_REFUND_REMAINING_RATIO = 0.1;
export const RONIN_Q_MIN_REFUNDED_COOLDOWN = 0.5;

/**
 * Resets every Wave-0 hero timer, counter, lock-on target, and toggle in one canonical pass.
 */
export function resetLegacyWave0HeroState(
  state: LegacyWave0HeroState,
  denraiMaxAmmo = DEFAULT_DENRAI_MAX_AMMO
): void {
  // Ronin
  state.roninConnected = false;
  state.roninDmgResistTimer = 0;
  state.roninSwordIntent = 0;
  state.roninAimingQTimer = 0;
  state.roninQSwordsFired = false;
  state.roninQAimTarget = null;
  state.roninQPostFireTimer = 0;
  state.roninSpeedBoostTimer = 0;

  // Alkone
  state.alkoneBloodEdgeTimer = 0;
  state.alkoneBloodRageTimer = 0;
  state.alkoneBloodRageElapsed = 0;
  state.alkoneRageStacks = 0;
  state.alkoneUltConnected = false;
  state.alkoneDaggersCollected = 0;
  state.alkonePrimedStabTimer = 0;
  state.alkoneEyeFlashTimer = 0;
  state.alkoneBasicStrikes = 0;
  state.alkoneOverheatPending = false;
  state.alkoneBlinkCooldown = 0;

  // Denrai
  state.denraiFocusTimer = 0;
  state.denraiRetreatAcc = 0;
  state.denraiAmmo = denraiMaxAmmo;
  state.denraiReloadTimer = 0;
  state.denraiStealthTimer = 0;
  state.denraiHatGlintTimer = 0;
  state.denraiAimHoldTimer = 0;
  state.highNoonSunsetAlpha = 0;
  state.highNoonDiagonalSlash = 0;

  // ChinD
  state.chindAimTimer = 0;
  state.chindRadarPhase = 0;
  state.chindLockedAngle = 0;
  state.chindFireChainTimer = 0;
  state.chindFireEndX = 0;
  state.chindFireEndY = 0;
  state.chindSubstituteTimer = 0;
  state.chindGrabCooldown = 0;
  state.chindGrabbedEnemy = null;
  state.chindLobbyAutoFireE = false;
  state.chindPetalSlashPendingRetreat = false;
  state.chindPetalSlashHitAny = false;
  state.chindBlossomDash = null;
  state.chindPetalRecallActive = false;

  // Aether
  state.aetherBeamTimer = 0;
  state.aetherBeamAngle = 0;
  state.aetherBeamTickAcc = 0;
  state.aetherBeamHitIds.clear();
  state.aetherBeamBurstDone = false;
  state.aetherStormTimer = 0;
  state.aetherStormStrikeAcc = 0;
  state.aetherStormCloudAlpha = 0;
}

/**
 * Pure audit predicate used by regression tests to verify zero Wave-0 hero state leaked across resets.
 */
export function hasAnyActiveLegacyWave0State(
  state: Readonly<LegacyWave0HeroState>,
  denraiMaxAmmo = DEFAULT_DENRAI_MAX_AMMO
): boolean {
  return (
    state.roninConnected ||
    state.roninDmgResistTimer !== 0 ||
    state.roninSwordIntent !== 0 ||
    state.roninAimingQTimer !== 0 ||
    state.roninQSwordsFired ||
    state.roninQAimTarget !== null ||
    state.roninQPostFireTimer !== 0 ||
    state.roninSpeedBoostTimer !== 0 ||
    state.alkoneBloodEdgeTimer !== 0 ||
    state.alkoneBloodRageTimer !== 0 ||
    state.alkoneBloodRageElapsed !== 0 ||
    state.alkoneRageStacks !== 0 ||
    state.alkoneUltConnected ||
    state.alkoneDaggersCollected !== 0 ||
    state.alkonePrimedStabTimer !== 0 ||
    state.alkoneEyeFlashTimer !== 0 ||
    state.alkoneBasicStrikes !== 0 ||
    state.alkoneOverheatPending ||
    state.alkoneBlinkCooldown !== 0 ||
    state.denraiFocusTimer !== 0 ||
    state.denraiRetreatAcc !== 0 ||
    state.denraiAmmo !== denraiMaxAmmo ||
    state.denraiReloadTimer !== 0 ||
    state.denraiStealthTimer !== 0 ||
    state.denraiHatGlintTimer !== 0 ||
    state.denraiAimHoldTimer !== 0 ||
    state.highNoonSunsetAlpha !== 0 ||
    state.highNoonDiagonalSlash !== 0 ||
    state.chindAimTimer !== 0 ||
    state.chindRadarPhase !== 0 ||
    state.chindLockedAngle !== 0 ||
    state.chindFireChainTimer !== 0 ||
    state.chindFireEndX !== 0 ||
    state.chindFireEndY !== 0 ||
    state.chindSubstituteTimer !== 0 ||
    state.chindGrabCooldown !== 0 ||
    state.chindGrabbedEnemy !== null ||
    state.chindLobbyAutoFireE ||
    state.chindPetalSlashPendingRetreat ||
    state.chindPetalSlashHitAny ||
    state.chindBlossomDash !== null ||
    state.chindPetalRecallActive ||
    state.aetherBeamTimer !== 0 ||
    state.aetherBeamAngle !== 0 ||
    state.aetherBeamTickAcc !== 0 ||
    state.aetherBeamHitIds.size !== 0 ||
    state.aetherBeamBurstDone ||
    state.aetherStormTimer !== 0 ||
    state.aetherStormStrikeAcc !== 0 ||
    state.aetherStormCloudAlpha !== 0
  );
}

/**
 * Ronin Q unfired expiry rule: refunds 90% of remaining Q cooldown (floor 0.5s).
 */
export function computeRoninQCancelRefund(currentSkillQCooldown: number): number {
  return Math.max(
    RONIN_Q_MIN_REFUNDED_COOLDOWN,
    currentSkillQCooldown * RONIN_Q_UNFIRED_REFUND_REMAINING_RATIO
  );
}
