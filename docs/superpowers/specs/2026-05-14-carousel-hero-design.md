# CarouselHero — Design Spec
**Date:** 2026-05-14  
**Status:** Approved

---

## Overview

Replace the existing `Hero.tsx` (full-bleed grayscale image with parallax) with a new `CarouselHero` component. The new hero is a 100vh section centered on a flat-oval rotating carousel of 16 grayscale photos. The photographer's name floats inside the hollow of the ring. Users can drag the ring to spin it; clicking any photo opens a lightbox.

The exported name stays `Hero` — `App.tsx` requires zero changes.

---

## Design Decisions

| Decision | Choice | Reason |
|---|---|---|
| Perspective style | Flat oval — scale + opacity depth cues only | Minimal, editorial; matches site aesthetic |
| Photo count | 16 (NIKO_PHOTOS[0..15]) | Dense without overcrowding; all fit on ring |
| Text placement | Name centered inside the ring hollow | Ring orbits around identity |
| Click behavior | Opens lightbox | Consistent with Gallery section |
| Implementation | Pure JS + ellipse math + RAF | No new dependencies; same pattern as Gallery |

---

## Section 1 — Layout & Structure

### Section shell
```
<section class="carousel-hero">
  [oval ring — absolutely positioned cards]
  [center text — pointer-events: none]
  [bottom chrome — meta + scroll hint]
</section>
```

- Full viewport: `width: 100vw; height: 100vh`
- Background: `var(--paper)`
- `position: relative; overflow: hidden`

### Center text
- `"Niko"` — Manrope, weight 200, ~80px, color `var(--ink)`, letter-spacing 0.06em
- `"Photographer · Lisbon"` — DM Mono, ~9px, letter-spacing 0.26em, color `var(--ink-mute)`, uppercase, margin-top 10px
- Absolutely centered (`top: 50%; left: 50%; transform: translate(-50%, -50%)`)
- `pointer-events: none` — drag passes through

### Bottom chrome (inherited from current Hero)
- **Left**: "Lisbon · Worldwide" / "Est. 2016" — DM Mono 9px, `var(--ink-mute)`, uppercase
- **Center**: "Scroll" label + 28px vertical bar — DM Mono 9px, `var(--ink-mute)`
- Both at `bottom: 20px`

### Entrance animation
- Cards fade + scale in staggered by index (delay: `index * 40ms`)
- Center text: letter-by-letter reveal (same pattern as current Hero `hero__name`)
- Triggered after Intro completes (same `mounted` state flag as current Hero)

---

## Section 2 — Carousel Math & Animation

### Photo set
`NIKO_PHOTOS.slice(0, 16)` — first 16 photos from the existing catalogue. No changes to `photos.ts`.

### Ellipse geometry
```
rx = containerWidth  * 0.36   // horizontal radius (~519px @ 1440w)
ry = containerHeight * 0.27   // vertical radius   (~145px @ 100vh desktop)
```

Card positions are computed each RAF frame:
```js
for each card i of N=16:
  angle = (i / N) * 2π + rotation   // rotation is the running offset
  x = cos(angle) * rx
  y = sin(angle) * ry
  depth = sin(angle)                 // -1 (back) → +1 (front)
  scale   = 0.68 + depth * 0.32     // 0.68 → 1.00
  opacity = 0.40 + depth * 0.60     // 0.40 → 1.00
  zIndex  = round((depth + 1) * 50) // 0 → 100
```

### Card size
- Base: `70 × 92px` (portrait ratio ~1:1.31)
- Actual rendered size controlled by `scale` above

### Auto-rotation
- `rotation += 0.004` rad per frame (~60fps → ~26s per revolution)
- Runs inside a single shared `requestAnimationFrame` loop
- Pauses (`rotationPaused = true`) on `pointerdown`, resumes on `pointerup` after momentum settles

### RAF loop pattern
One `useEffect` mounts the loop; cleanup cancels it. Cards are `div` refs stored in an array; positions written via `el.style.transform` and `el.style.opacity` directly (no React re-renders inside the loop).

---

## Section 3 — Drag Control

### Pointer events
```
pointerdown → set dragging=true, capture pointer, record startX, pause auto-rotation
pointermove → if dragging: Δangle = (e.clientX - lastX) / rx; rotation += Δangle; lastX = e.clientX
              also sample velocity: vel = Δangle (smoothed)
pointerup   → set dragging=false, release pointer capture, apply momentum decay
```

### Momentum
On `pointerup`, velocity decays each frame:
```js
vel *= 0.92   // friction
rotation += vel
if (abs(vel) < 0.0001) resume auto-rotation
```

Gives a natural flick-and-coast feel. Auto-rotation resumes seamlessly once momentum dissipates.

---

## Section 4 — Lightbox

### Trigger
`onClick` on any card div → set `lightboxIndex` state to that card's index.

### Overlay
- Full-screen fixed overlay, `background: rgba(0,0,0,0.92)`, `z-index: 9000`
- Large photo centered: `max-height: 85vh; max-width: 85vw; object-fit: contain`
- Photo is grayscale (same `photoSrc()` call)
- Bottom caption: `place — year` in DM Mono, muted white

### Controls
- **Esc** → close (`lightboxIndex = null`)
- **← →** arrow keys → navigate between the 16 carousel photos in order
- Click outside photo → close

### Implementation note
Lightbox state (`lightboxIndex: number | null`) lives in `Hero.tsx` local state via `useState`. `useEffect` attaches keyboard listener while lightbox is open.

---

## Section 5 — Files Changed

| File | Change |
|---|---|
| `src/components/Hero.tsx` | Full rewrite. Same export name `Hero`. CarouselHero logic self-contained. |
| `src/index.css` | Add `.carousel-hero` section styles + `.lightbox` overlay styles |
| `src/data/photos.ts` | No change |
| `src/App.tsx` | No change |
| `src/components/Footer.tsx` | No change |

**No new npm dependencies.**

---

## Future Work (Post-Carousel)

- **Animation smoothness pass** — audit all RAF loops site-wide, eliminate jank, ensure 60fps on mid-range hardware. Review Gallery parallax, About sticky-scroll, and Hero carousel all together.
- **Overall site optimization** — code-split, image loading strategy (lazy + blur-up), reduce layout shifts, review bundle size.

These are separate tasks to be tackled after the carousel ships.

---

## Success Criteria

- 16 grayscale photos orbit in a flat oval at ~26s/revolution
- Auto-rotation pauses on drag; momentum eases out naturally on release
- Clicking any photo opens a full-screen lightbox; Esc/arrows work
- "Niko" name centered in the hollow, drag passes through it
- Entrance animation plays after Intro completes
- `App.tsx` unchanged; no new dependencies
