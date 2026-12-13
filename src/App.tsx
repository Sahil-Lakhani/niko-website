import { useEffect } from 'react';
import { Cursor } from './components/Cursor';
import { Nav } from './components/Nav';
import { ScrollCount } from './components/ScrollCount';
import { Hero } from './components/Hero';
import { Gallery } from './components/Gallery';
import { GalleryMobile } from './components/GalleryMobile';
import { GalleryPage } from './components/GalleryPage';
import { Marquee } from './components/Marquee';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { OrderBar } from './components/OrderBar';
import { PrintPicker } from './components/PrintPicker';
import { useIsMobile } from './hooks/useIsMobile';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useRoute } from './hooks/useRoute';

/**
 * Scroll to a section (or a saved offset) and keep correcting for ~1.5s while
 * lazy images above it load and shift the layout. Stops as soon as the user
 * scrolls themselves.
 */
function settleScroll(getY: () => number | null) {
  let raf = 0;
  const until = performance.now() + 1500;
  const stop = () => {
    cancelAnimationFrame(raf);
    ['wheel', 'touchstart', 'keydown'].forEach(ev => window.removeEventListener(ev, stop));
  };
  const tick = () => {
    const y = getY();
    if (y !== null && Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
    if (performance.now() < until) raf = requestAnimationFrame(tick);
    else stop();
  };
  ['wheel', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, stop, { passive: true }));
  tick();
  return stop;
}

export default function App() {
  const isMobile = useIsMobile();
  const route = useRoute();
  const isGallery = route.path === '/gallery';
  const isNotFound = route.path !== '/' && !isGallery;
  const isNarrow = useMediaQuery('(max-width: 1000px)');

  useEffect(() => {
    document.title = isNotFound ? 'Page not found — Niko'
      : isGallery ? 'Gallery — Niko' : 'Niko — Photographer';
  }, [isGallery, isNotFound]);

  // Back/forward restores the saved offset; a link to a section jumps to it;
  // anything else lands at the top.
  useEffect(() => {
    if (route.pop && route.scrollY !== undefined) {
      const y = route.scrollY;
      return settleScroll(() => y);
    }
    const id = isGallery ? '' : decodeURIComponent(route.hash.replace(/^#/, ''));
    if (!id) {
      window.scrollTo(0, 0);
      return;
    }
    return settleScroll(() => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top + window.scrollY : null;
    });
  }, [route, isGallery]);

  if (isNotFound) {
    return (
      <>
        <Cursor enabled={!isMobile} />
        <Nav />
        <main className="not-found">
          <h1 className="not-found__title">Page not found</h1>
          <a className="not-found__link" href="/">Back to home</a>
        </main>
      </>
    );
  }

  if (isGallery) {
    return (
      <>
        <Cursor enabled={!isMobile} />
        <Nav center="Gallery" />
        <main>
          <GalleryPage />
        </main>
        <OrderBar />
        <PrintPicker />
      </>
    );
  }

  return (
    <>
      <Cursor enabled={!isMobile} />
      <Nav />
      {!isMobile && <ScrollCount />}

      <main>
        <Hero />

        <section className="page-section page-section--gallery" id="work">
          {isMobile ? <GalleryMobile /> : <Gallery cols={isNarrow ? 3 : 5} speedMul={1.8} />}
          <Marquee />
        </section>

        <About />

        <section className="page-section page-section--contact" id="contact">
          <Contact />
        </section>
      </main>
      <OrderBar />
      <PrintPicker />
    </>
  );
}
