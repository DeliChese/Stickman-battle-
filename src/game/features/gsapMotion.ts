import gsap from 'gsap';
import { Container } from 'pixi.js';

/**
 * GSAP motion for cinematic framing, VFX, and UI.
 * Never drives physics, hitboxes, or fixed-dt cooldown loops.
 */
export class CinematicMotionController {
  public readonly cameraState = {
    focusWeight: 0,
    flashAlpha: 0,
    flashColor: 0xfef08a,
    enaderVisionDivisor: 1,
    takiiroVisionDivisor: 1,
  };

  private activeTimeline: gsap.core.Timeline | null = null;
  private chargeTween: gsap.core.Tween | null = null;
  private enaderVisionTween: gsap.core.Tween | null = null;
  private enaderVisionActive = false;
  private takiiroVisionTween: gsap.core.Tween | null = null;
  private takiiroVisionActive = false;

  /**
   * Smoothly eases Enader's gameplay camera view range between 1.0x and 1.4x (+40%)
   * strictly while City Illusion [E] is active.
   */
  public setEnaderCityVision(active: boolean, targetDivisor = 1.4): void {
    if (this.enaderVisionActive === active) return;
    this.enaderVisionActive = active;
    this.enaderVisionTween?.kill();
    this.enaderVisionTween = gsap.to(this.cameraState, {
      enaderVisionDivisor: active ? Math.max(1, targetDivisor) : 1,
      duration: active ? 0.52 : 0.42,
      ease: active ? 'power2.out' : 'power2.inOut',
      overwrite: 'auto',
    });
  }

  /**
   * Smoothly eases Takii-ro's gameplay camera view range between 1.0x and 1.4x (+40%)
   * strictly while Weightless Meteor [Q] is active; restores cleanly on landing/death/reset.
   */
  public setTakiiroUltVision(active: boolean, targetDivisor = 1.4): void {
    if (this.takiiroVisionActive === active) return;
    this.takiiroVisionActive = active;
    this.takiiroVisionTween?.kill();
    this.takiiroVisionTween = gsap.to(this.cameraState, {
      takiiroVisionDivisor: active ? Math.max(1, targetDivisor) : 1,
      duration: active ? 0.42 : 0.36,
      ease: active ? 'power2.out' : 'power2.inOut',
      overwrite: 'auto',
    });
  }

  /** Keeps Huyiyang in view while charging Q. */
  public setChargeFocus(power: number): void {
    const clamped = Math.max(0, Math.min(1, power));
    const targetFocus = 0.25 + clamped * 0.35;
    if (this.activeTimeline) {
      this.activeTimeline.kill();
      this.activeTimeline = null;
    }
    this.chargeTween?.kill();
    this.chargeTween = gsap.to(this.cameraState, {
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
      focusWeight: 0,
      flashAlpha: 0,
      duration: 0.22,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  }

  /** Frames the Dragon Firework throw and times the release flash. */
  public triggerHuyiyangThrowFocus(power: number, mode: 'sky' | 'direct'): void {
    const isFullThrow = power >= 0.72;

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

    // Frame the windup and throw.
    tl.to(this.cameraState, {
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

    // Relax framing so the player sees the firework's flight and explosion.
    tl.to(
      this.cameraState,
      {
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
    this.enaderVisionTween?.kill();
    this.enaderVisionTween = null;
    this.enaderVisionActive = false;
    this.takiiroVisionTween?.kill();
    this.takiiroVisionTween = null;
    this.takiiroVisionActive = false;
    gsap.killTweensOf(this.cameraState);
    this.cameraState.focusWeight = 0;
    this.cameraState.flashAlpha = 0;
    this.cameraState.enaderVisionDivisor = 1;
    this.cameraState.takiiroVisionDivisor = 1;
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
