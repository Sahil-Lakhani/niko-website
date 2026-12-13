import { useEffect, useRef, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { photoNumber, photoSrc } from '../data/photos';
import { RESOLUTIONS, SIZES, resolutionLabel, sizeLabel } from '../order/options';
import type { ResolutionId, SizeId } from '../order/options';
import {
  printCount, removeItems, removeItem, updateItem, useSelection,
} from '../order/selection';
import { WEB3FORMS_KEY, orderLines, orderMailto, sendOrder } from '../order/sendOrder';
import type { OrderForm } from '../order/sendOrder';
import { trapTab, useModal } from '../hooks/useModal';
import { QtyStepper } from './PrintPicker';
import { PhotoViewer } from './PhotoViewer';
import type { Photo } from '../data/photos';

const NOTE_MAX = 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  const items = useSelection();
  const lines = orderLines(items);
  const prints = printCount(items);
  // Each photo once, in order, for the full-screen viewer
  const orderPhotos = lines.reduce<Photo[]>(
    (all, l) => (all.includes(l.photo) ? all : [...all, l.photo]), [],
  );
  const [viewing, setViewing] = useState(-1); // index into orderPhotos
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
  useModal(true, e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else {
      trapTab(e, dialogRef.current);
    }
  });

  const update = (field: 'name' | 'email' | 'note', value: string) => {
    setForm(f => ({ ...f, [field]: value }));
    if (field !== 'note' && errors[field]) setErrors(er => ({ ...er, [field]: undefined }));
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (status.kind === 'sending' || !lines.length) return;
    const found = validate(form);
    setErrors(found);
    if (found.name) { nameRef.current?.focus(); return; }
    if (found.email) { emailRef.current?.focus(); return; }

    setStatus({ kind: 'sending' });
    const sentIds = lines.map(l => l.id);
    const result = await sendOrder(lines, form);
    if (result.ok) {
      setStatus({ kind: 'success', email: form.email.trim() });
      removeItems(sentIds);
      onSent();
      headingRef.current?.focus();
    } else {
      setStatus({ kind: 'error', message: result.error });
    }
  };

  const remove = (id: string) => {
    removeItem(id);
    headingRef.current?.focus();
  };

  const sending = status.kind === 'sending';
  const mailto = orderMailto(lines, form);
  const count = `${prints} ${prints === 1 ? 'print' : 'prints'}`;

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
            {status.kind === 'success' ? 'Order sent' : 'Order a print'}
          </h2>
          <button type="button" className="order-panel__close" onClick={onClose} data-cursor="link">
            [ Close ]
          </button>
        </header>

        <div className="order-panel__body">
          {status.kind === 'success' ? (
            <div className="order-panel__done" role="status">
              <p>Order sent. Niko will reply to <strong>{status.email}</strong>.</p>
              <p className="order-panel__hint">Prices and delivery are confirmed by email.</p>
              <button type="button" className="order-panel__primary" onClick={onClose} data-cursor="link">
                Close
              </button>
            </div>
          ) : !lines.length ? (
            <div className="order-panel__done">
              <p>Your order is empty. Use the + on any photo to choose a size, resolution and quantity.</p>
              <button type="button" className="order-panel__primary" onClick={onClose} data-cursor="link">
                Back to the photos
              </button>
            </div>
          ) : (
            <>
              <p className="order-panel__label">
                Your order · {count} · {lines.length} {lines.length === 1 ? 'line' : 'lines'}
              </p>
              <ul className="order-panel__list">
                {lines.map(l => {
                  const p = l.photo;
                  const n = photoNumber(p.file);
                  return (
                    <li key={l.id} className="order-panel__item">
                      <button
                        type="button"
                        className="order-panel__thumb"
                        onClick={() => setViewing(orderPhotos.indexOf(p))}
                        aria-label={`View photo ${n}, ${p.place} ${p.year}, full screen`}
                        data-cursor="view"
                      >
                        <img src={photoSrc(p)} alt="" loading="lazy" decoding="async" style={{ objectPosition: p.pos }} />
                      </button>
                      <span className="order-panel__item-text">
                        <span className="order-panel__no">N° {n} · {p.file}.jpg</span>
                        <span>{p.place}, {p.year}</span>
                      </span>
                      <button
                        type="button"
                        className="order-panel__remove"
                        onClick={() => remove(l.id)}
                        aria-label={`Remove ${sizeLabel(p, l.size)} print of photo ${n} from order`}
                        data-cursor="link"
                      >
                        Remove
                      </button>
                      <div className="order-panel__opts">
                        <label className="mini-field">
                          <span>Size</span>
                          <select
                            value={l.size}
                            onChange={e => updateItem(l.id, { size: e.target.value as SizeId })}
                          >
                            {SIZES.map(sz => <option key={sz.id} value={sz.id}>{sizeLabel(p, sz.id)}</option>)}
                          </select>
                        </label>
                        <label className="mini-field">
                          <span>Resolution</span>
                          <select
                            value={l.resolution}
                            onChange={e => updateItem(l.id, { resolution: e.target.value as ResolutionId })}
                          >
                            {RESOLUTIONS.map(r => <option key={r.id} value={r.id}>{resolutionLabel(r.id)}</option>)}
                          </select>
                        </label>
                        <div className="mini-field">
                          <span id={`qty-${l.id}`}>Qty</span>
                          <QtyStepper
                            compact
                            value={l.qty}
                            onChange={q => updateItem(l.id, { qty: q })}
                            labelledBy={`qty-${l.id}`}
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                className="order-panel__link order-panel__add"
                onClick={onClose}
                data-cursor="link"
              >
                + Add more photos
              </button>

              {!WEB3FORMS_KEY ? (
                <div className="order-panel__fallback">
                  <p>Send this order to Niko from your own email app. Prices and delivery are confirmed by reply.</p>
                  <a className="order-panel__primary" href={mailto} data-cursor="link">Email this order</a>
                </div>
              ) : (
                <form className="order-panel__form" onSubmit={submit} noValidate>
                  <p className="order-panel__hint">
                    Niko replies by email with prices and delivery. <span aria-hidden="true">*</span> Required.
                  </p>

                  <div className="field">
                    <label htmlFor="order-name">Name <span className="field__req" aria-hidden="true">*</span></label>
                    <input
                      ref={nameRef}
                      id="order-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      maxLength={100}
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
                      maxLength={254}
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
                      placeholder="Framing, paper, a deadline, delivery address…"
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
                        <button type="button" className="order-panel__secondary" onClick={() => submit()} data-cursor="link">
                          Retry
                        </button>
                        <a className="order-panel__link" href={mailto} data-cursor="link">Email the order instead</a>
                      </div>
                    </div>
                  )}

                  <button type="submit" className="order-panel__primary" disabled={sending} data-cursor="link">
                    {sending ? 'Sending…' : `Send order · ${count}`}
                  </button>
                  <p className="sr-only" role="status">{sending ? 'Sending order' : ''}</p>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {viewing >= 0 && orderPhotos[viewing] && (
        <PhotoViewer
          photos={orderPhotos}
          index={viewing}
          onChange={setViewing}
          onClose={() => setViewing(-1)}
        />
      )}
    </div>
  );
}
