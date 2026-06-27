// src/components/Hero.tsx
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Carousel3D } from './Carousel3D';
import { Carousel3DVertical } from './Carousel3DVertical';
import { useIsMobile } from '../hooks/useIsMobile';

export function Hero() {
  const [mounted, setMounted] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  const inCls = mounted ? ' is-in' : '';

  return (
    <section className="hero" data-screen-label="01 Hero">
      {isMobile ? <Carousel3DVertical /> : <Carousel3D />}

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
