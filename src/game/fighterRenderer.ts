import { drawLegendaryMantle, isLegendaryVisualHero } from './render/legendaryHeroVisuals';
import { Container, Graphics } from 'pixi.js';
import { FighterPalette, SkeletonJoints, TelegraphKind, Vec2 } from './types';
import { denraiMotion, type DenraiDrawState } from './rig/denraiMotion';
import { drawDenrai } from './render/denraiVisuals';
import { RIG_DIMS } from './rig';
import { NewHeroVisualOptions, renderNewHeroVisuals } from './render/newHeroVisuals';
import { EnemyVisualOptions, renderEnemyVisuals } from './render/enemyVisuals';
import { SpineCharacterView, spineRegistry } from './render/spineAdapter';
import { drawSonLamWeapon } from './render/sonLamVisuals';
import { drawMoutteRegalia, drawMoutteWings } from './render/moutteVisuals';
import { renderSignatureHeroVisuals, SignatureHeroVisualOptions } from './render/signatureHeroVisuals';
import {
  drawChindBackCloak,
  drawChindCharacterOverlay,
  drawMujinkafuCharacterOverlay,
} from './render/ssAssassinVisuals';
import type { SonLamId } from './heroes/sonLamAttacks';

export class FighterRenderer {
  public readonly container = new Container();
  private readonly shadowGfx = new Graphics();
  private readonly glowGfx = new Graphics();
  private readonly bodyGfx = new Graphics();
  private readonly rigGfx = new Graphics();
  private spineView: SpineCharacterView | null = null;
  private spineEntityId: string | null = null;

  constructor() {
    this.glowGfx.blendMode = 'add';
    this.container.addChild(this.shadowGfx);
    this.container.addChild(this.glowGfx);
    this.container.addChild(this.bodyGfx);
    this.container.addChild(this.rigGfx);
  }

  private ensureSpineView(entityId?: string): SpineCharacterView | null {
    if (!entityId || !spineRegistry.hasConfig(entityId)) {
      if (this.spineView) {
        this.container.removeChild(this.spineView.container);
        this.spineView.destroy();
        this.spineView = null;
        this.spineEntityId = null;
      }
      return null;
    }
    if (this.spineEntityId === entityId && this.spineView) {
      return this.spineView;
    }
    if (spineRegistry.isLoaded(entityId)) {
      if (this.spineView) {
        this.container.removeChild(this.spineView.container);
        this.spineView.destroy();
      }
      this.spineView = spineRegistry.createInstance(entityId);
      this.spineEntityId = entityId;
      if (this.spineView) {
        this.container.addChildAt(this.spineView.container, 1);
      }
      return this.spineView;
    }
    void spineRegistry.preload(entityId);
    return null;
  }

  private drawBladeTrail(
    gl: Graphics,
    trail: Vec2[],
    palette: FighterPalette,
    scale: number,
    intensity: number
  ): void {
    if (trail.length < 2) return;
    for (let i = 1; i < trail.length; i++) {
      const p0 = trail[i - 1];
      const p1 = trail[i];
      const frac = i / trail.length;
      gl.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({
        width: 15 * frac * scale * intensity,
        color: palette.slashOuter,
        alpha: frac * 0.34,
        cap: 'round',
      });
      gl.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({
        width: 7.2 * frac * scale * intensity,
        color: palette.slashMid,
        alpha: frac * 0.72,
        cap: 'round',
      });
      gl.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({
        width: 2.6 * frac * scale,
        color: palette.slashCore,
        alpha: frac * 0.94,
        cap: 'round',
      });
    }
  }

  private drawCurvedKatana(
    bd: Graphics,
    gl: Graphics,
    hand: Vec2,
    hilt: Vec2,
    mid: Vec2,
    tip: Vec2,
    palette: FighterPalette,
    scale: number,
    empowered: boolean
  ): void {
    // 1. Wide glowing katana aura
    gl.moveTo(hand.x, hand.y).quadraticCurveTo(mid.x, mid.y, tip.x, tip.y).stroke({
      width: (empowered ? 16 : 9.5) * scale,
      color: palette.slashOuter,
      alpha: empowered ? 0.36 : 0.2,
      cap: 'round',
    });

    // 2. Dark obsidian katana spine (stylish steel silhouette)
    bd.moveTo(hand.x, hand.y).quadraticCurveTo(mid.x, mid.y, tip.x, tip.y).stroke({
      width: 5.0 * scale,
      color: 0x0f0b17,
      alpha: 0.98,
      cap: 'round',
    });

    // 3. Glowing neon katana cutting edge
    gl.moveTo(hand.x, hand.y).quadraticCurveTo(mid.x, mid.y, tip.x, tip.y).stroke({
      width: (empowered ? 5.2 : 3.2) * scale,
      color: palette.slashMid,
      alpha: empowered ? 0.9 : 0.72,
      cap: 'round',
    });
    gl.moveTo(hand.x, hand.y).quadraticCurveTo(mid.x, mid.y, tip.x, tip.y).stroke({
      width: (empowered ? 2.2 : 1.5) * scale,
      color: palette.bladeEdge,
      alpha: 0.98,
      cap: 'round',
    });

    // 4. Wrapped Hilt (Tsuka)
    bd.moveTo(hand.x, hand.y).lineTo(hilt.x, hilt.y).stroke({
      width: 4.2 * scale,
      color: palette.bladeHilt,
      alpha: 0.98,
      cap: 'round',
    });

    // 5. Metallic/Glowing Handguard (Tsuba) perpendicular to hilt
    const dx = hand.x - hilt.x;
    const dy = hand.y - hilt.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 6.5 * scale;
    const ny = (dx / len) * 6.5 * scale;
    bd.moveTo(hand.x - nx, hand.y - ny)
      .lineTo(hand.x + nx, hand.y + ny)
      .stroke({ width: 3.0 * scale, color: palette.bladeEdge, alpha: 0.98, cap: 'round' });
  }

  /** Grand single double-edged Longsword (Trường Kiếm) for Ronin Fighter! */
  private drawLongsword(
    bd: Graphics,
    gl: Graphics,
    hand: Vec2,
    hilt: Vec2,
    tip: Vec2,
    palette: FighterPalette,
    scale: number,
    empowered: boolean
  ): void {
    const dx = tip.x - hand.x;
    const dy = tip.y - hand.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    const baseHalfW = 4.6 * scale;
    const midHalfW = 3.6 * scale;
    const midX = hand.x + ux * (len * 0.72);
    const midY = hand.y + uy * (len * 0.72);

    // 1. Wide glowing solar blade aura
    gl.moveTo(hand.x, hand.y).lineTo(tip.x, tip.y).stroke({
      width: (empowered ? 20 : 12) * scale,
      color: palette.slashOuter,
      alpha: empowered ? 0.38 : 0.22,
      cap: 'round',
    });

    // 2. Broad tapered double-edged steel longsword body
    const bladePts = [
      hand.x + nx * baseHalfW, hand.y + ny * baseHalfW,
      midX + nx * midHalfW, midY + ny * midHalfW,
      tip.x, tip.y,
      midX - nx * midHalfW, midY - ny * midHalfW,
      hand.x - nx * baseHalfW, hand.y - ny * baseHalfW,
    ];
    bd.poly(bladePts).fill({ color: 0x161224, alpha: 0.98 });
    bd.poly(bladePts).stroke({ width: 1.8 * scale, color: palette.bladeEdge, alpha: 0.96, join: 'round' });

    // 3. Glowing central fuller line along the longsword
    gl.moveTo(hand.x + ux * 6 * scale, hand.y + uy * 6 * scale)
      .lineTo(tip.x - ux * 6 * scale, tip.y - uy * 6 * scale)
      .stroke({
        width: (empowered ? 4.4 : 2.6) * scale,
        color: palette.slashMid,
        alpha: empowered ? 0.95 : 0.78,
        cap: 'round',
      });
    gl.moveTo(hand.x + ux * 8 * scale, hand.y + uy * 8 * scale)
      .lineTo(tip.x - ux * 4 * scale, tip.y - uy * 4 * scale)
      .stroke({
        width: 1.5 * scale,
        color: 0xfffbeb,
        alpha: 0.96,
        cap: 'round',
      });

    // 4. Long two-handed grip & glowing pommel
    const longHiltX = hand.x - ux * 17 * scale;
    const longHiltY = hand.y - uy * 17 * scale;
    bd.moveTo(hand.x, hand.y).lineTo(longHiltX, longHiltY).stroke({
      width: 4.4 * scale,
      color: palette.bladeHilt,
      alpha: 0.98,
      cap: 'round',
    });
    bd.circle(longHiltX, longHiltY, 3.6 * scale).fill({ color: palette.bladeEdge, alpha: 0.98 });

    // 5. Bold wide Crossguard!
    const cg = 11.5 * scale;
    bd.moveTo(hand.x - nx * cg, hand.y - ny * cg)
      .lineTo(hand.x + nx * cg, hand.y + ny * cg)
      .stroke({ width: 4.2 * scale, color: 0x1e293b, alpha: 0.98, cap: 'round' });
    gl.moveTo(hand.x - nx * cg, hand.y - ny * cg)
      .lineTo(hand.x + nx * cg, hand.y + ny * cg)
      .stroke({ width: 2.2 * scale, color: palette.bladeEdge, alpha: 0.98, cap: 'round' });
  }

  public render(
    joints: SkeletonJoints,
    x: number,
    groundY: number,
    y: number,
    facing: 1 | -1,
    palette: FighterPalette,
    scale: number,
    options: NewHeroVisualOptions & EnemyVisualOptions & SignatureHeroVisualOptions & DenraiDrawState & {
      flashWhite: boolean;
      invincible: boolean;
      isBlocking: boolean;
      isStunned: boolean;
      isStaggered?: boolean;
      playerDeflectPerfect?: boolean;
      playerCounterCrit?: boolean;
      guardRatio: number; // 0..1
      telegraph: number;
      telegraphKind?: TelegraphKind;
      clearHighNoonSight?: boolean;
      bladeTrailR: Vec2[];
      bladeTrailL: Vec2[];
      scarfNodes?: Vec2[];
      hasCowboyHat?: boolean;
      hasRevolver?: boolean;
      spineEntityId?: string;
      sonLamHero?: SonLamId;
      sonLamAimAngle?: number;
      isStealthed?: boolean;
      isPoisoned?: boolean;
      // Ronin Fighter Light Armor + Single Longsword
      hasLightArmor?: boolean;
      hasLongsword?: boolean;
      // Kazetsu Wind Fighter Headband + Bamboo Scabbard + Wind Primed Aura
      hasWindHeadband?: boolean;
      windPrimed?: boolean;
      // G-Nyx Puppet Summoner Wrist Thread Rings + Crescent Crest
      hasPuppetThreads?: boolean;
      gnyxStageActive?: boolean;
      // Juraen Hybrid Gunlance Knight Armor + Transformable Gunlance / Dagger!
      hasGunLance?: boolean;
      juraenForm?: 'lance' | 'cannon';
      juraenHasLance?: boolean;
      juraenAmmo?: number;
      juraenHeat?: number;
      juraenOverheated?: boolean;
      juraenAimAngle?: number;
      // Mujinkafu Invisible Blade 7★ Hollow Scabbard + White Headband + 0.08s Invisible Blade Flash!
      hasHollowScabbard?: boolean;
      mujinkafuBladeFlash?: boolean;
      mujinkafuDrawingQ?: boolean;
      // Aether Mage Staff, Hood/Pouch, 7s Impenetrable Barrier & Enemy Slow/Electrified Statuses
      hasMagicStaff?: boolean;
      staffAngle?: number; // Radians when aiming 180° Lightning Beam
      staffPlanted?: boolean; // Vertically planted into ground during Q Storm!
      hasMageHood?: boolean;
      aetherShieldActive?: boolean;
      isSlowed?: boolean; // 40% Slow from Aether E
      isFrozen?: boolean;
      frostStacks?: number;
      eclipsePinned?: boolean;
      astralBlazing?: boolean;
      mutantForm?: 'cocoon' | 'predator';
      sniperAimLine?: { toX: number; toY: number; locked: boolean; progress: number };
      isElectrified?: boolean; // Numb/Electrified (0.3s attack slowdown) from Aether Q!
      // ChinD visuals & Aberration (<20% HP)
      hasBlackCloak?: boolean;
      hasScabbard?: boolean;
      scabbardEmpty?: boolean;
      hasRectMask?: boolean;
      aberrationActive?: boolean; // <20% HP: Black Japanese Kasa hat + BLUE rectangular eyes!
      substituteActive?: boolean; // Q 60s Sakura Substitute aura!
      // Signature flourishes for earlier heroes
      hasBackwardsCap?: boolean; // Alkone backwards baseball cap + layered crimson assassin outfit
      eyeCrossFlash?: number;
      juggleDaggerPhase?: number; // 0..1 when Alkone is idle juggling dagger
      dmgResistActive?: boolean; // Ronin 3s 20% DR
      bloodRageActive?: boolean; // Alkone 5-10s Blood Rage physical immunity
      empoweredBlades: boolean;
      vfxIntensity: number;
      showRig: boolean;
      hpRatio: number;
      showHpBar: boolean;
      isBoss: boolean;
      energyAura: number;
    }
  ): void {
    const sh = this.shadowGfx;
    const gl = this.glowGfx;
    const bd = this.bodyGfx;
    const rg = this.rigGfx;

    sh.clear();
    gl.clear();
    bd.clear();
    rg.clear();

    // Optional Spine 2D rendering when an entity has a registered Spine asset in spineManifest.json
    const activeSpine = this.ensureSpineView(options.spineEntityId);
    if (activeSpine && options.fighterState) {
      activeSpine.container.visible = true;
      activeSpine.sync({
        x,
        y,
        facing,
        scale,
        state: options.fighterState,
        alpha: options.isStealthed ? 0.25 : 1,
        aimWorldAngle: options.revolverWorldAimAngle ?? options.huyiyangChargeAimAngle,
      });
      return;
    }

    const denrai = options.hasCowboyHat && options.hasRevolver
      ? denraiMotion(joints, facing, scale, options) : undefined;
    if (denrai) joints = denrai.joints;

    // Ground contact shadow + subtle glow reflection
    const altitude = Math.max(0, groundY - y);
    const shadowScale = Math.max(0.32, 1 - altitude / 360);
    sh.ellipse(x, groundY + 4, 28 * scale * shadowScale, 6.5 * shadowScale).fill({
      color: 0x030207,
      alpha: 0.65 * shadowScale,
    });
    gl.ellipse(x, groundY + 3, 34 * scale * shadowScale, 8 * shadowScale).fill({
      color: palette.glow,
      alpha: 0.16 * shadowScale,
    });

    // Power aura / Aether 7s Impenetrable Shield / Aberration / Blood Rage / Substitute / Ronin 20% DR aura
    if (options.aetherShieldActive) {
      const pulse = 0.94 + Math.sin(options.clock * 14) * 0.06;
      const r = 104 * scale * pulse;
      const sx = joints.hip.x;
      const sy = joints.hip.y - 12;
      gl.circle(sx, sy, r).fill({ color: 0x0284c7, alpha: 0.14 });
      gl.circle(sx, sy, r).stroke({ width: 4.5, color: 0x38bdf8, alpha: 0.88 });
      gl.circle(sx, sy, r * 0.92).stroke({ width: 2.0, color: 0xfef08a, alpha: 0.72 });
      // Rotating arcane shield runes around dome rim!
      for (let k = 0; k < 6; k++) {
        const a = options.clock * 2.2 + (k * Math.PI) / 3;
        const rx = sx + Math.cos(a) * r;
        const ry = sy + Math.sin(a) * r;
        gl.circle(rx, ry, 5 * scale).fill({ color: 0xe0f2fe, alpha: 0.95 });
      }
    } else if (options.aberrationActive) {
      const pulse = 0.88 + Math.sin(options.clock * 20) * 0.14;
      gl.ellipse(joints.hip.x, joints.hip.y - 12, 48 * scale * pulse, 70 * scale * pulse).fill({
        color: 0x0284c7,
        alpha: 0.22,
      });
      gl.ellipse(joints.hip.x, joints.hip.y - 12, 38 * scale * pulse, 58 * scale * pulse).stroke({
        width: 3,
        color: 0x38bdf8,
        alpha: 0.72,
      });
    } else if (options.substituteActive) {
      // Orbiting cherry blossom petals signaling active 60s Substitute Trap!
      for (let i = 0; i < 4; i++) {
        const a = options.clock * 3.2 + (i * Math.PI) / 2;
        const px = joints.hip.x + Math.cos(a) * 34 * scale;
        const py = joints.hip.y - 14 + Math.sin(a * 1.4) * 26 * scale;
        gl.ellipse(px, py, 5 * scale, 2.8 * scale).fill({ color: 0xf472b6, alpha: 0.85 });
      }
    } else if (options.bloodRageActive) {
      const pulse = 0.88 + Math.sin(options.clock * 26) * 0.14;
      gl.ellipse(joints.hip.x, joints.hip.y - 12, 48 * scale * pulse, 70 * scale * pulse).fill({
        color: 0xe11d48,
        alpha: 0.24,
      });
      gl.ellipse(joints.hip.x, joints.hip.y - 12, 38 * scale * pulse, 58 * scale * pulse).stroke({
        width: 3.5,
        color: 0xfef08a,
        alpha: 0.68,
      });
    } else if (options.dmgResistActive) {
      gl.ellipse(joints.hip.x, joints.hip.y - 12, 42 * scale, 62 * scale).stroke({
        width: 2.8,
        color: 0xfbbf24,
        alpha: 0.52,
      });
    }
    // Flashing energyAura ring removed for cleaner neon silhouette readability!

    // Cold SS-tier Nobleman Trench-Cloak (ChinD) OR Winter Scarf / Poncho behind body!
    if (options.hasBlackCloak && options.scarfNodes && options.scarfNodes.length >= 2) {
      drawChindBackCloak(gl, bd, joints, facing, scale, 1, options.clock, {
        scarfNodes: options.scarfNodes,
        aberrationActive: options.aberrationActive,
        scabbardEmpty: options.scabbardEmpty,
      });
    } else if (options.scarfNodes && options.scarfNodes.length >= 2) {
      const scColor = palette.scarfPrimary ?? 0xdc2626;
      const trimColor = palette.scarfTrim ?? 0xfecaca;
      for (let i = 1; i < options.scarfNodes.length; i++) {
        const p0 = options.scarfNodes[i - 1];
        const p1 = options.scarfNodes[i];
        const w = (10.5 - i * 0.85) * scale;
        bd.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({
          width: Math.max(3.5, w),
          color: scColor,
          alpha: 0.96,
          cap: 'round',
          join: 'round',
        });
        gl.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({
          width: Math.max(1.5, w * 0.35),
          color: trimColor,
          alpha: 0.45,
          cap: 'round',
        });
      }
    }

    // Twin Katana Ribbon Trails!
    this.drawBladeTrail(gl, options.bladeTrailL, palette, scale, options.vfxIntensity);
    this.drawBladeTrail(gl, options.bladeTrailR, palette, scale, options.vfxIntensity);

    const alphaMult = options.isStealthed ? 0.24 : options.invincible ? 0.58 : 1;
    const isShurunjiStealth = Boolean(options.isStealthed && options.weaponHero === 'shurunji');
    const outlineColor = options.flashWhite
      ? 0xffffff
      : options.isStealthed
      ? (isShurunjiStealth ? 0xf43f5e : 0x34d399)
      : palette.outline;
    const coreColor = options.flashWhite ? 0xfff7ed : palette.core;
    const glowColor = options.flashWhite
      ? 0xffffff
      : options.isStealthed
      ? (isShurunjiStealth ? 0xbe123c : 0x10b981)
      : palette.glow;

    if (isLegendaryVisualHero(options.weaponHero)) {
      drawLegendaryMantle(bd, joints, facing, scale, options.weaponHero, options.clock, alphaMult, options.fighterState);
    }
    if (options.sonLamHero === 'moutte') {
      drawMoutteWings(bd, joints, facing, scale, palette, alphaMult, options.clock, options.fighterState);
    }

    // Back katana (Left hand) behind torso for crisp depth!
    if (joints.bladeVisibleL && !options.sonLamHero) {
      this.drawCurvedKatana(
        bd,
        gl,
        joints.handL,
        joints.bladeHiltL,
        joints.bladeMidL,
        joints.bladeTipL,
        palette,
        scale,
        options.empoweredBlades
      );
    }

    const strokeLimbs = (
      target: Graphics,
      limbW: number,
      torsoW: number,
      color: number,
      alpha: number
    ) => {
      const cap = 'round' as const;
      const join = 'round' as const;

      target
        .moveTo(joints.hip.x, joints.hip.y)
        .lineTo(joints.kneeL.x, joints.kneeL.y)
        .lineTo(joints.footL.x, joints.footL.y)
        .stroke({ width: limbW, color, alpha, cap, join });

      target
        .moveTo(joints.shoulderL.x, joints.shoulderL.y)
        .lineTo(joints.elbowL.x, joints.elbowL.y)
        .lineTo(joints.handL.x, joints.handL.y)
        .stroke({ width: limbW * 0.92, color, alpha, cap, join });

      target
        .moveTo(joints.hip.x, joints.hip.y)
        .lineTo(joints.neck.x, joints.neck.y)
        .stroke({ width: torsoW, color, alpha, cap, join });

      target
        .moveTo(joints.hip.x, joints.hip.y)
        .lineTo(joints.kneeR.x, joints.kneeR.y)
        .lineTo(joints.footR.x, joints.footR.y)
        .stroke({ width: limbW, color, alpha, cap, join });

      target
        .moveTo(joints.shoulderR.x, joints.shoulderR.y)
        .lineTo(joints.elbowR.x, joints.elbowR.y)
        .lineTo(joints.handR.x, joints.handR.y)
        .stroke({ width: limbW * 0.95, color, alpha, cap, join });
    };

    const headR = RIG_DIMS.headRadius * scale;

    const isTakayoGundam = Boolean(options.hasMechaGauntlets && options.takayoRobotActive);
    const isDaritod = options.enemyArchetype === 'boss_daritod';
    if (isDaritod) {
      // Daritod: Completely pure pitch-black body (#000000), ZERO colored glow/armor aura,
      // separated from dark arenas ONLY by a razor-thin negative-space rim (~1.5px) that flashes
      // Gold (✦ parryable) or Red (⚠ unblockable) strictly when telegraphing an attack.
      const daritodRimColor =
        options.telegraph > 0.05
          ? options.telegraphKind === 'unblockable'
            ? 0xef4444
            : 0xfacc15
          : 0xf8fafc;
      const rimAlpha = options.telegraph > 0.05 ? 0.98 * alphaMult : 0.72 * alphaMult;
      strokeLimbs(bd, 10.0 * scale, 13.0 * scale, daritodRimColor, rimAlpha);
      bd.circle(joints.head.x, joints.head.y, headR + 1.5 * scale).fill({
        color: daritodRimColor,
        alpha: rimAlpha,
      });
      // Absolute void-black core (#000000)
      strokeLimbs(bd, 7.2 * scale, 10.2 * scale, 0x000000, 0.99 * alphaMult);
      bd.circle(joints.head.x, joints.head.y, headR).fill({
        color: 0x000000,
        alpha: 0.99 * alphaMult,
      });
    } else if (!isTakayoGundam) {
      // 1. Wide Additive Neon Halo
      strokeLimbs(gl, 18 * scale, 22 * scale, glowColor, 0.17 * alphaMult);
      gl.circle(joints.head.x, joints.head.y, headR + 8 * scale).fill({
        color: glowColor,
        alpha: 0.18 * alphaMult,
      });

      // 2. Crisp Neon Outline Rim
      strokeLimbs(bd, 11.2 * scale, 14.5 * scale, outlineColor, 0.96 * alphaMult);
      bd.circle(joints.head.x, joints.head.y, headR + 2.4 * scale).fill({
        color: outlineColor,
        alpha: 0.98 * alphaMult,
      });

      // 3. Material core
      strokeLimbs(bd, 6.8 * scale, 9.6 * scale, coreColor, 0.96 * alphaMult);
      bd.circle(joints.head.x, joints.head.y, headR - 0.5 * scale).fill({
        color: coreColor,
        alpha: 0.98 * alphaMult,
      });
    }

    // 3b. Ronin Do-Maru Samurai Armor (Scaled Cuirass, 2-tier Sode Pauldrons, Silk Sash + Tassets, Bracer & Hip Scabbard)
    if (options.hasLightArmor) {
      const tdx = joints.neck.x - joints.hip.x;
      const tdy = joints.neck.y - joints.hip.y;
      const tAngle = Math.atan2((joints.hip.x - joints.neck.x) * -facing, joints.hip.y - joints.neck.y);
      const cA = Math.cos(tAngle) * scale;
      const sA = Math.sin(tAngle) * scale;
      const rFrame = (origin: { x: number; y: number }, pts: number[]) => {
        const out = new Array<number>(pts.length);
        for (let i = 0; i < pts.length; i += 2) {
          out[i] = origin.x + facing * (pts[i] * cA - pts[i + 1] * sA);
          out[i + 1] = origin.y + pts[i] * sA + pts[i + 1] * cA;
        }
        return out;
      };
      const tlen = Math.hypot(tdx, tdy) || 1;
      const _unused = tlen;
      void _unused;

      // Hip scabbard (saya) slung backward from waist
      const scb = rFrame(joints.hip, [-6, 1, -34, 15, -36, 12, -8, -3]);
      bd.poly(scb)
        .fill({ color: 0x0f172a, alpha: 0.96 * alphaMult })
        .stroke({ width: 1.3 * scale, color: palette.bladeEdge, alpha: 0.85 * alphaMult, join: 'round' });

      // Layered do-maru chest cuirass with 3 horizontal laced lamellae scales
      bd.poly(rFrame(joints.neck, [-9, 3, 9.5, 2, 8, 25, -7, 25]))
        .fill({ color: 0x1e293b, alpha: 0.98 * alphaMult })
        .stroke({ width: 1.6 * scale, color: palette.bladeEdge, alpha: 0.92 * alphaMult, join: 'round' });
      for (let tier = 0; tier < 3; tier++) {
        const ly = 9 + tier * 5.2;
        const lPts = rFrame(joints.neck, [-7.2, ly, 7.6, ly - 0.6]);
        bd.moveTo(lPts[0], lPts[1]).lineTo(lPts[2], lPts[3]).stroke({
          width: 1.5 * scale,
          color: tier === 1 ? palette.outline : palette.bladeEdge,
          alpha: 0.78 * alphaMult,
        });
      }
      // Armored chest center ridge highlight
      const rMid = rFrame(joints.neck, [1, 4, 1, 24]);
      gl.moveTo(rMid[0], rMid[1]).lineTo(rMid[2], rMid[3]).stroke({
        width: 1.5 * scale,
        color: palette.outline,
        alpha: 0.8 * alphaMult,
      });

      // 2-tier Japanese sode shoulder pauldrons
      for (const shPt of [joints.shoulderL, joints.shoulderR]) {
        bd.poly(rFrame(shPt, [-7.5, -4, 7, -5, 9, 1.5, -6, 2.5]))
          .fill({ color: 0x334155, alpha: 0.98 * alphaMult })
          .stroke({ width: 1.4 * scale, color: palette.outline, alpha: 0.94 * alphaMult, join: 'round' });
        bd.poly(rFrame(shPt, [-6.5, 2.5, 8.2, 1.5, 7.2, 6.2, -5.2, 6.8]))
          .fill({ color: 0x1e293b, alpha: 0.98 * alphaMult })
          .stroke({ width: 1.2 * scale, color: palette.bladeEdge, alpha: 0.88 * alphaMult, join: 'round' });
      }

      // Silk waist sash (obi) + hanging side kusazuri tassets
      bd.poly(rFrame(joints.hip, [-9, -3, 9.5, -3, 9, 3, -9, 3]))
        .fill({ color: palette.coreShadow ?? 0x0f172a, alpha: 0.98 * alphaMult })
        .stroke({ width: 1.4 * scale, color: palette.bladeEdge, alpha: 0.9 * alphaMult });
      for (const tx of [-8.5, 2.5]) {
        bd.poly(rFrame(joints.hip, [tx, 3, tx + 6.5, 3, tx + 7.5, 13, tx - 0.8, 12]))
          .fill({ color: 0x1e293b, alpha: 0.96 * alphaMult })
          .stroke({ width: 1.3 * scale, color: palette.outline, alpha: 0.86 * alphaMult, join: 'round' });
      }
      gl.circle(joints.hip.x + facing * 2 * scale, joints.hip.y, 2.8 * scale).fill({
        color: palette.bladeEdge,
        alpha: 0.95 * alphaMult,
      });

      // Right forearm armored kote bracer with rim highlight
      const bx2 = joints.elbowR.x + (joints.handR.x - joints.elbowR.x) * 0.78;
      const by2 = joints.elbowR.y + (joints.handR.y - joints.elbowR.y) * 0.78;
      bd.moveTo(joints.elbowR.x, joints.elbowR.y)
        .lineTo(bx2, by2)
        .stroke({ width: 7.0 * scale, color: 0x1e293b, alpha: 0.97 * alphaMult, cap: 'round' });
      gl.moveTo(joints.elbowR.x, joints.elbowR.y)
        .lineTo(bx2, by2)
        .stroke({ width: 2.0 * scale, color: palette.outline, alpha: 0.82 * alphaMult, cap: 'round' });
    }

    if (options.sonLamHero === 'moutte') {
      drawMoutteRegalia(bd, joints, facing, scale, alphaMult, options.clock, options.fighterState);
    }

    // 3c. Alkone Layered Crimson Assassin Outfit (eliminates pure-black interior)
    if (options.hasBackwardsCap) {
      const tdx = joints.neck.x - joints.hip.x;
      const tdy = joints.neck.y - joints.hip.y;
      const tlen = Math.hypot(tdx, tdy) || 1;
      const tux = tdx / tlen;
      const tuy = tdy / tlen;
      const tnx = -tuy;
      const tny = tux;
      const rage = Boolean(options.bloodRageActive);

      // Dark charcoal combat pants + crimson knee pads + combat boots
      for (const [kneeP, footP, back] of [
        [joints.kneeL, joints.footL, true],
        [joints.kneeR, joints.footR, false],
      ] as const) {
        const legCol = back ? 0x1e131b : 0x2c1a25;
        bd.moveTo(joints.hip.x, joints.hip.y).lineTo(kneeP.x, kneeP.y)
          .stroke({ width: 9.2 * scale, color: legCol, alpha: 0.98 * alphaMult, cap: 'round', join: 'round' });
        bd.moveTo(kneeP.x, kneeP.y).lineTo(footP.x, footP.y - 3 * scale)
          .stroke({ width: 8.0 * scale, color: legCol, alpha: 0.98 * alphaMult, cap: 'round', join: 'round' });
        // Crimson knee accent
        bd.circle(kneeP.x + facing * 1.4 * scale, kneeP.y, 3.8 * scale)
          .fill({ color: back ? 0x7f1d1d : 0x991b1b, alpha: 0.98 * alphaMult });
        gl.circle(kneeP.x + facing * 1.4 * scale, kneeP.y, 3.8 * scale)
          .stroke({ width: 1.2 * scale, color: rage ? 0xfda4af : 0xf43f5e, alpha: 0.85 * alphaMult });
        // Crimson-trimmed shin boot
        bd.ellipse(footP.x + facing * 3.0 * scale, footP.y + 0.5 * scale, 7.2 * scale, 3.5 * scale)
          .fill({ color: 0x140a10, alpha: 0.99 * alphaMult });
        gl.moveTo(footP.x - 1 * scale, footP.y - 1 * scale).lineTo(footP.x + facing * 5.6 * scale, footP.y - 1 * scale)
          .stroke({ width: 1.3 * scale, color: 0xe11d48, alpha: 0.85 * alphaMult });
      }

      // Sleeveless burgundy/crimson assassin vest over torso
      const vtL = { x: joints.neck.x - tnx * 10.2 * scale - tux * 1.5 * scale, y: joints.neck.y - tny * 10.2 * scale - tuy * 1.5 * scale };
      const vtR = { x: joints.neck.x + tnx * 10.2 * scale - tux * 1.5 * scale, y: joints.neck.y + tny * 10.2 * scale - tuy * 1.5 * scale };
      const vbR = { x: joints.hip.x + tnx * 7.8 * scale + tux * 1.5 * scale, y: joints.hip.y + tny * 7.8 * scale + tuy * 1.5 * scale };
      const vbL = { x: joints.hip.x - tnx * 7.8 * scale + tux * 1.5 * scale, y: joints.hip.y - tny * 7.8 * scale + tuy * 1.5 * scale };
      const vestPts = [vtL.x, vtL.y, vtR.x, vtR.y, vbR.x, vbR.y, vbL.x, vbL.y];
      bd.poly(vestPts).fill({ color: rage ? 0x9f1239 : 0x5f1120, alpha: 0.99 * alphaMult });
      // Shaded crimson inner chest panel + V-lapel trim
      bd.poly([
        vtL.x + tnx * 2.5 * scale, vtL.y + tny * 2.5 * scale,
        vtR.x - tnx * 2.5 * scale, vtR.y - tny * 2.5 * scale,
        vbR.x - tnx * 2.8 * scale + tux * 5 * scale, vbR.y - tny * 2.8 * scale + tuy * 5 * scale,
        vbL.x + tnx * 2.8 * scale + tux * 5 * scale, vbL.y + tny * 2.8 * scale + tuy * 5 * scale,
      ]).fill({ color: rage ? 0xe11d48 : 0x881337, alpha: 0.96 * alphaMult });
      bd.poly(vestPts).stroke({ width: 1.4 * scale, color: rage ? 0xfda4af : 0xe11d48, alpha: 0.92 * alphaMult, join: 'round' });
      // Glowing scarlet chest seam / heartbeat pulse
      const chestPulse = rage ? 0.8 + Math.sin(options.clock * 18) * 0.2 : 0.72;
      gl.moveTo(joints.chest.x + facing * 1.8 * scale, joints.chest.y - 6 * scale)
        .lineTo(joints.hip.x + facing * 1.5 * scale, joints.hip.y - 2 * scale)
        .stroke({ width: 2.0 * scale, color: rage ? 0xfecdd3 : 0xf43f5e, alpha: chestPulse * alphaMult, cap: 'round' });
      // Sash belt
      bd.moveTo(vbL.x - tnx * 1.0 * scale, vbL.y - tny * 1.0 * scale)
        .lineTo(vbR.x + tnx * 1.0 * scale, vbR.y + tny * 1.0 * scale)
        .stroke({ width: 3.8 * scale, color: 0x0f070c, alpha: 0.99 * alphaMult, cap: 'round' });
      gl.circle(joints.hip.x + facing * 1.8 * scale, joints.hip.y, 2.5 * scale)
        .fill({ color: 0xf43f5e, alpha: 0.95 * alphaMult });

      // Crimson wrapped forearms & dark-wine sleeves
      for (const [shP, elP, haP, back] of [
        [joints.shoulderL, joints.elbowL, joints.handL, true],
        [joints.shoulderR, joints.elbowR, joints.handR, false],
      ] as const) {
        bd.moveTo(shP.x, shP.y).lineTo(elP.x, elP.y)
          .stroke({ width: 7.4 * scale, color: back ? 0x26121b : 0x3b1826, alpha: 0.98 * alphaMult, cap: 'round' });
        bd.moveTo(elP.x, elP.y).lineTo(haP.x, haP.y)
          .stroke({ width: 6.4 * scale, color: back ? 0x7f1d1d : 0xbe123c, alpha: 0.98 * alphaMult, cap: 'round' });
        gl.moveTo(elP.x, elP.y).lineTo(haP.x, haP.y)
          .stroke({ width: 1.4 * scale, color: 0xfda4af, alpha: 0.65 * alphaMult, cap: 'round' });
      }
    }

    // 4. Expressive glowing eyes — OR Cold SS-tier ChinD Mask, Armor, Scabbard & Aberration Kasa!
    if (options.hasRectMask) {
      drawChindCharacterOverlay(gl, bd, joints, facing, headR, scale, alphaMult, options.clock, {
        aberrationActive: options.aberrationActive,
        scabbardEmpty: options.scabbardEmpty,
      });
    } else if (!isTakayoGundam) {
      const eyeBaseX = joints.head.x + facing * headR * 0.36;
      const eyeBaseY = joints.head.y - headR * 0.1;
      gl.poly([
        eyeBaseX - facing * 4.5 * scale, eyeBaseY - 2.6 * scale,
        eyeBaseX + facing * 4.5 * scale, eyeBaseY - 0.2 * scale,
        eyeBaseX + facing * 2.5 * scale, eyeBaseY + 2.3 * scale,
        eyeBaseX - facing * 3.5 * scale, eyeBaseY + 1.0 * scale,
      ]).fill({ color: palette.eye, alpha: 0.98 * alphaMult });

      // Alkone Empowered Stab crimson eye-cross flash!
      if (options.eyeCrossFlash && options.eyeCrossFlash > 0.05) {
        const fl = 26 * scale * options.eyeCrossFlash;
        gl.circle(eyeBaseX, eyeBaseY, 10 * scale * options.eyeCrossFlash).fill({
          color: 0xe11d48,
          alpha: 0.42 * options.eyeCrossFlash,
        });
        gl.moveTo(eyeBaseX - fl, eyeBaseY).lineTo(eyeBaseX + fl, eyeBaseY).stroke({
          width: 3.4,
          color: 0xf43f5e,
          alpha: options.eyeCrossFlash,
        });
        gl.moveTo(eyeBaseX, eyeBaseY - fl * 0.65).lineTo(eyeBaseX, eyeBaseY + fl * 0.65).stroke({
          width: 2.6,
          color: 0xffffff,
          alpha: options.eyeCrossFlash,
        });
      }
    }

    // 4a0. Alkone Backwards Baseball Cap (mũ lưỡi trai đội ngược về sau!)
    if (options.hasBackwardsCap) {
      const hx = joints.head.x;
      const hy = joints.head.y;
      const rage = Boolean(options.bloodRageActive);
      const capMain = rage ? 0xbe123c : 0x881337;
      const capLight = rage ? 0xfb7185 : 0xe11d48;
      // Rounded dome crown sitting firmly on head
      const cA0 = Math.PI * 0.94;
      const cA1 = Math.PI * 2.06;
      const capR = headR + 1.4 * scale;
      const capCy = hy - 1.2 * scale;
      bd.moveTo(hx + Math.cos(cA0) * capR, capCy + Math.sin(cA0) * capR)
        .arc(hx, capCy, capR, cA0, cA1)
        .fill({ color: capMain, alpha: 0.99 * alphaMult });
      // Side panel shading highlight for crisp 3D volume
      const hA0 = Math.PI * 1.15;
      const hA1 = Math.PI * 1.85;
      const hiCx = hx - facing * 1.8 * scale;
      const hiCy = hy - 2.6 * scale;
      const hiR = headR * 0.86;
      gl.moveTo(hiCx + Math.cos(hA0) * hiR, hiCy + Math.sin(hA0) * hiR)
        .arc(hiCx, hiCy, hiR, hA0, hA1)
        .stroke({ width: 2.0 * scale, color: capLight, alpha: 0.88 * alphaMult, cap: 'round' });
      // Crown outline + top button
      bd.moveTo(hx + Math.cos(cA0) * capR, capCy + Math.sin(cA0) * capR)
        .arc(hx, capCy, capR, cA0, cA1)
        .stroke({ width: 1.4 * scale, color: 0x0f070c, alpha: 0.95 * alphaMult });
      bd.circle(hx, hy - headR - 2.2 * scale, 2.0 * scale)
        .fill({ color: 0xf43f5e, alpha: 0.98 * alphaMult });
      // Dark forehead band along front rim
      bd.moveTo(hx - facing * (headR + 1.0 * scale), hy - 2.0 * scale)
        .lineTo(hx + facing * (headR + 1.2 * scale), hy - 2.0 * scale)
        .stroke({ width: 3.4 * scale, color: 0x0f070c, alpha: 0.98 * alphaMult, cap: 'round' });
      // Backwards curved cap bill pointing behind (-facing) with scarlet energy rim!
      const bx0 = hx - facing * (headR - 2.2 * scale);
      const bx1 = hx - facing * (headR + 16.5 * scale);
      const by0 = hy - 3.6 * scale;
      const by1 = hy - 0.8 * scale;
      bd.poly([
        bx0, by0 - 1.2 * scale,
        bx1, by1 - 0.6 * scale,
        bx1 + facing * 1.4 * scale, by1 + 3.0 * scale,
        bx0, by0 + 2.8 * scale,
      ]).fill({ color: 0x160912, alpha: 0.99 * alphaMult });
      gl.moveTo(bx0, by0 - 0.8 * scale)
        .lineTo(bx1, by1 - 0.2 * scale)
        .stroke({ width: 1.9 * scale, color: rage ? 0xfecdd3 : 0xf43f5e, alpha: 0.95 * alphaMult, cap: 'round' });
      // Small glowing crimson snapback arch accent at front
      const snapCx = hx + facing * 3.8 * scale;
      const snapCy = hy - 3.2 * scale;
      const snapR = 2.8 * scale;
      gl.moveTo(snapCx - snapR, snapCy)
        .arc(snapCx, snapCy, snapR, Math.PI, Math.PI * 2)
        .stroke({ width: 1.3 * scale, color: 0xfda4af, alpha: 0.88 * alphaMult });
    }

    // 4a. ChinD scabbard & Aberration Kasa hat are rendered inside drawChindCharacterOverlay when hasRectMask is true.
    if (options.hasScabbard && !options.hasRectMask) {
      const sx = joints.hip.x - facing * 3 * scale;
      const sy = joints.hip.y + 1 * scale;
      const tailX = sx - facing * 34 * scale;
      const tailY = sy + 18 * scale;
      const hiltX = sx + facing * 13 * scale;
      const hiltY = sy - 7 * scale;
      bd.moveTo(tailX, tailY).lineTo(sx, sy).stroke({
        width: 5.5 * scale,
        color: 0x13111c,
        alpha: 0.98,
        cap: 'round',
      });
      gl.moveTo(tailX, tailY).lineTo(sx, sy).stroke({
        width: 1.6 * scale,
        color: options.aberrationActive ? 0x38bdf8 : 0xc084fc,
        alpha: 0.72,
        cap: 'round',
      });
      if (!options.scabbardEmpty) {
        bd.moveTo(sx, sy).lineTo(hiltX, hiltY).stroke({
          width: 4.0 * scale,
          color: 0x312e81,
          alpha: 0.98,
          cap: 'round',
        });
        gl.circle(sx, sy, 3.8 * scale).fill({ color: 0xfef08a, alpha: 0.9 });
      }
    }

    // 4b. Winter Scarf Collar wrapped snugly around Alkone's neck (or Cloak collar for ChinD)!
    if (options.hasBlackCloak) {
      bd.ellipse(joints.neck.x, joints.neck.y + 2 * scale, 13 * scale, 5.5 * scale).fill({
        color: 0x09080f,
        alpha: 0.99,
      });
      bd.ellipse(joints.neck.x, joints.neck.y + 2 * scale, 13 * scale, 5.5 * scale).stroke({
        width: 1.5 * scale,
        color: options.aberrationActive ? 0x38bdf8 : 0x7e22ce,
        alpha: 0.75,
      });
    } else if (options.scarfNodes && options.scarfNodes.length >= 2) {
      const scColor = palette.scarfPrimary ?? 0xdc2626;
      const trimColor = palette.scarfTrim ?? 0xfecaca;
      bd.ellipse(joints.neck.x, joints.neck.y + 1 * scale, 11.5 * scale, 5.5 * scale).fill({
        color: scColor,
        alpha: 0.98,
      });
      bd.ellipse(joints.neck.x, joints.neck.y + 1 * scale, 11.5 * scale, 5.5 * scale).stroke({
        width: 1.5 * scale,
        color: trimColor,
        alpha: 0.72,
      });
    }

    // 4c. Alkone Idle Juggled Spinning Dagger tossed HIGH above his head in a bright spinning arc!
    if (
      options.juggleDaggerPhase !== undefined &&
      options.juggleDaggerPhase > 0.1 &&
      options.juggleDaggerPhase < 0.9
    ) {
      const u = (options.juggleDaggerPhase - 0.1) / 0.8; // 0..1 airborne arc
      const arcH = Math.sin(u * Math.PI) * 116 * scale;
      const cx = joints.handR.x + facing * (12 + Math.sin(u * Math.PI) * 6) * scale;
      const cy = joints.handR.y - 16 * scale - arcH;
      const rot = u * Math.PI * 5.0 * facing;
      const dx = Math.cos(rot);
      const dy = Math.sin(rot);
      const nx = -dy;
      const ny = dx;
      const halfBlade = 24 * scale;
      const tip = { x: cx + dx * halfBlade, y: cy + dy * halfBlade };
      const hilt = { x: cx - dx * (halfBlade * 0.55), y: cy - dy * (halfBlade * 0.55) };

      // Crisp spinning motion-blur circle halo around flipping dagger!
      gl.circle(cx, cy, 20 * scale).stroke({
        width: 2.2 * scale,
        color: palette.slashMid,
        alpha: 0.36 * Math.sin(u * Math.PI),
      });
      gl.circle(cx, cy, 14 * scale).fill({
        color: palette.glow,
        alpha: 0.18,
      });

      // Glowing dagger silhouette
      gl.moveTo(hilt.x, hilt.y).lineTo(tip.x, tip.y).stroke({
        width: 11 * scale,
        color: palette.slashMid,
        alpha: 0.55,
        cap: 'round',
      });
      bd.moveTo(cx, cy).lineTo(tip.x, tip.y).stroke({
        width: 4.5 * scale,
        color: 0x160a14,
        alpha: 0.98,
        cap: 'round',
      });
      gl.moveTo(cx, cy).lineTo(tip.x, tip.y).stroke({
        width: 3.0 * scale,
        color: 0xffffff,
        alpha: 0.98,
        cap: 'round',
      });
      // Bright gold crossguard (tsuba)
      gl.moveTo(cx - nx * 8 * scale, cy - ny * 8 * scale)
        .lineTo(cx + nx * 8 * scale, cy + ny * 8 * scale)
        .stroke({ width: 2.8 * scale, color: 0xfef08a, alpha: 0.96, cap: 'round' });
      bd.moveTo(cx, cy).lineTo(hilt.x, hilt.y).stroke({
        width: 3.6 * scale,
        color: palette.bladeHilt,
        alpha: 0.98,
        cap: 'round',
      });
    }

    if (denrai) drawDenrai(bd, gl, denrai, facing, scale, palette, alphaMult, outlineColor, options.flashWhite);

    // 4d2. Aether Mage Hood, Floating Magic Spell Pouch & Tall Astral Thunder Staff!
    if (options.hasWindHeadband) {
      const hx = joints.head.x;
      const hy = joints.head.y;
      const bandY = hy - headR * 0.25;
      // Headband wrap across forehead
      bd.moveTo(hx - headR * 1.02, bandY)
        .lineTo(hx + headR * 1.02, bandY)
        .stroke({ width: 3.4 * scale, color: 0x365314, alpha: 0.98 * alphaMult, cap: 'round' });
      gl.moveTo(hx - headR * 1.02, bandY)
        .lineTo(hx + headR * 1.02, bandY)
        .stroke({
          width: (options.windPrimed ? 4.2 : 2.2) * scale,
          color: options.windPrimed ? 0xf7fee7 : 0xbef264,
          alpha: 0.92 * alphaMult,
          cap: 'round',
        });

      // Flowing dual headband tails — fly UPWARD & glow fiercely when 100 Gió (Phong Khai)!
      const tailStartX = hx - facing * headR * 0.95;
      const flutter1 = Math.sin(options.clock * (options.windPrimed ? 18 : 10)) * 7 * scale;
      const flutter2 = Math.cos(options.clock * (options.windPrimed ? 16 : 9) + 1.2) * 6 * scale;
      const liftY = options.windPrimed ? -26 * scale : 6 * scale;
      const tailEnd1X = tailStartX - facing * 28 * scale;
      const tailEnd1Y = bandY + liftY + flutter1;
      const tailEnd2X = tailStartX - facing * 22 * scale;
      const tailEnd2Y = bandY + liftY * 0.72 + 5 * scale + flutter2;

      gl.moveTo(tailStartX, bandY)
        .quadraticCurveTo(tailStartX - facing * 14 * scale, bandY + liftY * 0.45 - 4 * scale, tailEnd1X, tailEnd1Y)
        .stroke({
          width: (options.windPrimed ? 4.4 : 2.8) * scale,
          color: options.windPrimed ? 0xd9f99d : 0xa3e635,
          alpha: 0.9 * alphaMult,
          cap: 'round',
        });
      gl.moveTo(tailStartX, bandY + 1.5 * scale)
        .quadraticCurveTo(tailStartX - facing * 11 * scale, bandY + liftY * 0.3 + 4 * scale, tailEnd2X, tailEnd2Y)
        .stroke({
          width: (options.windPrimed ? 3.2 : 2.0) * scale,
          color: 0xf7fee7,
          alpha: 0.85 * alphaMult,
          cap: 'round',
        });

      // Bamboo scabbard at left hip
      const scX = joints.hip.x - facing * 6 * scale;
      const scY = joints.hip.y + 2 * scale;
      bd.moveTo(scX + facing * 14 * scale, scY - 8 * scale)
        .lineTo(scX - facing * 26 * scale, scY + 14 * scale)
        .stroke({ width: 4.5 * scale, color: 0x1a2e05, alpha: 0.96 * alphaMult, cap: 'round' });
      gl.moveTo(scX + facing * 14 * scale, scY - 8 * scale)
        .lineTo(scX - facing * 26 * scale, scY + 14 * scale)
        .stroke({ width: 1.8 * scale, color: 0x84cc16, alpha: 0.8 * alphaMult, cap: 'round' });

      // Swirling wind streaks around feet when Phong Khai is active!
      if (options.windPrimed) {
        const footWobble = Math.sin(options.clock * 14) * 5 * scale;
        gl.ellipse(joints.hip.x, groundY - 4, 30 * scale + footWobble, 8 * scale).stroke({
          width: 2.6 * scale,
          color: 0xbef264,
          alpha: 0.78 * alphaMult,
        });
      }
    }

    if (options.hasPuppetThreads) {
      const hx = joints.head.x;
      const hy = joints.head.y;
      const cx = joints.chest.x;
      const cy = joints.chest.y;
      const hipX = joints.hip.x;
      const hipY = joints.hip.y;

      // 1. Recognizable Gothic Puppeteer Tailcoat + High Stand-up Collar + Neon Magenta Trim!
      const coatSway = Math.sin(options.clock * 4.2) * 5 * scale;
      const coatPts = [
        cx - facing * 10 * scale, cy - 11 * scale,
        cx + facing * 7 * scale, cy - 8 * scale,
        hipX + facing * 12 * scale, hipY + 8 * scale,
        hipX + facing * 17 * scale + coatSway * 0.3, hipY + 30 * scale,
        hipX + facing * 3 * scale, hipY + 20 * scale,
        hipX - facing * 22 * scale + coatSway, hipY + 34 * scale,
        hipX - facing * 14 * scale, hipY + 4 * scale,
      ];
      bd.poly(coatPts).fill({ color: 0x1b0726, alpha: 0.96 * alphaMult });
      gl.poly(coatPts).stroke({
        width: 2.2 * scale,
        color: 0xd946ef,
        alpha: 0.88 * alphaMult,
        join: 'round',
      });
      // Luminous chest sash trim
      gl.moveTo(cx - facing * 5 * scale, cy + 2 * scale)
        .lineTo(hipX + facing * 5 * scale, hipY - 2 * scale)
        .stroke({ width: 2.0 * scale, color: 0xe0f2fe, alpha: 0.85 * alphaMult, cap: 'round' });

      // 2. Floating crescent-moon puppeteer crown (with explicit moveTo before arc — NO sky line!)
      const crownY = hy - headR * 1.38;
      const crownR = 8.2 * scale;
      const cStart = Math.PI * 0.14;
      const cEnd = Math.PI * 0.86;
      gl.moveTo(hx + Math.cos(cStart) * crownR, crownY + Math.sin(cStart) * crownR)
        .arc(hx, crownY, crownR, cStart, cEnd)
        .stroke({
          width: (options.gnyxStageActive ? 3.6 : 2.4) * scale,
          color: options.gnyxStageActive ? 0xe0f2fe : 0xf0abfc,
          alpha: 0.94 * alphaMult,
          cap: 'round',
        });

      // 3. Luminous control rings orbiting both wrists
      for (const h of [joints.handL, joints.handR]) {
        gl.circle(h.x, h.y, (options.gnyxStageActive ? 9 : 6.2) * scale).stroke({
          width: 2.0 * scale,
          color: 0xe0f2fe,
          alpha: 0.88 * alphaMult,
        });
        gl.circle(h.x, h.y, 2.8 * scale).fill({ color: 0xd946ef, alpha: 0.95 * alphaMult });
      }
      if (options.gnyxStageActive) {
        gl.ellipse(joints.hip.x, groundY - 4, 42 * scale, 11 * scale).stroke({
          width: 2.8 * scale,
          color: 0xe879f9,
          alpha: 0.78 * alphaMult,
        });
      }
    }

    if (options.hasGunLance) {
      const hx = joints.head.x;
      const hy = joints.head.y;
      const cx = joints.chest.x;
      const cy = joints.chest.y;
      const hipX = joints.hip.x;
      const hipY = joints.hip.y;
      const heat = options.juraenHeat ?? 0;
      const hotColor = options.juraenOverheated
        ? 0xf43f5e
        : heat >= 60
        ? 0xfb923c
        : 0xfacc15;

      const helmX = (offset: number) => hx + offset * facing * scale;
      const helmY = (offset: number) => hy + offset * scale;
      const helmet = [
        helmX(-15), helmY(5), helmX(-14), helmY(-9), helmX(-8), helmY(-15), helmX(5), helmY(-18),
        helmX(14), helmY(-12), helmX(18), helmY(-4), helmX(16), helmY(7), helmX(8), helmY(15),
        helmX(-6), helmY(13),
      ];
      bd.poly(helmet).fill({ color: 0x153d43, alpha: alphaMult })
        .stroke({ color: 0xcfa553, width: 1.7 * scale, alpha: alphaMult });
      bd.poly([helmX(-10), helmY(-9), helmX(3), helmY(-16), helmX(12), helmY(-10), helmX(7), helmY(-6)])
        .fill({ color: 0x467572, alpha: alphaMult });
      bd.poly([helmX(-6), helmY(-4), helmX(15), helmY(-4), helmX(16), helmY(4),
        helmX(7), helmY(9), helmX(-4), helmY(6)]).fill({ color: 0x081b22, alpha: alphaMult });
      gl.moveTo(hx - facing * headR * 0.4, hy - headR * 0.25)
        .lineTo(hx + facing * headR * 1.05, hy - headR * 0.05)
        .lineTo(hx + facing * headR * 0.35, hy + headR * 0.22)
        .stroke({ width: 2.6 * scale, color: hotColor, alpha: 0.96 * alphaMult, join: 'round' });

      // 2. Heavy Knight-Gunner Chestplate + Right Asymmetric Pauldron + Back Heat Vent
      const platePts = [
        cx - facing * 8 * scale, cy - 7 * scale,
        cx + facing * 10 * scale, cy - 5 * scale,
        hipX + facing * 8 * scale, hipY - 2 * scale,
        hipX - facing * 7 * scale, hipY - 1 * scale,
      ];
      bd.poly(platePts).fill({ color: 0x0b2426, alpha: 0.96 * alphaMult });
      gl.poly(platePts).stroke({ width: 2.0 * scale, color: 0xfacc15, alpha: 0.86 * alphaMult, join: 'round' });

      // Bold angled right shoulder pauldron
      const shR = joints.shoulderR;
      const pauldronPts = [
        shR.x - facing * 8 * scale, shR.y - 8 * scale,
        shR.x + facing * 10 * scale, shR.y - 6 * scale,
        shR.x + facing * 13 * scale, shR.y + 4 * scale,
        shR.x - facing * 5 * scale, shR.y + 5 * scale,
      ];
      bd.poly(pauldronPts).fill({ color: 0x115e59, alpha: 0.98 * alphaMult });
      gl.poly(pauldronPts).stroke({ width: 2.1 * scale, color: 0xfacc15, alpha: 0.92 * alphaMult, join: 'round' });

      // Back heat-vent canister glowing proportionally to Heat!
      const ventX = cx - facing * 12 * scale;
      const ventY = cy + 4 * scale;
      bd.rect(ventX - 4 * scale, ventY - 9 * scale, 8 * scale, 18 * scale).fill({ color: 0x0f172a, alpha: 0.96 });
      gl.rect(ventX - 4 * scale, ventY - 9 * scale, 8 * scale, 18 * scale).stroke({
        width: 1.8 * scale,
        color: hotColor,
        alpha: 0.9,
      });
      if (heat > 5) {
        const fillH = Math.min(1, heat / 100) * 14 * scale;
        gl.rect(ventX - 2.2 * scale, ventY + 7 * scale - fillH, 4.4 * scale, fillH).fill({
          color: hotColor,
          alpha: 0.95,
        });
      }

      // 3. Transformable Gunlance Weapon (Lance Form vs Rail-Cannon Form!)
      const hR = joints.handR;
      const eR = joints.elbowR;
      const baseAngle =
        options.juraenAimAngle !== undefined
          ? options.juraenAimAngle
          : Math.atan2(hR.y - eR.y, hR.x - eR.x);
      const ux = Math.cos(baseAngle);
      const uy = Math.sin(baseAngle);
      const nx = -uy;
      const ny = ux;
      const isCannon = options.juraenForm === 'cannon';

      const buttLen = (isCannon ? 26 : 36) * scale;
      const buttX = hR.x - ux * buttLen;
      const buttY = hR.y - uy * buttLen;
      const tipLen = (isCannon ? 68 : 111) * scale;
      const tipX = hR.x + ux * tipLen;
      const tipY = hR.y + uy * tipLen;

      if (isCannon) {
        // CANNON FORM: Twin mechanical rails clamped tight + glowing gold-teal core + 4 ammo pips + subtle laser sight!
        const railSpread = 5.4 * scale;
        for (const side of [-1, 1] as const) {
          const sx = buttX + nx * railSpread * side;
          const sy = buttY + ny * railSpread * side;
          const ex = tipX + nx * railSpread * side;
          const ey = tipY + ny * railSpread * side;
          bd.moveTo(sx, sy).lineTo(ex, ey).stroke({ width: 4.5 * scale, color: 0x0c2427, alpha: 0.98, cap: 'round' });
          gl.moveTo(sx, sy).lineTo(ex, ey).stroke({ width: 2.0 * scale, color: 0x14b8a6, alpha: 0.9, cap: 'round' });
        }
        // Central plasma accelerator core
        gl.moveTo(hR.x - ux * 10 * scale, hR.y - uy * 10 * scale)
          .lineTo(tipX, tipY)
          .stroke({ width: 3.4 * scale, color: hotColor, alpha: 0.92, cap: 'round' });
        // 4 live Pressure Ammo dots along barrel
        const ammo = options.juraenAmmo ?? 4;
        for (let a = 0; a < 4; a++) {
          const frac = 0.16 + a * 0.18;
          const px = hR.x + ux * (tipLen * frac);
          const py = hR.y + uy * (tipLen * frac);
          gl.circle(px, py, 2.5 * scale).fill({
            color: a < ammo ? 0xfef08a : 0x334155,
            alpha: a < ammo ? 0.98 : 0.45,
          });
        }
        // Crisp faint laser sight extending ahead of muzzle
        gl.moveTo(tipX, tipY)
          .lineTo(tipX + ux * 115 * scale, tipY + uy * 115 * scale)
          .stroke({ width: 1.4 * scale, color: 0x2dd4bf, alpha: 0.34 });
      } else if (options.juraenHasLance === false) {
        // DISARMED MELEE FALLBACK: Sleek tactical teal-gold Dao Găm (Combat Dagger) until Lance is picked up!
        const dagLen = 30 * scale;
        const dagTipX = hR.x + ux * dagLen;
        const dagTipY = hR.y + uy * dagLen;
        const dagBaseX = hR.x - ux * 8 * scale;
        const dagBaseY = hR.y - uy * 8 * scale;
        const dagPoly = [
          dagTipX, dagTipY,
          hR.x + ux * 8 * scale + nx * 4.2 * scale, hR.y + uy * 8 * scale + ny * 4.2 * scale,
          hR.x + ux * 3 * scale, hR.y + uy * 3 * scale,
          hR.x + ux * 8 * scale - nx * 4.2 * scale, hR.y + uy * 8 * scale - ny * 4.2 * scale,
        ];
        bd.moveTo(dagBaseX, dagBaseY).lineTo(hR.x + ux * 6 * scale, hR.y + uy * 6 * scale).stroke({
          width: 3.4 * scale,
          color: 0x854d0e,
          alpha: 0.96,
          cap: 'round',
        });
        bd.poly(dagPoly).fill({ color: 0x0f2d30, alpha: 0.96 });
        gl.poly(dagPoly).stroke({ width: 2.1 * scale, color: 0x2dd4bf, alpha: 0.95, join: 'round' });
        gl.moveTo(hR.x + ux * 6 * scale, hR.y + uy * 6 * scale)
          .lineTo(dagTipX, dagTipY)
          .stroke({ width: 1.4 * scale, color: 0xfef08a, alpha: 0.92 });
      } else {
        // Long, narrow lance with a beveled spear point
        bd.moveTo(buttX, buttY).lineTo(tipX, tipY).stroke({
          width: 4.1 * scale,
          color: 0x0b1f22,
          alpha: 0.98,
          cap: 'round',
        });
        gl.moveTo(buttX, buttY).lineTo(tipX, tipY).stroke({
          width: 1.65 * scale,
          color: 0x2dd4bf,
          alpha: 0.86,
          cap: 'round',
        });
        const wingBaseX = hR.x + ux * 78 * scale;
        const wingBaseY = hR.y + uy * 78 * scale;
        const spearPoly = [
          tipX + ux * 10 * scale, tipY + uy * 10 * scale,
          wingBaseX + nx * 7 * scale, wingBaseY + ny * 7 * scale,
          wingBaseX - ux * 13 * scale, wingBaseY - uy * 13 * scale,
          wingBaseX - nx * 7 * scale, wingBaseY - ny * 7 * scale,
        ];
        bd.poly(spearPoly).fill({ color: 0x0f2d30, alpha: 0.96 });
        gl.poly(spearPoly).stroke({ width: 1.8 * scale, color: hotColor, alpha: 0.95, join: 'round' });
        // Knight hand-guard cone shield
        gl.moveTo(hR.x + nx * 11 * scale, hR.y + ny * 11 * scale)
          .lineTo(hR.x + ux * 14 * scale, hR.y + uy * 14 * scale)
          .lineTo(hR.x - nx * 11 * scale, hR.y - ny * 11 * scale)
          .stroke({ width: 3.0 * scale, color: 0xfacc15, alpha: 0.94, join: 'round' });
      }
    }

    if (options.hasHollowScabbard) {
      drawMujinkafuCharacterOverlay(gl, bd, joints, facing, headR, scale, alphaMult, options.clock, {
        mujinkafuDrawingQ: options.mujinkafuDrawingQ,
        mujinkafuBladeFlash: options.mujinkafuBladeFlash,
      });
    }

    if (options.hasMageHood) {
      const hx = joints.head.x;
      const hy = joints.head.y;
      // Sleek pointed arcane mage cowl/hood silhouette framing the face
      const hoodPts = [
        hx - facing * headR * 1.45, hy + headR * 0.55,
        hx - facing * headR * 1.1, hy - headR * 1.2,
        hx + facing * headR * 0.5, hy - headR * 1.25,
        hx + facing * headR * 1.05, hy - headR * 0.55,
        hx - facing * headR * 0.35, hy - headR * 0.6,
        hx - facing * headR * 0.9, hy + headR * 0.45,
      ];
      bd.poly(hoodPts).fill({ color: 0x0b1120, alpha: 0.98 * alphaMult });
      gl.poly(hoodPts).stroke({ width: 1.8 * scale, color: 0x38bdf8, alpha: 0.85 * alphaMult, join: 'round' });

      // Glowing Magic Spell Pouch floating near left hip/hand!
      const px = joints.hip.x - facing * 13 * scale;
      const py = joints.hip.y + 4 * scale + Math.sin(options.clock * 4.5) * 3;
      bd.circle(px, py, 6.2 * scale).fill({ color: 0x1e1b4b, alpha: 0.98 });
      gl.circle(px, py, 7.2 * scale).stroke({ width: 2.0 * scale, color: 0x38bdf8, alpha: 0.92 });
      gl.circle(px, py, 3.2 * scale).fill({ color: 0xfef08a, alpha: 0.95 });
    }

    if (options.hasMagicStaff) {
      let basePt: Vec2;
      let tipPt: Vec2;
      if (options.staffPlanted) {
        // Planted vertically deep into the arena floor!
        const sx = joints.handR.x + facing * 6 * scale;
        basePt = { x: sx, y: groundY + 2 };
        tipPt = { x: sx, y: groundY - 108 * scale };
      } else {
        const h = joints.handR;
        const ang =
          options.staffAngle !== undefined
            ? options.staffAngle
            : facing === 1
            ? -Math.PI * 0.42
            : -Math.PI * 0.58;
        const ux = Math.cos(ang);
        const uy = Math.sin(ang);
        basePt = { x: h.x - ux * 38 * scale, y: h.y - uy * 38 * scale };
        tipPt = { x: h.x + ux * 64 * scale, y: h.y + uy * 64 * scale };
      }

      // Glowing staff aura & dark arcane wooden/metal shaft
      gl.moveTo(basePt.x, basePt.y).lineTo(tipPt.x, tipPt.y).stroke({
        width: 11 * scale,
        color: 0x0284c7,
        alpha: 0.28,
        cap: 'round',
      });
      bd.moveTo(basePt.x, basePt.y).lineTo(tipPt.x, tipPt.y).stroke({
        width: 4.5 * scale,
        color: 0x0f172a,
        alpha: 0.98,
        cap: 'round',
      });
      gl.moveTo(basePt.x, basePt.y).lineTo(tipPt.x, tipPt.y).stroke({
        width: 1.8 * scale,
        color: 0x7dd3fc,
        alpha: 0.85,
        cap: 'round',
      });

      // Astral Staff Head: Orbiting Rune Ring + Glowing Thunder Crystal!
      const orbR = 11.5 * scale;
      gl.circle(tipPt.x, tipPt.y, orbR * 1.4).fill({ color: 0x38bdf8, alpha: 0.24 });
      gl.circle(tipPt.x, tipPt.y, orbR).stroke({ width: 2.2 * scale, color: 0x7dd3fc, alpha: 0.95 });
      const cPts = [
        tipPt.x, tipPt.y - 8 * scale,
        tipPt.x + 5.5 * scale, tipPt.y,
        tipPt.x, tipPt.y + 8 * scale,
        tipPt.x - 5.5 * scale, tipPt.y,
      ];
      gl.poly(cPts).fill({ color: 0xfef08a, alpha: 0.98 });
      gl.poly(cPts).stroke({ width: 1.4 * scale, color: 0xffffff, alpha: 0.98 });
    }

    // 4d3. New Heroes (Takayo Giant Robot, Oceanor Trident, Huyiyang Firecrackers) + Debuffs!
    renderNewHeroVisuals(gl, bd, joints, facing, palette, scale, alphaMult, options.clock, options);
    if (options.sonLamHero) {
      drawSonLamWeapon(
        bd, joints, options.sonLamHero, facing, scale, palette, alphaMult, options.clock,
        options.sonLamAimAngle, options.fighterState
      );
    }
    renderSignatureHeroVisuals(gl, bd, joints, facing, palette, scale, alphaMult, options.clock, options);
    // 4d4. Dedicated Enemy & Boss Silhouettes, Weapons, Shields, Halberds, Lanterns & Crowns!
    renderEnemyVisuals(gl, bd, joints, facing, palette, scale, alphaMult, options.clock, options);

    // 4e. Escalating Venom Poison Aura, Aether Slow Frost-Arc & Electrified Numb Sparks on Enemies!
    if (options.isSlowed) {
      gl.ellipse(x, groundY - 2, 34 * scale, 10 * scale).stroke({
        width: 3,
        color: 0x38bdf8,
        alpha: 0.78,
      });
      gl.ellipse(joints.hip.x, joints.hip.y, 26 * scale, 40 * scale).fill({
        color: 0x0ea5e9,
        alpha: 0.14,
      });
    }
    if (options.isElectrified) {
      // Crackling blue-yellow static arcs signaling 0.3s attack slowdown (Tê!)
      for (let k = 0; k < 3; k++) {
        const a = options.clock * 18 + k * 2.1;
        const ex1 = joints.hip.x + Math.cos(a) * 20 * scale;
        const ey1 = joints.hip.y - 16 + Math.sin(a * 1.5) * 28 * scale;
        const ex2 = ex1 + (Math.sin(a * 3.1) * 16) * scale;
        const ey2 = ey1 + (Math.cos(a * 2.7) * 16) * scale;
        gl.moveTo(ex1, ey1).lineTo(ex2, ey2).stroke({ width: 2.4, color: 0xfef08a, alpha: 0.92 });
      }
    }
    if (options.isPoisoned) {
      for (let i = 0; i < 4; i++) {
        const phase = (options.clock * 2.2 + i * 0.25) % 1;
        const bx = joints.hip.x + Math.sin(options.clock * 4 + i * 1.9) * 22 * scale;
        const by = joints.hip.y + 18 * scale - phase * 68 * scale;
        gl.circle(bx, by, (4.2 - phase * 2) * scale).fill({
          color: 0x22c55e,
          alpha: (1 - phase) * 0.85,
        });
      }
      gl.ellipse(joints.hip.x, joints.hip.y - 10, 32 * scale, 50 * scale).stroke({
        width: 2.4,
        color: 0x4ade80,
        alpha: 0.45 + Math.sin(options.clock * 10) * 0.2,
      });
    }

    // 4f. Orbiting Stun Stars when enemy is stunned (e.g., Ronin Q 2s stun!)
    if (options.isFrozen) {
      const fx = joints.hip.x;
      const fy = joints.hip.y - 6 * scale;
      gl.poly([
        fx, fy - 48 * scale,
        fx + 26 * scale, fy - 18 * scale,
        fx + 22 * scale, fy + 38 * scale,
        fx - 22 * scale, fy + 38 * scale,
        fx - 26 * scale, fy - 18 * scale,
      ]).fill({ color: 0x38bdf8, alpha: 0.34 })
        .stroke({ width: 2.8 * scale, color: 0xe0f2fe, alpha: 0.92, join: 'round' });
    } else if ((options.frostStacks ?? 0) > 0) {
      const stacks = Math.min(3, options.frostStacks ?? 0);
      const fy = joints.head.y - headR - 18 * scale;
      for (let i = 0; i < stacks; i++) {
        const fx = joints.head.x + (i - (stacks - 1) * 0.5) * 14 * scale;
        gl.poly([fx, fy - 6 * scale, fx + 5 * scale, fy, fx, fy + 6 * scale, fx - 5 * scale, fy])
          .fill({ color: 0x7dd3fc, alpha: 0.95 })
          .stroke({ width: 1.4, color: 0xe0f2fe, alpha: 0.95 });
      }
    }
    if (options.isStunned && !options.isFrozen) {
      const sy = joints.head.y - headR - 10 * scale;
      for (let i = 0; i < 3; i++) {
        const a = options.clock * 6.5 + (i * Math.PI * 2) / 3;
        const sx = joints.head.x + Math.cos(a) * 18 * scale;
        const oz = sy + Math.sin(a) * 5 * scale;
        gl.circle(sx, oz, 3.6 * scale).fill({ color: 0xfef08a, alpha: 0.96 });
        gl.circle(sx, oz, 7 * scale).fill({ color: 0xf97316, alpha: 0.35 });
      }
    }
    // 4g. Onu-Katome Eclipse Pin crosshair mark (ready for Q Orbital Detonation!)
    if (options.eclipsePinned) {
      const px = joints.chest.x;
      const py = joints.chest.y;
      const r = (22 + Math.sin(options.clock * 8) * 2.5) * scale;
      gl.circle(px, py, r).stroke({ width: 2.0 * scale, color: 0x38bdf8, alpha: 0.9 });
      gl.circle(px, py, r * 0.62).stroke({ width: 1.3 * scale, color: 0xe0f2fe, alpha: 0.78 });
      for (let i = 0; i < 4; i++) {
        const a = options.clock * 2.4 + (i * Math.PI) / 2;
        gl.moveTo(px + Math.cos(a) * (r - 5 * scale), py + Math.sin(a) * (r - 5 * scale))
          .lineTo(px + Math.cos(a) * (r + 7 * scale), py + Math.sin(a) * (r + 7 * scale))
          .stroke({ width: 2.2 * scale, color: 0x7dd3fc, alpha: 0.95 });
      }
    }
    // 4h. Mogolle Astral Blaze fiery cosmic flames burning on target!
    if (options.astralBlazing) {
      const bx = joints.hip.x;
      const by = joints.hip.y - 6 * scale;
      for (let i = 0; i < 5; i++) {
        const phase = (options.clock * 3.8 + i * 0.21) % 1;
        const angle = i * 1.3 + options.clock * 2.2;
        const fx = bx + Math.cos(angle) * 18 * scale;
        const fy = by + 18 * scale - phase * 62 * scale;
        const fr = (6.5 * (1 - phase) + 2) * scale;
        gl.circle(fx, fy, fr * 1.4).fill({ color: 0xf97316, alpha: (1 - phase) * 0.55 });
        gl.circle(fx, fy, fr * 0.75).fill({ color: i % 2 === 0 ? 0xfef08a : 0xc084fc, alpha: (1 - phase) * 0.9 });
      }
      gl.ellipse(bx, by, 26 * scale, 38 * scale).stroke({
        width: 2.0 * scale,
        color: 0xf97316,
        alpha: 0.5 + Math.sin(options.clock * 11) * 0.2,
      });
    }

    // 5. Front Weapon (Right hand): Longsword for Ronin OR Curved Katana/Dagger/Straight Sword!
    if (joints.bladeVisibleR && !options.sonLamHero) {
      if (options.hasLongsword) {
        this.drawLongsword(
          bd,
          gl,
          joints.handR,
          joints.bladeHiltR,
          joints.bladeTipR,
          palette,
          scale,
          options.empoweredBlades
        );
      } else {
        this.drawCurvedKatana(
          bd,
          gl,
          joints.handR,
          joints.bladeHiltR,
          joints.bladeMidR,
          joints.bladeTipR,
          palette,
          scale,
          options.empoweredBlades
        );
      }
    }

    // 6. Active Defensive Block / Golden Perfect Deflect Arc
    if (options.isBlocking) {
      const shieldX = joints.chest.x + facing * 22 * scale;
      const shieldY = joints.chest.y + 4 * scale;
      const r = (options.playerDeflectPerfect ? 40 : 35) * scale;
      const startA = facing === 1 ? -1.18 : Math.PI - 1.18;
      const endA = facing === 1 ? 1.18 : Math.PI + 1.18;
      const arcX = shieldX + Math.cos(startA) * r;
      const arcY = shieldY + Math.sin(startA) * r;
      const shieldColor = options.playerDeflectPerfect
        ? 0xfacc15
        : options.guardRatio <= 0.35
        ? 0xf59e0b
        : 0x38bdf8;
      gl.moveTo(arcX, arcY)
        .arc(shieldX, shieldY, r, startA, endA)
        .stroke({
          width: (options.playerDeflectPerfect ? 11 : 8) * scale,
          color: shieldColor,
          alpha: options.playerDeflectPerfect ? 0.42 : 0.28,
          cap: 'round',
        });
      gl.moveTo(arcX, arcY)
        .arc(shieldX, shieldY, r, startA, endA)
        .stroke({
          width: (options.playerDeflectPerfect ? 4 : 3.2) * scale,
          color: options.playerDeflectPerfect ? 0xffffff : 0xe0f2fe,
          alpha: 0.95,
          cap: 'round',
        });
    }

    // 6b. Counter-Crit Primed Sparkle on Player Weapon Hand
    if (options.playerCounterCrit) {
      const hx = joints.handR.x;
      const hy = joints.handR.y;
      const sp = 11 * scale;
      gl.circle(hx, hy, 8 * scale).fill({ color: 0xfacc15, alpha: 0.28 });
      gl.moveTo(hx - sp, hy).lineTo(hx + sp, hy).stroke({ width: 2.2, color: 0xfef08a, alpha: 0.95 });
      gl.moveTo(hx, hy - sp).lineTo(hx, hy + sp).stroke({ width: 2.2, color: 0xffffff, alpha: 0.95 });
    }

    // 7. 2-Tier Enemy Attack Telegraph (Gold Cross-Flash ✦ = Parryable | Red Triangle ⚠ = Unblockable)
    if (options.telegraph > 0.05) {
      const t = Math.min(1, options.telegraph);
      // Separate the warning from the chamber sight, hit flashes and damage numbers.
      const aboveSight = joints.head.y - headR - 54 * scale - (options.showHpBar && !options.isBoss ? 14 : 0);
      if (options.telegraphKind === 'unblockable') {
        // Non-hue-only Perilous Red Warning Triangle + Contracting Ring above head
        const wx = joints.head.x;
        const wy = options.clearHighNoonSight ? aboveSight : joints.head.y - headR - 30 * scale;
        const ringR = (11 + (1 - t) * 20) * scale;
        gl.circle(wx, wy, ringR).stroke({ width: 2.8, color: 0xef4444, alpha: 0.55 + t * 0.4 });
        const triH = 15 * scale;
        const triW = 14 * scale;
        gl.poly([wx, wy - triH * 0.72, wx + triW, wy + triH * 0.58, wx - triW, wy + triH * 0.58])
          .fill({ color: 0x7f1d1d, alpha: 0.85 })
          .stroke({ width: 2.6, color: 0xf87171, alpha: 0.98 });
        // Crisp '!' symbol inside warning triangle
        gl.moveTo(wx, wy - triH * 0.28)
          .lineTo(wx, wy + triH * 0.16)
          .stroke({ width: 2.5, color: 0xffffff, alpha: 0.98, cap: 'round' });
        gl.circle(wx, wy + triH * 0.38, 1.8 * scale).fill({ color: 0xffffff, alpha: 0.98 });
      } else {
        // Parryable Gold Cross-Flash ✦ + Timing Ring centered on weapon/head
        const gx = options.clearHighNoonSight ? joints.head.x : joints.handR.x * 0.45 + joints.head.x * 0.55;
        const gy = options.clearHighNoonSight ? aboveSight : joints.handR.y * 0.45 + joints.head.y * 0.55;
        const r = (14 + (1 - t) * 18) * scale;
        const ringR = (8 + (1 - t) * 20) * scale;
        if (options.clearHighNoonSight) bd.circle(gx, gy, ringR + 2).fill({ color: 0x150e0a, alpha: 0.8 });
        const cue = options.clearHighNoonSight ? bd : gl;
        cue.circle(gx, gy, ringR).stroke({ width: 2.2, color: 0xfacc15, alpha: t * 0.8 });
        cue.moveTo(gx - r, gy)
          .lineTo(gx + r, gy)
          .stroke({ width: 3.4, color: 0xfacc15, alpha: t });
        cue.moveTo(gx, gy - r * 0.9)
          .lineTo(gx, gy + r * 0.9)
          .stroke({ width: 3.2, color: 0xffffff, alpha: t });
      }
    }

    // 7b. Staggered (PHÁ THẾ) Vulnerability Halo
    if (options.isStaggered) {
      const sx = joints.head.x;
      const sy = joints.head.y - headR - 10 * scale;
      gl.ellipse(sx, sy, 18 * scale, 5 * scale).stroke({
        width: 2.2,
        color: 0xfacc15,
        alpha: 0.9,
      });
    }

    // 8. Compact overhead HP + Always-Readable Posture (Giáp Thế) bar for non-boss enemies
    if (options.showHpBar && !options.isBoss) {
      const barW = 58 * scale;
      const barH = 5;
      const bx = joints.head.x - barW * 0.5;
      const by = joints.head.y - headR - 22;
      bd.rect(bx - 1, by - 1, barW + 2, barH + 6.5).fill({ color: 0x09060d, alpha: 0.82 });
      bd.rect(bx, by, barW * Math.max(0, options.hpRatio), barH).fill({ color: palette.outline });
      // Posture / Guard bar directly beneath HP
      const gy = by + barH + 1.5;
      bd.rect(bx, gy, barW, 3).fill({ color: 0x1e293b, alpha: 0.92 });
      const postureColor = options.isStaggered
        ? 0xffffff
        : options.guardRatio <= 0.3
        ? 0xfef08a
        : 0xf59e0b;
      bd.rect(bx, gy, barW * Math.max(0, options.guardRatio), 3).fill({
        color: postureColor,
        alpha: options.isStaggered ? 0.95 : 0.92,
      });
    }

    // 8. Live Rig / Bone Overlay (includes both katana bone vectors!)
    if (options.showRig) {
      const boneStroke = { width: 1.8, color: 0x38bdf8, alpha: 0.92 };
      const bladeBoneStroke = { width: 1.4, color: 0xfef08a, alpha: 0.85 };
      const drawBone = (a: Vec2, b: Vec2, st = boneStroke) => {
        rg.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke(st);
      };
      drawBone(joints.hip, joints.chest);
      drawBone(joints.chest, joints.neck);
      drawBone(joints.neck, joints.head);
      drawBone(joints.chest, joints.shoulderL);
      drawBone(joints.shoulderL, joints.elbowL);
      drawBone(joints.elbowL, joints.handL);
      drawBone(joints.chest, joints.shoulderR);
      drawBone(joints.shoulderR, joints.elbowR);
      drawBone(joints.elbowR, joints.handR);
      drawBone(joints.hip, joints.kneeL);
      drawBone(joints.kneeL, joints.footL);
      drawBone(joints.hip, joints.kneeR);
      drawBone(joints.kneeR, joints.footR);
      if (joints.bladeVisibleL) drawBone(joints.handL, joints.bladeTipL, bladeBoneStroke);
      if (joints.bladeVisibleR) drawBone(joints.handR, joints.bladeTipR, bladeBoneStroke);

      const allJoints = [
        joints.hip,
        joints.chest,
        joints.head,
        joints.elbowL,
        joints.handL,
        joints.elbowR,
        joints.handR,
        joints.kneeL,
        joints.footL,
        joints.kneeR,
        joints.footR,
      ];
      for (const pt of allJoints) {
        rg.circle(pt.x, pt.y, 3.2).fill({ color: 0x0f172a });
        rg.circle(pt.x, pt.y, 3.2).stroke({ width: 1.5, color: 0xfef08a });
      }
    }
  }
}
