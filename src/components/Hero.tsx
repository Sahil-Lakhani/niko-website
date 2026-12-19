// src/components/Hero.tsx
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Carousel3D } from './Carousel3D';
import { MobileHeroCarousel } from './MobileHeroCarousel';
import { useIsMobile } from '../hooks/useIsMobile';
import { NIKO_PHOTOS } from '../data/photos';

// "Visual" in the sans, "Archive" in the italic serif
const TITLE_WORDS = [
  { text: 'Visual', serif: false },
  { text: 'Archive', serif: true },
];
const SUBTITLE = 'Photography by Niko';

// Year span of the archive, from the photo data (e.g. "2022 — 2024")
const years = NIKO_PHOTOS.map(p => Number(p.year)).filter(Boolean);
const YEAR_SPAN = `${Math.min(...years)} — ${Math.max(...years)}`;

const TITLE = TITLE_WORDS.map(w => w.text).join(' ');
const STEP = 55; // ms between letters in the reveal
const TITLE_LETTERS = TITLE.replace(/ /g, '').length;

// `start` is each word's first letter in the whole title, to stagger across words
const words = TITLE_WORDS.reduce<{ text: string; serif: boolean; start: number }[]>((acc, w) => {
  const prev = acc[acc.length - 1];
  acc.push({ ...w, start: prev ? prev.start + prev.text.length : 0 });
  return acc;
}, []);

export function Hero() {
  const [mounted, setMounted] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  const inCls = mounted ? ' is-in' : '';

  return (
    <section className={'hero' + (isMobile ? '' : ' hero--stage')} data-screen-label="01 Hero">
      {isMobile && <MobileHeroCarousel />}

      <h1 className="hero__name" aria-label={`${TITLE}, ${SUBTITLE}, ${YEAR_SPAN.replace(' — ', '–')}`}>
        <span className="hero__title" aria-hidden="true">
          {words.map(({ text, serif, start }) => (
            <span key={start} className={'hero__word' + (serif ? ' hero__word--serif' : '')}>
              {text.split('').map((ch, j) => (
                <span
                  key={j}
                  className={'reveal-mask' + inCls}
                  style={{ '--rd': `${700 + (start + j) * STEP}ms` } as CSSProperties}
                >
                  <span>{ch}</span>
                </span>
              ))}
            </span>
          ))}
        </span>
        <span
          className={'hero__sub reveal' + inCls}
          style={{ '--rd': `${700 + TITLE_LETTERS * STEP + 200}ms` } as CSSProperties}
          aria-hidden="true"
        >
          {SUBTITLE}
          <span className="hero__dot" />
          {YEAR_SPAN}
        </span>
      </h1>

      {!isMobile && (
        <div className={'hero__carousel reveal' + inCls} style={{ '--rd': '400ms' } as CSSProperties}>
          <Carousel3D />
        </div>
      )}

      <div
        className={'hero__scroll reveal' + inCls}
        style={{ '--rd': '2000ms' } as CSSProperties}
      >
        <span>Scroll</span>
        <span className="bar" />
      </div>
    </section>
  );
}
