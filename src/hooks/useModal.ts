import { useEffect, useRef } from 'react';

/**
 * Shared bookkeeping for dialogs that can stack (e.g. the print picker opened
 * from inside the lightbox):
 *  - only the top-most open dialog receives key presses, so Escape closes one
 *    layer at a time and the lightbox's arrow keys don't fire under the picker;
 *  - page scroll stays locked until the last dialog closes, instead of the
 *    first one to close unlocking it under the others.
 */

type KeyHandler = (e: KeyboardEvent) => void;

const stack: Array<{ current: KeyHandler }> = [];

function onKeyDown(e: KeyboardEvent) {
  stack[stack.length - 1]?.current(e);
}

function lockScroll() {
  if (stack.length === 1) {
    window.addEventListener('keydown', onKeyDown);
    // Keep the layout from shifting when the scrollbar disappears
    const bar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (bar > 0) document.body.style.paddingRight = `${bar}px`;
  }
}

function unlockScroll() {
  if (stack.length === 0) {
    window.removeEventListener('keydown', onKeyDown);
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
  }
}

/** True while any dialog registered through useModal is open. */
export const isModalOpen = () => stack.length > 0;

export function useModal(active: boolean, onKey: KeyHandler) {
  const handler = useRef(onKey);
  useEffect(() => { handler.current = onKey; });

  useEffect(() => {
    if (!active) return;
    const entry = { current: (e: KeyboardEvent) => handler.current(e) };
    stack.push(entry);
    lockScroll();
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      unlockScroll();
    };
  }, [active]);
}

const FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'select:not([disabled])',
  'input:not([disabled]):not([tabindex="-1"])', 'textarea:not([disabled])',
].join(', ');

/** Keep Tab / Shift+Tab cycling inside `root`. Call from a modal's key handler. */
export function trapTab(e: KeyboardEvent, root: HTMLElement | null) {
  if (e.key !== 'Tab' || !root) return;
  const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.getClientRects().length > 0);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const at = items.indexOf(document.activeElement as HTMLElement);
  if (at < 0) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  } else if (e.shiftKey && at === 0) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && at === items.length - 1) {
    e.preventDefault();
    first.focus();
  }
}

// ---------- Back button closes full-screen viewers ----------

// How many viewers are open; checked after a close so a quick close → reopen
// (StrictMode in dev, or one viewer handing over to another) keeps the entry.
let openViewers = 0;
const onViewerEntry = () => !!(history.state as { viewer?: boolean } | null)?.viewer;

/**
 * While `open`, the phone / browser Back button calls `onClose` instead of
 * leaving the page: opening adds a history entry, closing removes it again.
 */
export function useBackToClose(open: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    if (!open) return;
    openViewers++;
    if (!onViewerEntry()) history.pushState({ ...(history.state ?? {}), viewer: true }, '');
    const onPop = () => { if (!onViewerEntry()) onCloseRef.current(); };
    window.addEventListener('popstate', onPop);
    return () => {
      openViewers--;
      window.removeEventListener('popstate', onPop);
      setTimeout(() => { if (openViewers === 0 && onViewerEntry()) history.back(); }, 0);
    };
  }, [open]);
}
