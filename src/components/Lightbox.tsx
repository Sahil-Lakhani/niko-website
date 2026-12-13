import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, TouchEvent } from 'react';
import { photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import { PrintOptions } from './PrintPicker';
import { setPanelOpen } from '../order/selection';
import { trapTab, useModal } from '../hooks/useModal';

const SWIPE_PX = 50;

// Whether a viewer is open right now; read after a close so a quick
// close → reopen (StrictMode in dev) doesn't step history back.
let viewerOpen = false;
type ViewerState = { lightbox?: boolean } | null;
const onViewerEntry = () => !!(history.state as ViewerState)?.lightbox;

/**
 * Full-screen viewer with the print order form beside the image (below it on
 * phones), so opening a photo goes straight to choosing a print. The small image (already loaded by the grid tile) shows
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
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const prev = () => onChange((index - 1 + photos.length) % photos.length);
  const next = () => onChange((index + 1) % photos.length);

  // Move focus into the dialog on open; hand it back to the opener on close
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.querySelector<HTMLElement>('#lightbox-order')?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [open]);

  // The phone / browser Back button closes the viewer instead of leaving the
  // page: opening adds a history entry, closing removes it again.
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });
  useEffect(() => {
    if (!open) return;
    viewerOpen = true;
    if (!onViewerEntry()) history.pushState({ ...(history.state ?? {}), lightbox: true }, '');
    const onPop = () => { if (!onViewerEntry()) onCloseRef.current(); };
    window.addEventListener('popstate', onPop);
    return () => {
      viewerOpen = false;
      window.removeEventListener('popstate', onPop);
      setTimeout(() => { if (!viewerOpen && onViewerEntry()) history.back(); }, 0);
    };
  }, [open]);

  useModal(open, e => {
    // Arrow keys belong to the form (radio groups, quantity) while it has focus
    const inForm = e.target instanceof Element && e.target.closest('.lightbox__panel');
    if (e.key === 'Escape') onClose();
    else if (inForm && e.key.startsWith('Arrow')) return;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); prev(); }
    else trapTab(e, dialogRef.current);
  });

  // Warm up the neighbours so Prev / Next are instant
  useEffect(() => {
    if (!open) return;
    [index + 1, index - 1].forEach(i => {
      const n = photos[(i + photos.length) % photos.length];
      new Image().src = photoSrc(n, 'lg');
    });
  }, [open, index, photos]);

  const onTouchStart = (e: TouchEvent) => {
    // Swipes only change photo on the image, not while using the order form
    if (e.target instanceof Element && e.target.closest('.lightbox__panel')) {
      touchStart.current = null;
      return;
    }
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
            className="lightbox__stage"
            onClick={e => { if (e.target === e.currentTarget) onClose(); }}
          >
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
            <button className="lightbox__close" onClick={onClose} aria-label="Close photo">✕ Close</button>
            <button className="lightbox__prev" onClick={prev} aria-label="Previous photo">← Prev</button>
            <button className="lightbox__next" onClick={next} aria-label="Next photo">Next →</button>
            <div className="lightbox__meta">
              <span>{String(index + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</span>
              <span className="sep">—</span>
              <span>{p.place}</span>
              <span className="sep">—</span>
              <span>{p.year}</span>
            </div>
          </div>
          <aside className="lightbox__panel" aria-label="Order a print">
            <PrintOptions
              key={p.file}
              photo={p}
              titleId="lightbox-order"
              onClose={onClose}
              onContinue={next}
              continueLabel="Next photo →"
              onReview={() => { onClose(); setPanelOpen(true); }}
            />
          </aside>
        </>
      )}
    </div>
  );
}
