import { useState, useEffect } from 'react';
import type { CSSProperties } from 'react';

export function ScrollCount() {
  const [p, setP] = useState(0);
  // Get out of the way once the contact footer (same corner) is on screen
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? window.scrollY / max : 0);
      const foot = document.querySelector('.ct__film');
      setHidden(!!foot && foot.getBoundingClientRect().top < window.innerHeight);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, []);

  const pct = Math.round(p * 100);
  return (
    <div className={'scrollcount' + (hidden ? ' is-hidden' : '')}>
      <span>{String(pct).padStart(3, '0')}</span>
      <span className="track" style={{ '--p': p } as CSSProperties} />
      <span>100</span>
    </div>
  );
}
