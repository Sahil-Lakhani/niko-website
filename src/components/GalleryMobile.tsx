// src/components/GalleryMobile.tsx
import { useRef, useEffect, useState, useCallback } from 'react';
import type { CSSProperties } from 'react';
import { NIKO_PHOTOS, photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import { Reveal, MaskHeading } from './Reveal';

function MobileLightbox({ photos, index, onClose, onChange }: {
  photos: Photo[];
  index: number;
  onClose: () => void;
  onChange: (i: number) => void;
}) {
  const open = index >= 0;
  const p = open ? photos[index] : null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowUp')   onChange((index - 1 + photos.length) % photos.length);
      if (e.key === 'ArrowDown') onChange((index + 1) % photos.length);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, index, photos.length, onClose, onChange]);

  return (
    <div className={'lightbox' + (open ? ' is-open' : '')}>
      {p && (
        <>
          <img className="lightbox__img" src={photoSrc(p.seed, 1200, Math.round(1200 * p.h / p.w))} alt="" />
          <button className="lightbox__close" onClick={onClose}>[ Close ]</button>
          <button className="lightbox__prev" onClick={() => onChange((index - 1 + photos.length) % photos.length)}>← Prev</button>
          <button className="lightbox__next" onClick={() => onChange((index + 1) % photos.length)}>Next →</button>
          <div className="lightbox__meta">
            <span>{String(index + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</span>
            <span className="sep">—</span>
            <span>{p.place}</span>
            <span className="sep">—</span>
            <span>{p.year}</span>
          </div>
        </>
      )}
    </div>
  );
}

function MobileTile({ photo, globalIndex, onClick }: {
  photo: Photo;
  globalIndex: number;
  onClick: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <button
      ref={ref}
      className="gm__tile reveal"
      style={{ aspectRatio: `${photo.w} / ${photo.h}`, '--rd': `${globalIndex * 40}ms` } as CSSProperties}
      onClick={onClick}
    >
      <img
        className="gm__img"
        src={photoSrc(photo.seed, 600, Math.round(600 * photo.h / photo.w))}
        alt={`${photo.place} ${photo.year}`}
        loading="lazy"
      />
      <div className="gm__caption">
        <span>{photo.place}</span>
        <span>{photo.year}</span>
      </div>
    </button>
  );
}

export function GalleryMobile() {
  const photos = NIKO_PHOTOS.slice(0, 8);
  const [open, setOpen] = useState(-1);
  const handleClose = useCallback(() => setOpen(-1), []);

  // Build rows: every index divisible by 3 (0-based) starts a pair row
  // Pattern: full, full, pair(2+3), full, pair(5+6), full, pair(8+9), …
  const rows: Array<{ type: 'single'; idx: number } | { type: 'pair'; idx: [number, number] }> = [];
  let i = 0;
  while (i < photos.length) {
    if (i % 3 === 2 && i + 1 < photos.length) {
      rows.push({ type: 'pair', idx: [i, i + 1] });
      i += 2;
    } else {
      rows.push({ type: 'single', idx: i });
      i += 1;
    }
  }

  return (
    <section className="shell" data-screen-label="02 Gallery">
      <div className="section-head">
        <Reveal as="div" className="num">N° 02</Reveal>
        <MaskHeading as="h2" text={'Selected\nWorks'} delayStep={120} />
      </div>

      <div className="gallery-mobile">
        {rows.map((row, ri) =>
          row.type === 'single' ? (
            <MobileTile
              key={row.idx}
              photo={photos[row.idx]}
              globalIndex={ri}
              onClick={() => setOpen(row.idx)}
            />
          ) : (
            <div key={`pair-${ri}`} className="gm__pair">
              <MobileTile
                photo={photos[row.idx[0]]}
                globalIndex={ri}
                onClick={() => setOpen(row.idx[0])}
              />
              <MobileTile
                photo={photos[row.idx[1]]}
                globalIndex={ri}
                onClick={() => setOpen(row.idx[1])}
              />
            </div>
          )
        )}
      </div>

      <MobileLightbox photos={photos} index={open} onClose={handleClose} onChange={setOpen} />
    </section>
  );
}
