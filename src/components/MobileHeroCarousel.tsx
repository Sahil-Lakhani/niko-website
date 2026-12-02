// src/components/MobileHeroCarousel.tsx
import { useState, useEffect, useRef } from 'react';
import type { TouchEvent } from 'react';
import { MOBILE_HERO_PHOTOS as PHOTOS, photoSrc } from '../data/photos';
import { useMediaQuery } from '../hooks/useMediaQuery';

const INTERVAL = 5000;
const SWIPE_THRESHOLD = 40; // px of horizontal travel before a swipe counts
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function MobileHeroCarousel() {
  const [active, setActive] = useState(0);
  // Bumped on every manual change so the auto-advance effect restarts its timer
  const [manualTick, setManualTick] = useState(0);
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const id = setInterval(() => setActive(i => (i + 1) % PHOTOS.length), INTERVAL);
    return () => clearInterval(id);
  }, [reducedMotion, manualTick]);

  const goTo = (i: number) => {
    setActive((i + PHOTOS.length) % PHOTOS.length);
    setManualTick(t => t + 1);
  };

  const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    // Only clearly horizontal gestures count; vertical drags are left to page scrolling
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
    goTo(active + (dx < 0 ? 1 : -1));
  };

  return (
    <div
      className="mhero"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchCancel={() => { touchStart.current = null; }}
    >
      {PHOTOS.map((photo, i) => (
        <div key={photo.file} className={`mhero__slide${i === active ? ' is-active' : ''}`}>
          <img
            className="mhero__img"
            src={photoSrc(photo)}
            style={{ objectPosition: photo.pos }}
            alt={`${photo.place} ${photo.year}`}
            loading={i === 0 ? 'eager' : 'lazy'}
          />
          <div className="mhero__label">
            <span className="mhero__place">{photo.place}</span>
            <span className="mhero__year">{photo.year}</span>
          </div>
        </div>
      ))}
      <div className="mhero__dots">
        {PHOTOS.map((photo, i) => (
          <button
            key={photo.file}
            type="button"
            className={`mhero__dot${i === active ? ' is-active' : ''}`}
            aria-label={`Show photo ${i + 1} of ${PHOTOS.length}: ${photo.place} ${photo.year}`}
            aria-current={i === active ? 'true' : undefined}
            onClick={() => goTo(i)}
          />
        ))}
      </div>
    </div>
  );
}
