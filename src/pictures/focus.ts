import type { Focus } from "./picture";

/** The pixels of a small copy of a picture, four bytes per pixel, rows from the top. */
export interface Pixels {
  readonly data: ArrayLike<number>;
  readonly width: number;
  readonly height: number;
}

const COLOUR_WEIGHT = 0.55;
const MIDDLE_PULL = 0.55;
const MOST_SHIFT = 0.62;
/** An upright picture usually holds its subject a little above the middle. */
const UPRIGHT_LIFT = 0.06;

/**
 * Finds the point of a picture that should stay in view, from where its detail and its colour are.
 * The middle counts for more than the edges, so a busy border does not pull the crop off the subject.
 */
export function focusOf({ data, width, height }: Pixels): Focus {
  const anchor: Focus = { x: 0.5, y: height > width ? 0.5 - UPRIGHT_LIFT : 0.5 };
  if (width < 2 || height < 2) return anchor;

  let total = 0;
  let acrossSum = 0;
  let downSum = 0;
  for (let down = 0; down < height; down++) {
    for (let across = 0; across < width; across++) {
      const spot = { x: (across + 0.5) / width, y: (down + 0.5) / height };
      const weight = interestAt(data, width, height, across, down) * nearness(spot, anchor);
      total += weight;
      acrossSum += weight * spot.x;
      downSum += weight * spot.y;
    }
  }
  if (total === 0) return anchor;

  return {
    x: towards(anchor.x, acrossSum / total),
    y: towards(anchor.y, downSum / total),
  };
}

/** How much a pixel stands out, from the step to its neighbours and from how strong its colour is. */
function interestAt(data: ArrayLike<number>, width: number, height: number, across: number, down: number): number {
  const here = at(data, width, across, down);
  const right = at(data, width, Math.min(across + 1, width - 1), down);
  const below = at(data, width, across, Math.min(down + 1, height - 1));
  const detail = Math.abs(here.light - right.light) + Math.abs(here.light - below.light);
  return detail + COLOUR_WEIGHT * here.colour;
}

interface Pixel {
  /** From 0 (black) to 1 (white). */
  readonly light: number;
  /** From 0 (grey) to 1 (as strong as a colour gets). */
  readonly colour: number;
}

function at(data: ArrayLike<number>, width: number, across: number, down: number): Pixel {
  const start = (down * width + across) * 4;
  const red = data[start] ?? 0;
  const green = data[start + 1] ?? 0;
  const blue = data[start + 2] ?? 0;
  return {
    light: (0.299 * red + 0.587 * green + 0.114 * blue) / 255,
    colour: (Math.max(red, green, blue) - Math.min(red, green, blue)) / 255,
  };
}

/** Counts the middle of the picture for more than its edges, down to a share at the far corners. */
function nearness(spot: Focus, anchor: Focus): number {
  const across = spot.x - anchor.x;
  const down = spot.y - anchor.y;
  return 1 - MIDDLE_PULL * Math.min(1, (across * across + down * down) / 0.5);
}

function towards(anchor: number, found: number): number {
  return Math.min(1, Math.max(0, anchor + (found - anchor) * MOST_SHIFT));
}
