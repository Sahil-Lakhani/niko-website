import { useEffect } from 'react';
import { Cursor } from './components/Cursor';
import { Nav } from './components/Nav';
import { ScrollCount } from './components/ScrollCount';
import { Hero } from './components/Hero';
import { Gallery } from './components/Gallery';
import { GalleryMobile } from './components/GalleryMobile';
import { Marquee } from './components/Marquee';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { useIsMobile } from './hooks/useIsMobile';

const PAPER_THEME: Record<string, string> = {
  '--paper':    '#ecebe6',
  '--paper-2':  '#e3e1da',
  '--ink':      '#2a2826',
  '--ink-soft': '#4a4844',
  '--ink-mute': '#8a857c',
  '--line':     '#00000018',
};

export default function App() {
  const isMobile = useIsMobile();

  useEffect(() => {
    const r = document.documentElement;
    Object.entries(PAPER_THEME).forEach(([k, v]) => r.style.setProperty(k, v));
  }, []);

  return (
    <>
      <Cursor enabled={!isMobile} />
      <Nav />
      {!isMobile && <ScrollCount />}

      <main>
        <Hero />

        <section className="page-section page-section--gallery" id="work">
          {isMobile ? <GalleryMobile /> : <Gallery cols={5} speedMul={1.8} />}
          <Marquee />
        </section>

        <About />

        <section className="page-section" id="contact">
          <Contact />
        </section>
      </main>
    </>
  );
}
