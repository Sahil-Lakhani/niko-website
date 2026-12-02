import { useSyncExternalStore } from 'react';
import { NIKO_PHOTOS } from '../data/photos';
import { DEFAULT_CHOICE, PRINT_PAPERS, PRINT_SIZES } from '../data/prints';
import type { PrintChoice } from '../data/prints';

/**
 * Photos picked for a print order, shared by every component through a
 * module-level store (no provider). Persisted to localStorage; the page still
 * works if storage is blocked.
 */

const KEY = 'niko-order';
const KNOWN = new Set(NIKO_PHOTOS.map(p => p.file));

/** Keep only known photo ids, once each, in the stored order. */
function clean(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  value.forEach(v => {
    if (typeof v === 'string' && KNOWN.has(v) && !out.includes(v)) out.push(v);
  });
  return out;
}

function load(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? clean(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

let state: string[] = typeof window !== 'undefined' ? load() : [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(l => l());
}

function set(next: string[]) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage blocked or full — selection still works for this visit
  }
  emit();
}

// Keep tabs in sync: another tab changed the stored selection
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

/** The selected photo ids (`file`), in the order they were picked. */
export function useSelection(): string[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function isSelected(list: readonly string[], file: string): boolean {
  return list.includes(file);
}

export function toggleSelected(file: string) {
  if (!KNOWN.has(file)) return;
  set(state.includes(file) ? state.filter(f => f !== file) : [...state, file]);
}

export function removeSelected(file: string) {
  if (state.includes(file)) set(state.filter(f => f !== file));
}

export function clearSelection() {
  if (state.length) set([]);
}

/* ------------------------------------------------------------------ *
 * Size / paper chosen per photo on the print page (stored separately so
 * old saved selections keep working).
 * ------------------------------------------------------------------ */
const OPT_KEY = 'niko-order-options';
type Choices = Record<string, PrintChoice>;

function loadChoices(): Choices {
  try {
    const raw = JSON.parse(window.localStorage.getItem(OPT_KEY) ?? '{}') as unknown;
    if (!raw || typeof raw !== 'object') return {};
    const out: Choices = {};
    Object.entries(raw as Record<string, unknown>).forEach(([file, v]) => {
      const c = v as Partial<PrintChoice> | null;
      if (!KNOWN.has(file) || !c) return;
      const size = PRINT_SIZES.some(s => s.id === c.size) ? c.size! : DEFAULT_CHOICE.size;
      const paper = PRINT_PAPERS.some(s => s.id === c.paper) ? c.paper! : DEFAULT_CHOICE.paper;
      out[file] = { size, paper };
    });
    return out;
  } catch {
    return {};
  }
}

let choices: Choices = typeof window !== 'undefined' ? loadChoices() : {};
const choiceListeners = new Set<() => void>();

export function setChoice(file: string, next: Partial<PrintChoice>) {
  if (!KNOWN.has(file)) return;
  choices = { ...choices, [file]: { ...DEFAULT_CHOICE, ...choices[file], ...next } };
  try { window.localStorage.setItem(OPT_KEY, JSON.stringify(choices)); } catch { /* ignore */ }
  choiceListeners.forEach(l => l());
}

export function getChoice(file: string): PrintChoice {
  return choices[file] ?? DEFAULT_CHOICE;
}

const subscribeChoices = (l: () => void) => { choiceListeners.add(l); return () => { choiceListeners.delete(l); }; };
const choicesSnapshot = () => choices;

/** All chosen sizes / papers, keyed by photo file. */
export function useChoices(): Choices {
  return useSyncExternalStore(subscribeChoices, choicesSnapshot, choicesSnapshot);
}
