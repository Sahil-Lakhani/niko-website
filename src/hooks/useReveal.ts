import { useEffect } from 'react';
import type { RefObject } from 'react';

/**
 * Reveal-on-scroll for everything marked `data-reveal` inside `root`.
 * Sets `data-shown` once an element scrolls in; CSS does the motion.
 * Elements in the same row can set their own `--reveal-delay`.
 */
export function useReveal(root: RefObject<Element | null>, deps: unknown[] = []) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) {
        (e.target as HTMLElement).dataset.shown = '';
        io.unobserve(e.target);
      }
    }), { rootMargin: '0px 0px -8% 0px' });
    el.querySelectorAll<HTMLElement>('[data-reveal]:not([data-shown])').forEach(n => io.observe(n));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
