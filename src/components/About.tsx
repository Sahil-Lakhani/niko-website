import { useRef, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { ABOUT_PHOTOS, photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import { Reveal, MaskHeading } from './Reveal';
import { useMediaQuery } from '../hooks/useMediaQuery';

// Below this width the image panel is hidden and About uses the linear stacked layout.
// Must match the "About: linearise sticky scroll" media query in index.css.
const ABOUT_LINEAR_QUERY = '(max-width: 900px)';

interface Slide {
  photo: Photo;
  imageLabel: string;
  numLabel: string;
  heading: string;
  lede?: string;
  bodyParagraphs?: string[];
  index?: Array<{ dt: string; dd: string }>;
}

const SLIDES: Slide[] = [
  {
    photo: ABOUT_PHOTOS.portrait,
    imageLabel: 'Leipzig, 2023',
    numLabel: 'N° 03.01',
    heading: 'About',
    lede: 'A patient observer of small light, between cities and the people who pass through them.',
  },
  {
    photo: ABOUT_PHOTOS.practice,
    imageLabel: 'Zwickau, 2024',
    numLabel: 'N° 03.02',
    heading: 'Practice',
    bodyParagraphs: [
      'Niko is a Lisbon-based photographer working across editorial, documentary and personal commissions. The work moves between continents, but is held together by a quieter habit — waiting for ordinary moments to do something honest.',
      'Shot primarily on 35mm Tri-X and a single Leica body. Prints are made by hand, in small editions, at a studio in Marvila. Available worldwide for assignments, residencies and long-form projects.',
    ],
  },
  {
    photo: ABOUT_PHOTOS.index,
    imageLabel: 'Koblenz, 2024',
    numLabel: 'N° 03.03',
    heading: 'Index',
    index: [
      { dt: 'Clients',     dd: 'The New Yorker · MONOCLE · Apartamento · Aperture · Rapha · A24' },
      { dt: 'Exhibitions', dd: 'Galeria Foco, Lisbon · ICP, New York · Photo London · Tokyo Photo Fair' },
      { dt: 'Awards',      dd: 'World Press Photo, Honourable Mention 2023 · LensCulture Portrait 2024' },
      { dt: 'Education',   dd: 'MA Photography, Royal College of Art · Ar.Co Lisbon' },
    ],
  },
];

const SCROLL_PER_SLIDE = 50; // vh needed to advance one slide
// Each slide gets SCROLL_PER_SLIDE of sticky time; +100 is the sticky element height
const SECTION_HEIGHT_VH = SLIDES.length * SCROLL_PER_SLIDE + 100;

export function About() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const isLinear = useMediaQuery(ABOUT_LINEAR_QUERY);

  useEffect(() => {
    const onScroll = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const scrolledVh = (-rect.top / window.innerHeight) * 100;
      const idx = Math.min(Math.max(0, Math.floor(scrolledVh / SCROLL_PER_SLIDE)), SLIDES.length - 1);
      setActiveSlide(idx);
    };
    // Sync once on mount too: a reload or a link to #about can land mid-section
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="about-section"
      style={{ height: `${SECTION_HEIGHT_VH}vh` } as CSSProperties}
      data-screen-label="03 About"
    >
      <div className="about-sticky">

        {/* Left — image panel */}
        <div className="about-left">
          {SLIDES.map((slide, i) => (
            <img
              key={slide.photo.file}
              className={'about-img' + (i === activeSlide ? ' is-active' : '')}
              src={photoSrc(slide.photo, 'lg')}
              style={{ objectPosition: slide.photo.pos }}
              alt=""
              loading="lazy"
              decoding="async"
            />
          ))}

          {/* image label — transitions with active slide */}
          {SLIDES.map((slide, i) => (
            <span
              key={i}
              className={'about-img-label' + (i === activeSlide ? ' is-active' : '')}
            >
              {slide.imageLabel}
            </span>
          ))}

          {/* progress dots */}
          <div className="about-dots">
            {SLIDES.map((_, i) => (
              <span
                key={i}
                className={'about-dot' + (i === activeSlide ? ' is-active' : '')}
              />
            ))}
          </div>
        </div>

        {/* Right — text slides */}
        <div className="about-right">
          {SLIDES.map((slide, i) => (
            <div
              key={i}
              className={'about-slide' + (i === activeSlide ? ' is-active' : '')}
            >
              {isLinear ? (
                <>
                  <Reveal as="div" className="about-slide__num">{slide.numLabel}</Reveal>
                  <div className="about-slide__rule reveal reveal-line" />
                  <MaskHeading as="h2" text={slide.heading} className="about-slide__heading" delayStep={110} baseDelay={80} />
                  {slide.lede && (
                    <Reveal as="p" className="about-slide__lede" delay={240}>{slide.lede}</Reveal>
                  )}
                  {slide.bodyParagraphs && (
                    <div className="about-slide__body">
                      {slide.bodyParagraphs.map((p, j) => (
                        <Reveal as="p" key={j} delay={200 + j * 130}>{p}</Reveal>
                      ))}
                    </div>
                  )}
                  {slide.index && (
                    <dl className="about-slide__index">
                      {slide.index.map((row, j) => (
                        <Reveal as="div" key={row.dt} className="about-slide__index-row" delay={160 + j * 80} variant="left">
                          <dt>{row.dt}</dt>
                          <dd>{row.dd}</dd>
                        </Reveal>
                      ))}
                    </dl>
                  )}
                </>
              ) : (
                <>
                  <div className="about-slide__num">{slide.numLabel}</div>
                  <h2 className="about-slide__heading">{slide.heading}</h2>
                  {slide.lede && (
                    <p className="about-slide__lede">{slide.lede}</p>
                  )}
                  {slide.bodyParagraphs && (
                    <div className="about-slide__body">
                      {slide.bodyParagraphs.map((p, j) => <p key={j}>{p}</p>)}
                    </div>
                  )}
                  {slide.index && (
                    <dl className="about-slide__index">
                      {slide.index.map(row => (
                        <div key={row.dt} className="about-slide__index-row">
                          <dt>{row.dt}</dt>
                          <dd>{row.dd}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </>
              )}
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
