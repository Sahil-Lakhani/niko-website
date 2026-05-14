# CarouselHero Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the existing full-bleed image Hero with a 100vh section featuring a flat-oval auto-rotating carousel of 16 grayscale photos, the photographer's name centered in the hollow, drag-to-spin control with momentum, and click-to-lightbox.

**Architecture:** Pure JS + ellipse math via `requestAnimationFrame`. Card DOM elements are positioned by writing `style.transform` directly each frame — no React re-renders in the animation loop. Drag uses pointer events on the section; click vs drag is distinguished by a `draggedRef` flag. Lightbox lives in local `useState`. The component exports as `Hero` — `App.tsx` is untouched.

**Tech Stack:** React 19, TypeScript (`verbatimModuleSyntax` — all React types must use `import type`), Vite, global CSS in `src/index.css`. No new dependencies.

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `src/components/Hero.tsx` | **Full rewrite** | CarouselHero — oval ring, RAF loop, drag, lightbox |
| `src/index.css` | **Modify** — replace `.hero` block, add `.carousel-hero` + `.lightbox` | All carousel + lightbox visual styles |

`src/App.tsx`, `src/data/photos.ts`, and all other files are **unchanged**.

---

## Task 1: CSS — Replace Hero styles, add Carousel + Lightbox styles

**Files:**
- Modify: `src/index.css` (lines 109–210, the `/* ---------- Hero ---------- */` block)

- [ ] **Step 1: Open `src/index.css`. Find the `/* ---------- Hero ---------- */` comment (around line 109) and delete everything from that comment down to — and including — the last `.hero__*` rule block. Replace it with the following CSS block:**

```css
/* ---------- Carousel Hero ---------- */

.carousel-hero {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: var(--paper);
  cursor: grab;
  user-select: none;
}
.carousel-hero:active { cursor: grabbing; }

/* The ring is a zero-size anchor centered in the section.
   Cards are absolutely positioned relative to it. */
.carousel-hero__ring {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
}

.carousel-hero__card {
  position: absolute;
  width: 70px;
  height: 92px;
  border-radius: 4px;
  overflow: hidden;
  cursor: pointer;
  will-change: transform, opacity;
  transform-origin: center center;
}
.carousel-hero__card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  pointer-events: none;
  filter: grayscale(1);
  -webkit-filter: grayscale(1);
}

/* Name + subtitle float in the hollow — drag passes through */
.carousel-hero__center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  pointer-events: none;
  z-index: 200;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.carousel-hero__name {
  font-family: 'Manrope', sans-serif;
  font-size: clamp(52px, 8vw, 96px);
  font-weight: 200;
  letter-spacing: 0.06em;
  color: var(--ink);
  line-height: 1;
  display: flex;
  user-select: none;
}

.carousel-hero__subtitle {
  font-family: 'DM Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.26em;
  color: var(--ink-mute);
  text-transform: uppercase;
  margin-top: 10px;
}

.carousel-hero__meta {
  position: absolute;
  bottom: 20px;
  left: var(--side-pad);
  font-family: 'DM Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.16em;
  color: var(--ink-mute);
  text-transform: uppercase;
  line-height: 2;
  display: flex;
  flex-direction: column;
  pointer-events: none;
}

.carousel-hero__scroll {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font-family: 'DM Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.18em;
  color: var(--ink-mute);
  text-transform: uppercase;
  pointer-events: none;
}
.carousel-hero__scroll .bar {
  display: block;
  width: 1px;
  height: 28px;
  background: var(--ink-mute);
  opacity: 0.5;
}

/* ---------- Lightbox ---------- */

.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.92);
  z-index: 9000;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.lightbox__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: default;
  max-height: 90vh;
}
.lightbox__inner img {
  max-height: 82vh;
  max-width: 85vw;
  object-fit: contain;
  display: block;
  filter: grayscale(1);
  -webkit-filter: grayscale(1);
}
.lightbox__caption {
  font-family: 'DM Mono', monospace;
  font-size: 10px;
  letter-spacing: 0.2em;
  color: rgba(255, 255, 255, 0.4);
  text-transform: uppercase;
  margin-top: 14px;
}
.lightbox__close {
  position: fixed;
  top: 24px;
  right: 28px;
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.55);
  font-size: 20px;
  cursor: pointer;
  padding: 8px;
  line-height: 1;
  z-index: 9001;
}
.lightbox__close:hover { color: #fff; }
.lightbox__prev,
.lightbox__next {
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.45);
  font-family: 'DM Mono', monospace;
  font-size: 22px;
  cursor: pointer;
  padding: 16px 20px;
  line-height: 1;
  z-index: 9001;
}
.lightbox__prev:hover,
.lightbox__next:hover { color: #fff; }
.lightbox__prev { left: 16px; }
.lightbox__next { right: 16px; }
```

- [ ] **Step 2: Run lint to verify no issues**

```bash
npm run lint
```

Expected: no errors (CSS is not linted, but this confirms the project state is clean).

- [ ] **Step 3: Commit**

```bash
git add src/index.css
git commit -m "style: add carousel-hero and lightbox CSS, remove old hero styles"
```

---

## Task 2: CarouselHero — core component with RAF loop and auto-rotation

**Files:**
- Modify: `src/components/Hero.tsx` (full rewrite)

- [ ] **Step 1: Replace the entire contents of `src/components/Hero.tsx` with:**

```tsx
import { useRef, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { NIKO_PHOTOS, photoSrc } from '../data/photos';

const PHOTOS = NIKO_PHOTOS.slice(0, 16);
const N = PHOTOS.length;
const AUTO_SPEED = 0.004;   // rad/frame — full revolution ≈ 26s at 60fps
const FRICTION   = 0.92;    // momentum decay per frame
const VEL_MIN    = 0.0001;  // below this, momentum is considered settled

export function Hero() {
  const sectionRef  = useRef<HTMLElement>(null);
  const cardRefs    = useRef<(HTMLDivElement | null)[]>([]);
  const rotationRef = useRef(0);          // current ring angle (radians)
  const velRef      = useRef(0);          // drag momentum velocity
  const draggingRef = useRef(false);
  const draggedRef  = useRef(false);      // true if pointermove exceeded threshold
  const lastXRef    = useRef(0);
  const rafRef      = useRef(0);
  const [mounted, setMounted]           = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Trigger entrance animation after a short delay
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  // RAF loop — positions cards each frame via direct DOM writes
  useEffect(() => {
    const loop = () => {
      const section = sectionRef.current;
      if (section) {
        const W  = section.offsetWidth;
        const H  = section.offsetHeight;
        const rx = W * 0.36;
        const ry = H * 0.27;

        // Advance rotation
        if (!draggingRef.current) {
          if (Math.abs(velRef.current) > VEL_MIN) {
            velRef.current    *= FRICTION;
            rotationRef.current += velRef.current;
          } else {
            velRef.current = 0;
            rotationRef.current += AUTO_SPEED;
          }
        }

        // Position each card
        for (let i = 0; i < N; i++) {
          const card = cardRefs.current[i];
          if (!card) continue;

          const angle = (i / N) * Math.PI * 2 - Math.PI / 2 + rotationRef.current;
          const x     = Math.cos(angle) * rx;
          const y     = Math.sin(angle) * ry;
          const depth = Math.sin(angle);                    // –1 (back) → +1 (front)
          const scale   = (0.68 + depth * 0.32).toFixed(4);
          const opacity = (0.40 + depth * 0.60).toFixed(4);
          const zIndex  = String(Math.round((depth + 1) * 50));

          card.style.transform = `translate(calc(${x}px - 50%), calc(${y}px - 50%)) scale(${scale})`;
          card.style.opacity   = opacity;
          card.style.zIndex    = zIndex;
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape')     setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex(idx => idx === null ? null : (idx + 1) % N);
      if (e.key === 'ArrowLeft')  setLightboxIndex(idx => idx === null ? null : (idx - 1 + N) % N);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex]);

  // ── Drag handlers ──────────────────────────────────────────────
  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    draggingRef.current = true;
    draggedRef.current  = false;
    lastXRef.current    = e.clientX;
    velRef.current      = 0;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!draggingRef.current) return;
    const section = sectionRef.current;
    if (!section) return;
    const rx     = section.offsetWidth * 0.36;
    const dx     = e.clientX - lastXRef.current;
    const dAngle = dx / rx;

    if (Math.abs(dx) > 4) draggedRef.current = true;

    rotationRef.current += dAngle;
    // Smooth velocity sampling: 40% new + 60% old
    velRef.current = dAngle * 0.4 + velRef.current * 0.6;
    lastXRef.current = e.clientX;
  };

  const onPointerUp = () => {
    draggingRef.current = false;
    // momentum carries in the RAF loop via velRef
  };

  // ── Click handler on cards ──────────────────────────────────────
  const onCardClick = (i: number) => {
    if (draggedRef.current) return;  // suppress click after a drag
    setLightboxIndex(i);
  };

  const inCls = mounted ? ' is-in' : '';

  return (
    <>
      <section
        className="carousel-hero"
        ref={sectionRef}
        data-screen-label="01 Hero"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        {/* Oval ring — zero-size anchor; cards are absolutely positioned from here */}
        <div className="carousel-hero__ring">
          {PHOTOS.map((photo, i) => (
            <div
              key={photo.seed}
              ref={el => { cardRefs.current[i] = el; }}
              className={`carousel-hero__card reveal${inCls}`}
              style={{ '--rd': `${i * 40}ms` } as CSSProperties}
              onClick={() => onCardClick(i)}
            >
              <img
                src={photoSrc(photo.seed, 140, 184)}
                alt={photo.place}
                draggable={false}
              />
            </div>
          ))}
        </div>

        {/* Name centered in hollow — pointer-events: none (drag passes through) */}
        <div className="carousel-hero__center">
          <h1 className="carousel-hero__name" aria-label="Niko">
            {'Niko'.split('').map((ch, i) => (
              <span
                key={i}
                className={'reveal-mask' + inCls}
                style={{ '--rd': `${900 + i * 110}ms` } as CSSProperties}
              >
                <span>{ch}</span>
              </span>
            ))}
          </h1>
          <p
            className={`carousel-hero__subtitle reveal${inCls}`}
            style={{ '--rd': '1400ms' } as CSSProperties}
          >
            Photographer · Lisbon
          </p>
        </div>

        {/* Bottom chrome */}
        <div
          className={`carousel-hero__meta reveal${inCls}`}
          style={{ '--rd': '1600ms' } as CSSProperties}
        >
          <span>Lisbon · Worldwide</span>
          <span>Est. 2016</span>
        </div>

        <div
          className={`carousel-hero__scroll reveal${inCls}`}
          style={{ '--rd': '1800ms' } as CSSProperties}
        >
          <span>Scroll</span>
          <span className="bar" />
        </div>
      </section>

      {/* Lightbox — rendered outside section so z-index is unaffected */}
      {lightboxIndex !== null && (
        <div className="lightbox" onClick={() => setLightboxIndex(null)}>
          <div className="lightbox__inner" onClick={e => e.stopPropagation()}>
            <img
              src={photoSrc(PHOTOS[lightboxIndex].seed, 1200, 1600)}
              alt={PHOTOS[lightboxIndex].place}
            />
            <p className="lightbox__caption">
              {PHOTOS[lightboxIndex].place} — {PHOTOS[lightboxIndex].year}
            </p>
          </div>

          <button
            className="lightbox__close"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close"
          >
            ✕
          </button>
          <button
            className="lightbox__prev"
            onClick={e => { e.stopPropagation(); setLightboxIndex(idx => idx === null ? null : (idx - 1 + N) % N); }}
            aria-label="Previous photo"
          >
            ←
          </button>
          <button
            className="lightbox__next"
            onClick={e => { e.stopPropagation(); setLightboxIndex(idx => idx === null ? null : (idx + 1) % N); }}
            aria-label="Next photo"
          >
            →
          </button>
        </div>
      )}
    </>
  );
}
```

- [ ] **Step 2: Run TypeScript build to check for errors**

```bash
npm run build
```

Expected: build succeeds with no type errors. Fix any errors before continuing.

- [ ] **Step 3: Start dev server and visually verify**

```bash
npm run dev
```

Open `http://localhost:5173`. Verify:
- 16 grayscale photo cards arranged in a flat oval
- "Niko" name centered inside the ring, subtitle below
- Cards auto-rotate clockwise slowly
- Front cards are larger/brighter; rear cards smaller/dimmer
- Entrance animation plays (cards fade in staggered, name reveals letter by letter)
- Drag anywhere on the hero spins the ring; release → momentum eases out, auto-rotation resumes
- Clicking a card (without dragging) opens the lightbox
- Lightbox: photo fills screen, caption shows place/year, ✕ closes, ← → navigate, Esc closes

- [ ] **Step 4: Commit**

```bash
git add src/components/Hero.tsx
git commit -m "feat: carousel hero — oval ring, RAF loop, drag+momentum, lightbox"
```

---

## Task 3: Smoke-check the rest of the site

The export name `Hero` is unchanged and `App.tsx` was not modified, but confirm nothing regressed.

- [ ] **Step 1: With `npm run dev` still running, scroll through the full page**

Check:
- Gallery section loads and parallax still works
- About section sticky-scroll still works (3 slides advance correctly)
- Contact section dark background intact
- Nav mix-blend-mode still inverts correctly over the new light hero background
- `ScrollCount` percentage still advances as you scroll

- [ ] **Step 2: Run production build**

```bash
npm run build
```

Expected: clean build, no warnings about unused variables. If `Footer` import in `App.tsx` triggers `noUnusedLocals`, remove that import (it was already flagged in the handover as unused).

- [ ] **Step 3: Commit if any fixes were needed**

```bash
git add -p
git commit -m "chore: fix any post-carousel regressions"
```

---

## Success Checklist

Before considering this done, confirm every item:

- [ ] 16 grayscale photos orbit in a flat oval (~26s/revolution)
- [ ] Front cards are larger + more opaque; rear cards smaller + dimmer
- [ ] Auto-rotation pauses while dragging; momentum eases out on release, auto-rotation resumes
- [ ] Dragging left/right spins the ring naturally
- [ ] Clicking a card (no drag) opens lightbox — clicking outside or pressing Esc closes it
- [ ] ← → arrow keys navigate lightbox photos
- [ ] "Niko" name and subtitle are centered in the hollow; drag works through them
- [ ] Entrance animation plays (staggered card reveal + letter-by-letter name)
- [ ] `npm run build` passes with zero errors
- [ ] Gallery, About, Contact sections are unaffected
