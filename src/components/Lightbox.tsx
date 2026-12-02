import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, TouchEvent } from 'react';
import { photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import { SelectButton } from './SelectButton';

const SWIPE_PX = 50;

/**
 * Full-screen viewer. The small image (already loaded by the grid tile) shows
 * instantly; the large one fades in over it once downloaded, so a frame never
 * sits on a black screen waiting — and if the large file fails, the small one
 * stays visible.
 */
export function Lightbox({ photos, index, onClose, onChange }: {
  photos: Photo[];
  index: number;
  onClose: () => void;
  onChange: (i: number) => void;
}) {
  const open = index >= 0;
  const p = open ? photos[index] : null;
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const prev = () => onChange((index - 1 + photos.length) % photos.length);
  const next = () => onChange((index + 1) % photos.length);

  // Move focus into the dialog on open; hand it back to the opener on close
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => opener?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') onChange((index + 1) % photos.length);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') onChange((index - 1 + photos.length) % photos.length);
      if (e.key === 'Tab') {
        // Keep focus cycling among the dialog's buttons
        const buttons = Array.from(dialogRef.current?.querySelectorAll('button') ?? []);
        if (!buttons.length) return;
        e.preventDefault();
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const step = e.shiftKey ? -1 : 1;
        const to = at < 0 ? 0 : (at + step + buttons.length) % buttons.length;
        buttons[to].focus();
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, index, photos.length, onClose, onChange]);

  // Warm up the neighbours so Prev / Next are instant
  useEffect(() => {
    if (!open) return;
    [index + 1, index - 1].forEach(i => {
      const n = photos[(i + photos.length) % photos.length];
      new Image().src = photoSrc(n, 'lg');
    });
  }, [open, index, photos]);

  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || !open) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) next(); else prev();
  };

  return (
    <div
      ref={dialogRef}
      className={'lightbox' + (open ? ' is-open' : '')}
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      aria-hidden={!open}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Children (including every focusable control) only exist while open */}
      {p && (
        <>
          <div
            className="lightbox__frame"
            key={p.file}
            style={{ '--ar': `${p.w / p.h}` } as CSSProperties}
          >
            <img className="lightbox__img" src={photoSrc(p)} alt={`${p.place} ${p.year}`} />
            <img
              className={'lightbox__img lightbox__img--lg' + (loaded[p.file] ? ' is-loaded' : '')}
              src={photoSrc(p, 'lg')}
              alt=""
              onLoad={() => setLoaded(l => ({ ...l, [p.file]: true }))}
            />
          </div>
          <button ref={closeRef} className="lightbox__close" onClick={onClose} aria-label="Close">[ Close ]</button>
          <button className="lightbox__prev" onClick={prev} aria-label="Previous photo">← Prev</button>
          <button className="lightbox__next" onClick={next} aria-label="Next photo">Next →</button>
          <div className="lightbox__meta">
            <span>{String(index + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</span>
            <span className="sep">—</span>
            <span>{p.place}</span>
            <span className="sep">—</span>
            <span>{p.year}</span>
            <span className="sep">—</span>
            <SelectButton file={p.file} variant="label" className="lightbox__order" />
          </div>
        </>
      )}
    </div>
  );
}
