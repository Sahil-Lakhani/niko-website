import { useRef, useEffect } from 'react';
import type { CSSProperties, ReactNode, ElementType } from 'react';
import { useReveal } from '../hooks/useReveal';

interface RevealProps {
  as?: ElementType;
  delay?: number;
  variant?: string;
  className?: string;
  children?: ReactNode;
  style?: CSSProperties;
  href?: string;
  onClick?: () => void;
}

export function Reveal({ as: Tag = 'div', delay = 0, variant = '', className = '', children, ...rest }: RevealProps) {
  const r = useRef<HTMLElement>(null);
  useReveal(r, { delay });
  const cls = ['reveal', variant && `reveal-${variant}`, className].filter(Boolean).join(' ');
  return <Tag ref={r} className={cls} {...rest}>{children}</Tag>;
}

interface MaskHeadingProps {
  text: string;
  delayStep?: number;
  baseDelay?: number;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
}

export function MaskHeading({ text, delayStep = 90, baseDelay = 0, as: Tag = 'h2', className = '', style }: MaskHeadingProps) {
  const r = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = r.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          el.querySelectorAll<HTMLElement>('.reveal-mask').forEach(n => n.classList.add('is-in'));
          io.unobserve(el);
        }
      });
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const lines = text.split('\n');
  let i = 0;
  return (
    <Tag ref={r} className={className} style={style}>
      {lines.map((line, li) => (
        <span key={li}>
          {line.split(/(\s+)/).map((tok, ti) => {
            if (/^\s+$/.test(tok)) return tok;
            const d = baseDelay + (i++ * delayStep);
            return (
              <span key={ti} className="reveal-mask" style={{ '--rd': `${d}ms` } as CSSProperties}>
                <span>{tok}</span>
              </span>
            );
          })}
          {li < lines.length - 1 && <br />}
        </span>
      ))}
    </Tag>
  );
}
