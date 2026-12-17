import { useEffect, RefObject } from 'react';
import gsap from 'gsap';

/**
 * GSAP UI entrance tween for overlays/modals (strictly visual UI polish).
 */
export function useGsapOverlayEntrance(
  containerRef: RefObject<HTMLElement | null>,
  active = true
): void {
  useEffect(() => {
    const el = containerRef.current;
    if (!active || !el) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 14, scale: 0.985 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.26,
          ease: 'power2.out',
          clearProps: 'transform',
        }
      );
    }, el);

    return () => {
      ctx.revert();
    };
  }, [containerRef, active]);
}
