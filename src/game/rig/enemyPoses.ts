import { BonePose, EnemyArchetype, FighterState } from '../types';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const smoothstep = (t: number): number => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

/**
 * Distinct idle & locomotion poses for every PvE Enemy & Boss archetype
 * so each enemy immediately reads by silhouette & posture (Zero-Reskin!).
 */
export function evaluateEnemyIdleOrMovePose(
  archetype: EnemyArchetype,
  state: FighterState,
  animClock: number,
  mutantForm?: 'cocoon' | 'predator'
): BonePose | null {
  if (archetype === 'duelist') return null;

  const b = Math.sin(animClock * 3.1);
  const b2 = Math.cos(animClock * 1.9);

  if (state === 'idle') {
    switch (archetype) {
      case 'striker':
        return {
          hipY: 5 + b * 1.6,
          hipX: 2,
          torso: 0.24 + b * 0.03,
          head: -0.08,
          upperArmL: -0.58 - b * 0.06,
          lowerArmL: 0.85,
          upperArmR: 0.56 + b * 0.05,
          lowerArmR: 0.72,
          upperLegL: -0.36,
          lowerLegL: -0.32,
          upperLegR: 0.44,
          lowerLegR: -0.34,
          bladeLenR: 1.02,
          bladeAngleR: 0.28,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };

      case 'shield':
        // Heavy braced guard posture: left arm holding tower shield forward, right sword poised low!
        return {
          hipY: 8 + b * 1.2,
          hipX: -2,
          torso: 0.14 + b * 0.02,
          head: -0.05,
          upperArmL: 0.92 + b * 0.04,
          lowerArmL: 0.76,
          upperArmR: -0.45 + b * 0.04,
          lowerArmR: 0.58,
          upperLegL: -0.46,
          lowerLegL: -0.34,
          upperLegR: 0.52,
          lowerLegR: -0.38,
          bladeLenR: 1.05,
          bladeAngleR: 0.35,
          bladeLenL: 0,
          scaleX: 1.08,
          scaleY: 0.98,
        };

      case 'ranger':
        // Subtle levitating mage hover with glowing staff held upright!
        return {
          hipY: -9 + Math.sin(animClock * 3.6) * 4.2,
          hipX: -2,
          torso: -0.06 + b * 0.03,
          head: 0.05,
          upperArmL: -0.35 + b * 0.08,
          lowerArmL: 0.95,
          upperArmR: 0.62 - b * 0.06,
          lowerArmR: 0.65,
          upperLegL: -0.18,
          lowerLegL: -0.38 + b2 * 0.08,
          upperLegR: 0.22,
          lowerLegR: -0.52 - b2 * 0.08,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 0.98,
          scaleY: 1.02,
        };

      case 'assassin':
        // Low predator crouch, twin reverse-grip daggers poised to pounce!
        return {
          hipY: 15 + b * 1.5,
          hipX: 7,
          torso: 0.54 + b * 0.04,
          head: -0.34,
          upperArmL: -0.82 - b * 0.08,
          lowerArmL: 0.98,
          upperArmR: 0.72 + b * 0.08,
          lowerArmR: 0.96,
          upperLegL: -0.74,
          lowerLegL: -0.62,
          upperLegR: 0.82,
          lowerLegR: -0.72,
          bladeLenR: 0.72,
          bladeAngleR: -2.25,
          bladeLenL: 0.72,
          bladeAngleL: -2.35,
          scaleX: 1.02,
          scaleY: 0.96,
        };

      case 'berserker':
        // Hulking hunched stance resting massive cleaver behind right shoulder!
        return {
          hipY: 10 + Math.sin(animClock * 4.5) * 2.2,
          hipX: 4,
          torso: 0.32 + b * 0.05,
          head: -0.16,
          upperArmL: 0.34 + b * 0.1,
          lowerArmL: 0.84,
          upperArmR: -1.18 + b * 0.08,
          lowerArmR: 1.65,
          upperLegL: -0.56,
          lowerLegL: -0.38,
          upperLegR: 0.6,
          lowerLegR: -0.44,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.14,
          scaleY: 0.98,
        };

      case 'cryomancer':
        // Poised frost-halberd sentinel hovering slightly with crystalline chill
        return {
          hipY: -5 + Math.sin(animClock * 2.8) * 3.2,
          hipX: 0,
          torso: 0.04 + b * 0.02,
          head: -0.02,
          upperArmL: 0.42 + b * 0.05,
          lowerArmL: 0.88,
          upperArmR: 0.76 - b * 0.05,
          lowerArmR: 0.42,
          upperLegL: -0.24,
          lowerLegL: -0.3,
          upperLegR: 0.28,
          lowerLegR: -0.36,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 0.99,
          scaleY: 1.03,
        };

      case 'slag_guard':
        return {
          hipY: 8 + b * 1.3, hipX: -5, torso: 0.19, head: -0.13,
          upperArmL: 0.46, lowerArmL: 1.02, upperArmR: -0.65, lowerArmR: 0.38,
          upperLegL: -0.37, lowerLegL: 0.42, upperLegR: 0.35, lowerLegR: 0.48,
          bladeLenL: 0, bladeLenR: 0, scaleX: 1.12, scaleY: 1,
        };
      case 'void_archer':
        return {
          hipY: 1 + b * 1.5, hipX: -4, torso: -0.20, head: 0.16,
          upperArmL: -0.92 + b * 0.04, lowerArmL: 0.18, upperArmR: 0.66, lowerArmR: 0.90,
          upperLegL: -0.26, lowerLegL: 0.36, upperLegR: 0.42, lowerLegR: 0.29,
          bladeLenL: 0, bladeLenR: 0, scaleX: 0.94, scaleY: 1.06,
        };
      case 'armor_breaker':
        return {
          hipY: 10 + b * 1.4, hipX: -4, torso: 0.26 + b * 0.03, head: -0.14,
          upperArmL: 0.32, lowerArmL: 0.88, upperArmR: -1.05 + b * 0.05, lowerArmR: 1.48,
          upperLegL: -0.54, lowerLegL: -0.34, upperLegR: 0.56, lowerLegR: -0.4,
          bladeLenL: 0, bladeLenR: 0, scaleX: 1.15, scaleY: 0.98,
        };
      case 'pressure_sniper':
        return {
          hipY: 6 + b * 1.1, hipX: -5, torso: -0.12 + b * 0.02, head: 0.12,
          upperArmL: -1.12, lowerArmL: 0.38, upperArmR: -0.78, lowerArmR: 0.96,
          upperLegL: -0.42, lowerLegL: 0.34, upperLegR: 0.46, lowerLegR: 0.22,
          bladeLenL: 0, bladeLenR: 0, scaleX: 0.95, scaleY: 1.02,
        };
      case 'frost_hunter':
        return {
          hipY: 4 + b * 1.6, hipX: 2, torso: 0.18 + b * 0.03, head: -0.08,
          upperArmL: -0.42 - b * 0.04, lowerArmL: 0.72, upperArmR: 0.72 + b * 0.04, lowerArmR: 0.54,
          upperLegL: -0.38, lowerLegL: -0.28, upperLegR: 0.48, lowerLegR: -0.32,
          bladeLenL: 0, bladeLenR: 0, scaleX: 0.98, scaleY: 1.03,
        };
      case 'trap_setter':
        return {
          hipY: 7 + b * 1.8, hipX: 3, torso: 0.32 + b * 0.04, head: -0.16,
          upperArmL: 0.55 + b * 0.06, lowerArmL: 0.94, upperArmR: -0.38 - b * 0.05, lowerArmR: 0.82,
          upperLegL: -0.44, lowerLegL: -0.36, upperLegR: 0.48, lowerLegR: -0.42,
          bladeLenL: 0, bladeLenR: 0, scaleX: 0.97, scaleY: 0.96,
        };
      case 'mutant_cocoon':
        if (mutantForm === 'predator') {
          return {
            hipY: 11 + b * 2.2, hipX: 6, torso: 0.48 + b * 0.05, head: -0.28,
            upperArmL: 0.92 + b * 0.08, lowerArmL: 0.45, upperArmR: 1.15 - b * 0.08, lowerArmR: 0.38,
            upperLegL: -0.68, lowerLegL: -0.58, upperLegR: 0.74, lowerLegR: -0.62,
            bladeLenL: 0, bladeLenR: 0, scaleX: 1.05, scaleY: 0.92,
          };
        }
        return {
          hipY: 12 + b * 1.1, hipX: -2, torso: 0.24 + b * 0.02, head: -0.12,
          upperArmL: 0.52, lowerArmL: 1.18, upperArmR: -0.48, lowerArmR: 1.18,
          upperLegL: -0.42, lowerLegL: 0.32, upperLegR: 0.44, lowerLegR: 0.32,
          bladeLenL: 0, bladeLenR: 0, scaleX: 1.18, scaleY: 0.94,
        };
      case 'chrono_warden':
        // Floating gravity-meditation stance with hands open horizontally
        return {
          hipY: -13 + Math.sin(animClock * 2.4) * 4.8,
          hipX: 0,
          torso: -0.04,
          head: 0.04,
          upperArmL: -0.95 + b * 0.1,
          lowerArmL: 0.45,
          upperArmR: 0.95 - b * 0.1,
          lowerArmR: 0.45,
          upperLegL: -0.12,
          lowerLegL: -0.52,
          upperLegR: 0.22,
          lowerLegR: -0.62,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.02,
          scaleY: 1.04,
        };

      case 'necro_summoner':
        // Hunched lantern-bearer holding ghostly soul lantern high forward!
        return {
          hipY: 4 + b * 2.0,
          hipX: 5,
          torso: 0.36 + b * 0.04,
          head: -0.18,
          upperArmL: -0.48,
          lowerArmL: 0.78,
          upperArmR: 1.22 + b * 0.08,
          lowerArmR: 0.34,
          upperLegL: -0.3,
          lowerLegL: -0.32,
          upperLegR: 0.36,
          lowerLegR: -0.38,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 0.96,
          scaleY: 1.02,
        };

      case 'boss_kurogane':
        // Commanding Shogun stance — wide grounded legs, heavy blazing blades!
        return {
          hipY: 7 + b * 1.4,
          hipX: 0,
          torso: 0.14 + b * 0.025,
          head: -0.04,
          upperArmL: -0.52,
          lowerArmL: 0.88,
          upperArmR: 0.64 + b * 0.04,
          lowerArmR: 0.56,
          upperLegL: -0.52,
          lowerLegL: -0.28,
          upperLegR: 0.56,
          lowerLegR: -0.32,
          bladeLenR: 1.28,
          bladeAngleR: 0.32,
          bladeLenL: 1.08,
          bladeAngleL: -2.35,
          scaleX: 1.1,
          scaleY: 1.02,
        };

      case 'boss_vexa':
        // Regal floating Blood Sorceress hover
        return {
          hipY: -12 + Math.sin(animClock * 3.0) * 4.5,
          hipX: -2,
          torso: -0.08 + b * 0.03,
          head: 0.06,
          upperArmL: -0.78 + b * 0.08,
          lowerArmL: 0.52,
          upperArmR: 0.78 - b * 0.08,
          lowerArmR: 0.54,
          upperLegL: -0.14,
          lowerLegL: -0.45,
          upperLegR: 0.24,
          lowerLegR: -0.56,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.0,
          scaleY: 1.05,
        };

      case 'boss_raiden':
        // Electric crouched iaijutsu-thunder stance crackling with speed
        return {
          hipY: 10 + b * 1.8,
          hipX: 5,
          torso: 0.34 + b * 0.04,
          head: -0.18,
          upperArmL: -0.72,
          lowerArmL: 1.02,
          upperArmR: 0.62,
          lowerArmR: 0.94,
          upperLegL: -0.62,
          lowerLegL: -0.48,
          upperLegR: 0.68,
          lowerLegR: -0.54,
          bladeLenR: 1.15,
          bladeAngleR: 0.18,
          bladeLenL: 1.12,
          bladeAngleL: -2.4,
          scaleX: 1.04,
          scaleY: 1.0,
        };

      case 'boss_ignis':
        // Towering Forge Titan holding colossal molten hammer resting forward
        return {
          hipY: 11 + b * 1.6,
          hipX: 2,
          torso: 0.22 + b * 0.03,
          head: -0.08,
          upperArmL: 0.38,
          lowerArmL: 0.88,
          upperArmR: 0.74 + b * 0.04,
          lowerArmR: 0.58,
          upperLegL: -0.58,
          lowerLegL: -0.34,
          upperLegR: 0.62,
          lowerLegR: -0.38,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.2,
          scaleY: 1.04,
        };

      case 'boss_eclipse':
        // Levitating Sovereign of the Eclipse — serene floating dominance
        return {
          hipY: -14 + Math.sin(animClock * 2.4) * 5.0,
          hipX: 0,
          torso: -0.05 + b * 0.025,
          head: 0.04,
          upperArmL: -0.88 + b * 0.06,
          lowerArmL: 0.42,
          upperArmR: 0.88 - b * 0.06,
          lowerArmR: 0.42,
          upperLegL: -0.16,
          lowerLegL: -0.42,
          upperLegR: 0.26,
          lowerLegR: -0.54,
          bladeLenR: 1.25,
          bladeAngleR: 0.48,
          bladeLenL: 1.22,
          bladeAngleL: -0.48,
          scaleX: 1.06,
          scaleY: 1.06,
        };

      case 'sky_stalker':
        // Hovering winged predator: crouched aloft, legs swept back, talons poised!
        return {
          hipY: -12 + Math.sin(animClock * 5.8) * 5.2,
          hipX: 4,
          torso: 0.34 + b * 0.05,
          head: -0.22,
          upperArmL: -0.85 + Math.sin(animClock * 5.8) * 0.16,
          lowerArmL: 0.92,
          upperArmR: 0.72 - Math.sin(animClock * 5.8) * 0.16,
          lowerArmR: 0.88,
          upperLegL: -0.58,
          lowerLegL: -0.78,
          upperLegR: -0.28,
          lowerLegR: -0.92,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.0,
          scaleY: 0.98,
        };

      case 'void_lancer':
        return {
          hipY: 5 + b * 1.4,
          hipX: 3,
          torso: 0.22 + b * 0.03,
          head: -0.1,
          upperArmL: -0.52,
          lowerArmL: 0.78,
          upperArmR: 0.84 + b * 0.05,
          lowerArmR: 0.42,
          upperLegL: -0.46,
          lowerLegL: -0.32,
          upperLegR: 0.54,
          lowerLegR: -0.38,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.02,
          scaleY: 1.04,
        };

      case 'aegis_tactician':
        return {
          hipY: -8 + Math.sin(animClock * 3.0) * 3.8,
          hipX: -2,
          torso: -0.04 + b * 0.02,
          head: 0.04,
          upperArmL: 0.54 + b * 0.05,
          lowerArmL: 0.82,
          upperArmR: 0.72 - b * 0.04,
          lowerArmR: 0.58,
          upperLegL: -0.2,
          lowerLegL: -0.44,
          upperLegR: 0.26,
          lowerLegR: -0.5,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.0,
          scaleY: 1.04,
        };

      case 'mirage_weaver':
        return {
          hipY: -10 + Math.sin(animClock * 3.8) * 4.4,
          hipX: 0,
          torso: -0.06 + b * 0.03,
          head: 0.04,
          upperArmL: -0.68 + b * 0.08,
          lowerArmL: 0.62,
          upperArmR: 0.78 - b * 0.08,
          lowerArmR: 0.54,
          upperLegL: -0.18,
          lowerLegL: -0.46,
          upperLegR: 0.24,
          lowerLegR: -0.58,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 0.96,
          scaleY: 1.04,
        };

      case 'rift_stalker':
        return {
          hipY: -14 + Math.sin(animClock * 6.4) * 5.0,
          hipX: 5,
          torso: 0.38 + b * 0.05,
          head: -0.24,
          upperArmL: -0.92 + Math.sin(animClock * 6.4) * 0.16,
          lowerArmL: 0.88,
          upperArmR: 0.84 - Math.sin(animClock * 6.4) * 0.16,
          lowerArmR: 0.84,
          upperLegL: -0.6,
          lowerLegL: -0.82,
          upperLegR: -0.26,
          lowerLegR: -0.94,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.02,
          scaleY: 0.98,
        };

      case 'boss_daritod':
        // Serene, looming pitch-black levitating sovereign holding greatsword poised downward
        return {
          hipY: -16 + Math.sin(animClock * 2.6) * 5.5,
          hipX: 0,
          torso: 0.06 + b * 0.025,
          head: -0.04,
          upperArmL: -0.64 + b * 0.06,
          lowerArmL: 0.52,
          upperArmR: 0.74 - b * 0.05,
          lowerArmR: 0.34,
          upperLegL: -0.2,
          lowerLegL: -0.48,
          upperLegR: 0.26,
          lowerLegR: -0.58,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.12,
          scaleY: 1.1,
        };
    }
  }

  // Distinct glide/lumber/sprint cycles for levitating casters & heavy brutes!
  if (state === 'run' || state === 'walk') {
    if (
      archetype === 'ranger' ||
      archetype === 'cryomancer' ||
      archetype === 'chrono_warden' ||
      archetype === 'aegis_tactician' ||
      archetype === 'mirage_weaver' ||
      archetype === 'boss_vexa' ||
      archetype === 'boss_eclipse' ||
      archetype === 'boss_daritod'
    ) {
      const hover = Math.sin(animClock * 5.2) * 3.8;
      return {
        hipY: -10 + hover,
        hipX: 8,
        torso: archetype === 'boss_daritod' ? 0.38 : 0.32,
        head: -0.14,
        upperArmL: -0.95,
        lowerArmL: 0.36,
        upperArmR: 0.82,
        lowerArmR: 0.42,
        upperLegL: -0.42,
        lowerLegL: -0.54,
        upperLegR: -0.18,
        lowerLegR: -0.68,
        bladeLenR: archetype === 'boss_eclipse' ? 1.2 : 0,
        bladeAngleR: 0.25,
        bladeLenL: archetype === 'boss_eclipse' ? 1.15 : 0,
        bladeAngleL: -0.35,
        scaleX: archetype === 'boss_daritod' ? 1.14 : 1.03,
        scaleY: archetype === 'boss_daritod' ? 1.08 : 0.99,
      };
    }

    if (archetype === 'sky_stalker' || archetype === 'rift_stalker') {
      const flap = Math.sin(animClock * 9.5);
      return {
        hipY: -14 + flap * 4.2,
        hipX: 12,
        torso: 0.62 + flap * 0.06,
        head: -0.36,
        upperArmL: -1.18 + flap * 0.14,
        lowerArmL: 0.65,
        upperArmR: 0.88 - flap * 0.14,
        lowerArmR: 0.72,
        upperLegL: -0.74,
        lowerLegL: -0.82,
        upperLegR: -0.44,
        lowerLegR: -0.94,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.04,
        scaleY: 0.96,
      };
    }

    if (archetype === 'berserker' || archetype === 'boss_ignis' || archetype === 'shield') {
      const c = animClock * 8.6;
      const s = Math.sin(c);
      const co = Math.cos(c);
      const stomp = Math.abs(co);
      return {
        hipY: 10 + stomp * 4.5,
        hipX: 6,
        torso: archetype === 'shield' ? 0.26 : 0.42 + stomp * 0.06,
        head: -0.14,
        upperArmL: archetype === 'shield' ? 1.05 : -0.4 - s * 0.35,
        lowerArmL: archetype === 'shield' ? 0.82 : 0.72,
        upperArmR: archetype === 'shield' ? -0.5 + s * 0.25 : -1.05 + s * 0.24,
        lowerArmR: archetype === 'shield' ? 0.55 : 1.48,
        upperLegL: s * 0.68,
        lowerLegL: -0.25 - Math.max(0, -co) * 0.65,
        upperLegR: -s * 0.68,
        lowerLegR: -0.25 - Math.max(0, co) * 0.65,
        bladeLenR: archetype === 'shield' ? 1.02 : 0,
        bladeAngleR: 0.32,
        bladeLenL: 0,
        scaleX: archetype === 'boss_ignis' ? 1.2 : 1.12,
        scaleY: 0.96,
      };
    }
  }

  return null;
}

/**
 * Bespoke combat & spell-cast keyframe animations for all enemy & boss skills!
 */
export function evaluateEnemyActionPose(
  state: FighterState,
  norm: number,
  animClock: number
): BonePose | null {
  switch (state) {
    case 'enemyStrikerDash': {
      // Windup low -> razor-fast horizontal dash cleave -> follow-through
      if (norm < 0.26) {
        const t = smoothstep(norm / 0.26);
        return {
          hipY: 10 + t * 6,
          hipX: -8 * t,
          torso: 0.3 + t * 0.35,
          head: -0.22,
          upperArmL: -0.8,
          lowerArmL: 0.85,
          upperArmR: -1.1 * t,
          lowerArmR: 1.2,
          upperLegL: -0.75,
          lowerLegL: -0.55,
          upperLegR: 0.82,
          lowerLegR: -0.68,
          bladeLenR: 1.18,
          bladeAngleR: 0.45,
          bladeLenL: 0,
          scaleX: 1.06,
          scaleY: 0.92,
        };
      }
      const s = smoothstep((norm - 0.26) / 0.42);
      return {
        hipY: 11,
        hipX: 18 * s,
        torso: 0.72 - s * 0.14,
        head: -0.32,
        upperArmL: -1.05,
        lowerArmL: 0.45,
        upperArmR: -1.0 + s * 2.65,
        lowerArmR: 0.2,
        upperLegL: -1.02,
        lowerLegL: -0.2,
        upperLegR: 0.96,
        lowerLegR: -0.84,
        bladeLenR: 1.32,
        bladeAngleR: 0.08,
        bladeLenL: 0,
        scaleX: 1.16,
        scaleY: 0.9,
      };
    }

    case 'enemyShieldBash': {
      // Brace tower shield tightly -> explosive forward shoulder-ram -> settle
      if (norm < 0.34) {
        const w = smoothstep(norm / 0.34);
        return {
          hipY: 11 + w * 4,
          hipX: -10 * w,
          torso: -0.05 + w * 0.18,
          head: 0.06,
          upperArmL: 0.85 + w * 0.38,
          lowerArmL: 1.2,
          upperArmR: -0.75,
          lowerArmR: 0.8,
          upperLegL: -0.68,
          lowerLegL: -0.45,
          upperLegR: 0.72,
          lowerLegR: -0.55,
          bladeLenR: 1.0,
          bladeAngleR: 0.5,
          bladeLenL: 0,
          scaleX: 1.06,
          scaleY: 0.95,
        };
      }
      const ram = smoothstep((norm - 0.34) / 0.36);
      return {
        hipY: 10,
        hipX: -10 + ram * 28,
        torso: 0.52 * ram,
        head: -0.2,
        upperArmL: 1.48,
        lowerArmL: 0.35,
        upperArmR: -0.95,
        lowerArmR: 0.45,
        upperLegL: -0.96,
        lowerLegL: -0.22,
        upperLegR: 0.88,
        lowerLegR: -0.78,
        bladeLenR: 1.0,
        bladeAngleR: 0.2,
        bladeLenL: 0,
        scaleX: 1.18,
        scaleY: 0.92,
      };
    }

    case 'enemyAssassinBlink': {
      // Mid-air crouched cross-slash out of shadow step
      const slash = smoothstep(norm / 0.62);
      return {
        hipY: 4 + Math.sin(norm * Math.PI) * 8,
        hipX: 12 * slash,
        torso: 0.64,
        head: -0.34,
        upperArmL: -1.4 + slash * 2.8,
        lowerArmL: 0.32,
        upperArmR: 1.9 - slash * 2.6,
        lowerArmR: 0.28,
        upperLegL: -0.82,
        lowerLegL: -0.62,
        upperLegR: 0.92,
        lowerLegR: -0.78,
        bladeLenR: 0.96,
        bladeAngleR: -0.15,
        bladeLenL: 0.96,
        bladeAngleL: 0.2,
        scaleX: 1.12,
        scaleY: 0.92,
      };
    }

    case 'enemySlagSweep': {
      const windup = smoothstep(norm / 0.38);
      const sweep = smoothstep((norm - 0.40) / 0.27);
      return {
        hipY: 9 + windup * 6, hipX: -8 + sweep * 18,
        torso: -windup * 0.36 + sweep * 0.72, head: -0.08,
        upperArmL: 0.74 + sweep * 0.38, lowerArmL: 0.96 - sweep * 0.48,
        upperArmR: 0.5 + windup * 0.7 - sweep * 2.48, lowerArmR: 0.47 + windup * 0.52 - sweep * 0.78,
        upperLegL: -0.53 + sweep * 0.11, lowerLegL: 0.48, upperLegR: 0.40 - sweep * 0.67,
        lowerLegR: 0.61 - sweep * 0.35, bladeLenL: 0, bladeLenR: 0,
        scaleX: 1.12, scaleY: 1,
      };
    }
    case 'enemyBerserkerSlam': {
      // Hoist massive cleaver high overhead -> savage ground-shattering chop!
      if (norm < 0.42) {
        const lift = smoothstep(norm / 0.42);
        return {
          hipY: 6 - lift * 12,
          hipX: -10 * lift,
          torso: -0.28 * lift,
          head: -0.15,
          upperArmL: 2.35 * lift,
          lowerArmL: 0.45,
          upperArmR: 2.65 * lift,
          lowerArmR: 0.38,
          upperLegL: -0.54,
          lowerLegL: -0.45,
          upperLegR: 0.64,
          lowerLegR: -0.52,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.1,
          scaleY: 1.08,
        };
      }
      const chop = smoothstep((norm - 0.42) / 0.24);
      return {
        hipY: -6 + chop * 22,
        hipX: -10 + chop * 26,
        torso: -0.28 + chop * 1.08,
        head: -0.3,
        upperArmL: 2.35 - chop * 1.9,
        lowerArmL: 0.25,
        upperArmR: 2.65 - chop * 2.25,
        lowerArmR: 0.14,
        upperLegL: -0.82,
        lowerLegL: -0.44,
        upperLegR: 0.92,
        lowerLegR: -0.78,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.24,
        scaleY: 0.88,
      };
    }

    case 'enemyVoidArrow': {
      const pull = smoothstep(norm / 0.45) * (1 - smoothstep((norm - 0.58) / 0.37));
      return {
        hipY: 3, hipX: -5 - pull * 6, torso: -0.18 - pull * 0.16, head: 0.13,
        upperArmL: -1.4, lowerArmL: 0.12, upperArmR: -0.9 + pull * 0.93, lowerArmR: 0.48 + pull * 1.1,
        upperLegL: -0.37, lowerLegL: 0.44, upperLegR: 0.43, lowerLegR: 0.50,
        bladeLenL: 0, bladeLenR: 0, scaleX: 0.94, scaleY: 1.04,
      };
    }
    case 'enemyArmorBreakChop': {
      if (norm < 0.36) {
        const lift = smoothstep(norm / 0.36);
        return {
          hipY: 8 - lift * 13, hipX: -10 * lift, torso: -0.34 * lift, head: -0.14,
          upperArmL: 2.4 * lift, lowerArmL: 0.42, upperArmR: 2.72 * lift, lowerArmR: 0.34,
          upperLegL: -0.56, lowerLegL: -0.44, upperLegR: 0.64, lowerLegR: -0.52,
          bladeLenR: 0, bladeLenL: 0, scaleX: 1.14, scaleY: 1.08,
        };
      }
      const chop = smoothstep((norm - 0.36) / 0.22);
      return {
        hipY: -5 + chop * 22, hipX: -10 + chop * 28, torso: -0.34 + chop * 1.14, head: -0.28,
        upperArmL: 2.4 - chop * 1.92, lowerArmL: 0.22, upperArmR: 2.72 - chop * 2.34, lowerArmR: 0.12,
        upperLegL: -0.8, lowerLegL: -0.46, upperLegR: 0.92, lowerLegR: -0.76,
        bladeLenR: 0, bladeLenL: 0, scaleX: 1.24, scaleY: 0.88,
      };
    }
    case 'enemySniperCritShot': {
      const recoil = norm >= 0.38 ? Math.sin(((norm - 0.38) / 0.32) * Math.PI) * smoothstep(1 - (norm - 0.38) / 0.62) : 0;
      return {
        hipY: 12, hipX: -6 - recoil * 8, torso: -0.16 - recoil * 0.2, head: 0.14,
        upperArmL: -1.32, lowerArmL: 0.18, upperArmR: -1.16 - recoil * 0.25, lowerArmR: 0.45 + recoil * 0.25,
        upperLegL: -0.55, lowerLegL: 0.62, upperLegR: 0.46, lowerLegR: 0.36,
        bladeLenR: 0, bladeLenL: 0, scaleX: 0.94, scaleY: 1.02,
      };
    }
    case 'enemyFrostSpear': {
      const coil = smoothstep(norm / 0.3);
      const thrust = norm >= 0.3 ? smoothstep((norm - 0.3) / 0.26) : 0;
      return {
        hipY: 6 + thrust * 4, hipX: -8 * coil + thrust * 24, torso: -0.2 * coil + thrust * 0.56, head: -0.12,
        upperArmL: -0.35 + thrust * 0.2, lowerArmL: 0.72, upperArmR: -0.45 * coil + thrust * 1.95, lowerArmR: 0.92 * coil - thrust * 0.76,
        upperLegL: -0.48 - thrust * 0.24, lowerLegL: -0.35, upperLegR: 0.54 + thrust * 0.28, lowerLegR: -0.45,
        bladeLenR: 0, bladeLenL: 0, scaleX: 1.04 + thrust * 0.08, scaleY: 0.96,
      };
    }
    case 'enemyPredatorPounce': {
      if (norm < 0.26) {
        const crouch = smoothstep(norm / 0.26);
        return {
          hipY: 12 + crouch * 12, hipX: -12 * crouch, torso: 0.56 + crouch * 0.28, head: -0.38,
          upperArmL: -0.8 * crouch, lowerArmL: 0.95, upperArmR: -0.9 * crouch, lowerArmR: 0.95,
          upperLegL: -0.82, lowerLegL: -0.88, upperLegR: 0.88, lowerLegR: -0.88,
          bladeLenR: 0, bladeLenL: 0, scaleX: 1.18, scaleY: 0.82,
        };
      }
      const leap = smoothstep((norm - 0.26) / 0.34);
      return {
        hipY: 22 - leap * 26, hipX: -12 + leap * 32, torso: 0.84 - leap * 0.16, head: -0.32,
        upperArmL: 1.55 * leap, lowerArmL: 0.24, upperArmR: 1.75 * leap, lowerArmR: 0.18,
        upperLegL: -0.78, lowerLegL: -0.35, upperLegR: 0.85, lowerLegR: -0.52,
        bladeLenR: 0, bladeLenL: 0, scaleX: 1.16, scaleY: 0.94,
      };
    }
    case 'enemyCastSpell': {
      // Dramatic spell-channeling gesture: arms raised -> thrust forward releasing magic!
      const cast = smoothstep(norm < 0.45 ? norm / 0.45 : 1);
      const release = norm >= 0.45 ? smoothstep((norm - 0.45) / 0.3) : 0;
      const tremor = Math.sin(animClock * 32) * 0.05;
      return {
        hipY: -10 - cast * 6 + release * 5,
        hipX: -4 + release * 12,
        torso: -0.18 * cast + release * 0.4,
        head: -0.1 + release * 0.12,
        upperArmL: -0.45 - cast * 1.1 + release * 2.1,
        lowerArmL: 0.45 - release * 0.25,
        upperArmR: 0.65 + cast * 1.35 - release * 0.6 + tremor,
        lowerArmR: 0.38 - release * 0.22,
        upperLegL: -0.28,
        lowerLegL: -0.52,
        upperLegR: 0.34,
        lowerLegR: -0.58,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 0.98 + release * 0.08,
        scaleY: 1.04 - release * 0.05,
      };
    }

    case 'bossMeteorSlam': {
      // Leap skyward (0..0.42) -> devastating meteor descent (0.42..0.72) -> crater recovery
      if (norm < 0.42) {
        const rise = smoothstep(norm / 0.42);
        return {
          hipY: -26 * rise,
          hipX: 4,
          torso: -0.22 * rise,
          head: 0.14,
          upperArmL: 2.3 * rise,
          lowerArmL: 0.42,
          upperArmR: 2.6 * rise,
          lowerArmR: 0.36,
          upperLegL: -0.52,
          lowerLegL: -0.78,
          upperLegR: 0.68,
          lowerLegR: -0.82,
          bladeLenR: 1.38,
          bladeAngleR: -0.35,
          bladeLenL: 1.15,
          bladeAngleL: -0.3,
          scaleX: 1.04,
          scaleY: 1.12,
        };
      }
      const slam = smoothstep((norm - 0.42) / 0.22);
      return {
        hipY: -26 + slam * 42,
        hipX: 4 + slam * 18,
        torso: -0.22 + slam * 1.02,
        head: -0.28,
        upperArmL: 2.3 - slam * 1.85,
        lowerArmL: 0.2,
        upperArmR: 2.6 - slam * 2.15,
        lowerArmR: 0.14,
        upperLegL: -0.88,
        lowerLegL: -0.5,
        upperLegR: 0.96,
        lowerLegR: -0.82,
        bladeLenR: 1.44,
        bladeAngleR: 0.25,
        bladeLenL: 1.18,
        bladeAngleL: 0.15,
        scaleX: 1.24,
        scaleY: 0.86,
      };
    }

    case 'bossMagmaSlam': {
      // Titan coils back with colossal furnace hammer -> earth-cracking magma smash!
      if (norm < 0.46) {
        const wind = smoothstep(norm / 0.46);
        return {
          hipY: 6 - wind * 14,
          hipX: -14 * wind,
          torso: -0.36 * wind,
          head: -0.14,
          upperArmL: 2.45 * wind,
          lowerArmL: 0.4,
          upperArmR: 2.75 * wind,
          lowerArmR: 0.3,
          upperLegL: -0.62,
          lowerLegL: -0.45,
          upperLegR: 0.7,
          lowerLegR: -0.52,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.18,
          scaleY: 1.1,
        };
      }
      const crash = smoothstep((norm - 0.46) / 0.22);
      return {
        hipY: -8 + crash * 28,
        hipX: -14 + crash * 34,
        torso: -0.36 + crash * 1.24,
        head: -0.32,
        upperArmL: 2.45 - crash * 2.05,
        lowerArmL: 0.18,
        upperArmR: 2.75 - crash * 2.35,
        lowerArmR: 0.12,
        upperLegL: -0.92,
        lowerLegL: -0.46,
        upperLegR: 0.98,
        lowerLegR: -0.86,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.32,
        scaleY: 0.85,
      };
    }

    case 'bossSpinCleave': {
      // High-speed 360° twin-blade cyclone cleave
      const spin = Math.sin(norm * Math.PI * 2);
      return {
        hipY: 6,
        hipX: spin * 12,
        torso: 0.34 + spin * 0.28,
        head: -0.18,
        upperArmL: -1.45 - spin * 0.55,
        lowerArmL: 0.18,
        upperArmR: 1.55 + spin * 0.55,
        lowerArmR: 0.18,
        upperLegL: -0.72,
        lowerLegL: -0.42,
        upperLegR: 0.78,
        lowerLegR: -0.46,
        bladeLenR: 1.32,
        bladeAngleR: 0.12 + norm * 1.4,
        bladeLenL: 1.26,
        bladeAngleL: -0.12 - norm * 1.4,
        scaleX: 1.14,
        scaleY: 0.94,
      };
    }

    case 'bossCastChannel': {
      // Levitating arms-wide sovereign command pose!
      const rise = smoothstep(Math.min(1, norm / 0.45));
      const pulse = Math.sin(animClock * 26) * 0.06;
      return {
        hipY: -18 * rise,
        hipX: 0,
        torso: -0.16 * rise,
        head: -0.14,
        upperArmL: -1.75 * rise + pulse,
        lowerArmL: 0.26,
        upperArmR: 1.75 * rise - pulse,
        lowerArmR: 0.26,
        upperLegL: -0.26,
        lowerLegL: -0.58,
        upperLegR: 0.32,
        lowerLegR: -0.62,
        bladeLenR: 1.18,
        bladeAngleR: -0.4,
        bladeLenL: 1.12,
        bladeAngleL: 0.4,
        scaleX: 1.05,
        scaleY: 1.08,
      };
    }

    case 'enemySkyDive':
    case 'enemyRiftDive': {
      // Piercing falcon-dive lunge: stretched aerodynamic spear with twin talons raking forward!
      const s = smoothstep(Math.min(1, norm / 0.28));
      return {
        hipY: -6,
        hipX: 18 * s,
        torso: 0.92,
        head: -0.48,
        upperArmL: 1.35 * s - 0.35,
        lowerArmL: 0.22,
        upperArmR: 1.55 * s - 0.25,
        lowerArmR: 0.16,
        upperLegL: -1.05,
        lowerLegL: -0.22,
        upperLegR: -0.82,
        lowerLegR: -0.42,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.18,
        scaleY: 0.88,
      };
    }

    case 'enemyVoidLancerThrust': {
      const coil = smoothstep(norm / 0.28);
      const thrust = norm >= 0.28 ? smoothstep((norm - 0.28) / 0.24) : 0;
      return {
        hipY: 8 + thrust * 4,
        hipX: -12 * coil + thrust * 32,
        torso: -0.18 * coil + thrust * 0.64,
        head: -0.18,
        upperArmL: -0.65 - thrust * 0.35,
        lowerArmL: 0.55,
        upperArmR: -0.6 * coil + thrust * 2.15,
        lowerArmR: 0.85 * coil - thrust * 0.72,
        upperLegL: -0.58 - thrust * 0.32,
        lowerLegL: -0.35,
        upperLegR: 0.62 + thrust * 0.3,
        lowerLegR: -0.52,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.08 + thrust * 0.12,
        scaleY: 0.94,
      };
    }

    case 'enemyAegisPulse':
    case 'enemyMirageCross': {
      const cast = smoothstep(norm < 0.4 ? norm / 0.4 : 1);
      const release = norm >= 0.4 ? smoothstep((norm - 0.4) / 0.28) : 0;
      return {
        hipY: -12 - cast * 6 + release * 4,
        hipX: -4 + release * 10,
        torso: -0.16 * cast + release * 0.36,
        head: -0.08 + release * 0.1,
        upperArmL: -0.55 - cast * 1.05 + release * 2.0,
        lowerArmL: 0.42 - release * 0.2,
        upperArmR: 0.72 + cast * 1.25 - release * 0.55,
        lowerArmR: 0.36 - release * 0.2,
        upperLegL: -0.24,
        lowerLegL: -0.52,
        upperLegR: 0.3,
        lowerLegR: -0.58,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.0 + release * 0.08,
        scaleY: 1.05 - release * 0.04,
      };
    }

    case 'daritodCombo1': {
      const s = smoothstep(norm < 0.32 ? norm / 0.32 : (norm - 0.32) / 0.34);
      const swinging = norm >= 0.32;
      return {
        hipY: -12,
        hipX: swinging ? 20 * s : -10 * s,
        torso: swinging ? 0.62 * s : -0.22 * s,
        head: -0.16,
        upperArmL: -0.9,
        lowerArmL: 0.42,
        upperArmR: swinging ? -1.1 + s * 2.9 : -1.1 * s,
        lowerArmR: swinging ? 0.18 : 0.78,
        upperLegL: -0.45,
        lowerLegL: -0.56,
        upperLegR: 0.42,
        lowerLegR: -0.62,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.18,
        scaleY: 1.04,
      };
    }

    case 'daritodCombo2': {
      const s = smoothstep(norm / 0.55);
      return {
        hipY: -14 + Math.sin(norm * Math.PI) * 8,
        hipX: -12 + s * 32,
        torso: -0.15 + s * 0.78,
        head: -0.22,
        upperArmL: 1.2 - s * 2.1,
        lowerArmL: 0.32,
        upperArmR: 2.35 - s * 2.95,
        lowerArmR: 0.16,
        upperLegL: -0.52,
        lowerLegL: -0.52,
        upperLegR: 0.48,
        lowerLegR: -0.58,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.2,
        scaleY: 1.02,
      };
    }

    case 'daritodCombo3': {
      // Overhead void-crashing execution slam
      if (norm < 0.44) {
        const rise = smoothstep(norm / 0.44);
        return {
          hipY: -16 - rise * 22,
          hipX: -12 * rise,
          torso: -0.34 * rise,
          head: -0.1,
          upperArmL: 2.2 * rise,
          lowerArmL: 0.36,
          upperArmR: 2.75 * rise,
          lowerArmR: 0.28,
          upperLegL: -0.36,
          lowerLegL: -0.68,
          upperLegR: 0.42,
          lowerLegR: -0.72,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1.14,
          scaleY: 1.14,
        };
      }
      const crash = smoothstep((norm - 0.44) / 0.24);
      return {
        hipY: -38 + crash * 48,
        hipX: -12 + crash * 34,
        torso: -0.34 + crash * 1.24,
        head: -0.3,
        upperArmL: 2.2 - crash * 2.1,
        lowerArmL: 0.18,
        upperArmR: 2.75 - crash * 2.65,
        lowerArmR: 0.12,
        upperLegL: -0.78,
        lowerLegL: -0.44,
        upperLegR: 0.86,
        lowerLegR: -0.74,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.28,
        scaleY: 0.92,
      };
    }

    case 'daritodRangedVolley': {
      const sweep = smoothstep(norm / 0.52);
      return {
        hipY: -18,
        hipX: -6 + sweep * 14,
        torso: -0.18 + sweep * 0.42,
        head: -0.08,
        upperArmL: -1.1 + sweep * 1.8,
        lowerArmL: 0.28,
        upperArmR: 1.9 - sweep * 1.65,
        lowerArmR: 0.2,
        upperLegL: -0.22,
        lowerLegL: -0.58,
        upperLegR: 0.28,
        lowerLegR: -0.62,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.14,
        scaleY: 1.08,
      };
    }

    case 'daritodUlti1':
    case 'daritodUlti2': {
      // Levitating absolute-darkness crucifixion cast -> cataclysmic downward release
      const charge = smoothstep(Math.min(1, norm / 0.48));
      const release = norm >= 0.48 ? smoothstep((norm - 0.48) / 0.26) : 0;
      const pulse = Math.sin(animClock * 30) * 0.05;
      return {
        hipY: -24 - charge * 18 + release * 16,
        hipX: release * 16,
        torso: -0.22 * charge + release * 0.72,
        head: -0.14 + release * 0.2,
        upperArmL: -1.95 * charge + release * 2.2 + pulse,
        lowerArmL: 0.22,
        upperArmR: 2.25 * charge - release * 2.1 - pulse,
        lowerArmR: 0.18,
        upperLegL: -0.28,
        lowerLegL: -0.64,
        upperLegR: 0.34,
        lowerLegR: -0.68,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 1.16 + release * 0.14,
        scaleY: 1.14 - release * 0.1,
      };
    }

    default:
      return null;
  }
}
