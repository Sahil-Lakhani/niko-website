# 3D Carousel Hero — Design Spec

**Date:** 2026-05-15  
**Status:** Approved

---

## Summary

Replace the current full-screen parallax image in `Hero.tsx` with a 3D circular carousel. Keep all existing text overlays (name, meta, index, scroll indicator). Change the hero background from dark (`#111`) to the site's paper tone (`var(--paper)`).

---

## What Changes

### Hero background
- Remove `hero__img` (parallax background image div) and `hero__shade` (gradient overlay).
- Set `.hero { background: var(--paper); }` — the light `#ecebe6` tone already used site-wide.
- All existing text overlays (`hero__name`, `hero__meta`, `hero__index`, `hero__scroll`) are kept as-is, but their colours flip to ink tones since the background is now light.

### New carousel component
A new `Carousel3D` component is added and rendered inside `.hero`, filling the full section.

---

## Carousel3D Component

**File:** `src/components/Carousel3D.tsx`

### Layout
- A `perspective: 1100px` scene fills the hero absolutely (`position: absolute; inset: 0`).
- A zero-size `transform-style: preserve-3d` ring sits at the centre.
- Each card is positioned via CSS 3D: `rotateY(angle) translateZ(radius)`.
- **Radius:** `520px`
- **Card size:** `180 × 252 px` (uniform for all cards, `object-fit: cover`).
- **Cards shown:** 15 photos from the existing `NIKO_PHOTOS` array in `photos.ts`.

### 3D Math
- `N = 15` cards; `STEP = 360 / 15 = 24°` per card.
- Each card's Y-rotation: `angle_i = i × STEP − rotation`.
- Cards with `|dist| > 105°` from front are hidden (`visibility: hidden`) for performance.
- `dist = min(norm, 360 − norm)` where `norm = ((angle % 360) + 360) % 360`.
- Scale: `1 − (dist/105) × 0.22` (center = 1.0, edges ≈ 0.78).
- Opacity: `1 − (dist/105) × 0.5` (center = 1.0, edges ≈ 0.5).

### Auto-spin
- `requestAnimationFrame` loop increments `rotation` by `0.025°/frame` (~1.5°/sec at 60fps).
- Pauses on `pointerdown`; resumes 1.8 s after `pointerup` (unless a card is expanded).

### Drag
- `pointerdown` captures the pointer and records `dragStartX` and `dragStartRot`.
- `pointermove` delta: `rotation = dragStartRot − (clientX − dragStartX) × 0.28`.
- `pointerup` calculates `velocity = −lastDx × 0.28`; velocity decays at `×0.93/frame`.

### Click — expand/focus
1. Clicking a **non-centre card** smoothly animates `rotation` to bring that card to front (spring lerp `diff × 0.1` per frame).
2. Clicking the **centre card** toggles expanded state:
   - **Expanded:** card scales to `1.28×`, others fade to `opacity 0.22`, auto-spin pauses.
   - **Collapsed:** returns to normal state, auto-spin resumes.
3. No modal, no lightbox — the carousel stays on screen the whole time.

---

## Text Overlays (unchanged in structure, colour updated)

| Element | Position | Change |
|---|---|---|
| `hero__name` (NIKO letters) | bottom-left, large | Colour stays `--ink` (already dark) |
| `hero__meta` (Photographer / Lisbon / 2016) | bottom-left above name | Change from `#f0eee9cc` to `var(--ink-soft)` |
| `hero__index` (N° 01 — Selected Works) | top-right | Change from light to `var(--ink-mute)` |
| `hero__scroll` (Scroll + bar) | bottom-right | Change from light to `var(--ink-mute)` |

---

## CSS Changes in `index.css`

```css
/* Before */
.hero { background: #111; }

/* After */
.hero { background: var(--paper); }
```

Remove `.hero__img` and `.hero__shade` blocks entirely.  
Add `.hero__carousel` positioning block (absolute, inset 0, z-index 0).

---

## Files Touched

| File | Change |
|---|---|
| `src/components/Hero.tsx` | Remove img/shade divs; render `<Carousel3D>`; update text colours |
| `src/components/Carousel3D.tsx` | New file |
| `src/index.css` | `.hero` background, remove `hero__img`/`hero__shade` rules, add `hero__carousel` |

---

## Out of Scope

- No lightbox / fullscreen photo view (deferred).
- No mobile touch-specific handling beyond pointer events (pointer events cover touch).
- No lazy-load shimmer; browser-native `loading="lazy"` on `<img>` tags is sufficient.
