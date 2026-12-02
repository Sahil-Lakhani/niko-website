/** Radio-style option chip: display caps in a thin square-cornered box. */
export function ChipGroup<T extends string>({ name, label, value, options, onChange, count }: {
  name: string;
  label: string;
  value: T;
  options: readonly { id: T; label: string; soldOut?: boolean }[];
  onChange: (id: T) => void;
  count?: (id: T) => number;
}) {
  const current = options.find(o => o.id === value)?.label ?? value;
  return (
    <fieldset className="chips">
      <legend className="chips__label"><span>{label}:</span> {current}</legend>
      <div className="chips__row">
        {options.map(o => (
          <label key={o.id} className={'chip' + (o.soldOut ? ' is-out' : '')}>
            <input
              type="radio"
              name={name}
              value={o.id}
              checked={o.id === value}
              disabled={o.soldOut}
              onChange={() => onChange(o.id)}
            />
            <span>{o.label}</span>
            {count && <span className="chip__count">{String(count(o.id)).padStart(2, '0')}</span>}
            {o.soldOut && <span className="sr-only"> (sold out)</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
