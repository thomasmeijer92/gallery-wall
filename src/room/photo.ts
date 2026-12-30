import type { Room } from "../design/design";
import type { Triple } from "../light/triple";

/** A photo of the room, taken straight at the gallery wall. The edges are measured on that wall. */
export interface Photo {
  readonly eye: Triple;
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

/** From the gallery wall to the camera, compared with the width of that wall. */
const DISTANCE = 1.55;
const EYE_HEIGHT = 128;
const LEAST_CEILING = 12;
const LEAST_FLOOR = 62;
const FLOOR_SHARE = 0.76;
const SIDE = { least: 16, most: 62 };

/** Fits the whole gallery wall in a picture that is `aspect` times as wide as it is high. */
export function composePhoto({ wallWidth, ceiling }: Room, aspect: number): Photo {
  const side = Math.min(SIDE.most, Math.max(SIDE.least, SIDE.least + (aspect - 0.95) * 210));
  const height = Math.max((wallWidth + 2 * side) / aspect, ceiling + LEAST_CEILING + LEAST_FLOOR);
  const width = height * aspect;
  const bottom = -(height - ceiling) * FLOOR_SHARE;
  const left = (wallWidth - width) / 2;
  return {
    eye: [wallWidth / 2, EYE_HEIGHT, wallWidth * DISTANCE],
    left,
    right: left + width,
    bottom,
    top: bottom + height,
  };
}
