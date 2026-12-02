import { useCallback, useState } from 'react';
import { useSelection } from '../order/selection';
import type { OrderForm } from '../order/sendOrder';
import { OrderPanel } from './OrderPanel';

const EMPTY_FORM: OrderForm = { name: '', email: '', note: '', botcheck: false };

/** Floating "Selection · 3 — Order prints" pill; opens the order panel. */
export function OrderBar() {
  const selection = useSelection();
  const [open, setOpen] = useState(false);
  // Lives here so a draft survives closing and reopening the panel
  const [form, setForm] = useState<OrderForm>(EMPTY_FORM);

  const close = useCallback(() => setOpen(false), []);
  const sent = useCallback(() => setForm(f => ({ ...EMPTY_FORM, name: f.name, email: f.email })), []);

  const count = selection.length;
  if (!count && !open) return null;

  return (
    <>
      {count > 0 && (
        // Hidden with opacity (not visibility) while the panel is open, so focus
        // can return to the button the moment the panel closes.
        <div className={'order-bar' + (open ? ' is-hidden' : '')}>
          <button
            type="button"
            className="order-bar__btn"
            data-cursor="link"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
          >
            <span className="order-bar__count">Selection · {count}</span>
            <span className="order-bar__cta">Order prints →</span>
          </button>
        </div>
      )}
      {open && (
        <OrderPanel
          form={form}
          setForm={setForm}
          onSent={sent}
          onClose={close}
        />
      )}
    </>
  );
}
