import type { MouseEvent } from 'react';
import { photoNumber } from '../data/photos';
import { navigate } from '../hooks/useRoute';
import { memory, VT_NAME } from './memory';

/** Click on a print link: carry its image into the print page. */
export function liftTo(e: MouseEvent<HTMLAnchorElement>, file: string) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  memory.lifted = file;
  document.querySelectorAll<HTMLElement>('[data-lift]').forEach(el => { el.style.viewTransitionName = ''; });
  const img = e.currentTarget.querySelector<HTMLElement>('[data-lift]');
  if (img) img.style.viewTransitionName = VT_NAME;
  navigate(`/print/${photoNumber(file)}`);
}
