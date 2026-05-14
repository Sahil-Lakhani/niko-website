import { useState, useEffect } from 'react';
import type { CSSProperties } from 'react';

interface IntroProps {
  onDone: () => void;
}

export function Intro({ onDone }: IntroProps) {
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const total = 1600;
    const start = performance.now();
    let raf: number;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / total);
      const eased = 1 - Math.pow(1 - t, 2.2);
      setCount(Math.floor(eased * 100));
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setCount(100);
        setTimeout(() => {
          setDone(true);
          setTimeout(() => onDone(), 1200);
        }, 250);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  const pad = (n: number) => String(n).padStart(3, '0');

  return (
    <div className={'intro' + (done ? ' is-done' : '')}>
      <div className="intro__bars">
        <span /><span /><span /><span /><span />
      </div>
      <div className="intro__center">
        <div className="intro__name">N · Photography — Archive 2026</div>
        <div className="intro__count">
          <span>{pad(count)}</span>
          <span className="bar" style={{ '--p': count / 100 } as CSSProperties} />
          <span>100</span>
        </div>
      </div>
    </div>
  );
}
