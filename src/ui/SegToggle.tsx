/** Pill segmented control. Options may be links (href) or buttons (onSelect). */
export function SegToggle<T extends string>({ label, value, options, onSelect, className = '' }: {
  label: string;
  value: T;
  options: { id: T; label: string; href?: string }[];
  onSelect?: (id: T) => void;
  className?: string;
}) {
  return (
    <div className={`seg ${className}`.trim()} role="group" aria-label={label}>
      {options.map(o => {
        const on = o.id === value;
        const cls = 'seg__opt' + (on ? ' is-on' : '');
        return o.href && !on ? (
          <a key={o.id} className={cls} href={o.href}>{o.label}</a>
        ) : (
          <button key={o.id} type="button" className={cls} aria-pressed={on} onClick={() => onSelect?.(o.id)}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
