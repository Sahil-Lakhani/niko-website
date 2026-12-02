export type Category = 'Industrial' | 'Rail' | 'Motor' | 'Landscape';

export interface Photo {
  /** Filename stem under public/photos (e.g. '01' → /photos/01.jpg, /photos/sm/01.jpg). */
  file: string;
  /** Native pixel size of the full image. */
  w: number;
  h: number;
  place: string;
  year: string;
  cat: Category;
  film: string;
  camera: string;
  /** Optional object-position for cropped frames (default: center). */
  pos?: string;
}

export type PhotoSize = 'sm' | 'lg';

/** `sm` is 800px on the long edge (grids, carousels); `lg` is the 1600px original (lightbox, stage). */
export function photoSrc(photo: Pick<Photo, 'file'>, size: PhotoSize = 'sm'): string {
  return size === 'lg' ? `/photos/${photo.file}.jpg` : `/photos/sm/${photo.file}.jpg`;
}

export const NIKO_CATEGORIES = ['All', 'Industrial', 'Rail', 'Motor', 'Landscape'] as const;

// Captions are placeholders — edit place / year / camera / film here.
export const NIKO_PHOTOS: Photo[] = [
  { file: '01', w: 1280, h: 1600, place: 'Zwickau',       year: '2024', cat: 'Rail',       film: 'Kodak Portra 400', camera: 'Contax T2' },
  { file: '02', w: 1600, h: 1600, place: 'Duisburg',      year: '2023', cat: 'Industrial', film: 'Kodak Portra 400', camera: 'Hasselblad 500C' },
  { file: '03', w: 1600, h: 1600, place: 'Wesel',         year: '2023', cat: 'Landscape',  film: 'Kodak Portra 160', camera: 'Hasselblad 500C' },
  { file: '04', w: 1280, h: 1600, place: 'Koblenz',       year: '2024', cat: 'Rail',       film: 'Kodak Gold 200',   camera: 'Mamiya 7 II' },
  { file: '05', w: 1200, h: 1600, place: 'Beckum',        year: '2023', cat: 'Industrial', film: 'Kodak Ektar 100',  camera: 'Mamiya RB67' },
  { file: '06', w: 1600, h: 1598, place: 'Maranello',     year: '2024', cat: 'Motor',      film: 'Kodak Portra 400', camera: 'Hasselblad 500C' },
  { file: '07', w: 1600, h: 1600, place: 'Essen',         year: '2022', cat: 'Industrial', film: 'Cinestill 800T',   camera: 'Hasselblad 500C' },
  { file: '08', w: 1600, h: 1600, place: 'Cochem',        year: '2024', cat: 'Landscape',  film: 'Kodak Portra 160', camera: 'Rolleiflex 2.8F' },
  { file: '09', w: 1142, h: 1600, place: 'Leipzig',       year: '2023', cat: 'Rail',       film: 'Cinestill 800T',   camera: 'Contax T2' },
  { file: '10', w: 1280, h: 1600, place: 'Heilbronn',     year: '2024', cat: 'Industrial', film: 'Kodak Ektar 100',  camera: 'Mamiya 7 II' },
  { file: '11', w: 1280, h: 1600, place: 'Duisburg',      year: '2023', cat: 'Industrial', film: 'Kodak Portra 400', camera: 'Mamiya 7 II' },
  { file: '12', w: 1600, h: 1200, place: 'Gelsenkirchen', year: '2022', cat: 'Industrial', film: 'Kodak Portra 400', camera: 'Mamiya 7 II' },
  { file: '13', w: 1600, h: 1598, place: 'Nürburgring',   year: '2024', cat: 'Motor',      film: 'Kodak Portra 400', camera: 'Hasselblad 500C' },
  { file: '14', w: 1280, h: 1600, place: 'Duisburg',      year: '2023', cat: 'Industrial', film: 'Kodak Ektar 100',  camera: 'Mamiya 7 II' },
  { file: '15', w: 1280, h: 1600, place: 'Karlsruhe',     year: '2024', cat: 'Industrial', film: 'Kodak Gold 200',   camera: 'Mamiya 7 II' },
  { file: '16', w: 1280, h: 1600, place: 'Hamm',          year: '2022', cat: 'Rail',       film: 'Kodak Portra 160', camera: 'Mamiya 7 II' },
];

const byFile = (f: string) => NIKO_PHOTOS.find(p => p.file === f)!;

/**
 * The photo's public number: its 1-based position in NIKO_PHOTOS, zero-padded
 * ('02'). Same number as on the tiles ("02 / 16") and the gallery page, so the
 * customer and the photographer read the same thing.
 */
export function photoNumber(file: string): string {
  const i = NIKO_PHOTOS.findIndex(p => p.file === file);
  return i < 0 ? file : String(i + 1).padStart(2, '0');
}

/** Desktop 3D carousel — everything that crops cleanly to the 4:5 card. */
export const HERO_PHOTOS: Photo[] = NIKO_PHOTOS.filter(p => p.h >= p.w);

/** Mobile hero slideshow — natively portrait frames only (full-bleed on a phone). */
export const MOBILE_HERO_PHOTOS: Photo[] = ['01', '04', '09', '10', '11', '14', '15', '16'].map(byFile);

/** About-section images (portrait 4:5 slot). */
export const ABOUT_PHOTOS = {
  portrait: byFile('09'),
  practice: byFile('01'),
  index:    byFile('04'),
};
