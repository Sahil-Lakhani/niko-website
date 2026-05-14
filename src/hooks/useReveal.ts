import { useEffect } from 'react';
import type { RefObject } from 'react';

interface RevealOptions {
  delay?: number;
  threshold?: number;
  once?: boolean;
}

export function useReveal(ref: RefObject<Element | null>, { delay = 0, threshold = 0.18, once = true }: RevealOptions = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (delay) (el as HTMLElement).style.setProperty('--rd', `${delay}ms`);
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          if (once) io.unobserve(e.target);
        } else if (!once) {
          e.target.classList.remove('is-in');
        }
      });
    }, { threshold, rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [delay, threshold, once]);
}
