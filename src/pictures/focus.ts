import type { Focus } from "./picture";

/** The pixels of a small copy of a picture, four bytes per pixel, rows from the top. */
export interface Pixels {
  readonly data: ArrayLike<number>;
  readonly width: number;
  readonly height: number;
}

/** The share of the edge that may hold a piece of the subject, before the subject counts as background. */
const SUBJECT_ON_EDGE = 0.1;
const MIDDLE_PULL = 0.55;
const MOST_SHIFT = 0.62;
/** An upright picture usually holds its subject a little above the middle. */
const UPRIGHT_LIFT = 0.06;

/**
 * Finds the point of a picture that should stay in view, from the spots with a colour that its edge does not have.
 * A lawn, a sky, or a wall runs on to the edge and a subject seldom does.
 */
export function focusOf({ data, width, height }: Pixels): Focus {
  const anchor: Focus = { x: 0.5, y: height > width ? 0.5 - UPRIGHT_LIFT : 0.5 };
  if (width < 2 || height < 2) return anchor;

  const colours = Array.from({ length: width * height }, (_, i) => colourAt(data, i));
  const edge = colours.filter((_, i) => {
    const across = i % width;
    return across === 0 || across === width - 1 || i < width || i >= width * (height - 1);
  });
  const interest = colours.map((colour) => apartFrom(edge, colour));
  const average = interest.reduce((sum, value) => sum + value, 0) / interest.length;

  let total = 0;
  let acrossSum = 0;
  let downSum = 0;
  for (const [i, value] of interest.entries()) {
    const spot = { x: ((i % width) + 0.5) / width, y: (Math.floor(i / width) + 0.5) / height };
    const weight = Math.max(0, value - average) * nearness(spot, anchor);
    total += weight;
    acrossSum += weight * spot.x;
    downSum += weight * spot.y;
  }
  if (total === 0) return anchor;

  return {
    x: towards(anchor.x, acrossSum / total),
    y: towards(anchor.y, downSum / total),
  };
}

type Colour = readonly [red: number, green: number, blue: number];

function colourAt(data: ArrayLike<number>, i: number): Colour {
  return [data[i * 4] ?? 0, data[i * 4 + 1] ?? 0, data[i * 4 + 2] ?? 0];
}

/** How far a colour lies from the nearest colours on the edge. */
function apartFrom(edge: readonly Colour[], [red, green, blue]: Colour): number {
  const steps = edge.map(([r, g, b]) => Math.sqrt((red - r) ** 2 + (green - g) ** 2 + (blue - b) ** 2));
  return steps.sort((a, b) => a - b)[Math.floor(steps.length * SUBJECT_ON_EDGE)] ?? 0;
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
