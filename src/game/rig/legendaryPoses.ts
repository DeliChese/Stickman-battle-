import type { LegendaryHeroId } from '../features/rescueMode';
import type { BonePose, FighterState } from '../types';
import { clamp, createNeutralPose } from './poseMath';

/**
 * Bespoke skeleton animation rig for the 4 Legendary Rescue Heroes:
 * - RuanGuang (Solar Halberd melee sovereign — 5-hit combo with overhead slam finisher, F solar leap/dive)
 * - Onu-Katome (Eclipse Longbow — true raised-arm archery draw & release, backstep volley)
 * - Mogolle (Astral Codex — levitating cosmic mage with crisp forward hand-casting thrusts)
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
  vy: number,
  comboStep = 0,
  ruanguangFState?: 'leap' | 'diving' | null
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

  // ==================== 1. RUANGUANG (SOLAR HALBERD MELEE SOVEREIGN) ====================
  if (stance === 'ruanguang') {
    if (ruanguangFState === 'leap') {
      // Majestic Ronin-style high airborne hover channeling radiant solar rays!
      return {
        ...pose,
        hipY: -8 + breathe * 2.2,
        torso: -0.14 + breathe * 0.04,
        head: 0.14,
        upperLegL: -0.36,
        lowerLegL: -0.68,
        upperLegR: 0.56,
        lowerLegR: -0.82,
        upperArmR: 2.68 + breathe * 0.08,
        lowerArmR: 0.28,
        upperArmL: -1.85 - breathe * 0.08,
        lowerArmL: -0.32,
      };
    }
    if (ruanguangFState === 'diving') {
      // Blazing diagonal downward meteor plunge with Solar Halberd leading!
      return {
        ...pose,
        hipY: 2,
        torso: 0.56,
        head: -0.28,
        upperLegL: -0.95,
        lowerLegL: -0.45,
        upperLegR: 0.42,
        lowerLegR: -0.98,
        upperArmR: 1.48,
        lowerArmR: 0.08,
        upperArmL: 1.38,
        lowerArmL: 0.16,
      };
    }
    if (state === 'idle') {
      return {
        ...pose,
        hipY: 1.5 + breathe * 1.4,
        torso: 0.08,
        head: -0.06,
        upperLegL: -0.46,
        lowerLegL: -0.14,
        upperLegR: 0.58,
        lowerLegR: -0.34,
        upperArmR: 0.88 + breathe * 0.04,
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
    if (state === 'attack1' || state === 'attack2' || state === 'attack3' || state === 'airAttack1' || state === 'airAttack2') {
      // 5-Hit Upgraded Juraen-Style Solar Halberd Combo (hipX coil/lunge + squash/stretch + Hit 5 hop slam!)
      const step = state === 'attack3' ? 4 : ((comboStep % 5) + 5) % 5;
      if (step === 0) {
        // Hit 1 (Upgraded Juraen Lance 1): Coiled Solar Thrust!
        const thrust = norm < 0.26 ? -norm / 0.26 : Math.sin(clamp((norm - 0.26) / 0.58, 0, 1) * Math.PI);
        return {
          ...pose,
          hipY: 4 + Math.max(0, thrust) * 3.5,
          hipX: thrust * 18,
          torso: 0.22 + thrust * 0.34,
          head: -0.14,
          upperLegL: -0.52,
          lowerLegL: -0.26,
          upperLegR: 0.64 + Math.max(0, thrust) * 0.18,
          lowerLegR: -0.36,
          upperArmL: -0.58 - thrust * 0.38,
          lowerArmL: 0.85,
          upperArmR: 0.55 + thrust * 1.04,
          lowerArmR: 0.96 - thrust * 0.92,
          scaleX: 1 + Math.max(0, thrust) * 0.06,
          scaleY: 1 - Math.max(0, thrust) * 0.04,
        };
      }
      if (step === 1) {
        // Hit 2 (Upgraded Juraen Lance 2): Sweeping Wide Horizontal Solar Cleave!
        const arc = Math.sin(norm * Math.PI);
        const swing = -0.95 + norm * 2.85;
        return {
          ...pose,
          hipY: 5,
          hipX: 12 * arc,
          torso: 0.26 + arc * 0.22,
          head: -0.1,
          upperLegL: -0.56,
          lowerLegL: -0.28,
          upperLegR: 0.66,
          lowerLegR: -0.34,
          upperArmL: -0.68 + arc * 0.22,
          lowerArmL: 0.68,
          upperArmR: swing,
          lowerArmR: 0.28,
          scaleX: 1 + arc * 0.05,
          scaleY: 1 - arc * 0.03,
        };
      }
      if (step === 2) {
        // Hit 3: Upgraded Rising Diagonal Solar Hook-Slash!
        const arc = Math.sin(norm * Math.PI);
        const lift = -0.2 + clamp(norm / 0.72, 0, 1) * 2.75;
        return {
          ...pose,
          hipY: 3.5 - arc * 3.5,
          hipX: 14 * arc,
          torso: 0.16 - arc * 0.28,
          head: 0.1 * arc,
          upperLegL: -0.58,
          lowerLegL: -0.22,
          upperLegR: 0.74,
          lowerLegR: -0.44,
          upperArmL: -0.55 * arc + 0.28,
          lowerArmL: 0.72,
          upperArmR: lift,
          lowerArmR: 0.24 - arc * 0.14,
        };
      }
      if (step === 3) {
        // Hit 4 (Upgraded Juraen Lance 3): Heavy Armor-Piercing Spiral Lunge!
        const wind = norm < 0.3 ? norm / 0.3 : 1;
        const lunge = norm < 0.3 ? 0 : Math.sin(clamp((norm - 0.3) / 0.56, 0, 1) * Math.PI);
        return {
          ...pose,
          hipY: 6 - wind * 2 + lunge * 5,
          hipX: -12 * wind + lunge * 28,
          torso: 0.1 + lunge * 0.54,
          head: -0.18,
          upperLegL: -0.64,
          lowerLegL: -0.34,
          upperLegR: 0.74,
          lowerLegR: -0.46,
          upperArmL: -0.82 * (1 - lunge) + 1.32 * lunge,
          lowerArmL: 0.92 * (1 - lunge) + 0.18 * lunge,
          upperArmR: -0.28 * wind + lunge * 1.85,
          lowerArmR: 1.18 * wind - lunge * 1.14,
          scaleX: 1 + lunge * 0.1,
          scaleY: 1 - lunge * 0.06,
        };
      }
      // Hit 5 (Finisher): Light Hop-Up into Dramatic OVERHEAD SLAM-DOWN (+15% Guard Break, 0.7s recovery)!
      const lift = norm < 0.36 ? clamp(norm / 0.36, 0, 1) : 1;
      const slam = norm >= 0.36 ? clamp((norm - 0.36) / 0.26, 0, 1) : 0;
      const recover = norm >= 0.62 ? clamp((norm - 0.62) / 0.38, 0, 1) : 0;
      return {
        ...pose,
        hipY: -12 * lift + 22 * slam - 6 * recover,
        hipX: -8 * lift + 24 * slam - 8 * recover,
        torso: -0.34 * lift + 1.08 * slam - 0.22 * recover,
        head: 0.18 * lift - 0.5 * slam,
        upperLegL: -0.62 - 0.22 * slam,
        lowerLegL: -0.46 * lift - 0.18 * slam,
        upperLegR: 0.86 + 0.18 * slam,
        lowerLegR: -0.78 * lift - 0.16 * slam,
        // Both hands hoist halberd high overhead (3.16 rad), then violently slam downward to 0.76 rad!
        upperArmR: 3.16 * lift - 2.4 * slam + 0.22 * recover,
        lowerArmR: 0.24 * lift - 0.16 * slam,
        upperArmL: 2.9 * lift - 2.2 * slam + 0.18 * recover,
        lowerArmL: 0.34 * lift - 0.22 * slam,
        scaleX: 1 - 0.05 * lift + 0.15 * slam - 0.05 * recover,
        scaleY: 1 + 0.08 * lift - 0.18 * slam + 0.05 * recover,
      };
    }
    if (state === 'skillE') {
      // Melee Solar Halberd charging cleave dash!
      const wind = norm < 0.28 ? clamp(norm / 0.28, 0, 1) : 1;
      const dash = norm >= 0.28 ? clamp((norm - 0.28) / 0.34, 0, 1) : 0;
      return {
        ...pose,
        hipY: 5.5 - 3 * wind + 2 * dash,
        torso: -0.18 * wind + 0.56 * dash,
        head: -0.28 * dash,
        upperLegL: -0.88,
        lowerLegL: -0.24,
        upperLegR: 0.98,
        lowerLegR: -0.74,
        upperArmR: -0.75 * wind + 2.42 * dash,
        lowerArmR: 0.45 - 0.38 * dash,
        upperArmL: 0.4 * wind + 1.15 * dash,
        lowerArmL: 0.52,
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
      // Crisp 3-phase RAISED-ARM BOW DRAW -> RELEASE KICK -> FOLLOW-THROUGH!
      const drawPhase = norm < 0.38 ? clamp(norm / 0.38, 0, 1) : 1;
      const recoilPhase = norm >= 0.38 ? Math.sin(clamp((norm - 0.38) / 0.44, 0, 1) * Math.PI) : 0;
      const settle = norm >= 0.65 ? clamp((norm - 0.65) / 0.35, 0, 1) : 0;
      const heavyDraw = state === 'attack3';
      return {
        ...pose,
        hipY: (heavyDraw ? 4.5 : 2.0) + recoilPhase * 2.5,
        hipX: 4 * drawPhase - 9 * recoilPhase + 3 * settle,
        torso: -0.06 - (heavyDraw ? 0.1 : 0.04) * drawPhase - 0.14 * recoilPhase + 0.08 * settle,
        head: 0.08 * drawPhase + 0.06 * recoilPhase,
        upperLegL: heavyDraw ? -0.62 : -0.46,
        lowerLegL: -0.14 - recoilPhase * 0.12,
        upperLegR: heavyDraw ? 0.72 : 0.56,
        lowerLegR: (heavyDraw ? -0.52 : -0.32) - recoilPhase * 0.1,
        // Bow arm held straight horizontal at shoulder height (~1.57 rad), kicks up cleanly on release!
        upperArmR: 1.57 + recoilPhase * 0.22 + (heavyDraw ? 0.04 : 0),
        lowerArmR: 0.02 + recoilPhase * 0.08,
        // Draw hand pulls bowstring taut back to cheek, then whips cleanly backward open on release!
        upperArmL: -0.35 - 0.92 * drawPhase - 0.58 * recoilPhase + 0.45 * settle,
        lowerArmL: 1.85 + 0.58 * drawPhase - 0.85 * recoilPhase - 0.18 * settle,
        scaleX: 1 - 0.04 * drawPhase + 0.06 * recoilPhase,
        scaleY: 1 + 0.03 * drawPhase - 0.05 * recoilPhase,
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
      // Expressive hand-cast shooting motion: deep coil-back -> explosive forward palm thrust + hip push!
      const pull = norm < 0.28 ? clamp(norm / 0.28, 0, 1) : 1;
      const thrust = norm >= 0.28 ? clamp((norm - 0.28) / 0.22, 0, 1) : 0;
      const recoil = norm >= 0.5 ? clamp((norm - 0.5) / 0.5, 0, 1) : 0;
      const alt = state === 'attack2';
      return {
        ...pose,
        hipY: hover - 3.5 * thrust + 1.5 * recoil,
        hipX: -7 * pull * (1 - thrust) + 12 * thrust - 6 * recoil,
        torso: -0.22 * pull + 0.44 * thrust - 0.2 * recoil,
        head: 0.1 * pull - 0.18 * thrust + 0.08 * recoil,
        upperLegL: -0.32 - 0.12 * thrust,
        lowerLegL: -0.68,
        upperLegR: 0.56 + 0.12 * thrust,
        lowerLegR: -0.88,
        // Alternate lead palm vs off-hand thrusting sharply straight forward (1.62 rad)!
        upperArmR: alt
          ? 0.88 + 0.52 * thrust - 0.22 * recoil
          : 0.34 * (1 - thrust) + 1.66 * thrust - 0.38 * pull * (1 - thrust) + 0.12 * Math.sin(recoil * Math.PI),
        lowerArmR: alt ? 0.62 - 0.24 * thrust : 1.24 * pull * (1 - thrust) + 0.04 * thrust,
        upperArmL: alt
          ? 0.34 * (1 - thrust) + 1.68 * thrust - 0.38 * pull * (1 - thrust)
          : 1.02 + 0.28 * thrust - 0.18 * recoil,
        lowerArmL: alt ? 1.18 * pull * (1 - thrust) + 0.04 * thrust : 0.52 - 0.2 * thrust,
        scaleX: 1 - 0.05 * pull * (1 - thrust) + 0.07 * thrust - 0.04 * recoil,
        scaleY: 1 + 0.04 * pull * (1 - thrust) - 0.05 * thrust + 0.03 * recoil,
      };
    }
    if (state === 'attack3') {
      // Heavy twin-hand astral bolt thrust: draws both palms back to chest, then hurls forward!
      const gather = norm < 0.36 ? clamp(norm / 0.36, 0, 1) : 1;
      const hurl = norm >= 0.36 ? clamp((norm - 0.36) / 0.24, 0, 1) : 0;
      const settle = norm >= 0.6 ? clamp((norm - 0.6) / 0.4, 0, 1) : 0;
      return {
        ...pose,
        hipY: hover - 6 * gather + 3 * hurl,
        hipX: -10 * gather * (1 - hurl) + 16 * hurl - 8 * settle,
        torso: -0.26 * gather + 0.56 * hurl - 0.22 * settle,
        head: 0.12 * gather - 0.24 * hurl,
        upperLegL: -0.38,
        lowerLegL: -0.72,
        upperLegR: 0.62,
        lowerLegR: -0.94,
        upperArmR: 0.12 * gather + 1.58 * hurl + 1.18 * (1 - gather) - 0.18 * settle,
        lowerArmR: 1.42 * gather * (1 - hurl) + 0.04 * hurl,
        upperArmL: 0.08 * gather + 1.52 * hurl + 1.08 * (1 - gather) - 0.18 * settle,
        lowerArmL: 1.36 * gather * (1 - hurl) + 0.06 * hurl,
        scaleX: 1 - 0.06 * gather * (1 - hurl) + 0.1 * hurl - 0.05 * settle,
        scaleY: 1 + 0.06 * gather * (1 - hurl) - 0.07 * hurl + 0.04 * settle,
      };
    }
    if (state === 'skillE') {
      // Twin-arm pull-back then synchronized blazing Astral Prism thrust!
      const gather = norm < 0.26 ? clamp(norm / 0.26, 0, 1) : 1;
      const blast = norm >= 0.26 ? clamp((norm - 0.26) / 0.2, 0, 1) : 0;
      return {
        ...pose,
        hipY: hover - 6 * castCurve,
        torso: -0.18 * gather + 0.36 * blast,
        head: -0.16 * blast,
        upperLegL: -0.36,
        lowerLegL: -0.72,
        upperLegR: 0.55,
        lowerLegR: -0.86,
        upperArmR: 0.25 * gather + 1.36 * blast + 1.1 * (1 - gather),
        lowerArmR: 1.25 * gather * (1 - blast) + 0.02 * blast,
        upperArmL: 0.18 * gather + 1.38 * blast + 1.0 * (1 - gather),
        lowerArmL: 1.2 * gather * (1 - blast) + 0.04 * blast,
      };
    }
    if (state === 'skillQ') {
      // Ascending Supernova: raises palms high, then thrusts both hands forward to detonate!
      const rise = norm < 0.45 ? clamp(norm / 0.45, 0, 1) : 1;
      const snap = norm >= 0.45 ? clamp((norm - 0.45) / 0.28, 0, 1) : 0;
      return {
        ...pose,
        hipY: hover - 14 * castCurve,
        torso: -0.18 * rise + 0.42 * snap,
        head: -0.22 * rise + 0.12 * snap,
        upperLegL: -0.26,
        lowerLegL: -0.62,
        upperLegR: 0.44,
        lowerLegR: -0.82,
        upperArmR: 2.65 * rise - 1.05 * snap + 1.25 * (1 - rise),
        lowerArmR: 0.24 - 0.2 * snap,
        upperArmL: 2.55 * rise - 1.02 * snap + 1.1 * (1 - rise),
        lowerArmL: 0.24 - 0.2 * snap,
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
