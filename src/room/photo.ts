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

/** Lets a large screen draw the room softer, because the memory of the graphics card grows with every pixel. */
const MOST_PIXELS = 12e6;
const SHARPNESS = { least: 1.5, most: 2 };

/** How many pixels the photo may get per CSS pixel on a screen of this size: the least and the most. */
export function sharpnessOn({ width, height }: { readonly width: number; readonly height: number }): [number, number] {
  const affordable = Math.sqrt(MOST_PIXELS / (width * height));
  return [Math.min(SHARPNESS.least, affordable), Math.min(SHARPNESS.most, affordable)];
}
