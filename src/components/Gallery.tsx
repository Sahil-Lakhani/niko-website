import { useRef, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { NIKO_PHOTOS, photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import { Reveal, MaskHeading } from './Reveal';

interface GalleryProps {
  cols: number;
  speedMul: number;
}

function Lightbox({ photos, index, onClose, onChange }: {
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
      if (e.key === 'ArrowRight') onChange((index + 1) % photos.length);
      if (e.key === 'ArrowLeft') onChange((index - 1 + photos.length) % photos.length);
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
          <img className="lightbox__img" src={photoSrc(p.seed, 1600, Math.round(1600 * p.h / p.w))} alt="" />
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

export function Gallery({ cols, speedMul }: GalleryProps) {
  const photos = NIKO_PHOTOS;
  const colRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(-1);

  const buckets: (Photo & { idx: number })[][] = Array.from({ length: cols }, () => []);
  photos.forEach((p, i) => buckets[i % cols].push({ ...p, idx: i }));

  const baseSpeeds = [-0.08, 0.06, -0.12, 0.04, -0.07, 0.09, -0.05];
  const speeds = baseSpeeds.slice(0, cols).map(s => s * speedMul);

  useEffect(() => {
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
  }, [cols, speedMul, speeds]);

  return (
    <section className="shell" data-screen-label="02 Gallery">
      <div className="section-head">
        <Reveal as="div" className="num">N° 02</Reveal>
        <MaskHeading as="h2" text={'Selected\nWorks'} delayStep={120} />
        <Reveal as="div" className="right" delay={300}>
          A non-chronological index of frames from the past decade. Light, place, time.
        </Reveal>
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
                  key={p.idx}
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
  const ref = useRef<HTMLButtonElement>(null);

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

  return (
    <button
      ref={ref}
      data-cursor="view"
      className="tile reveal"
      style={{ aspectRatio: `${photo.w} / ${photo.h}`, '--rd': `${colIndex * 80 + rowIndex * 60}ms` } as CSSProperties}
      onClick={onClick}
    >
      <img
        className="tile__img"
        src={photoSrc(photo.seed, 800, photo.h)}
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
  );
}
