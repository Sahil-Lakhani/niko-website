import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useSelection } from '../order/selection';
import { openOrder } from '../order/panel';
import { openSearch } from './searchStore';

const LINKS = [
  { href: '/', label: 'The hall', match: (p: string) => p === '/' },
  { href: '/gallery', label: 'Index', match: (p: string) => p === '/gallery' || p.startsWith('/print') },
  { href: '/info', label: 'Info', match: (p: string) => p === '/info' },
];

export function Header({ path, solid = true }: { path: string; solid?: boolean }) {
  const count = useSelection().length;
  const [menu, setMenu] = useState(false);
  const [bump, setBump] = useState(false);
  const prev = useRef(count);
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

  // Little nudge when something is added to the selection
  useEffect(() => {
    if (count > prev.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 640);
      prev.current = count;
      return () => clearTimeout(t);
    }
    prev.current = count;
  }, [count]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false); };
    window.addEventListener('keydown', onKey);
    document.documentElement.classList.add('is-locked');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('is-locked');
    };
  }, [menu]);

  return (
    <>
      <header className={'site-head' + (solid ? ' is-solid' : '')} data-stage="1">
        <div className="site-head__blur" aria-hidden="true" />
        <a className="site-head__logo" href="/" aria-label="Niko, back to the hall">Niko</a>
        <nav className="site-head__nav" aria-label="Main">
          {LINKS.map(l => (
            <a key={l.href} href={l.href} aria-current={l.match(path) ? 'page' : undefined}>{l.label}</a>
          ))}
        </nav>
        <div className="site-head__tools">
          <button type="button" className="pill pill--search" onClick={openSearch} aria-keyshortcuts="Control+K Meta+K">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" strokeLinecap="round" /></svg>
            <span className="pill__text">Find a frame</span>
            <kbd className="pill__kbd">{isMac ? '⌘' : 'Ctrl'} K</kbd>
          </button>
          <button type="button" className={'pill pill--bag' + (bump ? ' is-bump' : '')} onClick={openOrder} aria-haspopup="dialog">
            <span className="pill__text">Selection</span>
            <span className="pill__count" aria-label={`${count} prints`}>{count}</span>
          </button>
          <button
            type="button"
            className={'site-head__menu' + (menu ? ' is-open' : '')}
            aria-expanded={menu}
            aria-controls="menu-sheet"
            aria-label={menu ? 'Close menu' : 'Open menu'}
            onClick={() => setMenu(m => !m)}
          >
            <span /><span />
          </button>
        </div>
      </header>

      <div id="menu-sheet" className={'menu-sheet' + (menu ? ' is-open' : '')} inert={!menu} aria-hidden={!menu}>
        <div className="menu-sheet__veil" onClick={() => setMenu(false)} />
        <nav className="menu-sheet__links" aria-label="Menu">
          {LINKS.map((l, i) => (
            <a key={l.href} href={l.href} onClick={() => setMenu(false)} style={{ '--i': i } as CSSProperties} aria-current={l.match(path) ? 'page' : undefined}>{l.label}</a>
          ))}
          <button type="button" style={{ '--i': 3 } as CSSProperties} onClick={() => { setMenu(false); openSearch(); }}>Find a frame</button>
        </nav>
        <p className="menu-sheet__foot kicker">Esc or tap outside to close</p>
      </div>
    </>
  );
}
