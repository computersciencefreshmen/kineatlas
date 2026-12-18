import { useEffect, useState, type RefObject } from 'react';

/**
 * Animates a continuous [0, 1) phase only while the target section is visible in
 * the viewport and the document is active, preventing root-level 60 FPS re-render storms.
 */
export function useSectionAmbientPhase(
  containerRef: RefObject<HTMLElement | null>,
  speed = 0.24,
  initialPhase = 0.18,
): number {
  const [phase, setPhase] = useState(initialPhase);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const anyIntersecting = entries.some((entry) => entry.isIntersecting);
        setIsVisible(anyIntersecting);
      },
      { threshold: 0.05 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  useEffect(() => {
    if (!isVisible) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      setPhase((prev) => (prev + dt * speed) % 1);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isVisible, speed]);

  return phase;
}
