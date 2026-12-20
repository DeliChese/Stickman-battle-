import { BonePose, CharacterId, FighterState } from '../types';

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/** Signature Idle stances for Kensei, Chronos, Nagozae, and ZhiMing */
export function evaluateWave2HeroIdlePose(stance: CharacterId, animClock: number): BonePose | null {
  if (stance === 'kensei') {
    // Low Iaido Guard stance: right hand poised on Nodachi hilt, calm steady breathing
    const breath = Math.sin(animClock * 2.2);
    return {
      hipY: 6 + breath * 0.9,
      hipX: 0,
      torso: 0.14 + breath * 0.015,
      head: -0.06,
      upperArmL: 0.56,
      lowerArmL: 0.96,
      upperArmR: 0.28,
      lowerArmR: 1.05 + breath * 0.03,
      upperLegL: -0.46,
      lowerLegL: -0.26,
      upperLegR: 0.52,
      lowerLegR: -0.3,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  if (stance === 'chronos') {
    // Levitating Time-Mage poise: hovering gently above floor, clock-staff angled upright
    const hover = Math.sin(animClock * 2.8);
    return {
      hipY: -4 + hover * 3.2,
      hipX: 0,
      torso: -0.04 + hover * 0.02,
      head: 0.02,
      upperArmL: -0.22,
      lowerArmL: 0.65,
      upperArmR: 0.72 + hover * 0.04,
      lowerArmR: 0.42,
      upperLegL: -0.22,
      lowerLegL: -0.18,
      upperLegR: 0.28,
      lowerLegR: -0.22,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  if (stance === 'nagozae') {
    // Agile crouching Shinobi stance: low center of gravity, tanto reversed, kunai hand ready
    const bob = Math.sin(animClock * 4.4);
    return {
      hipY: 9 + bob * 1.1,
      hipX: 2,
      torso: 0.28 + bob * 0.02,
      head: -0.12,
      upperArmL: 0.72,
      lowerArmL: 0.88,
      upperArmR: -0.45,
      lowerArmR: 0.92,
      upperLegL: -0.54,
      lowerLegL: -0.36,
      upperLegR: 0.58,
      lowerLegR: -0.42,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  if (stance === 'zhiming') {
    // Graceful Ancient Chinese Sword-Mage stance: sword sheathed diagonally at hip, right hand resting near hilt/gourd, left hand in sword-seal!
    const sway = Math.sin(animClock * 2.4);
    return {
      hipY: 3 + sway * 1.4,
      hipX: 0,
      torso: 0.04 + sway * 0.025,
      head: -0.04,
      upperArmL: 0.92 + sway * 0.05,
      lowerArmL: 0.62,
      upperArmR: 0.12 - sway * 0.03,
      lowerArmR: 0.78,
      upperLegL: -0.36,
      lowerLegL: -0.2,
      upperLegR: 0.44,
      lowerLegR: -0.24,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  if (stance === 'kohano') {
    // Relaxed asymmetric street-assassin idle: off-hand tucked into hoodie pocket,
    // right arm resting up near shoulder slinging the Midnight Iron Bat diagonally!
    const bob = Math.sin(animClock * 2.8);
    return {
      hipY: 4 + bob * 1.1,
      hipX: -1,
      torso: 0.09 + bob * 0.018,
      head: -0.05,
      upperArmL: -0.22 + bob * 0.015,
      lowerArmL: 0.62,
      upperArmR: 0.56 + bob * 0.03,
      lowerArmR: 1.52,
      upperLegL: -0.36,
      lowerLegL: -0.18,
      upperLegR: 0.44,
      lowerLegR: -0.22,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  if (stance === 'enader') {
    const breath = Math.sin(animClock * 2.3);
    return {
      hipY: 4 + breath * 1.0,
      hipX: -2,
      torso: 0.08 + breath * 0.015,
      head: -0.04,
      upperArmL: 0.76,
      lowerArmL: 0.56,
      upperArmR: 1.38 + breath * 0.02,
      lowerArmR: 0.16,
      upperLegL: -0.42,
      lowerLegL: -0.22,
      upperLegR: 0.46,
      lowerLegR: -0.24,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  if (stance === 'tfuneon') {
    // Tactical SWAT Operator Stance: Ballistic Shield braced forward-left, right hand poised with Baton/Rifle!
    const breath = Math.sin(animClock * 2.7);
    return {
      hipY: 4 + breath * 1.0,
      hipX: 0,
      torso: 0.1 + breath * 0.015,
      head: -0.04,
      upperArmL: 0.92,
      lowerArmL: 0.95,
      upperArmR: 0.36 + breath * 0.03,
      lowerArmR: 0.88,
      upperLegL: -0.42,
      lowerLegL: -0.24,
      upperLegR: 0.48,
      lowerLegR: -0.28,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  if (stance === 'veldris') {
    // Agile Eclipse Rail-Marksman Stance: low braced hunter posture, rail-crossbow leveled forward!
    const breath = Math.sin(animClock * 3.1);
    return {
      hipY: 7 + breath * 0.9,
      hipX: 2,
      torso: 0.18 + breath * 0.018,
      head: -0.08,
      upperArmL: 1.08,
      lowerArmL: 0.42,
      upperArmR: 1.28 + breath * 0.02,
      lowerArmR: 0.24,
      upperLegL: -0.52,
      lowerLegL: -0.32,
      upperLegR: 0.56,
      lowerLegR: -0.36,
      bladeLenR: 0,
      bladeLenL: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }
  return null;
}

/** Combat / Skill poses for Kensei, Chronos, Nagozae, and ZhiMing */
export function evaluateWave2HeroActionPose(
  state: FighterState,
  norm: number,
  animClock: number
): BonePose | null {
  switch (state) {
    // =========================================================================
    // 13. KENSEI — Nodachi Iaido Slashes, Parry Stance & Counter Slash
    // =========================================================================
    case 'kenseiAttack1': {
      const s = smoothstep(Math.min(1, norm * 2.1));
      return {
        hipY: 6,
        hipX: s * 12,
        torso: 0.1 + s * 0.22,
        head: -0.08,
        upperArmL: 0.35,
        lowerArmL: 0.72,
        upperArmR: -0.35 + s * 1.85,
        lowerArmR: 0.85 - s * 0.65,
        upperLegL: -0.5,
        lowerLegL: -0.26,
        upperLegR: 0.58,
        lowerLegR: -0.32,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'kenseiAttack2': {
      const s = smoothstep(Math.min(1, norm * 2.0));
      return {
        hipY: 5,
        hipX: s * 10,
        torso: 0.22 - s * 0.24,
        head: -0.08,
        upperArmL: 0.65,
        lowerArmL: 0.55,
        upperArmR: 1.75 - s * 1.75,
        lowerArmR: 0.35 + s * 0.25,
        upperLegL: -0.48,
        lowerLegL: -0.24,
        upperLegR: 0.56,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'kenseiAttack3': {
      // Heavy Vertical Nodachi Overhead Armor-Breaking Cleave!
      const slam = norm < 0.32 ? 0 : smoothstep((norm - 0.32) / 0.36);
      return {
        hipY: 2 + slam * 10,
        hipX: slam * 14,
        torso: -0.22 + slam * 0.62,
        head: -0.05,
        upperArmL: 2.1 - slam * 1.45,
        lowerArmL: 0.35,
        upperArmR: 2.45 - slam * 1.85,
        lowerArmR: 0.25,
        upperLegL: -0.54,
        lowerLegL: -0.3,
        upperLegR: 0.62,
        lowerLegR: -0.38,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'kenseiAir1': {
      const spin = smoothstep(Math.min(1, norm * 2.0));
      return {
        hipY: -2,
        hipX: 8,
        torso: 0.22,
        head: -0.06,
        upperArmL: 0.4,
        lowerArmL: 0.6,
        upperArmR: 2.0 - spin * 1.8,
        lowerArmR: 0.25,
        upperLegL: -0.4,
        lowerLegL: -0.65,
        upperLegR: 0.48,
        lowerLegR: -0.55,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'kenseiParryE': {
      // Iconic Iaido Parry Guard: crouched braced, Nodachi held diagonally across chest!
      return {
        hipY: 11,
        hipX: -4,
        torso: 0.16,
        head: -0.1,
        upperArmL: 0.92,
        lowerArmL: 0.95,
        upperArmR: 0.78,
        lowerArmR: 1.25,
        upperLegL: -0.58,
        lowerLegL: -0.36,
        upperLegR: 0.62,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'kenseiCounterSlash': {
      // Explosive flash-draw Iaido Counter Slash!
      const s = smoothstep(Math.min(1, norm * 2.8));
      return {
        hipY: 8,
        hipX: 18 * s,
        torso: 0.34,
        head: -0.14,
        upperArmL: -0.55,
        lowerArmL: 0.55,
        upperArmR: 0.1 + s * 1.75,
        lowerArmR: 0.15,
        upperLegL: -0.68,
        lowerLegL: -0.34,
        upperLegR: 0.72,
        lowerLegR: -0.4,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'kenseiSkillQ': {
      // Moonlit Sword Domain activation: blade raised vertically to the sky!
      const lift = smoothstep(Math.min(1, norm * 2.2));
      return {
        hipY: 4 - lift * 4,
        hipX: 0,
        torso: -0.14 * lift,
        head: -0.18 * lift,
        upperArmL: 0.5,
        lowerArmL: 0.95,
        upperArmR: 1.0 + lift * 1.55,
        lowerArmR: 0.2,
        upperLegL: -0.44,
        lowerLegL: -0.22,
        upperLegR: 0.5,
        lowerLegR: -0.26,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }

    // =========================================================================
    // 14. CHRONOS — Time Sand Cast, Rewind & Time Stop
    // =========================================================================
    case 'chronosCast':
    case 'chronosAirCast': {
      const cast = smoothstep(Math.min(1, norm * 2.4));
      return {
        hipY: -4,
        hipX: cast * 6,
        torso: 0.08 + cast * 0.12,
        head: -0.04,
        upperArmL: -0.3,
        lowerArmL: 0.65,
        upperArmR: 0.9 + cast * 0.65,
        lowerArmR: 0.35 - cast * 0.25,
        upperLegL: -0.28,
        lowerLegL: -0.2,
        upperLegR: 0.34,
        lowerLegR: -0.24,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'chronosRewindE': {
      // Twisting clock-hand snap rewind pose!
      const snap = smoothstep(Math.min(1, norm * 2.4));
      return {
        hipY: -8,
        hipX: -snap * 6,
        torso: -0.16,
        head: -0.1,
        upperArmL: 1.25,
        lowerArmL: 0.65,
        upperArmR: 1.85 - snap * 0.5,
        lowerArmR: 0.3,
        upperLegL: -0.35,
        lowerLegL: -0.45,
        upperLegR: 0.42,
        lowerLegR: -0.35,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'chronosTimeStopQ': {
      // Grand Time-Stop Invocation: both arms spread wide commanding the giant clock!
      const open = smoothstep(Math.min(1, norm * 2.1));
      return {
        hipY: -12,
        hipX: 0,
        torso: -0.16 * open,
        head: -0.2 * open,
        upperArmL: -0.6 - open * 0.7,
        lowerArmL: 0.45,
        upperArmR: 0.8 + open * 1.1,
        lowerArmR: 0.25,
        upperLegL: -0.25,
        lowerLegL: -0.3,
        upperLegR: 0.3,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }

    // =========================================================================
    // 15. NAGOZAE — Rapid Shinobi Tanto & Kunai Combo, Shadow Dash & X-Barrage
    // =========================================================================
    case 'nagozaeAttack1':
    case 'nagozaeAttack2': {
      const s = smoothstep(Math.min(1, norm * 2.6));
      const isSecond = state === 'nagozaeAttack2';
      return {
        hipY: 9,
        hipX: 12 * s,
        torso: 0.32,
        head: -0.12,
        upperArmL: isSecond ? 0.3 + s * 1.5 : -0.4,
        lowerArmL: isSecond ? 0.25 : 0.75,
        upperArmR: isSecond ? -0.45 : 0.25 + s * 1.55,
        lowerArmR: isSecond ? 0.75 : 0.2,
        upperLegL: -0.58,
        lowerLegL: -0.36,
        upperLegR: 0.64,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'nagozaeAttack3':
    case 'nagozaeAttack4': {
      const spin = smoothstep(Math.min(1, norm * 2.3));
      return {
        hipY: 7,
        hipX: 10 * spin,
        torso: 0.26,
        head: -0.1,
        upperArmL: 1.4 - spin * 1.6,
        lowerArmL: 0.3,
        upperArmR: 0.4 + spin * 1.45,
        lowerArmR: 0.2,
        upperLegL: -0.52,
        lowerLegL: -0.32,
        upperLegR: 0.6,
        lowerLegR: -0.38,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'nagozaeAir1':
    case 'nagozaeAirPlunge': {
      return {
        hipY: -2,
        hipX: 8,
        torso: 0.34,
        head: -0.1,
        upperArmL: 1.15,
        lowerArmL: 0.35,
        upperArmR: 1.35,
        lowerArmR: 0.25,
        upperLegL: -0.45,
        lowerLegL: -0.75,
        upperLegR: 0.52,
        lowerLegR: -0.68,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'nagozaeSkillE':
    case 'nagozaeSkillQ': {
      const flicker = Math.sin(animClock * 48) * 0.12;
      return {
        hipY: 10,
        hipX: 16,
        torso: 0.42,
        head: -0.14,
        upperArmL: -0.75 + flicker,
        lowerArmL: 0.45,
        upperArmR: 1.55 - flicker,
        lowerArmR: 0.15,
        upperLegL: -0.68,
        lowerLegL: -0.38,
        upperLegR: 0.72,
        lowerLegR: -0.44,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }

    // =========================================================================
    // 16. ZHIMING — Ancient Chinese Sword-Mage, Dragon Breath & Dragon Dance Q
    // =========================================================================
    case 'zhimingAttack1': {
      const s = smoothstep(Math.min(1, norm * 2.2));
      return {
        hipY: 4,
        hipX: s * 10,
        torso: 0.08 + s * 0.18,
        head: -0.05,
        upperArmL: 1.1,
        lowerArmL: 0.55,
        upperArmR: -0.4 + s * 1.9,
        lowerArmR: 0.4 - s * 0.25,
        upperLegL: -0.44,
        lowerLegL: -0.22,
        upperLegR: 0.54,
        lowerLegR: -0.28,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'zhimingAttack2': {
      const s = smoothstep(Math.min(1, norm * 2.1));
      return {
        hipY: 3,
        hipX: s * 10,
        torso: 0.16 - s * 0.2,
        head: -0.05,
        upperArmL: 0.65,
        lowerArmL: 0.7,
        upperArmR: 1.9 - s * 1.75,
        lowerArmR: 0.28,
        upperLegL: -0.42,
        lowerLegL: -0.22,
        upperLegR: 0.52,
        lowerLegR: -0.26,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'zhimingAttack3': {
      // Flowing 360° wine-splash spinning Jian cleave!
      const spin = smoothstep(Math.min(1, norm * 2.0));
      return {
        hipY: 5,
        hipX: 6 * Math.sin(spin * Math.PI),
        torso: 0.2,
        head: -0.08,
        upperArmL: 1.5 - spin * 2.1,
        lowerArmL: 0.35,
        upperArmR: -0.5 + spin * 2.4,
        lowerArmR: 0.2,
        upperLegL: -0.5,
        lowerLegL: -0.28,
        upperLegR: 0.58,
        lowerLegR: -0.32,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'zhimingAttack4': {
      // Piercing celestial sword lunge + wine gourd flourish!
      const s = smoothstep(Math.min(1, norm * 2.2));
      return {
        hipY: 7,
        hipX: 16 * s,
        torso: 0.3,
        head: -0.1,
        upperArmL: -0.55,
        lowerArmL: 0.65,
        upperArmR: 0.6 + s * 1.0,
        lowerArmR: 0.12,
        upperLegL: -0.64,
        lowerLegL: -0.32,
        upperLegR: 0.68,
        lowerLegR: -0.38,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'zhimingAir1': {
      return {
        hipY: -2,
        hipX: 6,
        torso: 0.22,
        head: -0.06,
        upperArmL: 1.05,
        lowerArmL: 0.45,
        upperArmR: 1.45,
        lowerArmR: 0.2,
        upperLegL: -0.38,
        lowerLegL: -0.62,
        upperLegR: 0.48,
        lowerLegR: -0.54,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'zhimingBreathE': {
      // Poised channel stance: Little Dragon perches on shoulder breathing fire (and ZhiMing leans forward to blow wine if Drunk!)
      const pulse = Math.sin(animClock * 26) * 0.04;
      return {
        hipY: 6,
        hipX: 2,
        torso: 0.14 + pulse,
        head: 0.06,
        upperArmL: 1.15,
        lowerArmL: 0.55,
        upperArmR: 0.15,
        lowerArmR: 0.85,
        upperLegL: -0.52,
        lowerLegL: -0.28,
        upperLegR: 0.58,
        lowerLegR: -0.34,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'zhimingAirDrinkE': {
      // Mid-air Drunken Master Wine Gulp: head tilted back, right arm hoisting the wine gourd to mouth!
      const tilt = smoothstep(Math.min(1, norm * 2.4));
      return {
        hipY: -4,
        hipX: -4,
        torso: -0.26 * tilt,
        head: -0.38 * tilt,
        upperArmL: -0.45,
        lowerArmL: 0.65,
        upperArmR: 1.65 + tilt * 0.45,
        lowerArmR: 1.35,
        upperLegL: -0.42,
        lowerLegL: -0.72,
        upperLegR: 0.48,
        lowerLegR: -0.62,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'zhimingDrawQ': {
      // Graceful Martial Sword-Dance guiding the Dragon Path!
      const dance = Math.sin(animClock * 7.5);
      return {
        hipY: -4 + dance * 3,
        hipX: dance * 5,
        torso: -0.06 + dance * 0.12,
        head: -0.1,
        upperArmL: 1.35 + dance * 0.45,
        lowerArmL: 0.45,
        upperArmR: 1.65 - dance * 0.55,
        lowerArmR: 0.28,
        upperLegL: -0.35,
        lowerLegL: -0.35,
        upperLegR: 0.42,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'zhimingDragonQ': {
      // Pointing sword skyward commanding Colossal Fire Dragon!
      return {
        hipY: 2,
        hipX: 8,
        torso: -0.14,
        head: -0.18,
        upperArmL: -0.4,
        lowerArmL: 0.6,
        upperArmR: 2.35,
        lowerArmR: 0.12,
        upperLegL: -0.48,
        lowerLegL: -0.26,
        upperLegR: 0.56,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }

    // =========================================================================
    // 17. TFUNEON — SWAT Shield, 2 Batons, Assault Rifle & SMG Spray!
    // =========================================================================
    case 'tfuneonBaton1': {
      const sw = smoothstep(Math.min(1, norm * 2.2));
      return {
        hipY: 5,
        hipX: sw * 8,
        torso: 0.12 + sw * 0.16,
        head: -0.06,
        upperArmL: 1.05, // Shield braced defensively forward!
        lowerArmL: 0.88,
        upperArmR: 1.85 - sw * 1.15,
        lowerArmR: 0.35,
        upperLegL: -0.46,
        lowerLegL: -0.26,
        upperLegR: 0.54,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'tfuneonBaton2': {
      const sw = smoothstep(Math.min(1, norm * 2.1));
      return {
        hipY: 5,
        hipX: sw * 10,
        torso: 0.16 + sw * 0.14,
        head: -0.06,
        upperArmL: 1.12,
        lowerArmL: 0.82,
        upperArmR: 0.4 + sw * 1.4,
        lowerArmR: 0.55 - sw * 0.35,
        upperLegL: -0.48,
        lowerLegL: -0.26,
        upperLegR: 0.58,
        lowerLegR: -0.32,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'tfuneonBaton3': {
      const slam = norm < 0.32 ? 0 : smoothstep((norm - 0.32) / 0.38);
      return {
        hipY: 3 + slam * 8,
        hipX: slam * 12,
        torso: -0.1 + slam * 0.44,
        head: -0.06,
        upperArmL: 1.15,
        lowerArmL: 0.72,
        upperArmR: 2.25 - slam * 1.55,
        lowerArmR: 0.3,
        upperLegL: -0.52,
        lowerLegL: -0.3,
        upperLegR: 0.6,
        lowerLegR: -0.36,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'tfuneonAir1': {
      return {
        hipY: -2,
        hipX: 8,
        torso: 0.24,
        head: -0.08,
        upperArmL: 1.0,
        lowerArmL: 0.85,
        upperArmR: 1.45,
        lowerArmR: 0.25,
        upperLegL: -0.42,
        lowerLegL: -0.65,
        upperLegR: 0.5,
        lowerLegR: -0.58,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'tfuneonRifleShot':
    case 'tfuneonAirRifle': {
      const kick = Math.exp(-norm * 7) * 0.18;
      return {
        hipY: 5,
        hipX: -kick * 16,
        torso: 0.08 - kick * 0.4,
        head: -0.04,
        upperArmL: 0.88,
        lowerArmL: 0.92,
        upperArmR: 1.38 - kick,
        lowerArmR: 0.14,
        upperLegL: -0.46,
        lowerLegL: -0.26,
        upperLegR: 0.54,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'tfuneonReload': {
      const tap = Math.sin(norm * Math.PI * 3) * 0.14;
      return {
        hipY: 6,
        hipX: -2,
        torso: 0.14,
        head: 0.14,
        upperArmL: 0.72 + tap,
        lowerArmL: 1.25,
        upperArmR: 0.68,
        lowerArmR: 1.2,
        upperLegL: -0.42,
        lowerLegL: -0.24,
        upperLegR: 0.46,
        lowerLegR: -0.28,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'tfuneonShockE': {
      // Shield Ram Forward + Stun Baton Jab!
      const ram = smoothstep(Math.min(1, norm * 2.4));
      return {
        hipY: 7,
        hipX: ram * 16,
        torso: 0.34,
        head: -0.12,
        upperArmL: 1.42,
        lowerArmL: 0.25,
        upperArmR: 1.48,
        lowerArmR: 0.15,
        upperLegL: -0.64,
        lowerLegL: -0.34,
        upperLegR: 0.68,
        lowerLegR: -0.4,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'tfuneonAirHeadbashE': {
      // Aerial Overhead Riot Slam smashing straight down onto enemy head!
      const dive = smoothstep(Math.min(1, norm * 1.8));
      return {
        hipY: -4 + dive * 10,
        hipX: 12,
        torso: -0.15 + dive * 0.62,
        head: -0.1,
        upperArmL: 1.15,
        lowerArmL: 0.72,
        upperArmR: 2.4 - dive * 1.7,
        lowerArmR: 0.25,
        upperLegL: -0.48,
        lowerLegL: -0.62,
        upperLegR: 0.56,
        lowerLegR: -0.52,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'tfuneonFortifyE': {
      // Deeply Planted SWAT Shield Fortress Stance!
      return {
        hipY: 11,
        hipX: -4,
        torso: 0.22,
        head: -0.08,
        upperArmL: 1.18,
        lowerArmL: 0.78,
        upperArmR: 0.72,
        lowerArmR: 1.18,
        upperLegL: -0.62,
        lowerLegL: -0.42,
        upperLegR: 0.66,
        lowerLegR: -0.44,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'tfuneonCloseCrushQ': {
      // Phase 1 (0..0.38): Shield Bash; Phase 2 (0.38..0.58): Flex arm high; Phase 3 (0.58..1.0): Crushing Baton Smash!
      if (norm < 0.36) {
        return {
          hipY: 7,
          hipX: 14,
          torso: 0.32,
          head: -0.1,
          upperArmL: 1.48,
          lowerArmL: 0.22,
          upperArmR: -0.35,
          lowerArmR: 1.1,
          upperLegL: -0.58,
          lowerLegL: -0.32,
          upperLegR: 0.64,
          lowerLegR: -0.38,
          bladeLenR: 0,
          bladeLenL: 0,
        };
      }
      const crush = norm < 0.58 ? 0 : smoothstep((norm - 0.58) / 0.24);
      return {
        hipY: 2 + crush * 12,
        hipX: -4 + crush * 16,
        torso: -0.26 + crush * 0.72,
        head: -0.16 + crush * 0.2,
        upperArmL: 0.95,
        lowerArmL: 0.95,
        upperArmR: 2.55 - crush * 1.95,
        lowerArmR: 0.55 - crush * 0.4,
        upperLegL: -0.54,
        lowerLegL: -0.32,
        upperLegR: 0.64,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'tfuneonSmgSprayQ': {
      // Tactical braced SMG spraying continuously toward cursor with muzzle vibration!
      const vib = Math.sin(animClock * 54) * 0.06;
      return {
        hipY: 6,
        hipX: -4,
        torso: 0.14 + vib * 0.5,
        head: -0.06,
        upperArmL: 1.02,
        lowerArmL: 0.85,
        upperArmR: 1.38 + vib,
        lowerArmR: 0.18,
        upperLegL: -0.52,
        lowerLegL: -0.3,
        upperLegR: 0.58,
        lowerLegR: -0.34,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }

    // =========================================================================
    // 18. VELDRIS — Eclipse Rail-Crossbow Shots, Tether Backflip E & Orbital Q
    // =========================================================================
    case 'veldrisShoot':
    case 'veldrisAirShoot': {
      const recoil = Math.exp(-norm * 7.5) * 0.24;
      const isAir = state === 'veldrisAirShoot';
      return {
        hipY: isAir ? -2 : 7,
        hipX: -recoil * 14,
        torso: 0.14 - recoil * 0.35,
        head: -0.06,
        upperArmL: 1.24 - recoil * 0.6,
        lowerArmL: 0.24,
        upperArmR: 1.44 - recoil,
        lowerArmR: 0.14,
        upperLegL: isAir ? -0.45 : -0.54,
        lowerLegL: isAir ? -0.68 : -0.34,
        upperLegR: isAir ? 0.52 : 0.58,
        lowerLegR: isAir ? -0.62 : -0.38,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'veldrisPierceShot': {
      // Heavy Rail-Crossbow Overcharged Piercing Bolt with strong kickback!
      const kick = Math.exp(-norm * 5.2) * 0.38;
      return {
        hipY: 9,
        hipX: -kick * 22,
        torso: 0.08 - kick * 0.55,
        head: -0.04,
        upperArmL: 1.32 - kick * 0.7,
        lowerArmL: 0.18,
        upperArmR: 1.5 - kick * 1.15,
        lowerArmR: 0.1,
        upperLegL: -0.64,
        lowerLegL: -0.38,
        upperLegR: 0.68,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1 + kick * 0.1,
        scaleY: 1 - kick * 0.06,
      };
    }
    case 'veldrisSkillE': {
      // Acrobatic Vaulting Backflip while firing Tether Bolt!
      const tuck = Math.sin(norm * Math.PI);
      return {
        hipY: -8 * tuck,
        hipX: -12 * tuck,
        torso: -0.55 * tuck,
        head: -0.25 * tuck,
        upperArmL: 1.1,
        lowerArmL: 0.55,
        upperArmR: 1.38 + tuck * 0.3,
        lowerArmR: 0.2,
        upperLegL: -0.35 - tuck * 0.55,
        lowerLegL: -0.95 * tuck - 0.25,
        upperLegR: 0.55 - tuck * 0.25,
        lowerLegR: -0.9 * tuck - 0.25,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'veldrisSkillQ': {
      // Tactical Orbital Designator Lock: kneeling braced, pointing rail-laser skyward then locking target!
      const lock = smoothstep(Math.min(1, norm * 2.4));
      return {
        hipY: 10,
        hipX: -4,
        torso: -0.08 + lock * 0.18,
        head: -0.14 + lock * 0.1,
        upperArmL: 1.35 + lock * 0.35,
        lowerArmL: 0.35,
        upperArmR: 1.65 - lock * 0.25,
        lowerArmR: 0.22,
        upperLegL: -0.62,
        lowerLegL: -0.45,
        upperLegR: 0.66,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    // --- KOHANO (Iron Bat Fighter/Summoner S+) ---
    case 'kohanoAttack1':
    case 'kohanoAttack2':
    case 'kohanoAttack3':
    case 'kohanoAttack4':
    case 'kohanoAir1': {
      const swing = Math.sin(norm * Math.PI);
      const rev = state === 'kohanoAttack2' || state === 'kohanoAttack4' ? -1 : 1;
      const upper = state === 'kohanoAttack3' ? -0.9 : 0.2;
      return {
        hipY: 6 - swing * (state === 'kohanoAir1' ? 10 : 2),
        hipX: 4 + swing * 12,
        torso: 0.18 + swing * 0.24 * rev,
        head: -0.08,
        upperArmL: 0.5 - swing * 0.35,
        lowerArmL: 0.8,
        upperArmR: 0.95 + upper + swing * 1.15 * rev,
        lowerArmR: 0.28 + (1 - swing) * 0.55,
        upperLegL: -0.48,
        lowerLegL: -0.28,
        upperLegR: 0.54,
        lowerLegR: -0.32,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'kohanoAttack5': {
      // Heavy overhead x2 iron bat slam
      const slam = smoothstep(Math.min(1, norm * 1.65));
      return {
        hipY: 8 + slam * 6,
        hipX: 8 * slam,
        torso: -0.32 + slam * 0.85,
        head: -0.14 + slam * 0.22,
        upperArmL: 1.9 - slam * 1.4,
        lowerArmL: 0.25,
        upperArmR: 2.35 - slam * 1.85,
        lowerArmR: 0.12,
        upperLegL: -0.58,
        lowerLegL: -0.36,
        upperLegR: 0.64,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1 + slam * 0.08,
        scaleY: 1 - slam * 0.06,
      };
    }
    case 'kohanoSkillE': {
      // First half backflip dodge, second half aggressive lunge slash
      const flip = norm < 0.42 ? smoothstep(norm / 0.42) : 0;
      const lunge = norm >= 0.42 ? smoothstep((norm - 0.42) / 0.35) : 0;
      return {
        hipY: norm < 0.42 ? -18 * Math.sin(flip * Math.PI) : 6,
        hipX: norm < 0.42 ? -10 * flip : 12 * lunge,
        torso: norm < 0.42 ? -flip * Math.PI * 1.6 : 0.45 * lunge,
        head: -0.1,
        upperArmL: 0.6,
        lowerArmL: 0.7,
        upperArmR: 1.2 + Math.sin(norm * 24) * 0.7 * lunge,
        lowerArmR: 0.22,
        upperLegL: -0.48,
        lowerLegL: -0.6 * flip - 0.28,
        upperLegR: 0.56,
        lowerLegR: -0.6 * flip - 0.32,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'kohanoEscapeR':
    case 'kohanoBlinkF': {
      const arc = Math.sin(norm * Math.PI);
      return {
        hipY: -14 * arc,
        hipX: state === 'kohanoEscapeR' ? -12 * arc : 14 * arc,
        torso: state === 'kohanoEscapeR' ? -0.48 * arc : 0.52 * arc,
        head: -0.08,
        upperArmL: 0.4,
        lowerArmL: 0.65,
        upperArmR: 1.15,
        lowerArmR: 0.25,
        upperLegL: -0.65 * arc - 0.2,
        lowerLegL: -0.55 * arc - 0.2,
        upperLegR: 0.6 * arc + 0.2,
        lowerLegR: -0.45 * arc - 0.2,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'kohanoUltQ':
    case 'kohanoChokeHold': {
      const tense = Math.sin(norm * Math.PI * 2) * 0.12;
      return {
        hipY: 6,
        hipX: 6,
        torso: 0.28 + tense,
        head: -0.12,
        upperArmL: 1.48,
        lowerArmL: 0.22,
        upperArmR: 1.56 + tense,
        lowerArmR: 0.18,
        upperLegL: -0.56,
        lowerLegL: -0.35,
        upperLegR: 0.62,
        lowerLegR: -0.38,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    // --- ENADER (City Illusion & Scouter Sniper Marksman SS) ---
    case 'enaderPistol':
    case 'enaderAirPistol': {
      const kick = Math.exp(-norm * 7) * 0.2;
      const isAir = state === 'enaderAirPistol';
      return {
        hipY: isAir ? -6 : 5,
        hipX: -kick * 10,
        torso: 0.08 - kick * 0.28,
        head: -0.04,
        upperArmL: 0.9,
        lowerArmL: 0.45,
        upperArmR: 1.52 - kick * 0.7,
        lowerArmR: 0.1,
        upperLegL: isAir ? -0.4 : -0.46,
        lowerLegL: isAir ? -0.65 : -0.26,
        upperLegR: isAir ? 0.46 : 0.5,
        lowerLegR: isAir ? -0.58 : -0.28,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'enaderReload': {
      const tuck = Math.sin(norm * Math.PI);
      return {
        hipY: 6,
        hipX: 0,
        torso: 0.16,
        head: 0.12 * tuck,
        upperArmL: 0.95,
        lowerArmL: 1.05 + tuck * 0.25,
        upperArmR: 0.85,
        lowerArmR: 0.95 - tuck * 0.2,
        upperLegL: -0.44,
        lowerLegL: -0.24,
        upperLegR: 0.48,
        lowerLegR: -0.26,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'enaderCityE': {
      const snap = Math.sin(norm * Math.PI);
      return {
        hipY: 2 - snap * 8,
        hipX: 0,
        torso: -0.1 * snap,
        head: -0.14 * snap,
        upperArmL: 1.65 * snap + 0.5,
        lowerArmL: 0.25,
        upperArmR: 1.45,
        lowerArmR: 0.2,
        upperLegL: -0.45,
        lowerLegL: -0.25,
        upperLegR: 0.5,
        lowerLegR: -0.3,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'enaderSniperQ':
    case 'enaderSniperFire': {
      const kick = state === 'enaderSniperFire' ? Math.exp(-norm * 5.8) * 0.42 : 0;
      return {
        hipY: 11,
        hipX: -kick * 22,
        torso: 0.12 - kick * 0.55,
        head: -0.02,
        upperArmL: 1.38 - kick * 0.65,
        lowerArmL: 0.22,
        upperArmR: 1.54 - kick * 1.15,
        lowerArmR: 0.08,
        upperLegL: -0.66,
        lowerLegL: -0.5,
        upperLegR: 0.68,
        lowerLegR: -0.45,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1 + kick * 0.08,
        scaleY: 1 - kick * 0.05,
      };
    }
    // --- TAKII-RO (Gravity Lord Hybrid SS) ---
    case 'takiiroBeam':
    case 'takiiroAirBeam': {
      const recoil = Math.exp(-norm * 6.5) * 0.24;
      const isAir = state === 'takiiroAirBeam';
      return {
        hipY: isAir ? -12 : -7,
        hipX: -recoil * 10,
        torso: 0.06 - recoil * 0.2,
        head: -0.04,
        upperArmL: -0.32,
        lowerArmL: 0.55,
        upperArmR: 1.54 - recoil * 0.42,
        lowerArmR: 0.08,
        upperLegL: -0.18,
        lowerLegL: -0.34,
        upperLegR: 0.22,
        lowerLegR: -0.38,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takiiroFist1': {
      const s = smoothstep(Math.min(1, norm * 2.5));
      return {
        hipY: -4,
        hipX: s * 14,
        torso: 0.14 + s * 0.22,
        head: -0.06,
        upperArmL: -0.55,
        lowerArmL: 0.85,
        upperArmR: 0.35 + s * 1.32,
        lowerArmR: 0.5 - s * 0.42,
        upperLegL: -0.42,
        lowerLegL: -0.28,
        upperLegR: 0.5,
        lowerLegR: -0.32,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takiiroFist2': {
      const s = smoothstep(Math.min(1, norm * 2.4));
      return {
        hipY: -5,
        hipX: s * 16,
        torso: 0.22 - s * 0.14,
        head: -0.05,
        upperArmL: 0.25 + s * 1.4,
        lowerArmL: 0.55 - s * 0.45,
        upperArmR: -0.45,
        lowerArmR: 0.72,
        upperLegL: -0.46,
        lowerLegL: -0.3,
        upperLegR: 0.54,
        lowerLegR: -0.34,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takiiroFist3': {
      const s = smoothstep(Math.min(1, norm * 2.1));
      return {
        hipY: -6 + s * 8,
        hipX: s * 20,
        torso: -0.18 + s * 0.52,
        head: -0.08,
        upperArmL: 1.45 * s + 0.15,
        lowerArmL: 0.22,
        upperArmR: 1.62 * s + 0.2,
        lowerArmR: 0.15,
        upperLegL: -0.56,
        lowerLegL: -0.36,
        upperLegR: 0.62,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1 + s * 0.08,
        scaleY: 1 - s * 0.05,
      };
    }
    case 'takiiroAirFist': {
      const s = smoothstep(Math.min(1, norm * 2.3));
      return {
        hipY: -10,
        hipX: s * 12,
        torso: 0.24,
        head: -0.06,
        upperArmL: -0.35,
        lowerArmL: 0.7,
        upperArmR: 0.5 + s * 1.15,
        lowerArmR: 0.35 - s * 0.28,
        upperLegL: -0.36,
        lowerLegL: -0.68,
        upperLegR: 0.44,
        lowerLegR: -0.62,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takiiroPullE': {
      // Raise hand to pin -> yank sharply inward -> slam downward!
      const yank = smoothstep(Math.max(0, (norm - 0.42) / 0.35));
      return {
        hipY: -9 + yank * 5,
        hipX: -yank * 10,
        torso: -0.08 + yank * 0.28,
        head: -0.06,
        upperArmL: -0.3 + yank * 0.5,
        lowerArmL: 0.55,
        upperArmR: 1.68 - yank * 1.25,
        lowerArmR: 0.12 + yank * 0.92,
        upperLegL: -0.22,
        lowerLegL: -0.32,
        upperLegR: 0.28,
        lowerLegR: -0.36,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takiiroSpatialR': {
      const burst = Math.sin(norm * Math.PI);
      return {
        hipY: -12 - burst * 6,
        hipX: 0,
        torso: -0.14 * burst,
        head: -0.16 * burst,
        upperArmL: -0.65 - burst * 0.55,
        lowerArmL: 0.55,
        upperArmR: 0.95 + burst * 0.55,
        lowerArmR: 0.45,
        upperLegL: -0.24,
        lowerLegL: -0.38,
        upperLegR: 0.26,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takiiroSphereSlam': {
      const slam = smoothstep(Math.max(0, (norm - 0.62) / 0.32));
      const hover = Math.sin(animClock * 10) * 3;
      return {
        hipY: -12 + hover + slam * 10,
        hipX: slam * 16,
        torso: -0.12 + slam * 0.48,
        head: -0.06,
        upperArmL: 1.25 - slam * 0.6,
        lowerArmL: 0.35,
        upperArmR: 1.85 - slam * 1.15,
        lowerArmR: 0.25,
        upperLegL: -0.26,
        lowerLegL: -0.38,
        upperLegR: 0.32,
        lowerLegR: -0.44,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'takiiroMeteorQ': {
      // Levitating sovereign pose: both arms raised summoning colossal obsidian meteor, then plunging hand down!
      const drop = smoothstep(Math.max(0, (norm - 0.58) / 0.22));
      const hover = Math.sin(animClock * 7) * 4;
      return {
        hipY: -18 + hover,
        hipX: 0,
        torso: -0.18 + drop * 0.34,
        head: -0.22 + drop * 0.28,
        upperArmL: 2.35 - drop * 0.85,
        lowerArmL: 0.2,
        upperArmR: 2.48 - drop * 1.1,
        lowerArmR: 0.16,
        upperLegL: -0.16,
        lowerLegL: -0.36,
        upperLegR: 0.2,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    default:
      return null;
  }
}
