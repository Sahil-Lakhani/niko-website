import { useEffect, useState } from 'react';

interface NavLink {
  href: string;
  label: string;
}

interface NavProps {
  center?: string;
}

const LINKS: NavLink[] = [
  { href: '/#work',    label: 'Work' },
  { href: '/gallery',  label: 'Gallery' },
  { href: '/#about',   label: 'About' },
  { href: '/#contact', label: 'Contact' },
];

/** Strip trailing slashes so "/gallery/" matches "/gallery" ("/" stays "/"). */
const normalisePath = (path: string) => path.replace(/\/+$/, '') || '/';

export function Nav({ center = 'NIKO' }: NavProps) {
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);
  const isCurrent = (href: string) =>
    !href.includes('#') && normalisePath(href) === normalisePath(window.location.pathname);

  // While the mobile menu is open: lock page scroll, close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <nav className={`nav${open ? ' nav--open' : ''}`}>
        <a className="brand" href="/">Niko</a>
        <div className="center">{center}</div>
        <div className="links">
          {LINKS.map(l => <a key={l.href} href={l.href} aria-current={isCurrent(l.href) ? 'page' : undefined}>{l.label}</a>)}
        </div>
        <button
          className="nav__hamburger"
          onClick={() => setOpen(o => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          <span />
          <span />
          <span />
        </button>
      </nav>
      <div className={`nav__overlay${open ? ' is-open' : ''}`} aria-hidden={!open} inert={!open}>
        {LINKS.map(l => <a key={l.href} href={l.href} onClick={close} aria-current={isCurrent(l.href) ? 'page' : undefined}>{l.label}</a>)}
      </div>
    </>
  );
}
