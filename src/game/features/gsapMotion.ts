import gsap from 'gsap';
import { Container } from 'pixi.js';

/**
 * GSAP Motion Controller — strictly scoped to Cinematic Camera Zoom, VFX polish, and UI.
 * Never drives physics, hitboxes, or fixed-dt cooldown loops.
 */
export class CinematicMotionController {
  public readonly cameraState = {
    zoomBonus: 0,
    focusWeight: 0,
    flashAlpha: 0,
    flashColor: 0xfef08a,
  };

  private activeTimeline: gsap.core.Timeline | null = null;
  private chargeTween: gsap.core.Tween | null = null;

  /** Subtle zoom tightening while Huyiyang charges Q power (0..1). */
  public setChargeFocus(power: number): void {
    const clamped = Math.max(0, Math.min(1, power));
    const targetZoom = 0.03 + clamped * 0.065;
    const targetFocus = 0.25 + clamped * 0.35;
    if (this.activeTimeline) {
      this.activeTimeline.kill();
      this.activeTimeline = null;
    }
    this.chargeTween?.kill();
    this.chargeTween = gsap.to(this.cameraState, {
      zoomBonus: targetZoom,
      focusWeight: targetFocus,
      duration: 0.14,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  }

  /** Smoothly releases camera back to normal when Q charge is cancelled. */
  public cancelChargeFocus(): void {
    this.chargeTween?.kill();
    this.chargeTween = null;
    if (this.activeTimeline) {
      this.activeTimeline.kill();
      this.activeTimeline = null;
    }
    gsap.to(this.cameraState, {
      zoomBonus: 0,
      focusWeight: 0,
      flashAlpha: 0,
      duration: 0.22,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  }

  /**
   * Gentle cinematic zoom onto Huyiyang during the Q Dragon Firework throw animation,
   * stronger when hurled at high/full charge upward into the sky or horizontally!
   */
  public triggerHuyiyangThrowZoom(power: number, mode: 'sky' | 'direct'): void {
    const p = Math.max(0, Math.min(1, power));
    const isFullThrow = p >= 0.72;
    const peakZoom = isFullThrow ? (mode === 'sky' ? 0.21 : 0.19) : 0.11 + p * 0.07;

    this.chargeTween?.kill();
    this.chargeTween = null;
    this.activeTimeline?.kill();

    this.cameraState.flashColor = mode === 'sky' ? 0xfacc15 : 0xff5252;

    const tl = gsap.timeline({
      onComplete: () => {
        if (this.activeTimeline === tl) {
          this.activeTimeline = null;
        }
      },
    });

    // 1. Snappy gentle zoom-in during wind-up & dramatic throw swing
    tl.to(this.cameraState, {
      zoomBonus: peakZoom,
      focusWeight: isFullThrow ? 0.88 : 0.62,
      duration: 0.18,
      ease: 'power2.out',
    });

    // 2. Luminous release flash pulse right as the firework leaves Huyiyang's hand
    tl.to(
      this.cameraState,
      {
        flashAlpha: isFullThrow ? 0.24 : 0.12,
        duration: 0.08,
        ease: 'power1.out',
      },
      0.16
    );
    tl.to(
      this.cameraState,
      {
        flashAlpha: 0,
        duration: 0.24,
        ease: 'power2.in',
      },
      0.24
    );

    // 3. Smooth zoom-out so the player sees the soaring firework & full sky/direct explosion
    tl.to(
      this.cameraState,
      {
        zoomBonus: 0,
        focusWeight: 0,
        duration: 0.42,
        ease: 'power3.inOut',
      },
      0.32
    );

    this.activeTimeline = tl;
  }

  public reset(): void {
    this.chargeTween?.kill();
    this.chargeTween = null;
    this.activeTimeline?.kill();
    this.activeTimeline = null;
    gsap.killTweensOf(this.cameraState);
    this.cameraState.zoomBonus = 0;
    this.cameraState.focusWeight = 0;
    this.cameraState.flashAlpha = 0;
  }
}

/** GSAP helper strictly for PixiJS VFX container scale/alpha pop-ins (non-physics). */
export function tweenPixiVfxPop(
  target: Container,
  options?: { fromScale?: number; toScale?: number; duration?: number }
): gsap.core.Tween {
  const fromScale = options?.fromScale ?? 0.65;
  const toScale = options?.toScale ?? 1;
  const duration = options?.duration ?? 0.24;
  target.scale.set(fromScale);
  return gsap.to(target.scale, {
    x: toScale,
    y: toScale,
    duration,
    ease: 'back.out(1.7)',
    overwrite: 'auto',
  });
}
