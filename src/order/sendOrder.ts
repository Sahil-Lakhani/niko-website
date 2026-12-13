import { NIKO_PHOTOS, photoNumber } from '../data/photos';
import type { Photo } from '../data/photos';
import { EMAIL } from '../data/site';
import { resolutionLabel, sizeLabel, sizeLabelInches } from './options';
import type { OrderItem } from './selection';

const ENDPOINT = 'https://api.web3forms.com/submit';

/** Public Web3Forms access key (empty when not configured). */
export const WEB3FORMS_KEY = (import.meta.env.VITE_WEB3FORMS_KEY ?? '').trim();

export interface OrderForm {
  name: string;
  email: string;
  note: string;
  /** Honeypot — real visitors never tick it. */
  botcheck: boolean;
}

export type SendResult = { ok: true } | { ok: false; error: string };

/** A line item joined with its photo. */
export interface OrderLine extends OrderItem {
  photo: Photo;
}

/** Resolve stored items to their photos, in gallery order (by public number). */
export function orderLines(items: readonly OrderItem[]): OrderLine[] {
  return items
    .map(i => ({ ...i, photo: NIKO_PHOTOS.find(p => p.file === i.file) }))
    .filter((l): l is OrderLine => !!l.photo)
    .sort((a, b) => photoNumber(a.file).localeCompare(photoNumber(b.file)));
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Subject and plain-text body for an order. Used for both the Web3Forms call
 * and the mailto fallback, so the photographer always reads the same text.
 */
export function buildOrder(
  lines: readonly OrderLine[],
  form: Pick<OrderForm, 'name' | 'email' | 'note'>,
): { subject: string; message: string } {
  const prints = lines.reduce((n, l) => n + l.qty, 0);
  const nums = [...new Set(lines.map(l => photoNumber(l.file)))];
  const subject = `Order a print — ${plural(prints, 'print', 'prints')} (N° ${nums.join(', ')})`;

  const out = ['ORDER A PRINT', ''];
  const name = form.name.trim();
  const email = form.email.trim();
  if (name) out.push(`Customer: ${name}`);
  if (email) out.push(`Reply to: ${email}`);
  if (name || email) out.push('');

  lines.forEach((l, i) => {
    const p = l.photo;
    out.push(
      `${i + 1}. Image: ${p.file}.jpg — N° ${photoNumber(p.file)}, ${p.place} ${p.year} (${p.cat})`,
      `   Size:       ${sizeLabel(p, l.size)} (${sizeLabelInches(p, l.size)})`,
      `   Resolution: ${resolutionLabel(l.resolution)}`,
      `   Quantity:   ${l.qty}`,
      '',
    );
  });
  out.push(`Total: ${plural(prints, 'print', 'prints')} across ${plural(lines.length, 'line', 'lines')}`);

  const note = form.note.trim();
  if (note) out.push('', 'Note:', note);

  return { subject, message: out.join('\n') };
}

/** mailto: link to the studio, pre-filled with the same order text. */
export function orderMailto(lines: readonly OrderLine[], form: Pick<OrderForm, 'name' | 'email' | 'note'>): string {
  const { subject, message } = buildOrder(lines, form);
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

/** POST the order to Web3Forms. Never throws. */
export async function sendOrder(lines: readonly OrderLine[], form: OrderForm): Promise<SendResult> {
  if (!WEB3FORMS_KEY) return { ok: false, error: 'The order form is not configured.' };
  const { subject, message } = buildOrder(lines, form);

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: WEB3FORMS_KEY,
        subject,
        from_name: 'Niko website — Order a print',
        name: form.name.trim(),
        email: form.email.trim(),
        message,
        botcheck: form.botcheck,
      }),
    });
    const json: unknown = await res.json().catch(() => null);
    const success = !!json && typeof json === 'object' && (json as { success?: unknown }).success === true;
    if (res.ok && success) return { ok: true };
    return { ok: false, error: 'The server did not accept the order.' };
  } catch {
    return { ok: false, error: 'Check your connection and try again.' };
  }
}
