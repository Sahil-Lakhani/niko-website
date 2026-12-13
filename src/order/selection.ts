import { useSyncExternalStore } from 'react';
import { NIKO_PHOTOS } from '../data/photos';
import {
  DEFAULT_RESOLUTION, DEFAULT_SIZE, clampQty, isResolutionId, isSizeId,
} from './options';
import type { ResolutionId, SizeId } from './options';

/**
 * The print order: a list of line items (photo + size + resolution + quantity),
 * shared by every component through a module-level store (no provider).
 * The same photo can appear more than once, e.g. two different sizes.
 * Persisted to localStorage; the page still works if storage is blocked.
 */

export interface OrderItem {
  id: string;
  /** Photo id (`Photo.file`). */
  file: string;
  size: SizeId;
  resolution: ResolutionId;
  qty: number;
}

export type ItemOptions = Pick<OrderItem, 'size' | 'resolution' | 'qty'>;

const KEY = 'niko-order-v2';
/** v1 stored a plain list of photo ids; migrated once into default line items. */
const LEGACY_KEY = 'niko-order';
const KNOWN = new Set(NIKO_PHOTOS.map(p => p.file));

let seq = 0;
const newId = () => `${Date.now().toString(36)}-${(seq++).toString(36)}`;

function makeItem(file: string, opts: Partial<ItemOptions> = {}): OrderItem {
  return {
    id: newId(),
    file,
    size: isSizeId(opts.size) ? opts.size : DEFAULT_SIZE,
    resolution: isResolutionId(opts.resolution) ? opts.resolution : DEFAULT_RESOLUTION,
    qty: clampQty(opts.qty ?? 1),
  };
}

/** Keep only well-formed items for known photos; ids stay unique. */
function clean(value: unknown): OrderItem[] {
  if (!Array.isArray(value)) return [];
  const out: OrderItem[] = [];
  const ids = new Set<string>();
  value.forEach(v => {
    if (!v || typeof v !== 'object') return;
    const o = v as Record<string, unknown>;
    if (typeof o.file !== 'string' || !KNOWN.has(o.file)) return;
    const item = makeItem(o.file, {
      size: o.size as SizeId,
      resolution: o.resolution as ResolutionId,
      qty: typeof o.qty === 'number' ? o.qty : 1,
    });
    if (typeof o.id === 'string' && o.id && !ids.has(o.id)) item.id = o.id;
    ids.add(item.id);
    out.push(item);
  });
  return out;
}

function load(): OrderItem[] {
  let items: OrderItem[] = [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return clean(JSON.parse(raw));
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (!legacy) return [];
    const files: unknown = JSON.parse(legacy);
    items = Array.isArray(files)
      ? [...new Set(files)].filter((f): f is string => typeof f === 'string' && KNOWN.has(f)).map(f => makeItem(f))
      : [];
  } catch {
    return items;
  }
  // Migrate; if storage refuses, keep the items for this visit and retry next time
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
    window.localStorage.removeItem(LEGACY_KEY);
  } catch {
    // ignore
  }
  return items;
}

let state: OrderItem[] = typeof window !== 'undefined' ? load() : [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(l => l());
}

function set(next: OrderItem[]) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage blocked or full — the order still works for this visit
  }
  emit();
}

// Keep tabs in sync: another tab changed the stored order
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key !== KEY && e.key !== null) return;
    state = load();
    emit();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const getSnapshot = () => state;

/** The order's line items, in the order they were added. */
export function useSelection(): OrderItem[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Whether any line item uses this photo. */
export function isSelected(items: readonly OrderItem[], file: string): boolean {
  return items.some(i => i.file === file);
}

/** Total prints across all line items. */
export function printCount(items: readonly OrderItem[]): number {
  return items.reduce((n, i) => n + i.qty, 0);
}

/**
 * Add a photo with these options. If an identical line (same photo, size and
 * resolution) exists, its quantity grows instead of adding a duplicate row.
 */
export function addItem(file: string, opts: ItemOptions): { added: number; lineQty: number } {
  if (!KNOWN.has(file)) return { added: 0, lineQty: 0 };
  const same = state.find(i => i.file === file && i.size === opts.size && i.resolution === opts.resolution);
  if (same) {
    // A line is capped at QTY_MAX, so report what was really added
    const lineQty = clampQty(same.qty + opts.qty);
    set(state.map(i => (i === same ? { ...i, qty: lineQty } : i)));
    return { added: lineQty - same.qty, lineQty };
  }
  const item = makeItem(file, opts);
  set([...state, item]);
  return { added: item.qty, lineQty: item.qty };
}

export function updateItem(id: string, patch: Partial<ItemOptions>) {
  set(state.map(i => {
    if (i.id !== id) return i;
    return {
      ...i,
      size: isSizeId(patch.size) ? patch.size : i.size,
      resolution: isResolutionId(patch.resolution) ? patch.resolution : i.resolution,
      qty: patch.qty === undefined ? i.qty : clampQty(patch.qty),
    };
  }));
}

export function removeItem(id: string) {
  if (state.some(i => i.id === id)) set(state.filter(i => i.id !== id));
}

/** Remove these line items (e.g. the ones just sent), keeping anything added since. */
export function removeItems(ids: readonly string[]) {
  const drop = new Set(ids);
  if (state.some(i => drop.has(i.id))) set(state.filter(i => !drop.has(i.id)));
}

/* ---------- Print picker: which photo is being configured ---------- */

let picking: string | null = null;
const pickListeners = new Set<() => void>();

function subscribePick(listener: () => void) {
  pickListeners.add(listener);
  return () => { pickListeners.delete(listener); };
}

const getPick = () => picking;

/** Photo id the print picker is open for, or null. */
export function usePicking(): string | null {
  return useSyncExternalStore(subscribePick, getPick, getPick);
}

export function openPicker(file: string) {
  if (!KNOWN.has(file)) return;
  picking = file;
  pickListeners.forEach(l => l());
}

export function closePicker() {
  if (picking === null) return;
  picking = null;
  pickListeners.forEach(l => l());
}

/* ---------- Order panel open state ---------- */

let panelOpen = false;
const panelListeners = new Set<() => void>();

function subscribePanel(listener: () => void) {
  panelListeners.add(listener);
  return () => { panelListeners.delete(listener); };
}

const getPanel = () => panelOpen;

export function usePanelOpen(): boolean {
  return useSyncExternalStore(subscribePanel, getPanel, getPanel);
}

export function setPanelOpen(open: boolean) {
  if (panelOpen === open) return;
  panelOpen = open;
  panelListeners.forEach(l => l());
}
