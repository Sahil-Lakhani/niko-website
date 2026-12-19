// src/components/GalleryMobile.tsx
import { useRef, useEffect, useState, useCallback } from 'react';
import type { CSSProperties } from 'react';
import { NIKO_PHOTOS, photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import { Reveal, MaskHeading } from './Reveal';
import { Lightbox } from './Lightbox';
import { SelectButton } from './SelectButton';
import { isSelected, useSelection } from '../order/selection';

function MobileTile({ photo, globalIndex, onClick }: {
  photo: Photo;
  globalIndex: number;
  onClick: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const selected = isSelected(useSelection(), photo.file);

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

  // Wrapper keeps ratio + reveal (class set once; selection is a data
  // attribute so re-renders keep `is-in`); open button and toggle are siblings.
  return (
    <div
      ref={ref}
      className="gm__tile reveal"
      data-selected={selected || undefined}
      style={{ aspectRatio: `${photo.w} / ${photo.h}`, '--rd': `${globalIndex * 40}ms` } as CSSProperties}
    >
      <button type="button" className="gm__open" onClick={onClick}>
        <img
          className="gm__img"
          src={photoSrc(photo)}
          alt={`${photo.place} ${photo.year}`}
          loading="lazy"
        />
        <span className="gm__caption">
          <span>{photo.place}</span>
          <span>{photo.year}</span>
        </span>
      </button>
      <SelectButton file={photo.file} className="gm__select" />
    </div>
  );
}

export function GalleryMobile() {
  const photos = NIKO_PHOTOS;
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
        <Reveal as="span" variant="line" className="section-head__rule" delay={150} />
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

      <Lightbox photos={photos} index={open} onClose={handleClose} onChange={setOpen} />
    </section>
  );
}
