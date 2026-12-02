import { photoNumber } from '../data/photos';
import type { Photo } from '../data/photos';
import { EMAIL } from '../data/site';
import { paperLabel, sizeLabel } from '../data/prints';
import { getChoice } from './selection';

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

/** Photos in gallery order (by their public number). */
export function sortByNumber(photos: readonly Photo[]): Photo[] {
  return [...photos].sort((a, b) => photoNumber(a.file).localeCompare(photoNumber(b.file)));
}

/**
 * Subject and plain-text body for an order. Used for both the Web3Forms call
 * and the mailto fallback, so the photographer always reads the same text.
 */
export function buildOrder(
  photos: readonly Photo[],
  form: Pick<OrderForm, 'note'>,
): { subject: string; message: string } {
  const sorted = sortByNumber(photos);
  const nums = sorted.map(p => photoNumber(p.file));
  const count = `${sorted.length} ${sorted.length === 1 ? 'photo' : 'photos'}`;
  const subject = `Print order — ${count} (${nums.join(', ')})`;

  const lines = ['Photos:'];
  sorted.forEach(p => {
    const c = getChoice(p.file);
    lines.push(`N° ${photoNumber(p.file)} — ${p.place}, ${p.year} — ${p.cat} — ${sizeLabel(c.size)}, ${paperLabel(c.paper)} — file ${p.file}.jpg`);
  });
  const note = form.note.trim();
  if (note) lines.push('', 'Note:', note);

  return { subject, message: lines.join('\n') };
}

/** mailto: link to the studio, pre-filled with the same order text. */
export function orderMailto(photos: readonly Photo[], form: Pick<OrderForm, 'note'>): string {
  const { subject, message } = buildOrder(photos, form);
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

/** POST the order to Web3Forms. Never throws. */
export async function sendOrder(photos: readonly Photo[], form: OrderForm): Promise<SendResult> {
  if (!WEB3FORMS_KEY) return { ok: false, error: 'The order form is not configured.' };
  const { subject, message } = buildOrder(photos, form);

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: WEB3FORMS_KEY,
        subject,
        from_name: 'Niko website',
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

/** Newsletter sign-up: Web3Forms when configured, otherwise a pre-filled email. */
export async function subscribe(email: string): Promise<SendResult | { ok: 'mailto'; href: string }> {
  const subject = 'Newsletter — subscribe';
  if (!WEB3FORMS_KEY) {
    return { ok: 'mailto', href: `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`Please add ${email} to the letters.`)}` };
  }
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: WEB3FORMS_KEY, subject, from_name: 'Niko website', email, message: `Newsletter sign-up: ${email}` }),
    });
    return res.ok ? { ok: true } : { ok: false, error: 'The server did not accept it.' };
  } catch {
    return { ok: false, error: 'Check your connection and try again.' };
  }
}
