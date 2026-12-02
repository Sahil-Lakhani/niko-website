import { useCallback, useState } from 'react';
import type { OrderForm } from '../order/sendOrder';
import { closeOrder, useOrderOpen } from '../order/panel';
import { OrderPanel } from './OrderPanel';

const EMPTY_FORM: OrderForm = { name: '', email: '', note: '', botcheck: false };

/** Hosts the selection drawer; the header's "Selection" button opens it. */
export function OrderBar() {
  const open = useOrderOpen();
  // Lives here so a draft survives closing and reopening the drawer
  const [form, setForm] = useState<OrderForm>(EMPTY_FORM);
  const sent = useCallback(() => setForm(f => ({ ...EMPTY_FORM, name: f.name, email: f.email })), []);
  if (!open) return null;
  return <OrderPanel form={form} setForm={setForm} onSent={sent} onClose={closeOrder} />;
}
