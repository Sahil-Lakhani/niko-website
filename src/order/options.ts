import type { Photo } from '../data/photos';

/**
 * Print options offered when a photo is added to an order. Edit the lists here;
 * the picker, the order panel and the email all read from them.
 */

/** Print sizes by their long edge in cm; the short edge follows the photo's ratio. */
export const SIZES = [
  { id: 'xs', long: 20 },
  { id: 's',  long: 30 },
  { id: 'm',  long: 40 },
  { id: 'l',  long: 50 },
  { id: 'xl', long: 70 },
  { id: 'xxl', long: 100 },
] as const;

export const RESOLUTIONS = [
  { id: 'standard', label: 'Standard', short: '150 dpi',       detail: 'Fine when viewed from a distance' },
  { id: 'high',     label: 'High',     short: '300 dpi',       detail: 'Gallery standard, sharp up close' },
  { id: 'max',      label: 'Maximum',  short: 'full-res scan', detail: 'The original film scan, no resampling' },
] as const;

export type SizeId = (typeof SIZES)[number]['id'];
export type ResolutionId = (typeof RESOLUTIONS)[number]['id'];

export const DEFAULT_SIZE: SizeId = 's';
export const DEFAULT_RESOLUTION: ResolutionId = 'high';
export const QTY_MIN = 1;
export const QTY_MAX = 25;

export const isSizeId = (v: unknown): v is SizeId => SIZES.some(s => s.id === v);
export const isResolutionId = (v: unknown): v is ResolutionId => RESOLUTIONS.some(r => r.id === v);

export const clampQty = (n: number) =>
  Math.min(QTY_MAX, Math.max(QTY_MIN, Math.round(Number.isFinite(n) ? n : QTY_MIN)));

/** Width × height in cm for this photo at this size, e.g. "24 × 30 cm". */
export function sizeLabel(photo: Pick<Photo, 'w' | 'h'>, size: SizeId): string {
  const long = SIZES.find(s => s.id === size)?.long ?? SIZES[0].long;
  const short = Math.round((long * Math.min(photo.w, photo.h)) / Math.max(photo.w, photo.h));
  const [w, h] = photo.w >= photo.h ? [long, short] : [short, long];
  return `${w} × ${h} cm`;
}

/** Same size in inches (one decimal), e.g. "9.4 × 11.8 in". */
export function sizeLabelInches(photo: Pick<Photo, 'w' | 'h'>, size: SizeId): string {
  const [w, h] = sizeLabel(photo, size).replace(' cm', '').split(' × ').map(Number);
  const inch = (cm: number) => (cm / 2.54).toFixed(1).replace(/\.0$/, '');
  return `${inch(w)} × ${inch(h)} in`;
}

export function resolutionLabel(id: ResolutionId): string {
  const r = RESOLUTIONS.find(x => x.id === id) ?? RESOLUTIONS[0];
  return `${r.label} (${r.short})`;
}
