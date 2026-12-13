import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, TouchEvent } from 'react';
import { photoNumber, photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import { trapTab, useBackToClose, useModal } from '../hooks/useModal';

const SWIPE_PX = 50;

/**
 * Plain full-screen view of a photo, opened from a thumbnail in the order
 * panel. Closing (button, Escape, Back, tapping outside) returns to the panel.
 * Prev / Next step through the other photos in the order.
 */
export function PhotoViewer({ photos, index, onChange, onClose }: {
  photos: Photo[];
  index: number;
  onChange: (i: number) => void;
  onClose: () => void;
}) {
  const p = photos[index];
  const many = photos.length > 1;
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const step = (dir: number) => onChange((index + dir + photos.length) % photos.length);

  // Focus the close button on open; hand focus back to the thumbnail on close
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  useBackToClose(true, onClose);

  useModal(true, e => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (many && e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (many && e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else trapTab(e, rootRef.current);
  });

  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || !many) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(t.clientY - start.y)) return;
    step(dx < 0 ? 1 : -1);
  };

  if (!p) return null;

  return (
    <div
      ref={rootRef}
      className="viewer"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo N° ${photoNumber(p.file)}, ${p.place} ${p.year}`}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <button ref={closeRef} type="button" className="viewer__back" onClick={onClose} data-cursor="link">
        ← Back to order
      </button>

      <div
        className="viewer__frame"
        key={p.file}
        style={{ '--ar': `${p.w / p.h}` } as CSSProperties}
      >
        <img className="viewer__img" src={photoSrc(p)} alt={`${p.place} ${p.year}`} />
        <img
          className={'viewer__img viewer__img--lg' + (loaded[p.file] ? ' is-loaded' : '')}
          src={photoSrc(p, 'lg')}
          alt=""
          onLoad={() => setLoaded(l => ({ ...l, [p.file]: true }))}
        />
      </div>

      {many && (
        <>
          <button type="button" className="viewer__prev" onClick={() => step(-1)} aria-label="Previous photo in order">← Prev</button>
          <button type="button" className="viewer__next" onClick={() => step(1)} aria-label="Next photo in order">Next →</button>
        </>
      )}

      <p className="viewer__meta">
        N° {photoNumber(p.file)} — {p.place} — {p.year}
        {many && <> — {index + 1} / {photos.length}</>}
      </p>
    </div>
  );
}
