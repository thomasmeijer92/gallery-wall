import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, layoutRequestFor } from "../design/design";
import { solveLayout, type PlacedFrame } from "../layout/solve";
import { dressFrames, type FrameStyle } from "./dress";
import { MOTIFS } from "./motifs";
import { surprise } from "./surprise";

const WOOD = "#c39a6b";
const style: FrameStyle = { edge: "mix", palette: ["#2f6db5", "#d9483b", "#f2b632", "#ffffff"], owned: WOOD, seed: 1 };

function framesOf(seed: number): readonly PlacedFrame[] {
  const { room, hanging } = EXAMPLE_DESIGN;
  const layout = solveLayout(layoutRequestFor(room, { ...hanging, seed, pins: [{ of: "total", count: 18, seed }] }));
  if (!layout) throw new Error("The example room must hold 18 frames");
  return layout.frames;
}

function coloursOf(frames: readonly PlacedFrame[], palette: readonly string[]) {
  const outfits = dressFrames(frames, { ...style, palette });
  const free = frames.filter((frame) => !frame.owned);
  return palette.map((colour) => free.filter(({ id }) => outfits.get(id)?.colour === colour).length);
}

describe("dressFrames", () => {
  it("leaves the frames that the user already has straight and in their own colour", () => {
    const frames = framesOf(1);
    const outfits = dressFrames(frames, { ...style, edge: "wavy" });
    const owned = frames.filter((frame) => frame.owned).map(({ id }) => outfits.get(id));
    expect(owned).toMatchObject([
      { colour: WOOD, edge: "straight" },
      { colour: WOOD, edge: "straight" },
    ]);
    const others = frames.filter((frame) => !frame.owned).map(({ id }) => outfits.get(id)?.edge);
    expect(new Set(others)).toEqual(new Set(["wavy"]));
  });

  it.each([1, 2, 3, 4, 5, 6])("uses every colour about as often (seed %i)", (seed) => {
    const counts = coloursOf(framesOf(seed), style.palette);
    expect(Math.min(...counts)).toBeGreaterThanOrEqual(2);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(3);
  });

  it("hangs every motif at least once when there is room for it", () => {
    const outfits = dressFrames(framesOf(4), style);
    expect(new Set([...outfits.values()].map(({ motif }) => motif))).toEqual(new Set(MOTIFS));
  });

  it("mixes all three edges", () => {
    const outfits = dressFrames(framesOf(2), style);
    expect(new Set([...outfits.values()].map(({ edge }) => edge)).size).toBe(3);
  });

  it("gives the same wall for the same seed and another wall for the next one", () => {
    const frames = framesOf(3);
    expect(dressFrames(frames, style)).toEqual(dressFrames(frames, style));
    expect(dressFrames(frames, { ...style, seed: 2 })).not.toEqual(dressFrames(frames, style));
  });

  it("works with a single colour", () => {
    expect(coloursOf(framesOf(1), ["#2f6db5"])).toEqual([16]);
  });
});

describe("surprise", () => {
  it("never repeats the palette it replaces", () => {
    let current = style;
    for (let i = 0; i < 50; i++) {
      const next = surprise(current);
      expect(next.palette).not.toEqual(current.palette);
      expect(next.owned).toBe(WOOD);
      current = next;
    }
  });
});
