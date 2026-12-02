# Niko Website — Handover

A film-photography portfolio for **Niko**, built as a place you walk through rather than a page you scroll.
React 19 + TypeScript + Vite 8, no 3D library: the hall is plain CSS 3D transforms.

```bash
npm run dev       # Vite dev server
npm run build     # tsc -b && vite build
npm run lint      # ESLint
npm run preview   # serve the build
```

## The idea: the long hall

The home page is a dark gallery corridor. The 16 prints hang on alternating walls, each under a pool of warm light.

- **Scroll, drag, swipe or ↑ ↓** walks you down the hall (inertia on drag). **← →** and the glass arrows jump print to print; the rail of ticks at the bottom is a map you can click.
- **First click** on a print steps up to it (camera turns to face the wall). **Second click** opens its print page. **Esc** or clicking away steps back.
- The opened image **lifts out of the wall into the print page** (View Transitions API, `view-transition-name: print-photo`), and going back drops it into the same frame, facing it.
- Every 3D view has a flat equivalent: **Walk | Grid | List** toggle, and a skip link to the list.

## Rooms (routes)

| Path | File | What it is |
|---|---|---|
| `/` | `pages/HallPage.tsx` + `hall/Hall.tsx` | The walk-through hall, overlay chrome, newsletter card |
| `/gallery` (`?view=list`) | `pages/IndexPage.tsx` | All prints as a grid or list, series filter chips |
| `/print/NN` | `pages/PrintPage.tsx` | One print: sticky image, size/paper chips, add to selection, neighbours |
| `/info` (`#contact`) | `pages/InfoPage.tsx` | About, practice, index, clients reel, contact |
| anything else | `pages/NotFound.tsx` | "Nothing hangs here" |

Old one-page links still work: `/#work` → `/gallery`, `/#about` → `/info`, `/#contact` → `/info#contact`.

## Where things live

```
src/
  hall/geometry.ts     scene units: corridor width, bay length, where each print hangs
  hall/Hall.tsx        the 3D scene + camera loop (wheel, drag, keys, intro fly-in, culling, fog)
  hooks/useRoute.ts    tiny History router; wraps every route change in a view transition
  hooks/useReveal.ts   data-reveal → data-shown on scroll (CSS does the motion)
  state/memory.ts      what survives route changes: where you stood in the hall, which photo is "lifted"
  state/lift.ts        click handler that carries a thumbnail into the print page
  ui/                  Header, CursorTip (verb pill), GlassButton, SegToggle, Chip, Search (Ctrl/⌘ K), Newsletter
  order/               selection store (+ size/paper per print), drawer open state, Web3Forms / mailto sending
  data/photos.ts       the photo catalogue (captions are placeholders)
  data/prints.ts       print sizes, papers, edition text (PLACEHOLDERS — edit to the real offer)
  styles/tokens.css    colours, type, spacing, motion tokens
  styles/motion.css    view transitions, reveal-on-scroll, keyframes
  styles/hall.css      the corridor and its overlay
  index.css            base, header, shared components, flat pages, search, drawer
```

## Design system

- **Palette:** warm near-black `#0e0d0b` and off-white `#f2f0ea`; everything else is `color-mix` of those. One accent, safelight red `#e4572e` (current print on the rail, selection count, selected state).
- **Three voices:** Newsreader (serif body, nav, titles in lists), Big Shoulders Display (uppercase display: room titles, CTAs, chips), DM Mono at 11px / .14em tracking (kickers, hints, labels).
- **Motion:** 160 / 320 / 640 ms only (longer for reveals and the arrival), one ease `cubic-bezier(.22,1,.36,1)`.
- **Arrival:** black → hall fades in while the camera flies in from outside the door → header, then where-you-are, arrows, hints → newsletter card a few seconds later.

## Gotchas

- In `Hall.tsx`, scene elements use `transform-origin: 0 0` and are positioned with `translate3d(x,y,z) rotate… translate(-50%,-50%)`. Without the origin reset every element is offset by half its size.
- Prints are painted flat **inside** their wall element (not as separate 3D planes) so they can never depth-sort behind the wall.
- Never put `opacity` or `filter` on `.hall__world` or `.hall__bay`: it flattens the 3D. The arrival fade is a separate veil on top.
- `prefers-reduced-motion`: no fly-in, view transitions take 1ms, reveals show at once, the clients reel stops.
- `verbatimModuleSyntax` is on: type-only imports must use `import type`.

## Still placeholder

Photo captions (`data/photos.ts`), print sizes/papers/edition (`data/prints.ts`), the About/Contact copy and social links (`pages/InfoPage.tsx`). Newsletter and orders use Web3Forms when `VITE_WEB3FORMS_KEY` is set, otherwise they open a pre-filled email.
