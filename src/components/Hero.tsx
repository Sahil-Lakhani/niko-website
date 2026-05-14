import { useRef, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { photoSrc, NIKO_HERO } from '../data/photos';

export function Hero() {
  const heroBg = photoSrc(NIKO_HERO.seed, 2400, 1600);
  const imgRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let raf: number;
    const onScroll = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!imgRef.current) return;
        const y = window.scrollY;
        if (y > window.innerHeight) return;
        imgRef.current.style.transform = `scale(1.05) translateY(${y * 0.25}px)`;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const inCls = mounted ? ' is-in' : '';

  return (
    <section className="hero" data-screen-label="01 Hero">
      <div
        ref={imgRef}
        className={'hero__img reveal-clip' + inCls}
        style={{ backgroundImage: `url(${heroBg})`, '--rd': '200ms' } as CSSProperties}
      />
      <div className="hero__shade" />

      <div className="hero__meta">
        <div className={'row reveal' + inCls} style={{ '--rd': '1500ms' } as CSSProperties}>
          <span>Photographer</span>
        </div>
        <div className={'row reveal' + inCls} style={{ '--rd': '1600ms' } as CSSProperties}>
          <span
            className="reveal-line is-in"
            style={{ display: 'inline-block', width: 36, height: 1, background: 'currentColor', opacity: 0.5 } as CSSProperties}
          />
          <span>Lisbon · Worldwide</span>
        </div>
        <div className={'row reveal' + inCls} style={{ '--rd': '1700ms' } as CSSProperties}>
          <span>Est. 2016</span>
        </div>
      </div>

      <div className={'hero__index reveal' + inCls} style={{ '--rd': '1800ms' } as CSSProperties}>
        N° 01 — Selected Works / 2016 – 2026
      </div>

      <h1 className="hero__name" aria-label="Niko">
        {'Niko'.split('').map((ch, i) => (
          <span key={i} className={'reveal-mask' + inCls} style={{ '--rd': `${900 + i * 110}ms` } as CSSProperties}>
            <span>{ch}</span>
          </span>
        ))}
      </h1>

      <div className={'hero__scroll reveal' + inCls} style={{ '--rd': '2000ms' } as CSSProperties}>
        <span>Scroll</span>
        <span className="bar" />
      </div>
    </section>
  );
}
