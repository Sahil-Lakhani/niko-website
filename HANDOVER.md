# Niko Website — Handover

**Last updated:** 2026-12-12

A monochrome photography portfolio for Niko, a Lisbon-based photographer. React 19 + TypeScript SPA built with Vite 8. Real film photographs live in `public/photos`. Visitors can browse, view full-size, and build a print order that is emailed to the studio.

---

## Commands

```bash
npm install
npm run dev       # Vite dev server with HMR
npm run build     # tsc -b && vite build (run before shipping)
npm run lint      # ESLint over .ts/.tsx
npm run preview   # Serve the production build locally
```

No test runner is configured.

## Environment

Copy `.env.example` to `.env.local` and set `VITE_WEB3FORMS_KEY` to a Web3Forms access key. The key is read at build time. Without it, the order form is disabled and the panel says ordering is temporarily unavailable. The name must start with `VITE_`, or Vite won't expose it to the page. Never commit `.env.local`.

## Stack

| Layer | Choice |
|---|---|
| UI | React 19, TypeScript (`verbatimModuleSyntax`: use `import type` for type-only imports) |
| Build | Vite 8, `@vitejs/plugin-react` |
| Animation | GSAP 3 with ScrollTrigger and SplitText, `@gsap/react` (Contact section) |
| Styling | One global stylesheet, `src/index.css`. No CSS modules, no Tailwind |
| Fonts | Manrope and DM Mono, loaded from Google Fonts in `index.html` |
| Hosting | Vercel (`vercel.json`) and Netlify-style `public/_redirects`, both rewriting all paths to `/index.html` |

No backend. The only external service is Web3Forms, which receives order submissions.

## Structure

```
index.html                 Fonts, favicon, inline scrollRestoration script (see below)
public/photos/*.jpg        Full-size images, 1600px long edge (lightbox, stage)
public/photos/sm/*.jpg     Thumbnails, 800px long edge (grids, carousels)
src/
├── main.tsx               Mounts <App/> in StrictMode; sets scrollRestoration='manual'
├── App.tsx                Router switch: home, /gallery, or 404. Scroll restore logic
├── index.css              All styles
├── data/
│   ├── photos.ts          Photo catalogue, categories, carousel subsets, photoSrc()
│   └── site.ts            EMAIL (studio address)
├── hooks/
│   ├── useRoute.ts        History-API router (pushState on same-origin "/" links)
│   ├── useIsMobile.ts     (max-width: 767px), matches the CSS breakpoint
│   ├── useMediaQuery.ts   Generic media query hook
│   ├── useModal.ts        Shared modal stack: top dialog gets keys, scroll lock
│   └── useReveal.ts       IntersectionObserver reveal (adds .is-in)
├── order/
│   ├── options.ts         Print sizes, resolutions, quantity limits, labels
│   ├── selection.ts       Order store (useSyncExternalStore) + localStorage
│   └── sendOrder.ts       Builds subject/body, Web3Forms POST
└── components/
    ├── Nav.tsx            Fixed nav, hamburger on mobile, active link state
    ├── Cursor.tsx         Custom cursor (desktop only)
    ├── ScrollCount.tsx    Fixed scroll progress counter (desktop home only)
    ├── Hero.tsx           Chooses Carousel3D (desktop) or MobileHeroCarousel
    ├── Carousel3D.tsx     3D rotating carousel of portrait photos
    ├── MobileHeroCarousel.tsx  Touch slideshow of portrait photos
    ├── Gallery.tsx        Desktop masonry parallax grid (5 cols, 3 under 1000px)
    ├── GalleryMobile.tsx  Mobile gallery list
    ├── Lightbox.tsx       Full-screen viewer (arrows, swipe, Esc)
    ├── SelectButton.tsx   The "+" button on each photo (opens PrintPicker)
    ├── Marquee.tsx        Scrolling strip inside the gallery section
    ├── About.tsx          Sticky-scroll section, 3 slides
    ├── Contact.tsx        Dark GSAP-animated contact section
    ├── Reveal.tsx         <Reveal> and <MaskHeading> wrappers
    ├── GalleryPage.tsx    /gallery: category filter + full grid + viewer
    ├── PrintPicker.tsx    Modal: size, resolution, quantity; also exports QtyStepper
    ├── OrderBar.tsx       Bottom pill showing print count, opens OrderPanel
    └── OrderPanel.tsx     Editable order list, customer form, send
```

`src/App.css` and `src/components/Footer.tsx` are not present in the current structure. Do not reintroduce them without a reason.

## Routing

`useRoute` is a minimal History-API router. There are two real routes:

- `/` — home: Hero, Work (gallery), About, Contact
- `/gallery` — full gallery page with category filter
- anything else — "Page not found"

Nav links use `/#work`, `/gallery`, `/#about`, `/#contact`. Same-origin `/` links are intercepted and handled without a reload. Legacy `#/gallery` URLs are rewritten to `/gallery`.

Scroll handling in `App.tsx`:
- Back/forward restores the offset saved in `history.state.scrollY`.
- A hash link scrolls to the section and keeps correcting for about 1.5s while lazy images load. The correction stops as soon as the user scrolls, wheels, or presses a key.
- Otherwise the page goes to top.

Document titles are set per route.

## Home Page Layout

```
<Hero />                              100vh. 3D carousel (desktop) or slideshow (mobile)
<section #work>                       Gallery (desktop masonry or mobile list) + Marquee
<About />                             250vh sticky-scroll, 3 slides
<section #contact>                    Contact (dark theme, hardcoded colours)
<OrderBar />, <PrintPicker />         Global overlays
```

Mobile (under 768px) uses `GalleryMobile` and `MobileHeroCarousel`. The desktop cursor and scroll counter are hidden on mobile.

### Hero
- Desktop: `Carousel3D` uses `HERO_PHOTOS`, the portrait-oriented photos (height ≥ width).
- Mobile: `MobileHeroCarousel` uses `MOBILE_HERO_PHOTOS`, a hand-picked list of portrait frames that crop well full-bleed.

### Gallery (desktop)
- Photos from `NIKO_PHOTOS` are placed into the currently shortest column (estimated by height), with parallax speeds per column scaled by the `speedMul` prop (1.8 on home).
- Each tile reveals as it enters the viewport.
- Click a tile to open `Lightbox` (full-size `lg` image; arrow keys and Esc).
- Each tile has the "+" `SelectButton`.

### About
A 250vh section where the inner block is sticky. Scroll position maps to one of three slides (portrait, practice, index), 50vh each. Images crossfade; text fades and slides. Formula: `SLIDES.length * 50 + 100` vh. Progress dots sit on the left edge.

### Contact
Hardcoded dark background, independent of any theme. Uses GSAP ScrollTrigger and SplitText through `@gsap/react`. The email link is `mailto:EMAIL`. Social, agency, and newsletter links are in a grid. `ScrollTrigger.refresh()` runs after load so the triggers align with late-loading images.

## Print Order Flow

This is the main piece of custom functionality.

1. **Add.** The "+" button on any photo (home gallery, lightbox, /gallery) calls `openPicker(file)`. `PrintPicker` opens as a modal.
2. **Configure.** The picker has:
   - Size, chosen by long edge in cm (20, 30, 40, 50, 70, 100). The short edge is computed from the photo's aspect ratio. Both cm and inches are shown.
   - Resolution: Standard (150 dpi), High (300 dpi, default), or Maximum (full-res scan).
   - Quantity from 1 to 25.
3. **Store.** `addItem` in `order/selection.ts` adds a line item. An identical line (same photo, size, and resolution) increases its quantity instead. Items are saved to localStorage under key **`niko-order-v2`**. Items saved under the older key `niko-order` are migrated once. Other tabs sync via the `storage` event.
4. **Summarise.** `OrderBar` shows a pill with the total print count. Clicking it opens `OrderPanel`.
5. **Review.** In `OrderPanel` each line is editable: size, resolution, quantity, or remove. Lines are sorted by photo number. The customer can add name, email, and note.
6. **Send.** When `VITE_WEB3FORMS_KEY` is set, `sendOrder` POSTs to `https://api.web3forms.com/submit`. Subject:
   `Order a print — N prints (N° 02, 07, …)`
   The body lists, per line: image file name, photo number, place and year, size (cm and inches), resolution, and quantity. There is a hidden honeypot field `botcheck`.
   Without the key, the panel shows "Ordering is temporarily unavailable" instead of the form. On a failed send the panel offers Retry.

Order state is shared through a module-level store with no provider. Modals use `useModal`, which keeps a stack so Escape closes only the top dialog, and keeps page scroll locked until the last one closes.

## Scroll Restoration (important)

`index.html` contains an inline script, `history.scrollRestoration = 'manual'`, which must run before any module. GSAP's ScrollTrigger reads this value when it loads and writes it back on every refresh, so setting it later can be overwritten. `main.tsx` sets it again and scrolls to top on load. Do not remove either without testing refresh and back/forward.

## Where to Edit Things

| What | File |
|---|---|
| Photo captions (place, year, camera, film, category), add/remove photos | `src/data/photos.ts` (`NIKO_PHOTOS`) |
| Photo files | `public/photos/NN.jpg` (1600px) and `public/photos/sm/NN.jpg` (800px). Same file name in both |
| Carousel and About photos | `HERO_PHOTOS` and `MOBILE_HERO_PHOTOS` in `photos.ts`; `ABOUT_PHOTOS` |
| Print sizes, resolutions, quantity limits, default size/resolution | `src/order/options.ts` |
| Studio email (contact, order fallback) | `src/data/site.ts` (`EMAIL`) |
| Web3Forms key | `.env.local`: `VITE_WEB3FORMS_KEY` (rebuild after changing) |
| Contact social links, agency links | `LINKS` in `src/components/Contact.tsx` |
| Nav links | `LINKS` in `src/components/Nav.tsx` |
| Colours and layout | CSS custom properties at the top of `src/index.css` |

Adding a photo: put both sizes in `public/photos` and `public/photos/sm` with the next two-digit name, then add an entry to `NIKO_PHOTOS`. Photo numbers are the 1-based position in that array, so inserting in the middle renumbers later photos. The numbers appear on tiles and in order emails, so check that existing customers are not confused.

## Deployment Notes

- Build with `npm run build`, output in `dist/`.
- `vercel.json` rewrites all paths to `/index.html` so `/gallery` works on refresh. `public/_redirects` does the same for Netlify-style hosts.
- Set `VITE_WEB3FORMS_KEY` in the host's environment settings before building. Vite inlines it, so it is visible in the client bundle. Web3Forms keys are designed to be public, but restrict the key to the studio's address in the Web3Forms dashboard.

## Known Limitations

- No backend. Orders depend on Web3Forms. The site shows no prices; the panel tells customers that Niko replies by email with prices and delivery.
- Captions in `photos.ts` are placeholders, marked as such in the source.
- No test runner.
- The `docs/superpowers/` folder holds planning notes, not current behaviour. Trust this file and the source over those documents.

## TypeScript and Lint Gotchas

1. `verbatimModuleSyntax`: React types must be imported with `import type`.
2. `erasableSyntaxOnly`: no `enum` or `namespace`.
3. `noUnusedLocals` and `noUnusedParameters` are on. `npm run build` fails on unused code.
4. Custom CSS properties in inline styles need `as CSSProperties`.
5. ESLint enforces `react-hooks` and `react-refresh` rules. Keep component files exporting only components where possible.
