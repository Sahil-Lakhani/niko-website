// src/components/MobileHeroCarousel.tsx
import { useState, useEffect } from 'react';
import { NIKO_PHOTOS, photoSrc } from '../data/photos';

const PHOTOS = NIKO_PHOTOS.slice(0, 8);
const INTERVAL = 5000;

export function MobileHeroCarousel() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setActive(i => (i + 1) % PHOTOS.length), INTERVAL);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mhero">
      {PHOTOS.map((photo, i) => (
        <div key={photo.seed} className={`mhero__slide${i === active ? ' is-active' : ''}`}>
          <img
            className="mhero__img"
            src={photoSrc(photo.seed, 800, Math.round(800 * photo.h / photo.w))}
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
        {PHOTOS.map((_, i) => (
          <span key={i} className={`mhero__dot${i === active ? ' is-active' : ''}`} />
        ))}
      </div>
    </div>
  );
}
