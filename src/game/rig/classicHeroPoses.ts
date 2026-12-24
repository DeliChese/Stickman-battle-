import { DENRAI_Q } from '../heroes/denrai';
import type { BonePose, FighterState } from '../types';
import {
  AIR_ATTACK_1_FRAMES,
  AIR_ATTACK_2_FRAMES,
  AIR_SKILL_E_FRAMES,
  ALKONE_ATK_1,
  ALKONE_ATK_2,
  ALKONE_ATK_3,
  ALKONE_EMPOWERED_STAB,
  ALKONE_THROW_E,
  ATTACK_1_FRAMES,
  ATTACK_2_FRAMES,
  ATTACK_5_FRAMES,
  CHIND_AIM_E,
  CHIND_ATK_1,
  CHIND_ATK_2,
  CHIND_ATK_3,
  CHIND_FIRE_E,
  CHIND_GRAB_THROW,
  CHIND_PETAL_SLASH,
  DENRAI_AIR_SHOOT,

  DENRAI_SHOOT,
  DENRAI_TOSS_COIN,
  LUNGE_SLASH_FRAMES,
  SKILL_E_FRAMES,
  SKILL_Q_FRAMES,
  SPIN_SLASH_FRAMES,
} from './keyframes';
import { clamp, sampleKeyframes, smoothstep } from './poseMath';

export function evaluateClassicHeroPose(
  state: FighterState,
  norm: number,
  animClock: number,
): BonePose | null {
  switch (state) {
    case 'attack1':
      return sampleKeyframes(ATTACK_1_FRAMES, norm);
    case 'attack2':
      return sampleKeyframes(ATTACK_2_FRAMES, norm);
    case 'attack3':
    case 'backSpin':
      return sampleKeyframes(SPIN_SLASH_FRAMES, norm);
    case 'attack4':
    case 'lungeSlash':
      return sampleKeyframes(LUNGE_SLASH_FRAMES, norm);
    case 'attack5':
      return sampleKeyframes(ATTACK_5_FRAMES, norm);
    case 'airAttack1':
      return sampleKeyframes(AIR_ATTACK_1_FRAMES, norm);
    case 'airAttack2':
      return sampleKeyframes(AIR_ATTACK_2_FRAMES, norm);
    case 'skillE':
      return sampleKeyframes(SKILL_E_FRAMES, norm);
    case 'airSkillE':
      return sampleKeyframes(AIR_SKILL_E_FRAMES, norm);
    case 'skillQ':
    case 'airSkillQ': {
      // Phase 1 (0..0.32): Leap high & spread arms summoning full 360° circular ring of 15 swords!
      if (norm < 0.32) {
        const rise = smoothstep(norm / 0.32);
        return {
          hipY: -8 - rise * 6,
          hipX: 0,
          torso: -0.14 * rise,
          head: -0.12,
          upperArmL: -0.6 - rise * 1.2,
          lowerArmL: 0.35,
          upperArmR: 0.5 + rise * 1.4,
          lowerArmR: 0.28,
          upperLegL: -0.45,
          lowerLegL: -0.58,
          upperLegR: 0.52,
          lowerLegR: -0.52,
          bladeLenR: 1.15,
          bladeAngleR: -0.6,
          bladeLenL: 0,
        };
      }
      // Phase 2 (0.32..0.68): Dramatic Hand-Flick pointing directly toward enemy as circular swords shoot out!
      if (norm < 0.68) {
        const flick = smoothstep(Math.min(1, (norm - 0.32) / 0.14));
        return {
          hipY: -12,
          hipX: flick * 8,
          torso: 0.18 * flick,
          head: 0.06,
          upperArmL: -0.75,
          lowerArmL: 0.55,
          upperArmR: 1.85 - flick * 0.55, // Crisp downward-forward hand flick directing all 15 swords!
          lowerArmR: 0.4 - flick * 0.32,
          upperLegL: -0.42,
          lowerLegL: -0.5,
          upperLegR: 0.48,
          lowerLegR: -0.44,
          bladeLenR: 1.12,
          bladeAngleR: 0.15,
          bladeLenL: 0,
        };
      }
      // Phase 3 (0.68..1.0): Meteor plunge down to ground shockwave slam!
      return sampleKeyframes(SKILL_Q_FRAMES, norm);
    }
    case 'kazetsuAttack1':
      return { ...sampleKeyframes(ATTACK_1_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAttack2':
      return { ...sampleKeyframes(ATTACK_2_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAttack3':
      return { ...sampleKeyframes(SPIN_SLASH_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAttack4':
      return { ...sampleKeyframes(ATTACK_5_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuLunge':
      return { ...sampleKeyframes(LUNGE_SLASH_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuBackSlash':
      return { ...sampleKeyframes(SPIN_SLASH_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAir1':
      return { ...sampleKeyframes(AIR_ATTACK_1_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAir2':
      return { ...sampleKeyframes(AIR_ATTACK_2_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuSkillE':
      return { ...sampleKeyframes(SKILL_E_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuAirSkillE':
      return { ...sampleKeyframes(AIR_SKILL_E_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuSkillQ':
      return { ...sampleKeyframes(SPIN_SLASH_FRAMES, norm), bladeLenL: 0 };
    case 'kazetsuStormSlash': {
      // Rapid alternating mid-air cross slashes inside Q Typhoon!
      const snap = Math.sin(norm * Math.PI);
      const sweep = -1.7 + norm * 3.4;
      return {
        hipY: -4,
        hipX: 12 * snap,
        torso: 0.42 + snap * 0.25,
        head: -0.14,
        upperArmL: -0.85,
        lowerArmL: 0.65,
        upperArmR: sweep,
        lowerArmR: 0.35 + snap * 0.45,
        upperLegL: -0.62,
        lowerLegL: -0.45,
        upperLegR: 0.58,
        lowerLegR: -0.52,
        bladeLenR: 1.22,
        bladeAngleR: 0.45 + norm * 1.1,
        bladeLenL: 0,
        scaleX: 1.06,
        scaleY: 0.96,
      };
    }
    case 'gnyxAttack1':
      return { ...sampleKeyframes(ATTACK_1_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'gnyxAttack2':
      return { ...sampleKeyframes(ATTACK_2_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'gnyxAttack3':
      return { ...sampleKeyframes(ATTACK_5_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'gnyxAirAttack':
      return { ...sampleKeyframes(AIR_ATTACK_1_FRAMES, norm), bladeLenR: 0, bladeLenL: 0 };
    case 'gnyxSkillE': {
      const yank = Math.sin(norm * Math.PI);
      return {
        hipY: 4,
        hipX: -12 * yank,
        torso: -0.18 * yank,
        head: 0.05,
        upperArmL: 0.9 - yank * 1.25,
        lowerArmL: 0.4 + yank * 0.8,
        upperArmR: 1.25 - yank * 1.35,
        lowerArmR: 0.35 + yank * 0.8,
        upperLegL: -0.45,
        lowerLegL: -0.25,
        upperLegR: 0.52,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'gnyxSkillQ': {
      const lift = Math.sin(clamp(norm * 1.3, 0, 1) * Math.PI);
      return {
        hipY: -8 * lift,
        hipX: 0,
        torso: -0.12 * lift,
        head: -0.15,
        upperArmL: -2.25,
        lowerArmL: -0.35,
        upperArmR: 2.25,
        lowerArmR: 0.35,
        upperLegL: -0.28,
        lowerLegL: -0.18,
        upperLegR: 0.3,
        lowerLegR: -0.2,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'alkoneAttack1':
    case 'alkoneAirStab':
      return sampleKeyframes(ALKONE_ATK_1, norm);
    case 'alkoneAirPlunge':
      return { ...sampleKeyframes(AIR_ATTACK_2_FRAMES, norm), bladeLenL: 0 };
    case 'alkoneAttack2':
      return sampleKeyframes(ALKONE_ATK_2, norm);
    case 'alkoneAttack3':
    case 'alkoneAttack4':
    case 'alkoneBlinkStrike':
    case 'alkoneUltDash':
      return sampleKeyframes(ALKONE_ATK_3, norm);
    case 'alkoneThrowE':
      return sampleKeyframes(ALKONE_THROW_E, norm);
    case 'alkoneEmpoweredStab':
      return sampleKeyframes(ALKONE_EMPOWERED_STAB, norm);
    case 'denraiShoot':
      return sampleKeyframes(DENRAI_SHOOT, norm);
    case 'denraiAirShoot':
      return sampleKeyframes(DENRAI_AIR_SHOOT, norm);
    case 'denraiTossCoin':
      return sampleKeyframes(DENRAI_TOSS_COIN, norm);
    case 'denraiHighNoon': {
      // Phase 1 (0..0.72): Farther backward gunslinger leap firing Dual Revolvers alternating Left & Right!
      if (norm < DENRAI_Q.recovery) {
        const alt = Math.sin(animClock * 42) * 0.16;
        return {
          hipY: -4,
          hipX: -6,
          torso: -0.26,
          head: 0.14,
          upperArmL: 1.28 + alt, // Left gun aimed forward!
          lowerArmL: 0.12,
          upperArmR: 1.38 - alt, // Right gun aimed forward!
          lowerArmR: 0.12,
          upperLegL: -0.52,
          lowerLegL: -0.72,
          upperLegR: 0.62,
          lowerLegR: -0.58,
          bladeLenR: 0,
          bladeLenL: 0,
        };
      }
      // Phase 2 (0.72..1.0): Stylish Backward Somersault (Lộn Ngược Về Sau) while holstering 1 gun!
      const flipT = clamp((norm - DENRAI_Q.recovery) / (1 - DENRAI_Q.recovery), 0, 1);
      const flipAngle = -flipT * Math.PI * 2; // Full clean 360° backward flip!
      const tuck = Math.sin(flipT * Math.PI);
      return {
        hipY: -6 * tuck,
        hipX: -4,
        torso: flipAngle,
        head: -0.15 * tuck,
        upperArmL: -0.25 - tuck * 0.4, // Left hand tucks 2nd revolver smoothly back into hip holster!
        lowerArmL: 1.1 + tuck * 0.4,
        upperArmR: 0.85,
        lowerArmR: 0.65,
        upperLegL: -0.45 - tuck * 0.65,
        lowerLegL: -0.45 - tuck * 0.85,
        upperLegR: 0.45 + tuck * 0.55,
        lowerLegR: -0.45 - tuck * 0.85,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'denraiReload': {
      const spin = Math.sin(norm * Math.PI * 2);
      return {
        hipY: 5, hipX: -3, torso: 0.12, head: 0.08,
        upperArmL: 0.55, lowerArmL: 1.25,
        upperArmR: 0.65 + spin * 0.18, lowerArmR: 1.35,
        upperLegL: -0.35, lowerLegL: -0.22,
        upperLegR: 0.45, lowerLegR: -0.28,
        bladeLenR: 0, bladeLenL: 0,
      };
    }
    case 'chindAttack1':
    case 'chindAirAttack':
      return sampleKeyframes(CHIND_ATK_1, norm);
    case 'chindAttack2':
      return sampleKeyframes(CHIND_ATK_2, norm);
    case 'chindAttack3':
      return sampleKeyframes(CHIND_ATK_3, norm);
    case 'chindAimE':
      return sampleKeyframes(CHIND_AIM_E, norm);
    case 'chindFireE':
      return sampleKeyframes(CHIND_FIRE_E, norm);
    case 'chindPetalSlash':
      return sampleKeyframes(CHIND_PETAL_SLASH, norm);
    case 'chindGrabThrow':
      return sampleKeyframes(CHIND_GRAB_THROW, norm);
    case 'aetherThrow':
    case 'aetherAirThrow': {
      const snap = Math.sin(clamp(norm * 1.4, 0, 1) * Math.PI);
      return {
        hipY: 2,
        hipX: snap * 8,
        torso: 0.14 + snap * 0.24,
        head: -0.06,
        upperArmL: -0.45 + snap * 1.85,
        lowerArmL: 0.45 - snap * 0.25,
        upperArmR: 0.35 - snap * 0.25,
        lowerArmR: 0.55,
        upperLegL: -0.35,
        lowerLegL: -0.22,
        upperLegR: 0.48,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'aetherBeamE': {
      const hum = Math.sin(animClock * 24) * 0.04;
      return {
        hipY: 4,
        hipX: -4,
        torso: 0.16 + hum,
        head: -0.08,
        upperArmL: 0.95,
        lowerArmL: 0.35,
        upperArmR: 1.28 + hum,
        lowerArmR: 0.14,
        upperLegL: -0.46,
        lowerLegL: -0.28,
        upperLegR: 0.56,
        lowerLegR: -0.34,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'aetherStormQ': {
      // Phase 1 (0..0.38): Raise staff overhead; Phase 2 (0.38..1.0): SLAM staff straight into ground!
      if (norm < 0.36) {
        const lift = smoothstep(norm / 0.36);
        return {
          hipY: 2 - lift * 6,
          hipX: 0,
          torso: -0.1 * lift,
          head: -0.22 * lift,
          upperArmL: 0.6 + lift * 1.7,
          lowerArmL: 0.35,
          upperArmR: 0.7 + lift * 1.9,
          lowerArmR: 0.2,
          upperLegL: -0.32,
          lowerLegL: -0.2,
          upperLegR: 0.38,
          lowerLegR: -0.22,
          bladeLenR: 0,
          bladeLenL: 0,
        };
      }
      return {
        hipY: 9,
        hipX: 4,
        torso: 0.24,
        head: -0.1,
        upperArmL: 0.45,
        lowerArmL: 0.6,
        upperArmR: 0.68,
        lowerArmR: 0.15,
        upperLegL: -0.5,
        lowerLegL: -0.3,
        upperLegR: 0.54,
        lowerLegR: -0.36,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    default:
      return null;
  }
}
