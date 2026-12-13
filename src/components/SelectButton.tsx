import { photoNumber } from '../data/photos';
import { isSelected, openPicker, useSelection } from '../order/selection';

const PLUS = <path d="M12 5v14M5 12h14" strokeLinecap="square" />;
const CHECK = <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="square" />;

/**
 * Opens the print picker (size, resolution, quantity) for one photo.
 * Shows a check once the photo is in the order; pressing it again adds
 * another size / copy. `icon` — round button on tiles; `label` — text pill.
 */
export function SelectButton({ file, variant = 'icon', className = '' }: {
  file: string;
  variant?: 'icon' | 'label';
  className?: string;
}) {
  const items = useSelection();
  const selected = isSelected(items, file);
  const copies = items.filter(i => i.file === file).reduce((n, i) => n + i.qty, 0);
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
      aria-haspopup="dialog"
      aria-label={variant === 'icon'
        ? (selected ? `Photo ${n} is in your order (${copies}). Add another print` : `Order a print of photo ${n}`)
        : undefined}
      data-cursor="link"
      onClick={e => {
        // Tiles sit inside clickable areas; never open the lightbox as well
        e.stopPropagation();
        openPicker(file);
      }}
    >
      {variant === 'icon' ? icon : (
        <>
          {icon}
          <span>{selected ? `In order · ${copies}` : 'Order a print'}</span>
        </>
      )}
    </button>
  );
}
