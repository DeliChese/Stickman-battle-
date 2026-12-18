import { BonePose, CharacterId, FighterState } from '../types';
import { evaluateWave2HeroActionPose, evaluateWave2HeroIdlePose } from './wave2HeroPoses';

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/** Signature Idle stances for Takayo, Oceanor, and Huyiyang */
export function evaluateNewHeroIdlePose(stance: CharacterId, animClock: number): BonePose | null {
  if (stance === 'takayo') {
    // Broad-shouldered Heavy Mecha Brawler stance: guarded fists up, braced stance
    const breath = Math.sin(animClock * 2.5);
    return {
      hipY: 5 + breath * 1.1,
      hipX: 0,
      torso: 0.1 + breath * 0.015,
      head: -0.04,
      upperArmL: 0.52,
      lowerArmL: 1.08,
      upperArmR: 0.34,
      lowerArmR: 1.18 + breath * 0.04,
      upperLegL: -0.44,
      lowerLegL: -0.24,
      upperLegR: 0.46,
      lowerLegR: -0.28,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  if (stance === 'oceanor') {
    // Regal Sea-King stance: Trident planted/poised forward with rhythmic ocean sway
    const sway = Math.sin(animClock * 2.6);
    return {
      hipY: 2 + sway * 1.2,
      hipX: 0,
      torso: 0.05 + sway * 0.02,
      head: -0.03,
      upperArmL: -0.26,
      lowerArmL: 0.48,
      upperArmR: 0.72 + sway * 0.04,
      lowerArmR: 0.38,
      upperLegL: -0.34,
      lowerLegL: -0.18,
      upperLegR: 0.42,
      lowerLegR: -0.22,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  if (stance === 'huyiyang') {
    // Playful agile Chinese Firecracker Marksman stance: bouncing knees, juggling lit cracker!
    const bounce = Math.sin(animClock * 4.2);
    return {
      hipY: 3 + Math.abs(bounce) * 1.5,
      hipX: 0,
      torso: 0.12 + bounce * 0.02,
      head: -0.04,
      upperArmL: -0.32,
      lowerArmL: 0.72,
      upperArmR: 0.58 + bounce * 0.12,
      lowerArmR: 0.85 - bounce * 0.08,
      upperLegL: -0.38,
      lowerLegL: -0.26,
      upperLegR: 0.44,
      lowerLegR: -0.3,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  return evaluateWave2HeroIdlePose(stance, animClock);
}

/** Combat / Skill poses for Takayo, Oceanor, and Huyiyang */
export function evaluateNewHeroActionPose(
  state: FighterState,
  norm: number,
  animClock: number
): BonePose | null {
  switch (state) {
    // =========================================================================
    // TAKAYO — Hydraulic Gauntlets, Grab Slam & Robot Rocket Punch
    // =========================================================================
    case 'takayoAttack1': {
      const punch = norm < 0.3 ? smoothstep(norm / 0.3) : 1 - smoothstep((norm - 0.3) / 0.7) * 0.45;
      return {
        hipY: 5,
        hipX: punch * 10,
        torso: 0.12 + punch * 0.2,
        head: -0.08,
        upperArmL: -0.3,
        lowerArmL: 0.85,
        upperArmR: -0.2 + punch * 1.65,
        lowerArmR: 1.15 - punch * 1.0,
        upperLegL: -0.5,
        lowerLegL: -0.28,
        upperLegR: 0.56,
        lowerLegR: -0.34,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takayoAttack2': {
      const upper = smoothstep(Math.min(1, norm * 2.1));
      return {
        hipY: 7 - upper * 8,
        hipX: upper * 8,
        torso: 0.2 - upper * 0.32,
        head: -0.15,
        upperArmL: 0.3 + upper * 2.0,
        lowerArmL: 1.1 - upper * 0.65,
        upperArmR: -0.4,
        lowerArmR: 0.9,
        upperLegL: -0.42,
        lowerLegL: -0.22,
        upperLegR: 0.52,
        lowerLegR: -0.25,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takayoAttack3': {
      // Explosive Boxing KNOCKOUT UPPERCUT rising from crouch to sky!
      const rise = smoothstep(Math.min(1, norm * 2.3));
      return {
        hipY: 12 - rise * 14,
        hipX: rise * 10,
        torso: 0.32 - rise * 0.56,
        head: -0.22,
        upperArmL: -0.35,
        lowerArmL: 1.15,
        upperArmR: 0.15 + rise * 2.25,
        lowerArmR: 1.35 - rise * 0.85,
        upperLegL: -0.46,
        lowerLegL: -0.22,
        upperLegR: 0.58,
        lowerLegR: -0.18,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takayoLunge': {
      return {
        hipY: 7,
        hipX: 14,
        torso: 0.36,
        head: -0.12,
        upperArmL: 0.9,
        lowerArmL: 0.95,
        upperArmR: 1.25,
        lowerArmR: 0.35,
        upperLegL: -0.68,
        lowerLegL: -0.38,
        upperLegR: 0.7,
        lowerLegR: -0.45,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takayoAttack4': {
      const slam = norm < 0.35 ? 0 : smoothstep((norm - 0.35) / 0.35);
      return {
        hipY: 2 + slam * 10,
        hipX: slam * 8,
        torso: -0.18 + slam * 0.58,
        head: -0.05,
        upperArmL: 2.3 - slam * 1.65,
        lowerArmL: 0.4 + slam * 0.2,
        upperArmR: 2.35 - slam * 1.65,
        lowerArmR: 0.4 + slam * 0.2,
        upperLegL: -0.52,
        lowerLegL: -0.32,
        upperLegR: 0.58,
        lowerLegR: -0.4,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takayoAir1':
    case 'takayoAirPlunge': {
      return {
        hipY: -4,
        hipX: 6,
        torso: 0.32,
        head: -0.1,
        upperArmL: 1.1,
        lowerArmL: 0.3,
        upperArmR: 1.25,
        lowerArmR: 0.25,
        upperLegL: -0.45,
        lowerLegL: -0.7,
        upperLegR: 0.5,
        lowerLegR: -0.65,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takayoSkillE': {
      // Grab-dash lunge arms wide then backward suplex-slam!
      const flip = norm > 0.55 ? smoothstep((norm - 0.55) / 0.35) : 0;
      return {
        hipY: 8 - flip * 5,
        hipX: 12 - flip * 16,
        torso: 0.34 - flip * 0.55,
        head: -0.1,
        upperArmL: 1.35 - flip * 2.2,
        lowerArmL: 0.35,
        upperArmR: 1.45 - flip * 2.2,
        lowerArmR: 0.35,
        upperLegL: -0.62,
        lowerLegL: -0.34,
        upperLegR: 0.65,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takayoTransformQ': {
      // Heroic Giant Robot Power-Up Roar: arms flared out, chest puffed!
      const roar = smoothstep(Math.min(1, norm * 2.0));
      return {
        hipY: 6 - roar * 5,
        hipX: 0,
        torso: -0.16 * roar,
        head: -0.22 * roar,
        upperArmL: -0.5 - roar * 0.4,
        lowerArmL: 1.15,
        upperArmR: 0.5 + roar * 0.4,
        lowerArmR: 1.15,
        upperLegL: -0.52,
        lowerLegL: -0.28,
        upperLegR: 0.52,
        lowerLegR: -0.28,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takayoRocketPunchE': {
      const load = smoothstep(norm / 0.30);
      const strike = smoothstep((norm - 0.29) / 0.14);
      const recover = smoothstep((norm - 0.63) / 0.37);
      return {
        hipY: 6 + load * 4 - strike * 4,
        hipX: -8 * load + 27 * strike - 15 * recover,
        torso: -0.14 * load + 0.63 * strike - 0.37 * recover,
        head: -0.09,
        upperArmL: 0.66 - strike * 0.76,
        lowerArmL: 1.1,
        upperArmR: -0.22 - 0.62 * load + 2.30 * strike - 0.88 * recover,
        lowerArmR: 1.32 + 0.2 * load - 1.43 * strike + 0.92 * recover,
        upperLegL: -0.57 - 0.24 * strike,
        lowerLegL: -0.33,
        upperLegR: 0.57,
        lowerLegR: -0.46 + 0.29 * strike,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }

    // =========================================================================
    // OCEANOR — Trident Sweeps, Ocean Lightning & Shark Summon
    // =========================================================================
    case 'oceanorAttack1': {
      const swing = smoothstep(Math.min(1, norm * 2.0));
      return {
        hipY: 4,
        hipX: swing * 8,
        torso: 0.08 + swing * 0.16,
        head: -0.06,
        upperArmL: 0.4,
        lowerArmL: 0.55,
        upperArmR: 0.3 + swing * 1.15,
        lowerArmR: 0.45 - swing * 0.25,
        upperLegL: -0.44,
        lowerLegL: -0.22,
        upperLegR: 0.54,
        lowerLegR: -0.28,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'oceanorAttack2': {
      const thrust = smoothstep(Math.min(1, norm / 0.43)) * (1 - 0.65 * smoothstep(Math.max(0, (norm - 0.63) / 0.37)));
      return {
        hipY: 6,
        hipX: 14 * thrust,
        torso: 0.1 + 0.18 * thrust,
        head: -0.1,
        upperArmL: 0.95,
        lowerArmL: 0.35,
        upperArmR: 0.66 + 0.82 * thrust,
        lowerArmR: 0.38 - 0.3 * thrust,
        upperLegL: -0.64,
        lowerLegL: -0.32,
        upperLegR: 0.68,
        lowerLegR: -0.36,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'oceanorAttack3': {
      const slam = norm < 0.35 ? 0 : smoothstep((norm - 0.35) / 0.35);
      return {
        hipY: 2 + slam * 8,
        hipX: slam * 10,
        torso: -0.14 + slam * 0.48,
        head: -0.06,
        upperArmL: 1.5 - slam * 0.9,
        lowerArmL: 0.45,
        upperArmR: 2.2 - slam * 1.35,
        lowerArmR: 0.25,
        upperLegL: -0.5,
        lowerLegL: -0.28,
        upperLegR: 0.58,
        lowerLegR: -0.35,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'oceanorAir1': {
      const sweep = smoothstep(Math.min(1, norm / 0.64));
      return {
        hipY: -2,
        hipX: 8,
        torso: 0.24,
        head: -0.06,
        upperArmL: 0.5,
        lowerArmL: 0.45,
        upperArmR: 0.48 + 1.32 * sweep,
        lowerArmR: 0.42 - 0.28 * sweep,
        upperLegL: -0.4,
        lowerLegL: -0.65,
        upperLegR: 0.48,
        lowerLegR: -0.55,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'oceanorSkillE': {
      // Trident aimed forward channeling high-voltage ocean lightning!
      const hum = Math.sin(animClock * 38) * 0.04;
      return {
        hipY: 6,
        hipX: -4,
        torso: 0.14,
        head: -0.08,
        upperArmL: 1.05,
        lowerArmL: 0.42,
        upperArmR: 1.42 + hum,
        lowerArmR: 0.12,
        upperLegL: -0.54,
        lowerLegL: -0.28,
        upperLegR: 0.62,
        lowerLegR: -0.34,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'oceanorSkillQ': {
      // Raise Trident high summoning Great White Shark from the depths!
      const lift = smoothstep(Math.min(1, norm * 2.2));
      return {
        hipY: 3 - lift * 4,
        hipX: 0,
        torso: -0.14 * lift,
        head: -0.2 * lift,
        upperArmL: -0.35,
        lowerArmL: 0.55,
        upperArmR: 0.8 + lift * 1.8,
        lowerArmR: 0.18,
        upperLegL: -0.42,
        lowerLegL: -0.24,
        upperLegR: 0.48,
        lowerLegR: -0.26,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }

    // =========================================================================
    // HUYIYANG — Chinese Firecracker Toss, Rolling String & Dragon Skyrocket
    // =========================================================================
    case 'huyiyangThrow':
    case 'huyiyangAirThrow': {
      const toss = smoothstep(Math.min(1, norm * 2.4));
      return {
        hipY: 3,
        hipX: toss * 6,
        torso: 0.08 + toss * 0.16,
        head: -0.05,
        upperArmL: -0.35,
        lowerArmL: 0.65,
        upperArmR: 2.0 - toss * 1.1,
        lowerArmR: 0.55 - toss * 0.35,
        upperLegL: -0.4,
        lowerLegL: -0.26,
        upperLegR: 0.48,
        lowerLegR: -0.28,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'huyiyangSkillE': {
      // Low bowling toss unrolling a red firecracker string along the ground!
      const roll = smoothstep(Math.min(1, norm * 2.0));
      return {
        hipY: 10,
        hipX: roll * 10,
        torso: 0.34,
        head: -0.1,
        upperArmL: -0.45,
        lowerArmL: 0.7,
        upperArmR: 0.25 + roll * 0.95,
        lowerArmR: 0.2,
        upperLegL: -0.58,
        lowerLegL: -0.4,
        upperLegR: 0.62,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'huyiyangChargeQ': {
      // Braced athletic stance coiling back with Dragon Firework ready to hurl!
      const sway = Math.sin(animClock * 9.5) * 0.04;
      return {
        hipY: 9,
        hipX: -7,
        torso: -0.14 + sway,
        head: 0.08,
        upperArmL: 1.05,
        lowerArmL: 0.72,
        upperArmR: 2.35 + sway,
        lowerArmR: 0.68,
        upperLegL: -0.58,
        lowerLegL: -0.36,
        upperLegR: 0.62,
        lowerLegR: -0.44,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.03,
        scaleY: 0.97,
      };
    }
    case 'huyiyangSkillQ': {
      // Dramatic 3-phase full-body Dragon Firework hurl animation:
      // 0.00..0.28: Deep wind-up coil -> 0.28..0.58: Explosive whip throw -> 0.58..1.00: Recoil follow-through!
      if (norm < 0.28) {
        const w = smoothstep(norm / 0.28);
        return {
          hipY: 9 + w * 4,
          hipX: -7 - w * 7,
          torso: -0.16 - w * 0.22,
          head: 0.1 + w * 0.12,
          upperArmL: 1.15 + w * 0.45,
          lowerArmL: 0.65 - w * 0.2,
          upperArmR: 2.35 + w * 0.55,
          lowerArmR: 0.75 + w * 0.25,
          upperLegL: -0.62 - w * 0.1,
          lowerLegL: -0.42,
          upperLegR: 0.66 + w * 0.12,
          lowerLegR: -0.52,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.05 + w * 0.04,
          scaleY: 0.95 - w * 0.04,
        };
      }
      if (norm < 0.58) {
        const h = smoothstep((norm - 0.28) / 0.3);
        return {
          hipY: 13 - h * 7,
          hipX: -14 + h * 28,
          torso: -0.38 + h * 0.76,
          head: 0.22 - h * 0.36,
          upperArmL: 1.6 - h * 2.45,
          lowerArmL: 0.45 + h * 0.2,
          upperArmR: 2.9 - h * 1.45,
          lowerArmR: 1.0 - h * 0.85,
          upperLegL: -0.72,
          lowerLegL: -0.22,
          upperLegR: 0.78,
          lowerLegR: -0.34,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.1 - h * 0.06,
          scaleY: 0.91 + h * 0.08,
        };
      }
      const r = smoothstep((norm - 0.58) / 0.42);
      return {
        hipY: 6 - r * 2,
        hipX: 14 - r * 14,
        torso: 0.38 - r * 0.28,
        head: -0.14 + r * 0.1,
        upperArmL: -0.85 + r * 0.5,
        lowerArmL: 0.65,
        upperArmR: 1.45 - r * 0.35,
        lowerArmR: 0.15 + r * 0.35,
        upperLegL: -0.72 + r * 0.32,
        lowerLegL: -0.22 - r * 0.04,
        upperLegR: 0.78 - r * 0.3,
        lowerLegR: -0.34 + r * 0.06,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.04 - r * 0.04,
        scaleY: 0.99 + r * 0.01,
      };
    }
    default:
      return evaluateWave2HeroActionPose(state, norm, animClock);
  }
}
