import type { ButtonHTMLAttributes } from 'react';

const PATHS = {
  left: 'M14.5 6l-6 6 6 6',
  right: 'M9.5 6l6 6-6 6',
  close: 'M7 7l10 10M17 7L7 17',
  up: 'M6 14.5l6-6 6 6',
} as const;

/** 44px round frosted button with a thin icon. */
export function GlassButton({ icon, className = '', ...rest }: { icon: keyof typeof PATHS } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`glass-btn ${className}`.trim()} {...rest}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <path d={PATHS[icon]} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
