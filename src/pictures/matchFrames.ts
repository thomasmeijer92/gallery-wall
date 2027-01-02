import type { Hanging } from "../design/design";
import { setCount, type WallWishes } from "../layout/pins";
import { countOf, type Layout } from "../layout/solve";

export interface Match {
  /** The number of frames that the wall gets. */
  readonly count: number;
  /** True when it has that number already. */
  readonly isMade: boolean;
  readonly wishes: WallWishes;
}

/**
 * The wishes that give every picture a frame: as many frames as pictures, or else the first number above that,
 * or as many as the wall holds. Null when the wall has more than that and no layout has as many frames as pictures.
 */
export function matchFrames(
  layout: Layout | null,
  hanging: WallWishes & Pick<Hanging, "seed">,
  pictures: number,
): Match | null {
  if (!layout || pictures === 0) return null;
  const frames = countOf(layout.mix, "total");
  const counts = layout.counts.total;
  const count = counts.find((other) => other >= pictures) ?? counts.at(-1) ?? frames;
  if (frames > count && count > pictures) return null;
  const wishes = setCount(hanging, layout.pins, { of: "total", count, seed: hanging.seed });
  return { count, isMade: frames === count, wishes };
}
