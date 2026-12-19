import { useRef, useEffect, useState, useMemo } from 'react';
import type { CSSProperties } from 'react';
import { NIKO_PHOTOS, photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import { Reveal, MaskHeading } from './Reveal';
import { Lightbox } from './Lightbox';
import { SelectButton } from './SelectButton';
import { isSelected, useSelection } from '../order/selection';

const BASE_SPEEDS = [-0.08, 0.06, -0.12, 0.04, -0.07, 0.09, -0.05];

interface GalleryProps {
  cols: number;
  speedMul: number;
}

export function Gallery({ cols, speedMul }: GalleryProps) {
  const photos = NIKO_PHOTOS;
  const colRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(-1);

  // Masonry: each photo goes into the currently shortest column. Heights are in
  // column-width units (h / w), plus a rough allowance for the offset columns'
  // top padding and the gap between tiles.
  const buckets = useMemo(() => {
    const out: (Photo & { idx: number })[][] = Array.from({ length: cols }, () => []);
    const heights = Array.from({ length: cols }, (_, c) => (c % 2 === 1 ? 0.5 : 0.15));
    photos.forEach((p, i) => {
      let c = 0;
      for (let k = 1; k < cols; k++) if (heights[k] < heights[c]) c = k;
      out[c].push({ ...p, idx: i });
      heights[c] += p.h / p.w + 0.05;
    });
    return out;
  }, [photos, cols]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const speeds = BASE_SPEEDS.slice(0, cols).map(s => s * speedMul);
    let raf: number | null = null;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        if (!wrapRef.current) return;
        const rect = wrapRef.current.getBoundingClientRect();
        const center = rect.top + rect.height / 2 - window.innerHeight / 2;
        colRefs.current.forEach((el, i) => {
          if (!el) return;
          const s = speeds[i] ?? 0;
          el.style.transform = `translate3d(0, ${center * s}px, 0)`;
        });
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [cols, speedMul]);

  return (
    <section className="shell" data-screen-label="02 Gallery">
      <div className="section-head">
        <Reveal as="div" className="num">N° 02</Reveal>
        <MaskHeading as="h2" text={'Selected\nWorks'} delayStep={120} />
        <Reveal as="div" className="right" delay={300}>
          A non-chronological index of frames from the past decade. Light, place, time.
        </Reveal>
        <Reveal as="span" variant="line" className="section-head__rule" delay={150} />
      </div>

      <div className="gallery" ref={wrapRef}>
        <div className="gallery__grid" style={{ '--cols': cols } as CSSProperties}>
          {buckets.map((bucket, c) => (
            <div
              key={c}
              ref={el => { colRefs.current[c] = el; }}
              className={'gallery__col ' + (c % 2 === 1 ? 'is-offset-down' : 'is-offset-up')}
            >
              {bucket.map((p, i) => (
                <TileItem
                  key={p.file}
                  photo={p}
                  colIndex={c}
                  rowIndex={i}
                  total={photos.length}
                  onClick={() => setOpen(p.idx)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <Lightbox photos={photos} index={open} onClose={() => setOpen(-1)} onChange={setOpen} />
    </section>
  );
}

function TileItem({ photo, colIndex, rowIndex, total, onClick }: {
  photo: Photo & { idx: number };
  colIndex: number;
  rowIndex: number;
  total: number;
  onClick: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const selected = isSelected(useSelection(), photo.file);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Wrapper keeps the ratio + reveal; the open button and the select toggle
  // are siblings (a button can't contain another button). Selection is a data
  // attribute, not a class, so re-renders never drop the observer's `is-in`.
  return (
    <div
      ref={ref}
      className="tile reveal"
      data-selected={selected || undefined}
      style={{ aspectRatio: `${photo.w} / ${photo.h}`, '--rd': `${colIndex * 80 + rowIndex * 60}ms` } as CSSProperties}
    >
      <button type="button" data-cursor="view" className="tile__open" onClick={onClick}>
        <img
          className="tile__img"
          src={photoSrc(photo)}
          alt={`${photo.place} ${photo.year}`}
          loading="lazy"
        />
        <span className="tile__idx">
          {String(photo.idx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
        <span className="tile__cap">
          <span>{photo.place}</span>
          <span>{photo.year}</span>
        </span>
      </button>
      <SelectButton file={photo.file} className="tile__select" />
    </div>
  );
}
