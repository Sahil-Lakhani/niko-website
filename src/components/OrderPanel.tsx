import { useEffect, useRef, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { NIKO_PHOTOS, photoNumber, photoSrc } from '../data/photos';
import { clearSelection, getChoice, removeSelected, useChoices, useSelection } from '../order/selection';
import { paperLabel, sizeLabel } from '../data/prints';
import { WEB3FORMS_KEY, orderMailto, sendOrder, sortByNumber } from '../order/sendOrder';
import type { OrderForm } from '../order/sendOrder';

const NOTE_MAX = 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled])';

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'success'; email: string }
  | { kind: 'error'; message: string };

type Errors = { name?: string; email?: string };

function validate(form: OrderForm): Errors {
  const errors: Errors = {};
  if (!form.name.trim()) errors.name = 'Please enter your name.';
  if (!form.email.trim()) errors.email = 'Please enter your email address.';
  else if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Please enter a valid email address.';
  return errors;
}

/** Modal panel: the selected photos plus the contact form that sends the order. */
export function OrderPanel({ form, setForm, onSent, onClose }: {
  form: OrderForm;
  setForm: Dispatch<SetStateAction<OrderForm>>;
  onSent: () => void;
  onClose: () => void;
}) {
  const selection = useSelection();
  useChoices();
  const photos = sortByNumber(NIKO_PHOTOS.filter(p => selection.includes(p.file)));
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [errors, setErrors] = useState<Errors>({});

  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  // Focus the heading on open; hand focus back to the opener on close
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    headingRef.current?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  // Escape closes, Tab stays inside, page behind doesn't scroll
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const at = items.indexOf(document.activeElement as HTMLElement);
      if (at < 0) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && at === 0) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === items.length - 1) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const update = (field: 'name' | 'email' | 'note', value: string) => {
    setForm(f => ({ ...f, [field]: value }));
    if (field !== 'note' && errors[field]) setErrors(er => ({ ...er, [field]: undefined }));
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (status.kind === 'sending' || !photos.length) return;
    const found = validate(form);
    setErrors(found);
    if (found.name) { nameRef.current?.focus(); return; }
    if (found.email) { emailRef.current?.focus(); return; }

    setStatus({ kind: 'sending' });
    const result = await sendOrder(photos, form);
    if (result.ok) {
      setStatus({ kind: 'success', email: form.email.trim() });
      clearSelection();
      onSent();
      headingRef.current?.focus();
    } else {
      setStatus({ kind: 'error', message: result.error });
    }
  };

  const remove = (file: string) => {
    removeSelected(file);
    headingRef.current?.focus();
  };

  const sending = status.kind === 'sending';
  const mailto = orderMailto(photos, form);
  const count = `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}`;

  return (
    <div className="order-panel">
      <div className="order-panel__backdrop" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        className="order-panel__sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-panel-title"
      >
        <header className="order-panel__head">
          <h2 id="order-panel-title" className="order-panel__title" ref={headingRef} tabIndex={-1}>
            {status.kind === 'success' ? 'Sent to the studio' : 'Your selection'}
          </h2>
          <button type="button" className="order-panel__close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" strokeLinecap="round" /></svg>
          </button>
        </header>

        <div className="order-panel__body">
          {status.kind === 'success' ? (
            <div className="order-panel__done" role="status">
              <p>Order sent. Niko will reply to <strong>{status.email}</strong>.</p>
              <p className="order-panel__hint">Prices, sizes and delivery are agreed by email.</p>
              <button type="button" className="order-panel__primary" onClick={onClose}>
                Close
              </button>
            </div>
          ) : !photos.length ? (
            <div className="order-panel__done">
              <p className="kicker">Nothing hangs here</p>
              <p className="order-panel__empty-title">Your selection is empty</p>
              <p className="order-panel__hint"><em>Walk the hall and press + on any print you would like on your own wall.</em></p>
              <button type="button" className="order-panel__primary" onClick={onClose}>
                Keep walking
              </button>
            </div>
          ) : (
            <>
              <p className="order-panel__label kicker">{count} on your list</p>
              <ul className="order-panel__list">
                {photos.map(p => {
                  const n = photoNumber(p.file);
                  return (
                    <li key={p.file} className="order-panel__item">
                      <img src={photoSrc(p)} alt="" loading="lazy" decoding="async" style={{ objectPosition: p.pos }} />
                      <span className="order-panel__item-text">
                        <span className="order-panel__no">N° {n}</span>
                        <span className="order-panel__name">{p.place}, {p.year}</span>
                        <span className="order-panel__opts">{sizeLabel(getChoice(p.file).size)} · {paperLabel(getChoice(p.file).paper)}</span>
                      </span>
                      <button
                        type="button"
                        className="order-panel__remove"
                        onClick={() => remove(p.file)}
                        aria-label={`Remove photo ${n} from order`}
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>

              {!WEB3FORMS_KEY ? (
                <div className="order-panel__fallback">
                  <p>Send this list to Niko from your own email app. Prices, sizes and delivery are agreed by reply.</p>
                  <a className="order-panel__primary" href={mailto}>Email this order</a>
                </div>
              ) : (
                <form className="order-panel__form" onSubmit={submit} noValidate>
                  <p className="order-panel__hint">
                    Niko replies by email with prices, sizes and delivery. <span aria-hidden="true">*</span> Required.
                  </p>

                  <div className="field">
                    <label htmlFor="order-name">Name <span className="field__req" aria-hidden="true">*</span></label>
                    <input
                      ref={nameRef}
                      id="order-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={form.name}
                      onChange={e => update('name', e.target.value)}
                      aria-invalid={errors.name ? true : undefined}
                      aria-describedby={errors.name ? 'order-name-error' : undefined}
                    />
                    {errors.name && <p className="field__error" id="order-name-error">{errors.name}</p>}
                  </div>

                  <div className="field">
                    <label htmlFor="order-email">Email <span className="field__req" aria-hidden="true">*</span></label>
                    <input
                      ref={emailRef}
                      id="order-email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      required
                      value={form.email}
                      onChange={e => update('email', e.target.value)}
                      aria-invalid={errors.email ? true : undefined}
                      aria-describedby={errors.email ? 'order-email-error' : undefined}
                    />
                    {errors.email && <p className="field__error" id="order-email-error">{errors.email}</p>}
                  </div>

                  <div className="field">
                    <label htmlFor="order-note">Note <span className="field__opt">optional</span></label>
                    <textarea
                      id="order-note"
                      name="note"
                      rows={4}
                      maxLength={NOTE_MAX}
                      placeholder="Sizes, quantities, framing, a deadline…"
                      value={form.note}
                      onChange={e => update('note', e.target.value)}
                      aria-describedby="order-note-count"
                    />
                    <p className="field__count" id="order-note-count">{form.note.length} / {NOTE_MAX}</p>
                  </div>

                  {/* Honeypot (Web3Forms spam trap) — hidden from people and assistive tech */}
                  <div className="order-panel__trap" aria-hidden="true">
                    <input
                      type="checkbox"
                      name="botcheck"
                      tabIndex={-1}
                      autoComplete="off"
                      checked={form.botcheck}
                      onChange={e => setForm(f => ({ ...f, botcheck: e.target.checked }))}
                    />
                  </div>

                  {status.kind === 'error' && (
                    <div className="order-panel__error" role="alert">
                      <p>Couldn't send the order. {status.message}</p>
                      <div className="order-panel__error-actions">
                        <button type="button" className="order-panel__secondary" onClick={() => submit()}>
                          Retry
                        </button>
                        <a className="order-panel__link" href={mailto}>Email the order instead</a>
                      </div>
                    </div>
                  )}

                  <button type="submit" className="order-panel__primary" disabled={sending}>
                    {sending ? 'Sending…' : `Send order · ${count}`}
                  </button>
                  <p className="sr-only" role="status">{sending ? 'Sending order' : ''}</p>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
