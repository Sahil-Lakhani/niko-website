/**
 * Small module-level memory that survives route changes inside one visit.
 *
 * - `lifted`: the photo currently "carried" between pages. Whichever page shows
 *   that photo's main image gives it `view-transition-name: print-photo`, so the
 *   picture flies from the wall / index into the print page and back again.
 * - `hall`: where the visitor was standing in the hall, so coming back puts
 *   them in front of the same print.
 */
export const memory = {
  lifted: null as string | null,
  hall: null as null | { z: number; focus: number },
  introPlayed: false,
};

export const VT_NAME = 'print-photo';

/** Style for an image that may be the one carried between pages. */
export function liftStyle(file: string) {
  return memory.lifted === file ? { viewTransitionName: VT_NAME } : undefined;
}
