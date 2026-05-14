# Niko Website — Session Handover

## Project Overview

A monochrome photography portfolio for **Niko**, a Lisbon-based photographer. Built as a React 19 + TypeScript SPA with Vite. The design is editorial/minimalist — off-white paper background, thin Manrope typography, DM Mono for captions and labels, grayscale images throughout.

---

## Dev Commands

```bash
npm run dev       # Start dev server (Vite HMR) — use this for local work
npm run build     # tsc -b && vite build — run before shipping
npm run lint      # ESLint across .ts/.tsx
npm run preview   # Serve the production build locally
```

**No test runner is configured.**

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | React 19 (JSX, hooks) |
| Language | TypeScript — `verbatimModuleSyntax` enabled, so all type-only imports must use `import type { ... }` |
| Bundler | Vite 8 |
| Fonts | Manrope (wght 200–500) + DM Mono (wght 300–500) — loaded via Google Fonts in `index.html` |
| Images | `picsum.photos` with stable seeds + `?grayscale` param — no local image assets for portfolio photos |
| Styling | Single global CSS file (`src/index.css`) — no CSS modules, no Tailwind |

---

## File Structure

```
src/
├── main.tsx                   # Entry — sets history.scrollRestoration='manual' + scrollTo(0,0) on load
├── App.tsx                    # Root: page layout, theme state, Tweaks panel
├── index.css                  # All global styles — single source of truth
├── App.css                    # Empty (kept for Vite compatibility)
│
├── data/
│   └── photos.ts              # Photo catalogue, NIKO_HERO, NIKO_PORTRAIT, photoSrc() helper
│
├── hooks/
│   └── useReveal.ts           # IntersectionObserver hook — adds .is-in when element enters viewport
│
└── components/
    ├── Reveal.tsx             # <Reveal> wrapper + <MaskHeading> (word-by-word mask animation)
    ├── Cursor.tsx             # Custom cursor — dot grows to "View" disc on gallery tiles
    ├── Intro.tsx              # Page-load loader — 5 bars wipe up, 000→100 counter
    ├── Nav.tsx                # Fixed top nav — mix-blend-mode: difference (always white on any bg)
    ├── ScrollCount.tsx        # Fixed bottom-right scroll progress — 000/100
    ├── Hero.tsx               # Full-bleed grayscale hero with parallax bg + letter-by-letter name
    ├── Gallery.tsx            # 5-column brutalist parallax grid + Lightbox
    ├── About.tsx              # Sticky-scroll section — left image / right text, 3 slides
    ├── Contact.tsx            # Dark-background contact page with email + info strip
    ├── Marquee.tsx            # Scrolling clients strip (placed inside gallery page-section)
    └── Footer.tsx             # Unused — footer content is now embedded inside Contact
```

---

## CSS Design System

All colours are CSS custom properties on `:root`. Three themes are available, switched by App.tsx writing properties onto `document.documentElement`.

```css
/* Default: "paper" theme */
--paper:    #ecebe6   /* page background */
--paper-2:  #e3e1da   /* card / image placeholder background */
--ink:      #2a2826   /* primary text */
--ink-soft: #4a4844   /* secondary text */
--ink-mute: #8a857c   /* labels, captions */
--line:     #00000018 /* divider lines */
--col-gap:  22px
--side-pad: 36px
```

**Contact section is hardcoded dark** (`#0d0c0a` background, `#ece9e0` text) — it does not respond to the theme switcher. This is intentional for the "last page of a book" effect.

---

## Page Structure (App.tsx)

The page is a simple vertical stack — **no scroll snapping** (was removed, free scrolling throughout).

```
<main>
  <Hero />                                        ← 100vh, grayscale full-bleed
  <section .page-section.page-section--gallery>   ← natural tall height (~1800px+)
    <Gallery />                                   ← 5 parallax columns, 25 photos
    <Marquee />                                   ← scrolling clients strip
  </section>
  <About />                                       ← 250vh sticky-scroll section (self-contained)
  <section .page-section>                         ← 100vh, dark background
    <Contact />                                   ← includes footer content
  </section>
</main>
```

**Global chrome (outside `<main>`):**
- `<Intro>` — full-screen loader, shown once on first load
- `<Cursor>` — custom cursor (hidden on mobile)
- `<Nav>` — fixed top nav
- `<ScrollCount>` — fixed bottom-right progress indicator
- Tweaks panel — bottom-right floating panel (dev tool for live adjustments)

---

## Key Component Details

### Hero (`Hero.tsx`)
- Background image from picsum seed `niko-hero-04` at 2400×1600
- Parallax on scroll: `translateY(scrollY * 0.25px)` via RAF-debounced scroll listener
- Entrance animation: image clip-wipe + letter-by-letter name reveal on mount (60ms delay)

### Gallery (`Gallery.tsx`)
- 25 photos distributed into `cols` columns (default 5) using modulo bucketing
- Parallax speeds per column: `[-0.08, 0.06, -0.12, 0.04, -0.07, 0.09, -0.05]` × `speedMul`
- Parallax is driven by the gallery section's center offset from viewport center
- Each tile is an individual `IntersectionObserver` target (`.tile.reveal → .is-in`)
- **Lightbox**: click any tile → full-screen overlay; ← → arrow keys + Esc to navigate/close
- `TileItem` sub-component handles its own observer to avoid stale closure issues

### About (`About.tsx`)
- **Sticky-scroll pattern**: section is `250vh` tall, inner `.about-sticky` is `position: sticky; top: 0; height: 100vh`
- Scroll detection formula:
  ```js
  const SCROLL_PER_SLIDE = 50;         // vh to advance one slide
  const SECTION_HEIGHT_VH = SLIDES.length * SCROLL_PER_SLIDE + 100; // = 250vh
  // Detection:
  const scrolledVh = (-rect.top / window.innerHeight) * 100;
  const idx = Math.floor(scrolledVh / SCROLL_PER_SLIDE);  // clamped 0–2
  ```
- **Why `SLIDES.length * 50 + 100` not `(SLIDES.length-1) * 50 + 100`**: The sticky phase lasts `section_height - sticky_height = 250 - 100 = 150vh`. Each of 3 slides gets exactly 50vh. The previous formula gave the last slide 0vh (bug that was fixed).
- 3 slides: About (portrait) → Practice (Paris street) → Index (Rome, clients/awards)
- Left image: opacity crossfade (0.9s). Right text: fade + translateY (0.7s)
- Progress dots on the left edge

### Contact (`Contact.tsx`)
- Dark section (`#0d0c0a` background) — hardcoded, not affected by theme switcher
- Layout: flex column — top meta strip → hero heading (flex: 1) → email+sub row → 4-column info grid → copyright line
- `<Footer>` component is **not used** — its content (© line, "Hand printed in Lisbon") is embedded directly in Contact
- Email hover: animated underline (`width: 0 → 100%`) + arrow diagonal shift
- `MaskHeading` used for "Get in / touch." word-reveal animation

### Reveal system (`Reveal.tsx` + `useReveal.ts`)
- `useReveal(ref, { delay, threshold, once })` — attaches an IntersectionObserver that adds `.is-in`
- `<Reveal as="div" delay={200}>` — generic fade-up reveal
- `<MaskHeading text="word word" delayStep={90}>` — splits text into words, each wrapped in `.reveal-mask > span`. Words slide up from behind their container.
- CSS classes: `.reveal` (fade+lift), `.reveal-mask` (word mask), `.reveal-clip` (top→bottom clip), `.reveal-line` (scaleX)

---

## Tweaks Panel (App.tsx — bottom of file)

A floating dev panel (bottom-right). Contains:
- **Gallery columns**: 3–7 (default 5)
- **Parallax speed**: 0–2.5× (default 1.0)
- **Palette**: paper / white / dark — writes CSS vars to `document.documentElement`
- **Custom cursor**: toggle
- **Intro animation**: toggle (disabling skips the loader)

All state lives in `App.tsx`. Components receive values as props.

---

## Scroll Behaviour

- **No scroll snapping** — removed entirely. Free native scroll.
- **Scroll restoration disabled** in `main.tsx`:
  ```ts
  history.scrollRestoration = 'manual'
  window.scrollTo(0, 0)
  ```
  This prevents the browser from jumping to mid-page on refresh.

---

## TypeScript Gotchas

1. **`verbatimModuleSyntax`** — any React type (`CSSProperties`, `ReactNode`, `ElementType`, `RefObject`) must be imported with `import type { ... }`, not plain `import { ... }`.
2. **Generic TSX components** — `function Foo<T>` in a `.tsx` file needs `T extends string` or similar constraint to avoid the parser treating `<T>` as JSX.
3. **CSS custom properties in inline styles** — use `style={{ '--p': value } as CSSProperties}` to silence TS errors on non-standard properties.

---

## Known Limitations / Future Work

- **No real images** — all photos are `picsum.photos` placeholders with stable seeds. To use real photos, update `src/data/photos.ts` and change the `seed` values to real URLs (set `grayscale = false` in `photoSrc()` if needed).
- **Footer component exists but is unused** — `src/components/Footer.tsx` is still in the file system. Footer content was moved into `Contact.tsx`. The import in `App.tsx` can be removed if `Footer` is fully deleted.
- **No routing** — single page, anchor links only (`#work`, `#about`, `#contact`)
- **No contact form** — email is a `mailto:` link
- **Tweaks panel is dev-only** — should be hidden or removed before a real production deployment
- **Mobile layout** — basic responsive CSS exists but the site is primarily designed for desktop

---

## Design Decisions Made This Session

| Decision | Reason |
|---|---|
| Scroll snapping removed | Felt too rigid; free scroll is more natural with the varied section heights |
| About section is 250vh tall | Sticky-scroll pattern — each of 3 slides needs 50vh of scroll time. Formula: `N * 50 + 100` |
| Contact uses hardcoded dark theme | Creates a "final page of a book" moment — strong visual contrast from rest of site |
| Footer merged into Contact | Avoided a thin orphaned strip after the Contact section |
| `history.scrollRestoration = 'manual'` in main.tsx | Prevents browser restoring scroll position on page refresh |
| Gallery is `page-section--gallery` (no fixed height) | Columns need vertical room for parallax movement |
