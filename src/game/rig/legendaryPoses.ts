import type { LegendaryHeroId } from '../features/rescueMode';
import type { BonePose, FighterState } from '../types';
import { clamp, createNeutralPose } from './poseMath';

/**
 * Bespoke skeleton animation rig for the 4 Legendary Rescue Heroes:
 * - RuanGuang (Solar Halberd sovereign — ranged solar beam thrusts, meteor dash, solar domain)
 * - Onu-Katome (Eclipse Longbow — true raised-arm archery draw & release, backstep volley)
 * - Mogolle (Astral Codex — levitating cosmic mage casting, twin-hand prism, supernova ascent)
 * - Shurunji (Phantom Twinblades — low predatory crouch, alternating X-slashes, shadow dash)
 *
 * Rig angle convention (solveSkeleton in src/game/rig.ts):
 *   0 = straight down (+y), +PI/2 (+1.57) = straight forward, +PI (+3.14) = straight up (-y), -PI/2 = backward.
 */
export function evaluateLegendaryPose(
  stance: LegendaryHeroId,
  state: FighterState,
  norm: number,
  animClock: number,
  vy: number
): BonePose | null {
  if (
    state === 'hit' ||
    state === 'knockback' ||
    state === 'getup' ||
    state === 'stunned' ||
    state === 'dodge' ||
    state === 'block' ||
    state === 'impaled' ||
    state === 'grabbed' ||
    state === 'thrown' ||
    state === 'death'
  ) {
    return null;
  }

  const pose = createNeutralPose();
  pose.bladeLenL = 0;
  pose.bladeLenR = 0;
  const breathe = Math.sin(animClock * 3.4);
  const runCycle = animClock * 11.5;
  const castCurve = Math.sin(Math.PI * clamp(norm, 0, 1));

  // ==================== 1. RUANGUANG (SOLAR HALBERD SOVEREIGN) ====================
  if (stance === 'ruanguang') {
    if (state === 'idle') {
      return {
        ...pose,
        hipY: 1.5 + breathe * 1.4,
        torso: 0.06,
        head: -0.05,
        upperLegL: -0.44,
        lowerLegL: -0.14,
        upperLegR: 0.56,
        lowerLegR: -0.34,
        upperArmR: 0.86 + breathe * 0.04,
        lowerArmR: 0.92 - breathe * 0.03,
        upperArmL: 0.42,
        lowerArmL: 0.78,
      };
    }
    if (state === 'run') {
      const s = Math.sin(runCycle);
      const c = Math.cos(runCycle);
      return {
        ...pose,
        hipY: 4 + Math.abs(c) * 3.2,
        torso: 0.34,
        head: -0.22,
        upperLegL: s * 0.85,
        lowerLegL: -Math.max(0, -c) * 1.05 - 0.15,
        upperLegR: -s * 0.85,
        lowerLegR: -Math.max(0, c) * 1.05 - 0.15,
        upperArmR: -0.62 + s * 0.15,
        lowerArmR: 0.65,
        upperArmL: 0.85 - s * 0.25,
        lowerArmL: 0.62,
      };
    }
    if (state === 'jump' || state === 'fall') {
      const rising = vy < 0;
      return {
        ...pose,
        hipY: rising ? -5 : -2,
        torso: rising ? 0.12 : 0.22,
        upperLegL: rising ? -0.55 : -0.35,
        lowerLegL: -0.95,
        upperLegR: rising ? 0.85 : 0.45,
        lowerLegR: -0.8,
        upperArmR: rising ? 1.85 : 1.25,
        lowerArmR: 0.45,
        upperArmL: -0.65,
        lowerArmL: 0.9,
      };
    }
    if (state === 'attack1' || state === 'attack2' || state === 'airAttack1' || state === 'airAttack2') {
      // Dynamic Solar Great-Bow draw & release (Achiko-style raised bow arm + cheek-drawn string arm!)
      const drawPhase = norm < 0.36 ? clamp(norm / 0.36, 0, 1) : 1;
      const recoilPhase = norm >= 0.36 ? clamp((norm - 0.36) / 0.32, 0, 1) : 0;
      const highAngle = state === 'attack2' ? 0.14 : 0;
      return {
        ...pose,
        hipY: 2.5,
        torso: -0.05 - 0.08 * drawPhase + 0.06 * recoilPhase,
        head: 0.06 * drawPhase,
        upperLegL: -0.58,
        lowerLegL: -0.14,
        upperLegR: 0.72,
        lowerLegR: -0.44,
        // Front arm holds Solar Bow steady at shoulder height toward target
        upperArmR: 1.56 + highAngle + recoilPhase * 0.1,
        lowerArmR: 0.04 + recoilPhase * 0.04,
        // Rear arm pulls Solar Bowstring back toward cheek, then snaps open on release!
        upperArmL: -0.25 - 0.94 * drawPhase - 0.44 * recoilPhase,
        lowerArmL: 1.82 + 0.56 * drawPhase - 0.56 * recoilPhase,
      };
    }
    if (state === 'attack3') {
      // Heavy full-draw Solar Great-Arrow charge & release!
      const drawPhase = norm < 0.44 ? clamp(norm / 0.44, 0, 1) : 1;
      const recoilPhase = norm >= 0.44 ? clamp((norm - 0.44) / 0.32, 0, 1) : 0;
      return {
        ...pose,
        hipY: 4.5 - 1.5 * drawPhase + 1.5 * recoilPhase,
        torso: -0.12 * drawPhase + 0.12 * recoilPhase,
        head: 0.08 * drawPhase,
        upperLegL: -0.68,
        lowerLegL: -0.15,
        upperLegR: 0.86,
        lowerLegR: -0.62,
        upperArmR: 1.6 + recoilPhase * 0.14,
        lowerArmR: 0.02 + recoilPhase * 0.05,
        upperArmL: -0.35 - 1.05 * drawPhase - 0.48 * recoilPhase,
        lowerArmL: 1.9 + 0.62 * drawPhase - 0.62 * recoilPhase,
      };
    }
    if (state === 'skillE') {
      const draw = norm < 0.42 ? clamp(norm / 0.42, 0, 1) : 1;
      const snap = norm >= 0.42 ? clamp((norm - 0.42) / 0.34, 0, 1) : 0;
      return {
        ...pose,
        hipY: 4 - castCurve * 5,
        torso: 0.24 * castCurve + 0.08,
        head: -0.16 * castCurve,
        upperLegL: -0.82,
        lowerLegL: -0.28,
        upperLegR: 0.92,
        lowerLegR: -0.78,
        upperArmR: 1.58 + snap * 0.12,
        lowerArmR: 0.04,
        upperArmL: -1.1 * draw - 0.45 * snap,
        lowerArmL: 2.35 * draw + 1.4 * (1 - draw) - 0.5 * snap,
      };
    }
    if (state === 'skillQ') {
      return {
        ...pose,
        hipY: -12 * castCurve + breathe,
        torso: -0.08 * castCurve,
        head: -0.18 * castCurve,
        upperLegL: -0.32,
        lowerLegL: -0.58,
        upperLegR: 0.48,
        lowerLegR: -0.72,
        upperArmR: 2.68 * castCurve + 0.85 * (1 - castCurve),
        lowerArmR: 0.25,
        upperArmL: -2.45 * castCurve - 0.5 * (1 - castCurve),
        lowerArmL: -0.25,
      };
    }
  }

  // ==================== 2. ONU-KATOME (ECLIPSE LONGBOW ARCHER) ====================
  if (stance === 'onukatome') {
    if (state === 'idle') {
      // Poised archer stance: bow raised diagonally forward at chest height, draw hand ready!
      return {
        ...pose,
        hipY: 1 + breathe * 1.2,
        torso: -0.03,
        head: 0.04,
        upperLegL: -0.38,
        lowerLegL: -0.12,
        upperLegR: 0.46,
        lowerLegR: -0.26,
        upperArmR: 1.42 + breathe * 0.03,
        lowerArmR: 0.18,
        upperArmL: 0.25,
        lowerArmL: 1.55,
      };
    }
    if (state === 'run') {
      const s = Math.sin(runCycle * 1.08);
      const c = Math.cos(runCycle * 1.08);
      return {
        ...pose,
        hipY: 3.5 + Math.abs(c) * 2.8,
        torso: 0.26,
        head: -0.16,
        upperLegL: s * 0.88,
        lowerLegL: -Math.max(0, -c) * 1.05 - 0.14,
        upperLegR: -s * 0.88,
        lowerLegR: -Math.max(0, c) * 1.05 - 0.14,
        upperArmR: 1.24 + s * 0.12,
        lowerArmR: 0.28,
        upperArmL: -0.55 - s * 0.35,
        lowerArmL: 1.1,
      };
    }
    if (state === 'jump' || state === 'fall') {
      const rising = vy < 0;
      return {
        ...pose,
        hipY: rising ? -5 : -2,
        torso: 0.06,
        upperLegL: -0.45,
        lowerLegL: -0.95,
        upperLegR: 0.72,
        lowerLegR: -0.82,
        upperArmR: 1.54,
        lowerArmR: 0.08,
        upperArmL: -0.95,
        lowerArmL: 2.25,
      };
    }
    if (state === 'attack1' || state === 'attack2' || state === 'attack3' || state === 'airAttack1' || state === 'airAttack2') {
      // TRUE RAISED-ARM BOW DRAW & RELEASE ANIMATION!
      // Bow arm (R) extends straight horizontal at shoulder height (~1.57 rad).
      // Draw arm (L) pulls back cleanly to the cheek/jaw during windup, then snaps open on release!
      const drawPhase = norm < 0.38 ? clamp(norm / 0.38, 0, 1) : 1;
      const recoilPhase = norm >= 0.38 ? clamp((norm - 0.38) / 0.32, 0, 1) : 0;
      const heavyDraw = state === 'attack3';
      return {
        ...pose,
        hipY: heavyDraw ? 4.5 : 2.0,
        torso: -0.06 - (heavyDraw ? 0.08 : 0.03) * drawPhase + 0.05 * recoilPhase,
        head: 0.08 * drawPhase,
        upperLegL: heavyDraw ? -0.62 : -0.46,
        lowerLegL: -0.14,
        upperLegR: heavyDraw ? 0.72 : 0.56,
        lowerLegR: heavyDraw ? -0.52 : -0.32,
        // Bow arm held HIGH & STRAIGHT forward at shoulder/eye level!
        upperArmR: 1.57 + recoilPhase * 0.12 + (heavyDraw ? 0.04 : 0),
        lowerArmR: 0.02 + recoilPhase * 0.04,
        // Draw hand pulls bowstring taut back to cheek, then releases backward!
        upperArmL: -0.35 - 0.88 * drawPhase - 0.42 * recoilPhase,
        lowerArmL: 1.85 + 0.58 * drawPhase - 0.55 * recoilPhase,
      };
    }
    if (state === 'skillE') {
      // Acrobatic backstep bow-draw volley!
      const draw = norm < 0.45 ? clamp(norm / 0.45, 0, 1) : 1;
      const snap = norm >= 0.45 ? clamp((norm - 0.45) / 0.35, 0, 1) : 0;
      return {
        ...pose,
        hipY: -8 * castCurve,
        torso: -0.18 * castCurve,
        head: 0.12 * castCurve,
        upperLegL: -0.52,
        lowerLegL: -0.78,
        upperLegR: 0.82,
        lowerLegR: -0.65,
        upperArmR: 1.57 + snap * 0.14,
        lowerArmR: 0.02,
        upperArmL: -1.18 * draw - 0.48 * snap,
        lowerArmL: 2.42 * draw + 1.45 * (1 - draw) - 0.52 * snap,
      };
    }
    if (state === 'skillQ') {
      // Orbital Eclipse Lock-on & Sky Volley Draw!
      const lockPhase = norm < 0.42 ? clamp(norm / 0.42, 0, 1) : 1;
      const volleyPhase = norm >= 0.42 ? clamp((norm - 0.42) / 0.35, 0, 1) : 0;
      return {
        ...pose,
        hipY: -9 * castCurve,
        torso: -0.12 * castCurve,
        head: -0.1 * lockPhase,
        upperLegL: -0.35,
        lowerLegL: -0.68,
        upperLegR: 0.55,
        lowerLegR: -0.74,
        // Aim forward during pin lock, then elevate skyward for Orbital Star-Lance rain!
        upperArmR: 1.58 + 0.55 * volleyPhase,
        lowerArmR: 0.04,
        upperArmL: -1.22 * lockPhase - 0.45 * volleyPhase,
        lowerArmL: 2.45 * lockPhase - 0.6 * volleyPhase + 1.2 * (1 - lockPhase),
      };
    }
  }

  // ==================== 3. MOGOLLE (LEVITATING ASTRAL ARCHMAGE) ====================
  if (stance === 'mogolle') {
    const hover = -7 + Math.sin(animClock * 3.1) * 2.6;
    if (state === 'idle') {
      return {
        ...pose,
        hipY: hover,
        torso: -0.06,
        head: 0.05,
        upperLegL: -0.22,
        lowerLegL: -0.62,
        upperLegR: 0.42,
        lowerLegR: -0.82,
        // Left hand holds floating Astral Codex open ahead; right hand channels flame!
        upperArmL: 1.12,
        lowerArmL: 0.58 + breathe * 0.05,
        upperArmR: 1.38 + breathe * 0.06,
        lowerArmR: 0.36,
      };
    }
    if (state === 'run') {
      // Effortless floating mage glide!
      return {
        ...pose,
        hipY: hover - 2,
        torso: 0.24,
        head: -0.18,
        upperLegL: -0.45,
        lowerLegL: -0.75,
        upperLegR: -0.15,
        lowerLegR: -0.88,
        upperArmL: 1.05,
        lowerArmL: 0.55,
        upperArmR: -0.72,
        lowerArmR: 0.42,
      };
    }
    if (state === 'jump' || state === 'fall') {
      return {
        ...pose,
        hipY: hover - 4,
        torso: -0.04,
        upperLegL: -0.28,
        lowerLegL: -0.78,
        upperLegR: 0.52,
        lowerLegR: -0.92,
        upperArmL: 1.32,
        lowerArmL: 0.45,
        upperArmR: 1.85,
        lowerArmR: 0.28,
      };
    }
    if (state === 'attack1' || state === 'attack2' || state === 'airAttack1' || state === 'airAttack2') {
      // Raised cosmic casting arm aiming forward/upward with Codex open (NOT hip-casting!)
      const pulse = Math.sin(Math.PI * clamp(norm, 0, 1));
      const alt = state === 'attack2';
      return {
        ...pose,
        hipY: hover - 2 * pulse,
        torso: -0.04 + 0.14 * pulse,
        head: -0.06 * pulse,
        upperLegL: -0.28,
        lowerLegL: -0.68,
        upperLegR: 0.52,
        lowerLegR: -0.86,
        upperArmR: (alt ? 1.78 : 1.56) + 0.16 * pulse,
        lowerArmR: 0.12 - 0.06 * pulse,
        upperArmL: 1.24 + 0.12 * pulse,
        lowerArmL: 0.48,
      };
    }
    if (state === 'attack3') {
      // Meteor call-down: raises arms skyward then slams forward!
      const rise = norm < 0.4 ? norm / 0.4 : 1 - (norm - 0.4) / 0.6;
      const slam = norm >= 0.4 ? clamp((norm - 0.4) / 0.35, 0, 1) : 0;
      return {
        ...pose,
        hipY: hover - 6 * rise,
        torso: -0.14 * rise + 0.22 * slam,
        upperLegL: -0.32,
        lowerLegL: -0.72,
        upperLegR: 0.58,
        lowerLegR: -0.92,
        upperArmR: 2.55 * rise + 1.62 * slam + 1.38 * (1 - rise - slam * 0.5),
        lowerArmR: 0.18,
        upperArmL: -2.25 * rise + 1.35 * slam,
        lowerArmL: 0.32,
      };
    }
    if (state === 'skillE') {
      // Twin-arm blazing Astral Prism Beam channel!
      return {
        ...pose,
        hipY: hover - 5 * castCurve,
        torso: 0.12 * castCurve,
        upperLegL: -0.36,
        lowerLegL: -0.72,
        upperLegR: 0.55,
        lowerLegR: -0.86,
        upperArmR: 1.58 + 0.1 * castCurve,
        lowerArmR: 0.05,
        upperArmL: 1.46 + 0.1 * castCurve,
        lowerArmL: 0.14,
      };
    }
    if (state === 'skillQ') {
      // Ascending Supernova Archmage!
      return {
        ...pose,
        hipY: hover - 14 * castCurve,
        torso: -0.14 * castCurve,
        head: -0.22 * castCurve,
        upperLegL: -0.26,
        lowerLegL: -0.62,
        upperLegR: 0.44,
        lowerLegR: -0.82,
        upperArmR: 2.58 * castCurve + 1.4 * (1 - castCurve),
        lowerArmR: 0.22,
        upperArmL: -2.42 * castCurve + 1.1 * (1 - castCurve),
        lowerArmL: -0.24,
      };
    }
  }

  // ==================== 4. SHURUNJI (PHANTOM TWINBLADE ASSASSIN) ====================
  if (stance === 'shurunji') {
    if (state === 'idle') {
      return {
        ...pose,
        hipY: 7.5 + breathe * 1.1,
        torso: 0.44,
        head: -0.32,
        upperLegL: -0.58,
        lowerLegL: -0.24,
        upperLegR: 0.92,
        lowerLegR: -0.92,
        upperArmL: -1.42 + breathe * 0.04,
        lowerArmL: -0.26,
        upperArmR: 0.56 - breathe * 0.04,
        lowerArmR: 0.68,
      };
    }
    if (state === 'run') {
      // Low aerodynamic ninja sprint!
      const s = Math.sin(runCycle * 1.25);
      const c = Math.cos(runCycle * 1.25);
      return {
        ...pose,
        hipY: 8.5 + Math.abs(c) * 2.5,
        torso: 0.66,
        head: -0.48,
        upperLegL: s * 0.98,
        lowerLegL: -Math.max(0, -c) * 1.25 - 0.18,
        upperLegR: -s * 0.98,
        lowerLegR: -Math.max(0, c) * 1.25 - 0.18,
        upperArmL: -1.52,
        lowerArmL: -0.18,
        upperArmR: -1.18,
        lowerArmR: -0.15,
      };
    }
    if (state === 'jump' || state === 'fall') {
      return {
        ...pose,
        hipY: 2,
        torso: 0.38,
        head: -0.24,
        upperLegL: -0.65,
        lowerLegL: -1.2,
        upperLegR: 0.95,
        lowerLegR: -1.15,
        upperArmL: -1.65,
        lowerArmL: -0.15,
        upperArmR: 1.35,
        lowerArmR: 0.35,
      };
    }
    if (state === 'attack1') {
      // Rapid right-blade horizontal spatial cleave!
      const slash = clamp(norm / 0.45, 0, 1);
      return {
        ...pose,
        hipY: 7,
        torso: 0.52,
        head: -0.35,
        upperLegL: -0.72,
        lowerLegL: -0.25,
        upperLegR: 0.96,
        lowerLegR: -0.95,
        upperArmR: 2.35 * (1 - slash) + 0.45 * slash,
        lowerArmR: 0.25,
        upperArmL: -1.45,
        lowerArmL: -0.22,
      };
    }
    if (state === 'attack2') {
      // Reverse left-blade crimson cross-cut!
      const slash = clamp(norm / 0.45, 0, 1);
      return {
        ...pose,
        hipY: 6,
        torso: 0.38,
        head: -0.25,
        upperLegL: -0.62,
        lowerLegL: -0.35,
        upperLegR: 0.88,
        lowerLegR: -0.82,
        upperArmL: 2.25 * (1 - slash) + 0.32 * slash,
        lowerArmL: 0.22,
        upperArmR: -1.35,
        lowerArmR: -0.18,
      };
    }
    if (state === 'attack3' || state === 'airAttack1' || state === 'airAttack2') {
      // Twinblade scissoring X-rift lunge!
      const snap = clamp(norm / 0.42, 0, 1);
      return {
        ...pose,
        hipY: 4,
        torso: 0.64,
        head: -0.44,
        upperLegL: -0.88,
        lowerLegL: -0.32,
        upperLegR: 1.05,
        lowerLegR: -0.92,
        upperArmR: 1.85 * (1 - snap) + 1.58 * snap,
        lowerArmR: 0.15,
        upperArmL: 1.65 * (1 - snap) - 1.55 * snap,
        lowerArmL: 0.12,
      };
    }
    if (state === 'skillE' || state === 'skillQ') {
      const spin = state === 'skillQ' ? Math.sin(norm * Math.PI * 4) * 0.45 : 0;
      return {
        ...pose,
        hipY: -5 * castCurve + 4 * (1 - castCurve),
        torso: 0.56 - castCurve * 0.22,
        head: -0.34,
        upperLegL: -0.78,
        lowerLegL: -0.85,
        upperLegR: 0.98,
        lowerLegR: -0.95,
        upperArmR: 1.72 + spin,
        lowerArmR: 0.14,
        upperArmL: -1.72 - spin,
        lowerArmL: -0.14,
      };
    }
  }

  return null;
}
