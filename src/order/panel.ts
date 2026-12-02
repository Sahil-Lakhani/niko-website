import { useSyncExternalStore } from 'react';

/** Whether the selection drawer is open. Any component can open it. */
let open = false;
const ls = new Set<() => void>();
const set = (v: boolean) => { open = v; ls.forEach(l => l()); };
export const openOrder = () => set(true);
export const closeOrder = () => set(false);
export function useOrderOpen() {
  return useSyncExternalStore(l => { ls.add(l); return () => { ls.delete(l); }; }, () => open, () => open);
}
