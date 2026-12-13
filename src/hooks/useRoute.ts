import { useEffect, useState } from 'react';

export interface Route {
  path: string;
  hash: string;
  /** true when the route change came from browser back/forward */
  pop: boolean;
  /** scroll position saved on the history entry, restored on back/forward */
  scrollY?: number;
}

const read = (pop: boolean): Route => ({
  path: window.location.pathname.replace(/\/+$/, '') || '/',
  hash: window.location.hash,
  pop,
  scrollY: pop ? (history.state as { scrollY?: number } | null)?.scrollY : undefined,
});

/**
 * Minimal History-API router. Intercepts same-origin clicks on links that
 * start with "/" (e.g. "/gallery", "/#about") so they change the URL
 * without a full page reload.
 */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => {
    // Legacy hash URLs (#/gallery) → real paths
    const legacy = window.location.hash.match(/^#(\/.*)$/);
    if (legacy) history.replaceState(null, '', legacy[1]);
    return read(false);
  });

  useEffect(() => {
    // Back/forward within the same page (e.g. closing the photo viewer)
    // isn't a route change — keep the route so the page doesn't scroll.
    const onPop = () => {
      const next = read(true);
      setRoute(prev => (prev.path === next.path && prev.hash === next.hash ? prev : next));
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || a.target || a.hasAttribute('download')) return;
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('/')) return;

      e.preventDefault();
      // Remember where we were so back/forward can return here
      history.replaceState({ ...(history.state ?? {}), scrollY: window.scrollY }, '');
      history.pushState(null, '', href);
      setRoute(read(false));
    };

    window.addEventListener('popstate', onPop);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('click', onClick);
    };
  }, []);

  return route;
}
