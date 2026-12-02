import { useEffect, useRef, useState } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';

/**
 * A small mono pill that follows the pointer and names what a click will do.
 * Any element with `data-tip="..."` sets the verb; the nearest one wins.
 * Hidden on touch screens.
 */
export function CursorTip() {
  const fine = useMediaQuery('(hover: hover) and (pointer: fine)');
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState('');

  useEffect(() => {
    if (!fine) return;
    let x = -100, y = -100, raf = 0;
    const paint = () => {
      raf = 0;
      if (ref.current) ref.current.style.transform = `translate(${x}px, ${y}px)`;
    };
    const read = (t: EventTarget | null) => {
      const el = (t as Element | null)?.closest?.('[data-tip]');
      setTip(el?.getAttribute('data-tip') ?? '');
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(paint);
      read(e.target);
    };
    const onLeave = () => setTip('');
    // Re-read after clicks: the verb under the pointer often changes in place
    const onUp = (e: PointerEvent) => requestAnimationFrame(() => read(document.elementFromPoint(e.clientX, e.clientY)));
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, [fine]);

  if (!fine) return null;
  return (
    <div className="cursor-tip" ref={ref} aria-hidden="true">
      <span className={'cursor-tip__pill' + (tip ? ' is-on' : '')}>{tip}</span>
    </div>
  );
}
