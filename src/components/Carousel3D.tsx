import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FocusEvent, KeyboardEvent, PointerEvent } from 'react';
import { HERO_PHOTOS as PHOTOS, photoNumber, photoSrc } from '../data/photos';
import { useMediaQuery } from '../hooks/useMediaQuery';

const N = PHOTOS.length;
const INTERVAL = 5000;      // auto-advance, ms
const SWIPE_THRESHOLD = 40; // px of horizontal drag before it counts as a swipe

/**
 * Where a card sits for each distance from the centre card.
 * x: shift as a % of the card's own width; s: scale; r: turn toward the centre (deg).
 * Distance 3 and beyond is parked out of sight, ready to slide in.
 */
const SLOTS = [
  { x: 0,   s: 1,    r: 0,  o: 1 },
  { x: 100, s: 0.78, r: 20, o: 1 },
  { x: 162, s: 0.6,  r: 28, o: 1 },
  { x: 200, s: 0.5,  r: 32, o: 0 },
];

/** Signed shortest distance from the active card, wrapping around the ends. */
function offsetFrom(i: number, active: number) {
  let d = (((i - active) % N) + N) % N;
  if (d > N / 2) d -= N;
  return d;
}

/**
 * Desktop hero carousel: one large photo facing front, two smaller ones on each
 * side turned toward it. Steps every 5s (paused on hover/focus, off screen, in a
 * hidden tab, or under reduced motion); arrows, drag, side-card clicks and the
 * arrow keys move it by hand.
 */
export function Carousel3D() {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(() => !document.hidden);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const rootRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number } | null>(null);
  const swiped = useRef(false);

  const go = (i: number) => setActive(((i % N) + N) % N);
  const paused = hovered || focused;

  // Auto-advance. Depends on `active`, so any manual move restarts the timer.
  useEffect(() => {
    if (paused || reducedMotion || !onScreen || !tabVisible) return;
    const id = window.setTimeout(() => setActive(a => (a + 1) % N), INTERVAL);
    return () => window.clearTimeout(id);
  }, [active, paused, reducedMotion, onScreen, tabVisible]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(entries => {
      setOnScreen(entries[entries.length - 1]?.isIntersecting ?? true);
    });
    io.observe(el);
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX };
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    drag.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) < SWIPE_THRESHOLD) return;
    swiped.current = true; // swallow the click that follows the drag
    go(active + (dx < 0 ? 1 : -1));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); go(active - 1); }
  };

  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };

  const cur = PHOTOS[active];

  return (
    <div
      ref={rootRef}
      className="c3d"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured photographs"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
    >
      <div
        className="c3d__stage"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { drag.current = null; }}
      >
        {PHOTOS.map((photo, i) => {
          const d = offsetFrom(i, active);
          const dist = Math.min(Math.abs(d), SLOTS.length - 1);
          const slot = SLOTS[dist];
          const sign = Math.sign(d);
          const style: CSSProperties = {
            transform: `translateX(${sign * slot.x}%) rotateY(${-sign * slot.r}deg) scale(${slot.s})`,
            opacity: slot.o,
            zIndex: 10 - dist,
          };
          const isSide = d !== 0 && dist < SLOTS.length - 1;
          return (
            <button
              key={photo.file}
              type="button"
              className={'c3d__card' + (d === 0 ? ' is-active' : '') + (dist >= SLOTS.length - 1 ? ' is-hidden' : '')}
              style={style}
              tabIndex={-1}
              aria-hidden={d !== 0 && !isSide}
              aria-label={d === 0 ? `${photo.place}, ${photo.year}` : `Show ${photo.place}`}
              onClick={() => {
                if (swiped.current) { swiped.current = false; return; }
                if (d !== 0) go(i);
              }}
            >
              <img
                className="c3d__img"
                src={photoSrc(photo)}
                alt=""
                style={photo.pos ? { objectPosition: photo.pos } : undefined}
                draggable={false}
                decoding="async"
              />
            </button>
          );
        })}
      </div>

      <div className="c3d__controls">
        <button
          type="button"
          className="c3d__btn"
          aria-label="Previous photo"
          onClick={() => go(active - 1)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>
        </button>
        <div className="c3d__caption" aria-live={paused ? 'polite' : 'off'}>
          <span className="c3d__place">{cur.place}</span>
          <span className="c3d__meta">
            <span className="c3d__no">No. {photoNumber(cur.file)}</span> · {cur.year}
          </span>
        </div>
        <button
          type="button"
          className="c3d__btn c3d__btn--solid"
          aria-label="Next photo"
          onClick={() => go(active + 1)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
        </button>
      </div>
    </div>
  );
}
