import { useRef, useEffect, useState } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';

interface CursorProps {
  enabled: boolean;
}

// Same query as the CSS that hides the native cursor, so the dot only exists where it replaces it.
const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

export function Cursor({ enabled }: CursorProps) {
  const dotRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState('');
  const finePointer = useMediaQuery(FINE_POINTER_QUERY);
  const active = enabled && finePointer;

  useEffect(() => {
    if (!active) return;
    let x = window.innerWidth / 2, y = window.innerHeight / 2;
    let tx = x, ty = y;
    let raf: number;

    const onMove = (e: MouseEvent) => { tx = e.clientX; ty = e.clientY; };
    const tick = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(tick);
    };

    const onOver = (e: MouseEvent) => {
      const t = e.target as Element;
      if (t.closest && t.closest("[data-cursor='view']")) setMode('view');
      else if (t.closest && t.closest('a, button, [data-cursor="link"]')) setMode('link');
      else setMode('');
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseover', onOver);
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseover', onOver);
      cancelAnimationFrame(raf);
    };
  }, [active]);

  if (!active) return null;
  const cls = 'cursor' + (mode === 'view' ? ' is-view' : mode === 'link' ? ' is-link' : '');
  return (
    <div ref={dotRef} className={cls}>
      <span className="cursor__label">View</span>
    </div>
  );
}
