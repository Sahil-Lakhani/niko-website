import { photoNumber } from '../data/photos';
import { isSelected, toggleSelected, useSelection } from '../order/selection';

const PLUS = <path d="M12 5v14M5 12h14" strokeLinecap="square" />;
const CHECK = <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="square" />;

/**
 * Add / remove one photo from the print order.
 * `icon` — small round toggle for tiles; `label` — pill with text.
 */
export function SelectButton({ file, variant = 'icon', className = '' }: {
  file: string;
  variant?: 'icon' | 'label';
  className?: string;
}) {
  const selected = isSelected(useSelection(), file);
  const n = photoNumber(file);
  const icon = (
    <svg className="select-btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {selected ? CHECK : PLUS}
    </svg>
  );

  return (
    <button
      type="button"
      className={`select-btn select-btn--${variant}${selected ? ' is-selected' : ''} ${className}`.trim()}
      aria-pressed={selected}
      aria-label={variant === 'icon'
        ? (selected ? `Remove photo ${n} from order` : `Add photo ${n} to order`)
        : undefined}
      data-tip={selected ? 'Remove from selection' : 'Add to selection'}
      onClick={() => toggleSelected(file)}
    >
      {variant === 'icon' ? icon : (
        <>
          {icon}
          <span>{selected ? 'In order' : 'Add to order'}</span>
        </>
      )}
    </button>
  );
}
