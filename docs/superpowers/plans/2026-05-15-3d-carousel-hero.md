# 3D Carousel Hero — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the full-screen parallax image in the Hero section with a 3D circular carousel of photos that auto-spins, responds to drag, and expands the centre card on click.

**Architecture:** A new `Carousel3D` component manages a `transform-style: preserve-3d` ring whose cards are positioned via `rotateY + translateZ`. All animation runs in a single `requestAnimationFrame` loop driven by a ref-based mutable state object (no React re-renders during animation). `Hero.tsx` removes the parallax image machinery and renders `<Carousel3D />` inside the existing section.

**Tech Stack:** React 19, TypeScript, CSS (no new dependencies)

> **Note:** No test runner is configured in this project (`CLAUDE.md`). TDD steps are replaced with `npm run build` type-checks and visual verification via `npm run dev`.

---

## File Map

| Action | File | Responsibility |
|---|---|---|
| Create | `src/components/Carousel3D.tsx` | 3D carousel: RAF loop, drag, click-to-expand |
| Modify | `src/components/Hero.tsx` | Remove img/shade machinery; render `<Carousel3D />` |
| Modify | `src/index.css` | `.hero` background → paper; remove img/shade rules; add carousel CSS; flip text colours to ink |

---

## Task 1 — Create `Carousel3D.tsx`

**Files:**
- Create: `src/components/Carousel3D.tsx`

- [ ] **Step 1: Create the file with full implementation**

```tsx
// src/components/Carousel3D.tsx
import { useRef, useEffect } from 'react';
import { NIKO_PHOTOS, photoSrc } from '../data/photos';

const N      = NIKO_PHOTOS.length;
const STEP   = 360 / N;
const RADIUS = 520;
const SPEED  = 0.025; // deg per frame

interface CarouselState {
  rotation:     number;
  velocity:     number;
  isDragging:   boolean;
  dragStartX:   number;
  dragStartRot: number;
  lastX:        number;
  lastDx:       number;
  autoSpin:     boolean;
  expandedIdx:  number | null;
  resumeTO:     ReturnType<typeof setTimeout> | null;
  snapAF:       number | null;
  raf:          number | null;
}

export function Carousel3D() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const ringRef  = useRef<HTMLDivElement>(null);
  const s = useRef<CarouselState>({
    rotation: 0, velocity: 0, isDragging: false,
    dragStartX: 0, dragStartRot: 0, lastX: 0, lastDx: 0,
    autoSpin: true, expandedIdx: null,
    resumeTO: null, snapAF: null, raf: null,
  });

  useEffect(() => {
    const scene = sceneRef.current!;
    const ring  = ringRef.current!;
    const st    = s.current;

    // ── Build card elements imperatively (no re-renders) ──
    const cardEls: HTMLDivElement[] = NIKO_PHOTOS.map((photo, i) => {
      const card  = document.createElement('div');
      card.className = 'c3d__card';
      const inner = document.createElement('div');
      inner.className = 'c3d__inner';
      const img   = document.createElement('img');
      img.src       = photoSrc(photo.seed, 360, 504);
      img.className = 'c3d__img';
      img.loading   = 'lazy';
      img.draggable = false;
      const label = document.createElement('div');
      label.className = 'c3d__label';
      label.innerHTML =
        `<span class="c3d__place">${photo.place}</span>` +
        `<span class="c3d__year">${photo.year}</span>`;
      inner.appendChild(img);
      inner.appendChild(label);
      card.appendChild(inner);
      card.addEventListener('click', () => handleClick(i));
      ring.appendChild(card);
      return card;
    });

    // ── Helpers ──
    function centerIndex(): number {
      const norm = ((st.rotation % 360) + 360) % 360;
      return Math.round(norm / STEP) % N;
    }

    function updateCards() {
      const ci = centerIndex();
      cardEls.forEach((card, i) => {
        const angle = i * STEP - st.rotation;
        const norm  = ((angle % 360) + 360) % 360;
        const dist  = Math.min(norm, 360 - norm);
        if (dist >= 105) { card.style.visibility = 'hidden'; return; }
        card.style.visibility = 'visible';
        const dn    = dist / 105;
        const scale = st.expandedIdx === i ? 1.28 : 1 - dn * 0.22;
        const opa   = st.expandedIdx !== null
          ? (st.expandedIdx === i ? 1 : 0.22)
          : 1 - dn * 0.5;
        card.style.transform = `rotateY(${angle}deg) translateZ(${RADIUS}px) scale(${scale})`;
        card.style.opacity   = String(opa);
        card.style.zIndex    = String(i === ci ? 10 : Math.round(100 - dist));
      });
    }

    function animateTo(target: number) {
      st.autoSpin = false;
      if (st.resumeTO) clearTimeout(st.resumeTO);
      if (st.snapAF)   cancelAnimationFrame(st.snapAF);
      const step = () => {
        const diff = target - st.rotation;
        if (Math.abs(diff) < 0.05) {
          st.rotation = target;
          updateCards();
          st.resumeTO = setTimeout(() => { st.autoSpin = true; }, 1200);
          return;
        }
        st.rotation += diff * 0.1;
        updateCards();
        st.snapAF = requestAnimationFrame(step);
      };
      step();
    }

    function handleClick(i: number) {
      if (st.isDragging) return;
      const ci = centerIndex();
      if (i !== ci) {
        const diff  = i - ci;
        const short = ((diff + N / 2) % N) - N / 2;
        animateTo(st.rotation + short * STEP);
        st.expandedIdx = null;
        return;
      }
      st.expandedIdx = st.expandedIdx === i ? null : i;
      st.autoSpin    = st.expandedIdx === null;
    }

    // ── Pointer events ──
    function onDown(e: PointerEvent) {
      if (e.button !== 0) return;
      st.isDragging   = true;
      st.dragStartX   = e.clientX;
      st.dragStartRot = st.rotation;
      st.lastX        = e.clientX;
      st.lastDx       = 0;
      st.velocity     = 0;
      st.autoSpin     = false;
      if (st.resumeTO) clearTimeout(st.resumeTO);
      scene.setPointerCapture(e.pointerId);
    }
    function onMove(e: PointerEvent) {
      if (!st.isDragging) return;
      st.lastDx    = e.clientX - st.lastX;
      st.lastX     = e.clientX;
      st.rotation  = st.dragStartRot - (e.clientX - st.dragStartX) * 0.28;
      updateCards();
    }
    function onUp() {
      if (!st.isDragging) return;
      st.isDragging = false;
      st.velocity   = -st.lastDx * 0.28;
      if (st.expandedIdx === null)
        st.resumeTO = setTimeout(() => { st.autoSpin = true; }, 1800);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && st.expandedIdx !== null) {
        st.expandedIdx = null;
        st.autoSpin    = true;
      }
    }

    scene.addEventListener('pointerdown', onDown);
    scene.addEventListener('pointermove', onMove);
    scene.addEventListener('pointerup',   onUp);
    document.addEventListener('keydown',  onKey);

    // ── RAF loop ──
    const tick = () => {
      if (!st.isDragging) {
        if (st.autoSpin) {
          st.rotation += SPEED;
        } else if (Math.abs(st.velocity) > 0.02) {
          st.rotation += st.velocity;
          st.velocity *= 0.93;
        } else {
          st.velocity = 0;
        }
      }
      updateCards();
      st.raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      scene.removeEventListener('pointerdown', onDown);
      scene.removeEventListener('pointermove', onMove);
      scene.removeEventListener('pointerup',   onUp);
      document.removeEventListener('keydown',  onKey);
      if (st.raf)     cancelAnimationFrame(st.raf);
      if (st.snapAF)  cancelAnimationFrame(st.snapAF);
      if (st.resumeTO) clearTimeout(st.resumeTO);
      ring.innerHTML = '';
    };
  }, []);

  return (
    <div className="c3d" ref={sceneRef}>
      <div className="c3d__ring" ref={ringRef} />
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npm run build
```

Expected: build succeeds with no type errors. If `noUnusedLocals` fires, check the import list.

- [ ] **Step 3: Commit**

```bash
git add src/components/Carousel3D.tsx
git commit -m "feat: add Carousel3D component with auto-spin, drag, and click-to-expand"
```

---

## Task 2 — Rewrite `Hero.tsx`

**Files:**
- Modify: `src/components/Hero.tsx`

- [ ] **Step 1: Replace the entire file**

```tsx
// src/components/Hero.tsx
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Carousel3D } from './Carousel3D';

export function Hero() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  const inCls = mounted ? ' is-in' : '';

  return (
    <section className="hero" data-screen-label="01 Hero">
      <Carousel3D />

      <div className="hero__meta">
        <div className={'row reveal' + inCls} style={{ '--rd': '1500ms' } as CSSProperties}>
          <span>Photographer</span>
        </div>
        <div className={'row reveal' + inCls} style={{ '--rd': '1600ms' } as CSSProperties}>
          <span
            style={{ display: 'inline-block', width: 36, height: 1, background: 'currentColor', opacity: 0.5 } as CSSProperties}
          />
          <span>Lisbon · Worldwide</span>
        </div>
        <div className={'row reveal' + inCls} style={{ '--rd': '1700ms' } as CSSProperties}>
          <span>Est. 2016</span>
        </div>
      </div>

      <div className={'hero__index reveal' + inCls} style={{ '--rd': '1800ms' } as CSSProperties}>
        N° 01 — Selected Works / 2016 – 2026
      </div>

      <h1 className="hero__name" aria-label="Niko">
        {'Niko'.split('').map((ch, i) => (
          <span key={i} className={'reveal-mask' + inCls} style={{ '--rd': `${900 + i * 110}ms` } as CSSProperties}>
            <span>{ch}</span>
          </span>
        ))}
      </h1>

      <div className={'hero__scroll reveal' + inCls} style={{ '--rd': '2000ms' } as CSSProperties}>
        <span>Scroll</span>
        <span className="bar" />
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Verify build**

```bash
npm run build
```

Expected: clean build. `photoSrc`, `NIKO_HERO`, `useRef` are now gone — ensure no leftover imports cause `noUnusedLocals` errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/Hero.tsx
git commit -m "refactor: replace parallax hero image with Carousel3D"
```

---

## Task 3 — Update `index.css`

**Files:**
- Modify: `src/index.css` (Hero section, lines 109–206)

- [ ] **Step 1: Replace the entire Hero CSS block (lines 109–206)**

Find the comment `/* ---------- Hero ---------- */` through `.hero__index { ... }` and replace with:

```css
/* ---------- Hero ---------- */

.hero {
  position: relative;
  height: 100vh;
  overflow: hidden;
  background: var(--paper);
}

/* ---------- Carousel 3D ---------- */

.c3d {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  perspective: 1100px;
  cursor: grab;
  z-index: 1;
}
.c3d:active { cursor: grabbing; }

.c3d__ring {
  position: relative;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
}

.c3d__card {
  position: absolute;
  width: 180px;
  margin-left: -90px;
  margin-top: -126px;
  transform-style: preserve-3d;
  cursor: pointer;
  transition: opacity 0.3s ease;
  -webkit-tap-highlight-color: transparent;
}

.c3d__inner {
  width: 180px;
  height: 252px;
  border-radius: 2px;
  overflow: hidden;
  position: relative;
  box-shadow: 0 8px 40px rgba(0,0,0,0.12);
}

.c3d__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  pointer-events: none;
  user-select: none;
}

.c3d__label {
  position: absolute;
  bottom: 0; left: 0; right: 0;
  padding: 24px 12px 10px;
  background: linear-gradient(0deg, rgba(0,0,0,0.55) 0%, transparent 100%);
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.c3d__place {
  font-family: 'DM Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(240,238,233,0.92);
}

.c3d__year {
  font-family: 'DM Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.1em;
  color: rgba(240,238,233,0.55);
}

/* ---------- Hero text overlays (ink tones for light bg) ---------- */

.hero__name {
  position: absolute;
  left: var(--side-pad);
  bottom: 14vh;
  font-family: 'Manrope', sans-serif;
  font-size: clamp(72px, 13vw, 200px);
  font-weight: 200;
  letter-spacing: -0.02em;
  color: var(--ink);
  line-height: 0.9;
  user-select: none;
  display: flex;
  z-index: 10;
}

.hero__meta {
  position: absolute;
  left: var(--side-pad);
  top: 80px;
  font-family: 'DM Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  line-height: 2;
  color: var(--ink-soft);
  z-index: 10;
}
.hero__meta .row {
  display: flex;
  gap: 18px;
  align-items: center;
}

.hero__scroll {
  position: absolute;
  right: var(--side-pad);
  bottom: 14vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  font-family: 'DM Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-mute);
  z-index: 10;
}
.hero__scroll .bar {
  width: 1px;
  height: 60px;
  background: rgba(42,40,38,0.2);
  position: relative;
  overflow: hidden;
}
.hero__scroll .bar::after {
  content: "";
  position: absolute;
  top: -100%;
  left: 0;
  width: 100%;
  height: 100%;
  background: var(--ink);
  animation: scrollHint 2s cubic-bezier(.4,0,.2,1) infinite;
}
@keyframes scrollHint {
  0%   { top: -100%; }
  50%  { top: 0%; }
  100% { top: 100%; }
}

.hero__index {
  position: absolute;
  right: var(--side-pad);
  top: 80px;
  font-family: 'DM Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-mute);
  z-index: 10;
}
```

- [ ] **Step 2: Verify build**

```bash
npm run build
```

Expected: clean build, no errors.

- [ ] **Step 3: Commit**

```bash
git add src/index.css
git commit -m "style: update hero to paper background with ink text; add Carousel3D styles"
```

---

## Task 4 — Visual Verification

**Files:** None (read-only verification)

- [ ] **Step 1: Start dev server**

```bash
npm run dev
```

Open `http://localhost:5173` in the browser.

- [ ] **Step 2: Check golden path**

| Check | Expected |
|---|---|
| Hero background | Light paper (`#ecebe6`), no dark overlay |
| Carousel visible | Cards fanned in 3D perspective, auto-spinning slowly |
| Drag interaction | Dragging left/right rotates the ring smoothly |
| Side-card click | Carousel rotates to bring clicked card to front |
| Centre-card click | Card scales up 1.28×, others dim to 0.22 opacity |
| Second click / Esc | Card collapses, auto-spin resumes |
| NIKO name | Visible bottom-left in dark ink, reveal animation on load |
| Meta text | "Photographer / Lisbon · Worldwide / Est. 2016" top-left in ink |
| Scroll indicator | Bottom-right, animated bar in ink tone |
| Below-fold sections | Gallery, About, Contact unaffected |

- [ ] **Step 3: Final commit if any CSS tweaks needed**

```bash
git add src/index.css
git commit -m "fix: hero visual tweaks after review"
```
