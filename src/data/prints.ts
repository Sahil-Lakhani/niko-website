/**
 * Print options shown on each print page.
 * PLACEHOLDERS — edit sizes and papers to match what the studio actually offers.
 * `soldOut` sizes are shown but can't be picked.
 */
export const PRINT_SIZES = [
  { id: '20x25', label: '20 × 25 cm' },
  { id: '30x40', label: '30 × 40 cm' },
  { id: '50x60', label: '50 × 60 cm' },
  { id: '70x90', label: '70 × 90 cm', soldOut: true },
] as const;

export const PRINT_PAPERS = [
  { id: 'matte', label: 'Fibre matte' },
  { id: 'lustre', label: 'C-type lustre' },
] as const;

export const EDITION = 'Edition of 12, signed and numbered';

export type PrintChoice = { size: string; paper: string };
export const DEFAULT_CHOICE: PrintChoice = { size: '30x40', paper: 'matte' };

export const sizeLabel = (id: string) => PRINT_SIZES.find(s => s.id === id)?.label ?? id;
export const paperLabel = (id: string) => PRINT_PAPERS.find(p => p.id === id)?.label ?? id;
