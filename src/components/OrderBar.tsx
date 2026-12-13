import { useCallback, useState } from 'react';
import { printCount, setPanelOpen, usePanelOpen, useSelection } from '../order/selection';
import type { OrderForm } from '../order/sendOrder';
import { OrderPanel } from './OrderPanel';

const EMPTY_FORM: OrderForm = { name: '', email: '', note: '', botcheck: false };

/** Floating "Order · 3 prints — Review order" pill; opens the order panel. */
export function OrderBar() {
  const items = useSelection();
  const open = usePanelOpen();
  // Lives here so a draft survives closing and reopening the panel
  const [form, setForm] = useState<OrderForm>(EMPTY_FORM);

  const close = useCallback(() => setPanelOpen(false), []);
  const sent = useCallback(() => setForm(f => ({ ...EMPTY_FORM, name: f.name, email: f.email })), []);

  const prints = printCount(items);
  if (!prints && !open) return null;

  return (
    <>
      {prints > 0 && (
        // Hidden with opacity (not visibility) while the panel is open, so focus
        // can return to the button the moment the panel closes.
        <div className={'order-bar' + (open ? ' is-hidden' : '')}>
          <button
            type="button"
            className="order-bar__btn"
            data-cursor="link"
            onClick={() => setPanelOpen(true)}
            aria-haspopup="dialog"
          >
            <span className="order-bar__count">
              Order · {prints} {prints === 1 ? 'print' : 'prints'}
            </span>
            <span className="order-bar__cta">Review &amp; send →</span>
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
