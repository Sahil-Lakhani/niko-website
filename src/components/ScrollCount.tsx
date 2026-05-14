import { useState, useEffect } from 'react';
import type { CSSProperties } from 'react';

export function ScrollCount() {
  const [p, setP] = useState(0);

  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? window.scrollY / max : 0);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const pct = Math.round(p * 100);
  return (
    <div className="scrollcount">
      <span>{String(pct).padStart(3, '0')}</span>
      <span className="track" style={{ '--p': p } as CSSProperties} />
      <span>100</span>
    </div>
  );
}
