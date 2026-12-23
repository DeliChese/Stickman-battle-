import type { BonePose, CharacterId, DodgeStyle, FighterState } from '../types';
import { evaluateNewHeroIdlePose } from './newHeroPoses';
import { GETUP_FRAMES, HIT_FRAMES } from './keyframes';
import { clamp, createNeutralPose, lerp, sampleKeyframes, smoothstep } from './poseMath';

export function evaluateStanceBasePose(
  state: FighterState,
  stateTime: number,
  norm: number,
  animClock: number,
  vy: number,
  stance: CharacterId,
  chindSwordDrawn: boolean,
  juraenCannonForm: boolean,
  dodgeDir: 1 | -1,
  dodgeStyle: DodgeStyle,
): BonePose | null {
  switch (state) {
    case 'idle': {
      const newHeroIdle = evaluateNewHeroIdlePose(stance, animClock);
      if (newHeroIdle) return newHeroIdle;
      if (stance === 'mujinkafu') {
        // Serene Void Swordmaster stance: upright stillness, left hand poised on hollow scabbard, right hand loose gripping invisible air!
        const breath = Math.sin(animClock * 2.2);
        return {
          hipY: 2 + breath * 0.9,
          hipX: 0,
          torso: 0.04 + breath * 0.012,
          head: -0.02,
          upperArmL: -0.18,
          lowerArmL: 0.62,
          upperArmR: 0.22,
          lowerArmR: 0.28 + breath * 0.04,
          upperLegL: -0.24,
          lowerLegL: -0.14,
          upperLegR: 0.28,
          lowerLegR: -0.18,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'juraen') {
        const breath = Math.sin(animClock * 2.8);
        if (juraenCannonForm) {
          // Heavy Two-Handed Rail-Cannon Stance: braced legs, left hand cradling barrel, right hand bracing stock!
          return {
            hipY: 5 + breath * 1.1,
            hipX: -4,
            torso: 0.1 + breath * 0.015,
            head: -0.05,
            upperArmL: 0.88,
            lowerArmL: 0.56,
            upperArmR: 0.48,
            lowerArmR: 1.05,
            upperLegL: -0.46,
            lowerLegL: -0.26,
            upperLegR: 0.52,
            lowerLegR: -0.34,
            bladeLenR: 0,
            bladeLenL: 0,
            scaleX: 1,
            scaleY: 1,
          };
        }
        // Knight Lance Stance: poised forward lean, lance angled forward ready to impale!
        return {
          hipY: 3 + breath * 1.2,
          hipX: 2,
          torso: 0.18 + breath * 0.018,
          head: -0.06,
          upperArmL: -0.38,
          lowerArmL: 0.85,
          upperArmR: 0.44,
          lowerArmR: 0.88,
          upperLegL: -0.36,
          lowerLegL: -0.22,
          upperLegR: 0.44,
          lowerLegR: -0.28,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'gnyx') {
        // Puppeteer idle: elevated graceful wrists pulling invisible marionette threads!
        const sway = Math.sin(animClock * 2.8);
        return {
          hipY: 1 + sway * 1.8,
          hipX: -2,
          torso: -0.05 + sway * 0.02,
          head: 0.08 - sway * 0.03,
          upperArmL: 0.72 + sway * 0.08,
          lowerArmL: 0.52 - sway * 0.1,
          upperArmR: 1.08 - sway * 0.08,
          lowerArmR: 0.44 + sway * 0.1,
          upperLegL: -0.24,
          lowerLegL: -0.18,
          upperLegR: 0.3,
          lowerLegR: -0.2,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'kazetsu') {
        // Agile wind-swordsman stance: light forward lean, single sleek katana low-angled, left hand near bamboo scabbard
        const breeze = Math.sin(animClock * 3.6);
        return {
          hipY: 2 + breeze * 1.4,
          hipX: 2,
          torso: 0.22 + breeze * 0.025,
          head: -0.08,
          upperArmL: -0.32,
          lowerArmL: 0.72 + breeze * 0.04,
          upperArmR: 0.36,
          lowerArmR: 0.62 - breeze * 0.04,
          upperLegL: -0.34,
          lowerLegL: -0.22,
          upperLegR: 0.42,
          lowerLegR: -0.28,
          bladeLenR: 1.0,
          bladeAngleR: 0.55 + breeze * 0.04,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'aether') {
        // Mystical levitating mage stance: gentle arcane hover, right hand gripping staff upright, left hand poised over spell pouch!
        const hover = Math.sin(animClock * 3.0);
        return {
          hipY: -2 + hover * 3.2,
          hipX: 0,
          torso: 0.05 + hover * 0.02,
          head: -0.04,
          upperArmL: -0.22,
          lowerArmL: 0.85 + hover * 0.06, // Left hand hovering over glowing magic pouch
          upperArmR: 0.56,
          lowerArmR: 0.42 - hover * 0.05, // Right hand holding Astral Staff upright
          upperLegL: -0.2,
          lowerLegL: -0.14,
          upperLegR: 0.24,
          lowerLegR: -0.16,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'takiiro') {
        // Gravity Lord hovering stance: calmly suspended slightly above ground, tattered cloak billowing, sigil hand poised!
        const hover = Math.sin(animClock * 2.8);
        return {
          hipY: -8 + hover * 3.6,
          hipX: 0,
          torso: -0.04 + hover * 0.02,
          head: 0.04 - hover * 0.015,
          upperArmL: -0.18 + hover * 0.04,
          lowerArmL: 0.52 - hover * 0.05,
          upperArmR: 0.62 - hover * 0.05,
          lowerArmR: 0.48 + hover * 0.04,
          upperLegL: -0.14,
          lowerLegL: -0.22 + hover * 0.04,
          upperLegR: 0.16,
          lowerLegR: -0.28 - hover * 0.04,
          bladeLenR: 0,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'chind') {
        // Calm upright aristocratic stance:
        // Left hand resting calmly on the diagonal sword scabbard at left hip,
        // Right hand tucked casually into pocket containing his chain (or holding straight sword in Q!)
        const breath = Math.sin(animClock * 2.5);
        return {
          hipY: 2 + breath * 1.1,
          hipX: 0,
          torso: 0.04 + breath * 0.015,
          head: 0.03 - breath * 0.015,
          upperArmL: -0.2,
          lowerArmL: 0.62, // Left hand resting on left-hip scabbard
          upperArmR: chindSwordDrawn ? 0.42 : -0.08,
          lowerArmR: chindSwordDrawn ? 0.78 : 0.24, // Right hand tucked calmly in pocket!
          upperLegL: -0.18,
          lowerLegL: -0.1,
          upperLegR: 0.22,
          lowerLegR: -0.12,
          bladeLenR: chindSwordDrawn ? 1.18 : 0,
          bladeAngleR: 0.16,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (stance === 'denrai') {
        // Cool western cowboy gunslinger stance: wide boots, left hand on belt, right hand gun-spinning!
        const sway = Math.sin(animClock * 2.8);
        return {
          hipY: 4 + sway * 1.5,
          hipX: -2,
          torso: 0.08 + sway * 0.02,
          head: 0.06 - sway * 0.02,
          upperArmL: -0.22,
          lowerArmL: 0.95,
          upperArmR: 0.35 + sway * 0.05,
          lowerArmR: 1.05,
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
      if (stance === 'alkone') {
        // Contrapposto cocky stance: weight shifted back, left arm folded across chest,
        // right hand rhythmically tossing & catching a dagger high above his head!
        const sway = Math.sin(animClock * 2.4);
        const jugglePhase = (animClock * 0.78) % 1;
        const tossFlick =
          jugglePhase < 0.14
            ? Math.sin((jugglePhase / 0.14) * Math.PI) * 0.58
            : jugglePhase > 0.86
            ? -Math.sin(((jugglePhase - 0.86) / 0.14) * Math.PI) * 0.34
            : 0;
        return {
          hipY: 2.5 + sway * 1.4,
          hipX: -4,
          torso: -0.1 + sway * 0.025,
          head: 0.12 - sway * 0.02,
          // Left arm folded smugly across torso
          upperArmL: 0.32,
          lowerArmL: 1.55,
          // Right arm extended slightly forward-upward tossing & catching dagger!
          upperArmR: 0.52 + tossFlick * 0.35,
          lowerArmR: 1.48 + tossFlick,
          // Contrapposto legs
          upperLegL: -0.14,
          lowerLegL: -0.08,
          upperLegR: 0.44,
          lowerLegR: -0.32,
          bladeLenR: jugglePhase > 0.1 && jugglePhase < 0.9 ? 0 : 1.0,
          bladeAngleR: 0.25,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }

      const b = Math.sin(animClock * 4.0);
      const b2 = Math.cos(animClock * 4.0);
      return {
        hipY: 3.5 + b * 2.1,
        hipX: 0,
        torso: 0.18 + b * 0.03,
        head: -0.06 - b * 0.03,
        upperArmL: -0.46 + b2 * 0.06,
        lowerArmL: 0.96 + b * 0.06,
        upperArmR: 0.44 + b * 0.07,
        lowerArmR: 0.88 - b2 * 0.06,
        upperLegL: -0.3 - b * 0.03,
        lowerLegL: -0.25 - b * 0.04,
        upperLegR: 0.38 + b * 0.03,
        lowerLegR: -0.27 - b * 0.04,
        bladeLenR: 1.0,
        bladeAngleR: 0.36 + b * 0.04,
        bladeLenL: 0.96,
        bladeAngleL: -2.42 - b * 0.04,
        scaleX: 1,
        scaleY: 1,
      };
    }

    case 'walk':
    case 'run': {
      if (stance === 'alkone') {
        // Deliberate, cool swaggering predator stride (slower base walk, fast blink on skills!)
        const c = animClock * 7.8;
        const s = Math.sin(c);
        const co = Math.cos(c);
        return {
          hipY: 3.5 + Math.abs(co) * 2.4,
          hipX: 3,
          torso: 0.14,
          head: -0.04,
          upperArmL: 0.18 - s * 0.22,
          lowerArmL: 1.15,
          upperArmR: -0.35 + s * 0.25,
          lowerArmR: 0.45,
          upperLegL: s * 0.68,
          lowerLegL: -0.2 - Math.max(0, -co) * 0.65,
          upperLegR: -s * 0.68,
          lowerLegR: -0.2 - Math.max(0, co) * 0.65,
          bladeLenR: 1.0,
          bladeAngleR: -0.3,
          bladeLenL: 0,
          scaleX: 1,
          scaleY: 1,
        };
      }
      if (state === 'walk') {
        const c = animClock * 8.2;
        const s = Math.sin(c);
        const co = Math.cos(c);
        return {
          hipY: 3 + Math.abs(co) * 2.5,
          hipX: 3,
          torso: 0.24,
          head: -0.08,
          upperArmL: -0.55 - s * 0.3,
          lowerArmL: 0.65,
          upperArmR: 0.25 + s * 0.3,
          lowerArmR: 0.72,
          upperLegL: s * 0.62,
          lowerLegL: -0.22 - Math.max(0, -co) * 0.65,
          upperLegR: -s * 0.62,
          lowerLegR: -0.22 - Math.max(0, co) * 0.65,
          bladeLenR: 1.0,
          bladeAngleR: 0.3,
          bladeLenL: 0.96,
          bladeAngleL: -2.4,
          scaleX: 1,
          scaleY: 1,
        };
      }
      const c = animClock * 12.6;
      const s = Math.sin(c);
      const sLag = Math.sin(c - 0.55); // Natural follow-through lag on forearms & calves!
      const co = Math.cos(c);
      const doubleBounce = Math.sin(c * 2 - 0.35);
      return {
        hipY: 6.5 + doubleBounce * 3.8,
        hipX: 7 + doubleBounce * 1.6,
        torso: 0.46 + doubleBounce * 0.055,
        head: -0.22 - doubleBounce * 0.04,
        upperArmL: -0.82 - s * 0.42,
        lowerArmL: 0.62 + Math.max(0, -sLag) * 0.48,
        upperArmR: -0.45 + s * 0.38,
        lowerArmR: 0.68 + Math.max(0, sLag) * 0.44,
        upperLegL: s * 0.88 + 0.08,
        lowerLegL: -0.18 - Math.max(0, -co) * 0.98 - Math.max(0, sLag) * 0.16,
        upperLegR: -s * 0.88 + 0.08,
        lowerLegR: -0.18 - Math.max(0, co) * 0.98 - Math.max(0, -sLag) * 0.16,
        bladeLenR: 1.02,
        bladeAngleR: -0.25 + sLag * 0.08,
        bladeLenL: 0.98,
        bladeAngleL: -0.45 - sLag * 0.08,
        scaleX: 1.02 - doubleBounce * 0.025,
        scaleY: 0.98 + doubleBounce * 0.025,
      };
    }

    case 'jump': {
      const rise = clamp(-vy / 720, 0, 1);
      return {
        hipY: -4,
        hipX: 2,
        torso: 0.24 - rise * 0.14,
        head: -0.08 + rise * 0.05,
        upperArmL: -0.78 - rise * 0.38,
        lowerArmL: 0.82 + rise * 0.2,
        upperArmR: 0.72 + rise * 0.35,
        lowerArmR: 0.82 + rise * 0.15,
        upperLegL: -0.42 - rise * 0.2,
        lowerLegL: -0.72 - rise * 0.35,
        upperLegR: 0.82 + rise * 0.28,
        lowerLegR: -0.96 - rise * 0.28,
        bladeLenR: 1.02,
        bladeAngleR: 0.28,
        bladeLenL: 0.98,
        bladeAngleL: -2.35,
        scaleX: 1 - rise * 0.07,
        scaleY: 1 + rise * 0.08,
      };
    }

    case 'fall': {
      const drop = clamp(vy / 820, 0, 1);
      const flutter = Math.sin(animClock * 9) * 0.07;
      return {
        hipY: -2,
        hipX: -2,
        torso: -0.06 + drop * 0.14,
        head: 0.12,
        upperArmL: -1.08 - drop * 0.22 + flutter,
        lowerArmL: 0.52,
        upperArmR: 1.25 + drop * 0.22 - flutter,
        lowerArmR: 0.48,
        upperLegL: -0.22 - drop * 0.12,
        lowerLegL: -0.48 - drop * 0.24,
        upperLegR: 0.48 + drop * 0.14,
        lowerLegR: -0.46 - drop * 0.22,
        bladeLenR: 1.02,
        bladeAngleR: 0.3,
        bladeLenL: 0.98,
        bladeAngleL: -2.25,
        scaleX: 1 - drop * 0.05,
        scaleY: 1 + drop * 0.06,
      };
    }

    case 'dash': {
      return {
        hipY: 11,
        hipX: 14,
        torso: 0.84,
        head: -0.45,
        upperArmL: -1.25,
        lowerArmL: 0.28,
        upperArmR: -1.05,
        lowerArmR: 0.45,
        upperLegL: -1.12,
        lowerLegL: -0.18,
        upperLegR: 0.98,
        lowerLegR: -0.95,
        bladeLenR: 1.05,
        bladeAngleR: -0.25,
        bladeLenL: 1.02,
        bladeAngleL: -0.35,
        scaleX: 1.18,
        scaleY: 0.88,
      };
    }

    case 'dodge': {
      const travel = Math.sin(norm * Math.PI);
      if (dodgeStyle === 'slide') {
        return {
          ...createNeutralPose(),
          hipY: 8 + travel * 23,
          hipX: dodgeDir * travel * 11,
          torso: -dodgeDir * (0.22 + travel * 0.5),
          head: dodgeDir * travel * 0.25,
          upperArmL: -dodgeDir * travel * 0.7,
          lowerArmL: 0.7 + travel * 0.56,
          upperArmR: dodgeDir * travel * 0.95,
          lowerArmR: 0.8 + travel * 0.36,
          upperLegL: -dodgeDir * (0.3 + travel * 1.06),
          lowerLegL: -0.4 - travel * 0.55,
          upperLegR: dodgeDir * (0.3 + travel * 0.45),
          lowerLegR: -0.38 - travel * 1.18,
          scaleY: 1 - travel * 0.12,
        };
      }
      if (dodgeStyle === 'hop') {
        const spring = Math.sin(smoothstep(clamp((norm - 0.10) / 0.80, 0, 1)) * Math.PI);
        return {
          ...createNeutralPose(),
          hipY: travel * 9 - spring * 20,
          hipX: dodgeDir * spring * 9,
          torso: dodgeDir * spring * 0.42,
          head: -dodgeDir * spring * 0.20,
          upperArmL: -dodgeDir * spring * 1.14,
          lowerArmL: 0.54 + spring * 0.32,
          upperArmR: dodgeDir * spring * 1.18,
          lowerArmR: 0.64 + spring * 0.4,
          upperLegL: -dodgeDir * (0.22 + spring * 0.86),
          lowerLegL: -0.3 - spring * 0.58,
          upperLegR: dodgeDir * (0.24 + spring * 0.78),
          lowerLegR: -0.34 - spring * 1.21,
        };
      }
      if (dodgeStyle === 'vault') {
        // One-hand acrobatic handspring / scissor-leg aerial vault
        const entry = smoothstep(clamp(norm / 0.24, 0, 1));
        const air = clamp((norm - 0.24) / 0.48, 0, 1);
        const airEase = smoothstep(air);
        const land = smoothstep(clamp((norm - 0.72) / 0.28, 0, 1));
        const airBell = Math.sin(air * Math.PI);
        const inv = 1 - land;
        const spinAngle = dodgeDir * airEase * Math.PI * 2;
        const hipY =
          lerp(0, 14, entry) * (1 - airBell) -
          airBell * 28 +
          Math.sin(land * Math.PI) * 14;
        const scissor = Math.sin(air * Math.PI) * 0.85;
        return {
          ...createNeutralPose(),
          hipY,
          hipX: dodgeDir * (entry * 8 + airBell * 10 - land * 4),
          torso: dodgeDir * (0.38 * entry * inv) + spinAngle,
          head: dodgeDir * (-0.28 * airBell + 0.14 * land),
          upperArmL: dodgeDir * lerp(-0.5, 2.2, entry) * inv - spinAngle * 0.5 + dodgeDir * airBell * 0.35,
          lowerArmL: lerp(0.5, 0.12, airBell) + land * 0.4,
          upperArmR: -dodgeDir * lerp(0.4, 1.35, airBell) - spinAngle * 0.5 + dodgeDir * land * 0.65,
          lowerArmR: lerp(0.65, 0.28, airBell) + land * 0.35,
          upperLegL: dodgeDir * (-0.52 - scissor) - spinAngle * 0.5 + dodgeDir * land * 0.2,
          lowerLegL: lerp(-0.42, -0.18, airBell) - land * 0.48,
          upperLegR: dodgeDir * (0.58 + scissor) - spinAngle * 0.5 - dodgeDir * land * 0.2,
          lowerLegR: lerp(-0.48, -0.32, airBell) - land * 0.52,
          bladeLenR: 1.04,
          bladeAngleR: 0.24 - airBell * 0.35,
          bladeLenL: 0.96,
          bladeAngleL: -2.05 + airBell * 0.45,
          scaleX: 1 + airBell * 0.08 - Math.sin(land * Math.PI) * 0.06,
          scaleY: 1 - airBell * 0.07 + Math.sin(land * Math.PI) * 0.05,
        };
      }
      if (dodgeStyle === 'matrix') {
        // Bullet-time limbo phantom glide: suspended ultra-low back-arch sweep
        const entry = smoothstep(clamp(norm / 0.22, 0, 1));
        const exit = smoothstep(clamp((norm - 0.76) / 0.24, 0, 1));
        const hold = entry * (1 - exit);
        const glideFloat = Math.sin(clamp((norm - 0.18) / 0.64, 0, 1) * Math.PI);
        return {
          ...createNeutralPose(),
          hipY: hold * 24 - glideFloat * 4,
          hipX: dodgeDir * hold * 12,
          torso: -dodgeDir * hold * 1.24,
          head: dodgeDir * hold * 0.62,
          upperArmL: -dodgeDir * hold * 1.15,
          lowerArmL: 0.42 + hold * 0.24,
          upperArmR: dodgeDir * hold * 1.38,
          lowerArmR: 0.36 + hold * 0.18,
          upperLegL: dodgeDir * (0.35 + hold * 0.92),
          lowerLegL: -0.38 - hold * 0.68,
          upperLegR: -dodgeDir * (0.32 + hold * 0.78),
          lowerLegR: -0.34 - hold * 0.94,
          bladeLenR: 1.08,
          bladeAngleR: 0.12 - hold * 0.42,
          bladeLenL: 0.98,
          bladeAngleL: -2.28 + hold * 0.35,
          scaleX: 1 + hold * 0.09,
          scaleY: 1 - hold * 0.11,
        };
      }
      // Athletic 360° somersault:
      // dodgeDir === 1  -> Forward tucked somersault roll (clockwise spin +2π)
      // dodgeDir === -1 -> Backward acrobatic backflip / handspring retreat (spin -2π)
      const isBack = dodgeDir < 0;
      const TAU = Math.PI * 2;
      const spinStart = 0.1;
      const spinEnd = 0.88;
      const rollRaw = clamp((norm - spinStart) / (spinEnd - spinStart), 0, 1);
      const rollEase = smoothstep(rollRaw);
      const spin = (isBack ? -1 : 1) * rollEase * TAU;
      const airArc = Math.sin(rollRaw * Math.PI);
      // Tuck factor peaks smoothly mid-spin and opens cleanly at launch & landing
      const tuck = Math.sin(clamp(norm / 0.94, 0, 1) * Math.PI);

      if (isBack) {
        // Backward 360° flip: snappy crouch launch -> high acrobatic back-tuck arc -> springy landing
        const baseTorso = lerp(-0.34, 0.14, norm);
        const hipY = 12 - airArc * 34 + (norm > 0.86 ? (norm - 0.86) * 55 : 0);
        return {
          hipY,
          hipX: -4 - airArc * 6,
          torso: baseTorso + spin,
          head: -0.22 - tuck * 0.35,
          upperArmL: lerp(-0.55, 0.92, tuck) - spin,
          lowerArmL: lerp(0.75, 1.38, tuck),
          upperArmR: lerp(0.45, 1.05, tuck) - spin,
          lowerArmR: lerp(0.82, 1.42, tuck),
          upperLegL: lerp(-0.42, 1.18, tuck) - spin,
          lowerLegL: lerp(-0.38, -1.85, tuck),
          upperLegR: lerp(0.54, 1.38, tuck) - spin,
          lowerLegR: lerp(-0.46, -1.92, tuck),
          bladeLenR: 0.96,
          bladeAngleR: 0.42,
          bladeLenL: 0.92,
          bladeAngleL: -2.1,
          scaleX: 1.06 - airArc * 0.08,
          scaleY: 0.94 + airArc * 0.09,
        };
      }

      // Forward 360° somersault: low dive lead-in -> tight tucked forward roll -> athletic crouch landing
      const baseTorso = lerp(0.55, 0.24, norm);
      const hipY = 15 - airArc * 16 + (norm > 0.86 ? (norm - 0.86) * 42 : 0);
      return {
        hipY,
        hipX: 6 + airArc * 8,
        torso: baseTorso + spin,
        head: 0.35 + tuck * 0.25,
        upperArmL: lerp(-0.6, 1.08, tuck) - spin,
        lowerArmL: lerp(0.85, 1.52, tuck),
        upperArmR: lerp(0.62, 1.18, tuck) - spin,
        lowerArmR: lerp(0.92, 1.56, tuck),
        upperLegL: lerp(-0.45, 1.24, tuck) - spin,
        lowerLegL: lerp(-0.4, -1.92, tuck),
        upperLegR: lerp(0.58, 1.42, tuck) - spin,
        lowerLegR: lerp(-0.48, -1.98, tuck),
        bladeLenR: 0.96,
        bladeAngleR: 0.48,
        bladeLenL: 0.92,
        bladeAngleL: -2.15,
        scaleX: 1.1 - airArc * 0.07,
        scaleY: 0.91 + airArc * 0.07,
      };
    }

    case 'block': {
      // Braced defensive stance: leaning back slightly, arms & blades crossed in front!
      const recoil = Math.exp(-stateTime * 11) * 0.12;
      return {
        hipY: 9,
        hipX: -7 - recoil * 28,
        torso: -0.06 - recoil,
        head: 0.12,
        upperArmL: 0.72,
        lowerArmL: 1.48,
        upperArmR: 0.92,
        lowerArmR: 1.38,
        upperLegL: -0.58,
        lowerLegL: -0.36,
        upperLegR: 0.62,
        lowerLegR: -0.45,
        bladeLenR: 1.02,
        bladeAngleR: 0.85,
        bladeLenL: 1.0,
        bladeAngleL: -0.75,
        scaleX: 0.96,
        scaleY: 1.02,
      };
    }
    case 'impaled': {
      // Dramatic skewered-through-chest pose from ChinD 20m Fire Chain-Spear!
      const shudder = Math.sin(animClock * 38) * 0.08;
      return {
        hipY: -8,
        hipX: -14,
        torso: -0.68 + shudder,
        head: -0.45,
        upperArmL: 1.15,
        lowerArmL: 0.25,
        upperArmR: 1.35,
        lowerArmR: 0.2,
        upperLegL: -0.15,
        lowerLegL: -0.65,
        upperLegR: 0.45,
        lowerLegR: -0.55,
        bladeLenR: 0,
        bladeLenL: 0,
        scaleX: 0.94,
        scaleY: 1.08,
      };
    }
    case 'grabbed':
    case 'thrown': {
      const spin = Math.sin(animClock * 16) * 0.4;
      return {
        hipY: 0,
        hipX: 0,
        torso: -1.15 + spin,
        head: -0.2,
        upperArmL: 1.4,
        lowerArmL: 0.4,
        upperArmR: 1.7,
        lowerArmR: 0.35,
        upperLegL: 0.45,
        lowerLegL: -0.75,
        upperLegR: 0.85,
        lowerLegR: -0.65,
        bladeLenR: 0,
        bladeLenL: 0,
      };
    }
    case 'stunned': {
      const wobble = Math.sin(animClock * 9.5);
      return {
        hipY: 12,
        hipX: -4 + wobble * 3,
        torso: 0.38 + wobble * 0.08,
        head: 0.36 + wobble * 0.14,
        upperArmL: 0.15 + wobble * 0.1,
        lowerArmL: 0.22,
        upperArmR: 0.28 - wobble * 0.1,
        lowerArmR: 0.22,
        upperLegL: -0.36,
        lowerLegL: -0.42,
        upperLegR: 0.4,
        lowerLegR: -0.46,
        bladeLenR: 0.5,
        bladeAngleR: 0.6,
        bladeLenL: 0,
        scaleX: 1,
        scaleY: 0.98,
      };
    }
    case 'hit':
      return sampleKeyframes(HIT_FRAMES, norm);
    case 'knockback': {
      const spin = clamp(stateTime * 2.4, 0, 1);
      return {
        hipY: 4,
        hipX: -12,
        torso: -0.85 - spin * 0.55,
        head: -0.35,
        upperArmL: 1.1,
        lowerArmL: 0.35,
        upperArmR: 1.5,
        lowerArmR: 0.4,
        upperLegL: 0.55,
        lowerLegL: -0.55,
        upperLegR: 1.05,
        lowerLegR: -0.45,
        bladeLenR: 0.9,
        bladeAngleR: 0.4,
        bladeLenL: 0.9,
        bladeAngleL: -2.1,
        scaleX: 1.06,
        scaleY: 0.95,
      };
    }
    case 'getup':
      return sampleKeyframes(GETUP_FRAMES, norm);
    default:
      return null;
  }
}
