import type { ReactNode } from 'react';
import { Reveal, MaskHeading } from './Reveal';

interface InfoItem {
  dt: string;
  dd: ReactNode;
}

const INFO: InfoItem[] = [
  {
    dt: 'Studio',
    dd: <>Rua do Açúcar 64<br />Lisbon, Portugal</>,
  },
  {
    dt: 'Representation',
    dd: <>EU — <a href="#">M.A.P. Agency</a><br />NA — <a href="#">Webber Represents</a></>,
  },
  {
    dt: 'Social',
    dd: <><a href="#">Instagram</a><br /><a href="#">Are.na</a> · <a href="#">Tumblr</a></>,
  },
  {
    dt: 'Newsletter',
    dd: <><a href="#">Subscribe</a><br />A few frames, four times a year.</>,
  },
];

export function Contact() {
  return (
    <section className="contact-page" id="contact" data-screen-label="04 Contact">

      {/* Top strip */}
      <Reveal as="div" className="contact-top">
        <span className="contact-top__label">N° 04 · Niko Photography</span>
        <span className="contact-top__note">Open for commissions, editorial &amp; long-form. Replies within 48 h.</span>
      </Reveal>

      {/* Hero heading */}
      <div className="contact-hero">
        <MaskHeading
          as="h2"
          text={"Get in\ntouch."}
          delayStep={160}
          className="contact-heading"
        />
      </div>

      {/* Email + sub block */}
      <div className="contact-body">
        <div className="contact-body__left">
          <Reveal as="div" className="contact-available" delay={80}>
            <span className="pulse" />
            Available — Spring &amp; Summer 2026
          </Reveal>
          <Reveal as="a" href="mailto:hello@niko.studio" className="contact-email" delay={180}>
            hello@niko.studio
            <span className="contact-email__arrow" aria-hidden="true">↗</span>
          </Reveal>
        </div>
        <Reveal as="p" className="contact-sub" delay={280}>
          For assignments, prints &amp; editions, press inquiries, or just to send a postcard
          from somewhere good.
        </Reveal>
      </div>

      {/* Bottom info strip + footer */}
      <div className="contact-foot">
        <dl className="contact-info">
          {INFO.map((item, i) => (
            <Reveal as="div" key={item.dt} className="contact-info__item" delay={100 + i * 80}>
              <dt>{item.dt}</dt>
              <dd>{item.dd}</dd>
            </Reveal>
          ))}
        </dl>
        <div className="contact-copyright">
          © 2026 Niko Photography &nbsp;·&nbsp; Hand printed in Lisbon &nbsp;·&nbsp; Index 01 — 24
        </div>
      </div>

    </section>
  );
}
