import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { NIKO_PHOTOS, photoNumber, photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import {
  DEFAULT_RESOLUTION, DEFAULT_SIZE, QTY_MAX, QTY_MIN, RESOLUTIONS, SIZES,
  clampQty, resolutionLabel, sizeLabel, sizeLabelInches,
} from '../order/options';
import type { ResolutionId, SizeId } from '../order/options';
import {
  addItem, closePicker, printCount, setPanelOpen, usePicking, useSelection,
} from '../order/selection';
import { trapTab, useModal } from '../hooks/useModal';

/** Opens wherever a "+" / "Add to order" button is pressed; one instance per page. */
export function PrintPicker() {
  const file = usePicking();
  const photo = file ? NIKO_PHOTOS.find(p => p.file === file) : undefined;
  // Keyed by photo so every opening starts from fresh defaults
  return photo ? <PickerDialog key={photo.file} photo={photo} /> : null;
}

function PickerDialog({ photo }: { photo: Photo }) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useModal(true, e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closePicker();
    } else {
      trapTab(e, dialogRef.current);
    }
  });

  return (
    <div className="picker">
      <div className="picker__backdrop" onClick={closePicker} aria-hidden="true" />
      <div
        ref={dialogRef}
        className="picker__sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="picker-title"
      >
        <div className="picker__media" style={{ '--ar': `${photo.w / photo.h}` } as CSSProperties}>
          <img src={photoSrc(photo)} alt={`${photo.place} ${photo.year}`} style={{ objectPosition: photo.pos }} />
        </div>
        <PrintOptions
          photo={photo}
          titleId="picker-title"
          onClose={closePicker}
          onContinue={closePicker}
          onReview={() => { closePicker(); setPanelOpen(true); }}
          autoFocus
        />
      </div>
    </div>
  );
}

/**
 * Size · resolution · quantity form for one photo. Used inside the picker
 * dialog and beside the image in the lightbox. Key it by photo so a new
 * photo starts from the defaults.
 */
export function PrintOptions({
  photo, titleId, onClose, onContinue, onReview,
  continueLabel = 'Keep browsing', closeLabel = '[ Close ]', autoFocus = false,
}: {
  photo: Photo;
  titleId: string;
  onClose: () => void;
  onContinue: () => void;
  onReview: () => void;
  continueLabel?: string;
  closeLabel?: string;
  autoFocus?: boolean;
}) {
  const items = useSelection();
  const [size, setSize] = useState<SizeId>(DEFAULT_SIZE);
  const [resolution, setResolution] = useState<ResolutionId>(DEFAULT_RESOLUTION);
  const [qty, setQty] = useState(1);
  // What the last add actually did (a line is capped at QTY_MAX)
  const [added, setAdded] = useState<{ added: number; lineQty: number } | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const n = photoNumber(photo.file);
  const already = items.filter(i => i.file === photo.file);
  const total = printCount(items);

  // Focus the heading on open; hand focus back to the opener on close
  useEffect(() => {
    if (!autoFocus) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    headingRef.current?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [autoFocus]);

  const add = () => {
    setAdded(addItem(photo.file, { size, resolution, qty }));
    headingRef.current?.focus();
  };

  return (
    <div className="picker__main">
      <header className="picker__head">
        <div>
          <p className="picker__no">N° {n} · {photo.cat}</p>
          <h2 id={titleId} className="picker__title" ref={headingRef} tabIndex={-1}>
            {added ? 'Added to your order' : `${photo.place}, ${photo.year}`}
          </h2>
        </div>
        <button type="button" className="order-panel__close" onClick={onClose} data-cursor="link">
          {closeLabel}
        </button>
      </header>

      {added ? (
        <div className="picker__body picker__done" role="status">
          <p>
            {added.added} × {sizeLabel(photo, size)}, {resolutionLabel(resolution)} — N° {n}, {photo.place}.
            {added.added < qty && ` That line is now at the maximum of ${QTY_MAX}.`}
          </p>
          <p className="order-panel__hint">
            Your order now has {total} {total === 1 ? 'print' : 'prints'}. Add more photos, then send the order from the panel.
          </p>
          <div className="picker__actions">
            <button type="button" className="order-panel__secondary" onClick={() => setAdded(null)} data-cursor="link">
              Add another size
            </button>
            <button type="button" className="order-panel__secondary" onClick={onContinue} data-cursor="link">
              {continueLabel}
            </button>
            <button type="button" className="order-panel__primary" onClick={onReview} data-cursor="link">
              Review order →
            </button>
          </div>
        </div>
      ) : (
        <form
          className="picker__body"
          onSubmit={e => { e.preventDefault(); add(); }}
        >
          <fieldset className="picker__group">
            <legend>Size</legend>
            <div className="picker__chips">
              {SIZES.map(s => (
                <label key={s.id} className="chip" data-cursor="link">
                  <input
                    type="radio"
                    name={`${titleId}-size`}
                    value={s.id}
                    checked={size === s.id}
                    onChange={() => setSize(s.id)}
                  />
                  <span className="chip__face">
                    <span>{sizeLabel(photo, s.id)}</span>
                    <span className="chip__sub">{sizeLabelInches(photo, s.id)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="picker__group">
            <legend>Resolution</legend>
            <div className="picker__rows">
              {RESOLUTIONS.map(r => (
                <label key={r.id} className="opt-row" data-cursor="link">
                  <input
                    type="radio"
                    name={`${titleId}-resolution`}
                    value={r.id}
                    checked={resolution === r.id}
                    onChange={() => setResolution(r.id)}
                  />
                  <span className="opt-row__face">
                    <span className="opt-row__label">{r.label} <span className="opt-row__short">{r.short}</span></span>
                    <span className="opt-row__detail">{r.detail}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="picker__group">
            <span className="picker__legend" id={`${titleId}-qty`}>Quantity</span>
            <QtyStepper value={qty} onChange={setQty} labelledBy={`${titleId}-qty`} />
          </div>

          {already.length > 0 && (
            <p className="order-panel__hint">
              Already in your order:{' '}
              {already.map(i => `${i.qty} × ${sizeLabel(photo, i.size)}`).join(', ')}.
              {' '}Same size and resolution adds to that line.
            </p>
          )}

          <button type="submit" className="order-panel__primary picker__submit" data-cursor="link">
            Add {qty} {qty === 1 ? 'print' : 'prints'} to order
          </button>
        </form>
      )}
    </div>
  );
}

/** − 1 + control; the number is also typeable. */
export function QtyStepper({ value, onChange, labelledBy, compact = false }: {
  value: number;
  onChange: (n: number) => void;
  labelledBy?: string;
  compact?: boolean;
}) {
  // Local text lets the field be cleared while typing; committed on blur
  const [text, setText] = useState(String(value));
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(String(value));
  }

  const commit = (raw: string) => {
    const next = clampQty(parseInt(raw, 10));
    setText(String(next));
    if (next !== value) onChange(next);
  };

  return (
    <div className={'qty' + (compact ? ' qty--compact' : '')} role="group" aria-labelledby={labelledBy}>
      <button
        type="button"
        className="qty__btn"
        onClick={() => onChange(clampQty(value - 1))}
        disabled={value <= QTY_MIN}
        aria-label="One fewer"
        data-cursor="link"
      >
        −
      </button>
      <input
        className="qty__input"
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label="Quantity"
        value={text}
        onChange={e => setText(e.target.value.replace(/\D/g, '').slice(0, 2))}
        onBlur={e => commit(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') { e.preventDefault(); commit(e.currentTarget.value); }
          if (e.key === 'ArrowUp') { e.preventDefault(); onChange(clampQty(value + 1)); }
          if (e.key === 'ArrowDown') { e.preventDefault(); onChange(clampQty(value - 1)); }
        }}
      />
      <button
        type="button"
        className="qty__btn"
        onClick={() => onChange(clampQty(value + 1))}
        disabled={value >= QTY_MAX}
        aria-label="One more"
        data-cursor="link"
      >
        +
      </button>
    </div>
  );
}
