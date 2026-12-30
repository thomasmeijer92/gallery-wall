import type { Hanging } from "../design/design";
import { setCount, type Wishes } from "../layout/pins";
import { countOf, type Layout } from "../layout/solve";

export interface Match {
  /** The number of frames that the wall gets. */
  readonly count: number;
  readonly wishes: Wishes;
}

/**
 * The wishes that give every picture a frame: as many frames as pictures, or else the first number above that,
 * or as many as the wall holds. Null when that would not help.
 */
export function matchFrames(
  layout: Layout | null,
  hanging: Wishes & Pick<Hanging, "seed">,
  pictures: number,
): Match | null {
  if (!layout || pictures === 0) return null;
  const frames = countOf(layout.mix, "total");
  const counts = layout.counts.total;
  const count = counts.find((other) => other >= pictures) ?? counts.at(-1) ?? frames;
  const helps = count === pictures ? frames !== pictures : frames < Math.min(count, pictures);
  if (!helps) return null;
  return { count, wishes: setCount(hanging, layout.pins, { of: "total", count, seed: hanging.seed }) };
}
