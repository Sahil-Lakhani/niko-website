import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

export interface Route {
  path: string;
  hash: string;
  search: string;
  /** true when the route change came from browser back/forward */
  pop: boolean;
  /** scroll position saved on the history entry, restored on back/forward */
  scrollY?: number;
}

const read = (pop: boolean): Route => ({
  path: window.location.pathname.replace(/\/+$/, '') || '/',
  hash: window.location.hash,
  search: window.location.search,
  pop,
  scrollY: pop ? (history.state as { scrollY?: number } | null)?.scrollY : undefined,
});

/* ------------------------------------------------------------------ *
 * Legacy URLs from the one-page site → the new rooms
 *   /#work → /gallery   /#about → /info   /#contact → /info#contact   #/gallery → /gallery
 * ------------------------------------------------------------------ */
function upgradeLegacy() {
  const { pathname, hash } = window.location;
  const legacy = hash.match(/^#(\/.*)$/);
  if (legacy) { history.replaceState(null, '', legacy[1]); return; }
  if (pathname === '/' || pathname === '') {
    if (hash === '#work') history.replaceState(null, '', '/gallery');
    else if (hash === '#about') history.replaceState(null, '', '/info');
    else if (hash === '#contact') history.replaceState(null, '', '/info#contact');
  }
}

let current: Route = (() => { upgradeLegacy(); return read(false); })();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

/** Page depth inside this visit, so "step back" can use history.back() when it makes sense. */
let depth = 0;
export const canGoBack = () => depth > 0;

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Run a route change. Uses the View Transitions API when available, so
 * pages cross-fade and any element named `print-photo` lifts from the old
 * page into the new one.
 */
function commit(next: Route) {
  const apply = () => {
    current = next;
    flushSync(emit);
    // Restore scroll inside the transition callback so the new snapshot is
    // taken at the right place (back/forward), otherwise land at the top or anchor.
    if (next.pop && next.scrollY !== undefined) window.scrollTo(0, next.scrollY);
    else if (next.hash) document.getElementById(decodeURIComponent(next.hash.slice(1)))?.scrollIntoView();
    else window.scrollTo(0, 0);
  };
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!doc.startViewTransition || reduced()) { apply(); return; }
  doc.startViewTransition(apply);
}

export function navigate(href: string, { replace = false } = {}) {
  history.replaceState({ ...(history.state ?? {}), scrollY: window.scrollY }, '');
  if (replace) history.replaceState(null, '', href);
  else { history.pushState(null, '', href); depth++; }
  upgradeLegacy();
  commit(read(false));
}

/** Go back inside the site if we came from it, otherwise go to `fallback`. */
export function stepBack(fallback = '/') {
  if (canGoBack()) history.back();
  else navigate(fallback);
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    depth = Math.max(0, depth - 1);
    commit(read(true));
  });

  // Intercept same-origin clicks on links that start with "/" so they change
  // the URL without a full page reload.
  document.addEventListener('click', (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a || a.target || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    if (!href || !href.startsWith('/')) return;
    e.preventDefault();
    navigate(href);
  });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => current;

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
