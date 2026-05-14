export interface Photo {
  seed: string;
  w: number;
  h: number;
  place: string;
  year: string;
}

export function photoSrc(seed: string, w: number, h: number, grayscale = true): string {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/${w}/${h}${grayscale ? '?grayscale' : ''}`;
}

export const NIKO_HERO: Photo = { seed: 'niko-hero-04', w: 2400, h: 1600, place: 'Lisbon', year: '2025' };
export const NIKO_PORTRAIT: Photo = { seed: 'niko-portrait-2', w: 1200, h: 1500, place: 'Lisbon', year: '2025' };

export const NIKO_PHOTOS: Photo[] = [
  { seed: 'niko-rua-08',    w: 800, h: 1100, place: 'Lisbon',       year: '2024' },
  { seed: 'kyoto-2',        w: 800, h: 1000, place: 'Kyoto',        year: '2023' },
  { seed: 'iceland-9',      w: 800, h: 1180, place: 'Reykjavík',    year: '2025' },
  { seed: 'naples-22',      w: 800, h: 980,  place: 'Naples',       year: '2024' },
  { seed: 'porto-11',       w: 800, h: 1140, place: 'Porto',        year: '2025' },
  { seed: 'berlin-44',      w: 800, h: 1240, place: 'Berlin',       year: '2023' },
  { seed: 'tokyo-3',        w: 800, h: 900,  place: 'Tokyo',        year: '2024' },
  { seed: 'athens-71',      w: 800, h: 1160, place: 'Athens',       year: '2025' },
  { seed: 'rome-19',        w: 800, h: 1080, place: 'Rome',         year: '2023' },
  { seed: 'paris-7',        w: 800, h: 1220, place: 'Paris',        year: '2024' },
  { seed: 'newyork-2',      w: 800, h: 960,  place: 'New York',     year: '2025' },
  { seed: 'havana-31',      w: 800, h: 1180, place: 'Havana',       year: '2023' },
  { seed: 'tangier-5',      w: 800, h: 1040, place: 'Tangier',      year: '2024' },
  { seed: 'oslo-12',        w: 800, h: 1200, place: 'Oslo',         year: '2025' },
  { seed: 'mexico-18',      w: 800, h: 1100, place: 'Mexico City',  year: '2024' },
  { seed: 'marrakech-9',    w: 800, h: 1240, place: 'Marrakech',    year: '2023' },
  { seed: 'venice-3',       w: 800, h: 1080, place: 'Venice',       year: '2024' },
  { seed: 'seoul-91',       w: 800, h: 980,  place: 'Seoul',        year: '2025' },
  { seed: 'milan-6',        w: 800, h: 1180, place: 'Milan',        year: '2024' },
  { seed: 'vienna-4',       w: 800, h: 1100, place: 'Vienna',       year: '2023' },
  { seed: 'london-77',      w: 800, h: 1140, place: 'London',       year: '2025' },
  { seed: 'barcelona-2',    w: 800, h: 1020, place: 'Barcelona',    year: '2024' },
  { seed: 'istanbul-8',     w: 800, h: 1200, place: 'Istanbul',     year: '2023' },
  { seed: 'copenhagen-3',   w: 800, h: 1080, place: 'Copenhagen',   year: '2025' },
  { seed: 'edinburgh-5',    w: 800, h: 1180, place: 'Edinburgh',    year: '2024' },
];
