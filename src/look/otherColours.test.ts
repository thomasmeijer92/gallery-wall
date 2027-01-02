import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, layoutRequestFor } from "../design/design";
import { solveLayout, type PlacedFrame } from "../layout/solve";
import { dressFrames, type FrameStyle } from "./dress";
import { withOtherColours } from "./otherColours";

const COLOURS = ["#2f6db5", "#d9483b", "#f2b632", "#ffffff"];
const PRESSES = 12;

function wallOf(count: number): readonly PlacedFrame[] {
  const { room, hanging } = EXAMPLE_DESIGN;
  const owned = { ...hanging.owned, count: 0 };
  const layout = solveLayout(layoutRequestFor(room, { ...hanging, owned, pins: [{ of: "total", count, seed: 1 }] }));
  if (layout?.frames.length !== count) throw new Error(`The example room must hold ${count} frames`);
  return layout.frames;
}

const coloursOn = (frames: readonly PlacedFrame[], style: FrameStyle) =>
  [...dressFrames(frames, style).values()].map(({ colour }) => colour);

describe("other colours", () => {
  it.each([2, 3, 4])("are never the ones that were on the wall, with %i to choose from", (size) => {
    for (const count of [3, 5, 8, 11]) {
      const frames = wallOf(count);
      let style: FrameStyle = { edge: "straight", palette: COLOURS.slice(0, size), owned: "#c39a6b", seed: 1 };
      for (let press = 1; press <= PRESSES; press += 1) {
        const next = withOtherColours(frames, style);
        expect(coloursOn(frames, next), `press ${press} on a wall of ${count}`).not.toEqual(coloursOn(frames, style));
        style = next;
      }
    }
  });
});
