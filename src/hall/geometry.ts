import { NIKO_PHOTOS } from '../data/photos';
import type { Photo } from '../data/photos';

/*
 * The hall, in scene units (roughly CSS px at a 1440×900 viewport).
 * +x is right, +y is down, +z points back toward the entrance; the visitor
 * walks toward -z. Prints hang on alternating walls, one per bay.
 */
export const HW = 520;          // half the corridor width
export const BAY = 640;         // length of one bay along z
export const CEIL_Y = -520;
export const FLOOR_Y = 330;
export const FRAME_Y = -40;     // centre height of every print
export const FRAME_MAX = 330;   // longest side of a print (image only)
export const MAT = 30;          // white mat around the image
export const RIM = 12;          // dark frame moulding
export const Z0 = -560;         // centre of the first bay
export const DOOR_Z = Z0 + BAY / 2;
export const LOOK = 1050;       // how far ahead the print you are "walking past" sits
export const GLANCE = 12;       // degrees the head turns toward that print
export const SIDE = 80;         // how far the walk drifts away from the wall being looked at

export interface Hung {
  photo: Photo;
  i: number;
  side: -1 | 1;      // -1 left wall, 1 right wall
  z: number;
  w: number;         // image width / height in scene units
  h: number;
}

export const HUNG: Hung[] = NIKO_PHOTOS.map((photo, i) => {
  const r = photo.w / photo.h;
  const w = r >= 1 ? FRAME_MAX : FRAME_MAX * r;
  const h = r >= 1 ? FRAME_MAX / r : FRAME_MAX;
  return { photo, i, side: i % 2 === 0 ? -1 : 1, z: Z0 - i * BAY, w, h };
});

export const END_Z = Z0 - HUNG.length * BAY + BAY / 2;   // the far wall
export const Z_START = 1500;                            // where you stand when you arrive: outside the door
export const Z_MAX = 1700;
export const Z_MIN = END_Z + 900;

/** Where to stand to be "walking past" print i. */
export const standAt = (i: number) => HUNG[i].z + LOOK;

/** The print you are walking past from camera z, or -1 at the door / -2 at the far wall. */
export function currentAt(z: number): number {
  const probe = z - LOOK;
  if (probe > HUNG[0].z + BAY * 0.55) return -1;
  if (probe < HUNG[HUNG.length - 1].z - BAY * 0.6) return -2;
  let best = 0, d = Infinity;
  HUNG.forEach((h, i) => {
    const dd = Math.abs(h.z - probe);
    if (dd < d) { d = dd; best = i; }
  });
  return best;
}
