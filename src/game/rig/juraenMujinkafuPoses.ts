import type { BonePose, FighterState } from '../types';
import { AIR_ATTACK_1_FRAMES, AIR_ATTACK_2_FRAMES, ATTACK_1_FRAMES, ATTACK_2_FRAMES, LUNGE_SLASH_FRAMES } from './keyframes';
import { clamp, createNeutralPose, lerp, sampleKeyframes, smoothstep } from './poseMath';

export function evaluateJuraenMujinkafuPose(
  state: FighterState,
  norm: number,
  animClock: number,
): BonePose | null {
  switch (state) {
    case 'juraenLance1': {
      // Crisp horizontal Knight Lance thrust (coil back -> snap straight forward!)
      const thrust = norm < 0.3 ? -norm / 0.3 : Math.sin(clamp((norm - 0.3) / 0.55, 0, 1) * Math.PI);
      return {
        hipY: 4 + Math.max(0, thrust) * 3,
        hipX: thrust * 14,
        torso: 0.22 + thrust * 0.28,
        head: -0.1,
        upperArmL: -0.55 - thrust * 0.35,
        lowerArmL: 0.85,
        upperArmR: 0.55 + thrust * 0.95,
        lowerArmR: 0.95 - thrust * 0.88,
        upperLegL: -0.45,
        lowerLegL: -0.26,
        upperLegR: 0.55 + Math.max(0, thrust) * 0.16,
        lowerLegR: -0.34,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLance2': {
      // Sweeping wide horizontal Gunlance cleave
      const arc = Math.sin(norm * Math.PI);
      const swing = -0.8 + norm * 2.55;
      return {
        hipY: 5,
        hipX: 8 * arc,
        torso: 0.28 + arc * 0.16,
        head: -0.08,
        upperArmL: -0.65,
        lowerArmL: 0.72,
        upperArmR: swing,
        lowerArmR: 0.35,
        upperLegL: -0.48,
        lowerLegL: -0.28,
        upperLegR: 0.56,
        lowerLegR: -0.32,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLance3': {
      // Heavy Armor-Piercing Spiral Thrust!
      const wind = norm < 0.32 ? norm / 0.32 : 1;
      const lunge = norm < 0.32 ? 0 : Math.sin(clamp((norm - 0.32) / 0.52, 0, 1) * Math.PI);
      return {
        hipY: 6 - wind * 2 + lunge * 5,
        hipX: -10 * wind + lunge * 24,
        torso: 0.12 + lunge * 0.48,
        head: -0.14,
        upperArmL: -0.85,
        lowerArmL: 0.9,
        upperArmR: -0.25 * wind + lunge * 1.72,
        lowerArmR: 1.2 * wind - lunge * 1.12,
        upperLegL: -0.58,
        lowerLegL: -0.34,
        upperLegR: 0.68,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1 + lunge * 0.08,
        scaleY: 1 - lunge * 0.05,
      };
    }
    case 'juraenAirLance': {
      const snap = Math.sin(norm * Math.PI);
      return {
        hipY: -4,
        hipX: 10 * snap,
        torso: 0.34 + snap * 0.22,
        head: -0.1,
        upperArmL: -0.7,
        lowerArmL: 0.65,
        upperArmR: 1.15 + snap * 0.45,
        lowerArmR: 0.18,
        upperLegL: -0.55,
        lowerLegL: -0.52,
        upperLegR: 0.42,
        lowerLegR: -0.48,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenAirPlunge':
      return { ...sampleKeyframes(AIR_ATTACK_2_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'juraenCannonShot': {
      // Crisp heavy-cannon recoil kickback!
      const recoil = Math.exp(-norm * 6.5) * Math.sin(clamp(norm * 4.5, 0, 1) * Math.PI);
      return {
        hipY: 6 + recoil * 3,
        hipX: -6 - recoil * 10,
        torso: 0.08 - recoil * 0.24,
        head: -0.04 + recoil * 0.12,
        upperArmL: 0.92 + recoil * 0.32,
        lowerArmL: 0.55 - recoil * 0.18,
        upperArmR: 0.52 + recoil * 0.36,
        lowerArmR: 1.0 - recoil * 0.22,
        upperLegL: -0.52,
        lowerLegL: -0.3,
        upperLegR: 0.58,
        lowerLegR: -0.36,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenAirCannon': {
      const recoil = Math.exp(-norm * 5.5);
      return {
        hipY: -4,
        hipX: -8 * recoil,
        torso: -0.12 - recoil * 0.18,
        head: 0.18,
        upperArmL: 0.62,
        lowerArmL: 0.55,
        upperArmR: 0.56,
        lowerArmR: 0.68,
        upperLegL: -0.48,
        lowerLegL: -0.46,
        upperLegR: 0.34,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenDagger1': {
      // Crisp close-quarters tactical dagger slash!
      const s = clamp(norm * 2.2, 0, 1);
      return {
        hipY: 5,
        hipX: 6 * s,
        torso: 0.24 * s,
        head: -0.06,
        upperArmL: -0.65,
        lowerArmL: 0.85,
        upperArmR: lerp(-0.5, 1.45, s),
        lowerArmR: lerp(0.95, 0.15, s),
        upperLegL: -0.42,
        lowerLegL: -0.26,
        upperLegR: 0.52,
        lowerLegR: -0.32,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenDagger2': {
      // Rising reverse-grip dagger cut!
      const s = clamp(norm * 2.1, 0, 1);
      return {
        hipY: 3 - s * 3,
        hipX: 8 * s,
        torso: lerp(0.32, -0.08, s),
        head: -0.08,
        upperArmL: -0.82,
        lowerArmL: 0.72,
        upperArmR: lerp(1.55, -0.85, s),
        lowerArmR: lerp(0.25, 0.55, s),
        upperLegL: -0.48,
        lowerLegL: -0.32,
        upperLegR: 0.56,
        lowerLegR: -0.26,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenAirDagger': {
      const s = clamp(norm * 2.2, 0, 1);
      return {
        hipY: -4,
        hipX: 4,
        torso: 0.22,
        head: 0.08,
        upperArmL: -0.95,
        lowerArmL: 0.65,
        upperArmR: lerp(-0.7, 1.55, s),
        lowerArmR: 0.22,
        upperLegL: -0.42,
        lowerLegL: -0.58,
        upperLegR: 0.36,
        lowerLegR: -0.52,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLeapAim': {
      // Coiled crouched launch stance aiming the ground pin with spear raised back!
      const breathe = Math.sin(animClock * 6) * 0.05;
      return {
        hipY: 13 + breathe * 6,
        hipX: -6,
        torso: 0.42,
        head: -0.24,
        upperArmL: 0.85,
        lowerArmL: 0.55,
        upperArmR: -1.15 + breathe,
        lowerArmR: 0.72,
        upperLegL: -0.68,
        lowerLegL: -0.58,
        upperLegR: 0.72,
        lowerLegR: -0.62,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLeapDive': {
      const wind = smoothstep(clamp(norm / 0.39, 0, 1));
      const sweep = smoothstep(clamp((norm - 0.39) / 0.46, 0, 1));
      return {
        hipY: -10 * wind + 18 * sweep,
        hipX: -6 * wind + 17 * sweep,
        torso: 0.12 - 0.52 * wind + 1.03 * sweep,
        head: -0.14 + 0.26 * sweep,
        upperArmL: 0.93 + 0.64 * wind - 0.96 * sweep,
        lowerArmL: 0.82 - 0.42 * sweep,
        upperArmR: 2.67 + 0.82 * wind - 3.00 * sweep,
        lowerArmR: 0.28 + 0.22 * wind - 0.46 * sweep,
        upperLegL: -0.48 - 0.25 * sweep,
        lowerLegL: -0.75 + 0.40 * sweep,
        upperLegR: 0.60 + 0.24 * wind - 0.18 * sweep,
        lowerLegR: -0.74 + 0.43 * sweep,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenLeapLand': {
      const recover = smoothstep(norm);
      return {
        ...createNeutralPose(),
        hipY: lerp(11, 4, recover), hipX: lerp(12, 0, recover), torso: lerp(0.65, 0.18, recover),
        upperArmL: lerp(0.81, -0.42, recover), lowerArmL: 0.47,
        upperArmR: lerp(0.47, 0.92, recover), lowerArmR: lerp(0.04, 0.72, recover),
        upperLegL: -0.65, lowerLegL: -0.35, upperLegR: 0.65, lowerLegR: -0.40,
        bladeLenR: 0, bladeLenL: 0,
      };
    }
    case 'juraenAimQ': {
      // Olympic javelin-thrower precision stance — rear arm cocked far back, front arm sighting along radar!
      return {
        hipY: 9,
        hipX: -10,
        torso: -0.22,
        head: 0.14,
        upperArmL: 1.38,
        lowerArmL: 0.15,
        upperArmR: -1.42,
        lowerArmR: 0.85,
        upperLegL: -0.66,
        lowerLegL: -0.34,
        upperLegR: 0.68,
        lowerLegR: -0.44,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenThrowQ': {
      // Explosive full-body javelin hurl follow-through!
      const s = clamp(norm * 2.4, 0, 1);
      return {
        hipY: 7,
        hipX: lerp(-10, 18, s),
        torso: lerp(-0.22, 0.48, s),
        head: -0.1,
        upperArmL: lerp(1.38, -0.95, s),
        lowerArmL: 0.42,
        upperArmR: lerp(-1.42, 1.52, s),
        lowerArmR: lerp(0.85, 0.06, s),
        upperLegL: -0.68,
        lowerLegL: -0.32,
        upperLegR: 0.74,
        lowerLegR: -0.38,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenTransform': {
      // Mechanical wrist-snap transform spin (Lance <-> Cannon)!
      const snap = Math.sin(norm * Math.PI);
      return {
        hipY: 4 - snap * 3,
        hipX: 0,
        torso: 0.14 - snap * 0.12,
        head: -0.06,
        upperArmL: 0.55 + snap * 0.65,
        lowerArmL: 0.95 - snap * 0.35,
        upperArmR: 0.65 + snap * 0.72,
        lowerArmR: 1.15 - snap * 0.5,
        upperLegL: -0.4,
        lowerLegL: -0.24,
        upperLegR: 0.46,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenSkillEBlast': {
      // Point-blank muzzle blast launching Juraen backward!
      const blast = Math.sin(clamp(norm * 1.4, 0, 1) * Math.PI);
      return {
        hipY: 2 - blast * 8,
        hipX: -14 * blast,
        torso: -0.28 * blast,
        head: 0.12,
        upperArmL: 1.08,
        lowerArmL: 0.42,
        upperArmR: 0.95,
        lowerArmR: 0.58,
        upperLegL: -0.62,
        lowerLegL: -0.48,
        upperLegR: 0.52,
        lowerLegR: -0.44,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenSkillEHook': {
      // Lean sharply forward bracing hook-chain pull -> piercing thrust!
      const charge = clamp(norm * 1.5, 0, 1);
      return {
        hipY: 5,
        hipX: 16 * charge,
        torso: 0.48 * charge,
        head: -0.16,
        upperArmL: -0.78,
        lowerArmL: 0.62,
        upperArmR: 1.42,
        lowerArmR: 0.12,
        upperLegL: -0.64,
        lowerLegL: -0.38,
        upperLegR: 0.62,
        lowerLegR: -0.4,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenSkillQ': {
      // Heavy planted siege stance firing Twin Cones & charging Light Lance!
      const recoil = Math.abs(Math.sin(norm * Math.PI * 3)) * 0.16;
      return {
        hipY: 9,
        hipX: -8 - recoil * 20,
        torso: 0.16 - recoil,
        head: -0.06,
        upperArmL: 1.05,
        lowerArmL: 0.45,
        upperArmR: 0.72,
        lowerArmR: 0.82,
        upperLegL: -0.64,
        lowerLegL: -0.36,
        upperLegR: 0.68,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'juraenSkillQDash': {
      // Horizontal meteor-spear dash posture slicing 12m!
      return {
        hipY: 10,
        hipX: 24,
        torso: 0.72,
        head: -0.26,
        upperArmL: -1.15,
        lowerArmL: 0.42,
        upperArmR: 1.55,
        lowerArmR: 0.05,
        upperLegL: -0.82,
        lowerLegL: -0.35,
        upperLegR: 0.56,
        lowerLegR: -0.58,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.14,
        scaleY: 0.9,
      };
    }
    case 'mujinkafuAtk1':
      return { ...sampleKeyframes(ATTACK_1_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'mujinkafuAtk2':
      return { ...sampleKeyframes(ATTACK_2_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'mujinkafuAtk3':
      return { ...sampleKeyframes(LUNGE_SLASH_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'mujinkafuDashSlash':
      return {
        hipY: 9,
        hipX: 22,
        torso: 0.66,
        head: -0.2,
        upperArmL: -0.95,
        lowerArmL: 0.65,
        upperArmR: -1.15 + norm * 2.8,
        lowerArmR: 0.25,
        upperLegL: -0.78,
        lowerLegL: -0.34,
        upperLegR: 0.58,
        lowerLegR: -0.52,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    case 'mujinkafuAirSlash':
      return { ...sampleKeyframes(AIR_ATTACK_1_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'mujinkafuAirPlunge':
      return { ...sampleKeyframes(AIR_ATTACK_2_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'mujinkafuSheathe':
    case 'mujinkafuUltSheathe': {
      // Iconic Iaido "CLICK" sheathe: right thumb slides invisible blade cleanly back into left-hip hollow scabbard!
      const click = Math.sin(clamp(norm * 1.4, 0, 1) * Math.PI);
      return {
        hipY: 6 + click * 2,
        hipX: -4,
        torso: 0.14 + click * 0.08,
        head: 0.12,
        upperArmL: -0.15,
        lowerArmL: 0.78,
        upperArmR: -0.35 + click * 0.18,
        lowerArmR: 1.18 - click * 0.22,
        upperLegL: -0.42,
        lowerLegL: -0.24,
        upperLegR: 0.48,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'mujinkafuVoidStep':
    case 'mujinkafuVoidReturn': {
      return {
        hipY: 8,
        hipX: 18,
        torso: 0.58,
        head: -0.18,
        upperArmL: -0.65,
        lowerArmL: 0.85,
        upperArmR: 1.35,
        lowerArmR: 0.15,
        upperLegL: -0.72,
        lowerLegL: -0.36,
        upperLegR: 0.56,
        lowerLegR: -0.48,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'mujinkafuUltDraw': {
      // Motionless Iaido draw stance during 2.2s Monochrome Freehand Drawing!
      return {
        hipY: 8,
        hipX: -6,
        torso: 0.26,
        head: 0.14,
        upperArmL: -0.1,
        lowerArmL: 0.82,
        upperArmR: -0.52,
        lowerArmR: 1.32,
        upperLegL: -0.52,
        lowerLegL: -0.3,
        upperLegR: 0.56,
        lowerLegR: -0.38,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    default:
      return null;
  }
}
