import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

import { EMAIL } from '../data/site';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

// Fill in real URLs here; entries without one render as plain text
// instead of a dead link.
const LINKS = {
  map:       '',
  webber:    '',
  instagram: '',
  arena:     '',
  tumblr:    '',
  subscribe: `mailto:${EMAIL}?subject=${encodeURIComponent('Newsletter — subscribe')}`,
};

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  if (!href) return <span>{children}</span>;
  const external = /^https?:/.test(href);
  return (
    <a href={href} data-cursor="link" {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}

// Last frames on the roll — printed along the film rebate like a contact sheet
const FRAMES = [21, 22, 23, 24];

export function Contact() {
  const root = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied('done');
    } catch {
      setCopied('failed');
    }
    window.setTimeout(() => setCopied('idle'), 2200);
  };

  useGSAP(() => {
    const el = root.current;
    if (!el) return;

    // Lazy images above change the page height; keep trigger positions honest
    let t = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    ro.observe(document.body);

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const split = SplitText.create(el.querySelector('.ct__title'), { type: 'words', mask: 'words' });

      // One entrance: the heading rises, details settle, the film advances in
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 65%', once: true } })
        .from(split.words, { yPercent: 115, duration: 1.2, ease: 'expo.out', stagger: 0.09 })
        .from('.ct__grid > *', { autoAlpha: 0, duration: 0.9, ease: 'power2.out', stagger: 0.07 }, '-=0.7')
        .from('.ct__film-track', { xPercent: -18, duration: 1.8, ease: 'power3.out' }, '<');

      // The address develops like a print in the tray as the section scrolls in
      gsap.fromTo('.ct__email-text',
        { filter: 'blur(14px)', color: '#d6d2c8', letterSpacing: '0.02em' },
        {
          filter: 'blur(0px)', color: '#2a2826', letterSpacing: '-0.035em', ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 20%', scrub: 0.6 },
        });
      gsap.from('.ct__arrow, .ct__copy', {
        autoAlpha: 0, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 40%', end: 'top 20%', scrub: 0.6 },
      });

      return () => split.revert();
    });

    return () => {
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, { scope: root });

  return (
    <div className="ct" ref={root} data-screen-label="04 Contact">
      <h2 className="ct__title">Get in touch.</h2>

      <div className="ct__mail">
        <a className="ct__email" href={`mailto:${EMAIL}`} data-cursor="link">
          <span className="ct__email-text">{EMAIL}</span>
          <span className="ct__arrow" aria-hidden="true">↗</span>
        </a>
        <button className="ct__copy" type="button" onClick={copy} data-cursor="link" aria-live="polite">
          {copied === 'done' ? 'Copied' : copied === 'failed' ? "Couldn't copy" : 'Copy address'}
        </button>
      </div>

      <div className="ct__grid">
        <div className="ct__intro">
          <p className="ct__lede">
            For assignments, prints and editions, or press. I read everything and reply within two days.
          </p>
          <p className="ct__avail"><span className="ct__dot" aria-hidden="true" />Booking spring and summer 2026</p>
        </div>

        <dl className="ct__col">
          <dt>Studio</dt>
          <dd>Rua do Açúcar 64<br />Lisbon, Portugal</dd>
        </dl>

        <dl className="ct__col">
          <dt>Elsewhere</dt>
          <dd>
            <ExtLink href={LINKS.instagram}>Instagram</ExtLink><br />
            <ExtLink href={LINKS.arena}>Are.na</ExtLink><br />
            <ExtLink href={LINKS.tumblr}>Tumblr</ExtLink><br />
            <ExtLink href={LINKS.subscribe}>Newsletter</ExtLink>, four times a year
          </dd>
        </dl>

        <dl className="ct__col">
          <dt>Represented by</dt>
          <dd>
            <ExtLink href={LINKS.map}>M.A.P. Agency</ExtLink>, Europe<br />
            <ExtLink href={LINKS.webber}>Webber Represents</ExtLink>, North America
          </dd>
        </dl>
      </div>

      <footer className="ct__film">
        <div className="ct__film-track">
          <span className="ct__film-brand" aria-hidden="true">NIKO 400</span>
          {FRAMES.map(n => (
            <span key={n} className="ct__film-frame" aria-hidden="true">
              <span>{n}</span><span>▸{n}A</span>
            </span>
          ))}
          <span className="ct__film-copy">© 2026 Niko Photography, hand printed in Lisbon</span>
        </div>
      </footer>
    </div>
  );
}
