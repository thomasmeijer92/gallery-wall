import { EXAMPLE_DESIGN, layoutRequestFor, type Design } from "../design/design";
import { solveLayout, type Layout } from "../layout/solve";
import { dressFrames, type Outfit } from "../look/dress";

interface Wall {
  readonly design: Design;
  readonly layout: Layout;
  readonly outfits: ReadonlyMap<string, Outfit>;
}

/** A solved example wall, for the tests of the shopping list and the hanging plan. */
export function wallOf({ count, gap = 5 }: { count: number; gap?: number }): Wall {
  const { hanging } = EXAMPLE_DESIGN;
  const design: Design = {
    ...EXAMPLE_DESIGN,
    hanging: { ...hanging, gap, pins: [{ of: "total", count, seed: hanging.seed }] },
  };
  const layout = solveLayout(layoutRequestFor(design.room, design.hanging));
  if (!layout) throw new Error(`The example room must hold ${count} frames`);
  if (layout.frames.length !== count) {
    throw new Error(`The example room holds ${layout.frames.length} frames, not ${count}`);
  }
  return { design, layout, outfits: dressFrames(layout.frames, design.look.frames) };
}
