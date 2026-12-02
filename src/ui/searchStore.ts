import { useSyncExternalStore } from 'react';

let open = false;
const ls = new Set<() => void>();
const set = (v: boolean) => { open = v; ls.forEach(l => l()); };
export const openSearch = () => set(true);
export const closeSearch = () => set(false);
export const toggleSearch = () => set(!open);
export const useSearchOpen = () => useSyncExternalStore(l => { ls.add(l); return () => { ls.delete(l); }; }, () => open, () => open);
