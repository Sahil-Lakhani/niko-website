import { useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { ABOUT_PHOTOS, photoSrc } from '../data/photos';
import { EMAIL } from '../data/site';
import { useReveal } from '../hooks/useReveal';

// Fill in real URLs here; entries without one render as plain text.
const LINKS = {
  map: '',
  webber: '',
  instagram: '',
  arena: '',
  tumblr: '',
  subscribe: `mailto:${EMAIL}?subject=${encodeURIComponent('Newsletter — subscribe')}`,
};

const CLIENTS = ['The New Yorker', 'MONOCLE', 'Apartamento', 'Aperture', 'Rapha', 'A24', 'Wallpaper*', 'Kinfolk', 'Cereal', 'Foam Magazine'];

const INDEX = [
  { dt: 'Clients', dd: 'The New Yorker · MONOCLE · Apartamento · Aperture · Rapha · A24' },
  { dt: 'Exhibitions', dd: 'Galeria Foco, Lisbon · ICP, New York · Photo London · Tokyo Photo Fair' },
  { dt: 'Awards', dd: 'World Press Photo, Honourable Mention 2023 · LensCulture Portrait 2024' },
  { dt: 'Education', dd: 'MA Photography, Royal College of Art · Ar.Co Lisbon' },
];

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  if (!href) return <span>{children}</span>;
  const external = /^https?:/.test(href);
  return <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
}

const d = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties;

export function InfoPage() {
  const root = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle');
  useReveal(root);

  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); setCopied('done'); }
    catch { setCopied('failed'); }
    window.setTimeout(() => setCopied('idle'), 2200);
  };

  return (
    <div className="page info" ref={root}>
      <section className="info__hero">
        <p className="kicker" data-reveal>Who hangs these</p>
        <h1 className="info__name" aria-label="Niko">
          {'Niko'.split('').map((ch, k) => (
            <span key={k} className="focus-in" data-reveal style={d(120 + k * 110)} aria-hidden="true">{ch}</span>
          ))}
        </h1>
        <p className="info__lede" data-reveal style={d(520)}>
          A patient observer of small light, between cities and the people who pass through them.
        </p>
        <figure className="info__portrait" data-reveal style={d(300)}>
          <img src={photoSrc(ABOUT_PHOTOS.portrait, 'lg')} alt="Leipzig, 2023" loading="lazy" />
          <figcaption className="kicker">Leipzig, 2023</figcaption>
        </figure>
      </section>

      <section className="info__block">
        <div className="rule" data-reveal />
        <p className="kicker" data-reveal>N° 01</p>
        <h2 className="section-title" data-reveal style={d(60)}>Practice</h2>
        <div className="info__body">
          <p data-reveal style={d(120)}>
            Niko is a Lisbon-based photographer working across editorial, documentary and personal commissions. The work moves between continents, but is held together by a quieter habit — waiting for ordinary moments to do something honest.
          </p>
          <p data-reveal style={d(200)}>
            Shot primarily on 35mm Tri-X and a single Leica body. Prints are made by hand, in small editions, at a studio in Marvila. Available worldwide for assignments, residencies and long-form projects.
          </p>
        </div>
      </section>

      <section className="info__block">
        <div className="rule" data-reveal />
        <p className="kicker" data-reveal>N° 02</p>
        <h2 className="section-title" data-reveal style={d(60)}>Index</h2>
        <dl className="info__index">
          {INDEX.map((row, k) => (
            <div key={row.dt} className="info__index-row" data-reveal style={d(k * 70)}>
              <dt className="kicker">{row.dt}</dt>
              <dd>{row.dd}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="reel" aria-label="Clients">
        <span className="reel__corner reel__corner--tl" aria-hidden="true" />
        <span className="reel__corner reel__corner--tr" aria-hidden="true" />
        <span className="reel__corner reel__corner--bl" aria-hidden="true" />
        <span className="reel__corner reel__corner--br" aria-hidden="true" />
        <div className="reel__track">
          {[0, 1].map(r => (
            <span key={r} className="reel__set" aria-hidden={r === 1 || undefined}>
              {CLIENTS.map(c => <span key={c} className="reel__item">{c}</span>)}
            </span>
          ))}
        </div>
      </section>

      <section className="contact" id="contact">
        <p className="kicker" data-reveal>The door is open</p>
        <h2 className="contact__cta cta-rise" data-reveal>Get in touch</h2>

        <div className="contact__mail" data-reveal style={d(160)}>
          <a className="contact__email" href={`mailto:${EMAIL}`} data-tip="Write to Niko">
            {EMAIL} <span aria-hidden="true">↗</span>
          </a>
          <button className="pill pill--ghost" type="button" onClick={copy} aria-live="polite">
            {copied === 'done' ? 'Copied' : copied === 'failed' ? "Couldn't copy" : 'Copy address'}
          </button>
        </div>

        <div className="contact__grid">
          <div data-reveal style={d(0)}>
            <p className="contact__lede">For assignments, prints and editions, or press. I read everything and reply within two days.</p>
            <p className="contact__avail kicker"><span className="live-dot" aria-hidden="true" />Booking spring and summer 2026</p>
          </div>
          <dl data-reveal style={d(80)}>
            <dt className="kicker">Studio</dt>
            <dd>Rua do Açúcar 64<br />Lisbon, Portugal</dd>
          </dl>
          <dl data-reveal style={d(160)}>
            <dt className="kicker">Elsewhere</dt>
            <dd>
              <ExtLink href={LINKS.instagram}>Instagram</ExtLink><br />
              <ExtLink href={LINKS.arena}>Are.na</ExtLink><br />
              <ExtLink href={LINKS.tumblr}>Tumblr</ExtLink><br />
              <ExtLink href={LINKS.subscribe}>Newsletter</ExtLink>, four times a year
            </dd>
          </dl>
          <dl data-reveal style={d(240)}>
            <dt className="kicker">Represented by</dt>
            <dd>
              <ExtLink href={LINKS.map}>M.A.P. Agency</ExtLink>, Europe<br />
              <ExtLink href={LINKS.webber}>Webber Represents</ExtLink>, North America
            </dd>
          </dl>
        </div>
      </section>

      <footer className="site-foot kicker">
        <span>© 2026 Niko Photography</span>
        <span>Hand printed in Lisbon</span>
        <a href="/">Back to the hall ↑</a>
      </footer>
    </div>
  );
}
