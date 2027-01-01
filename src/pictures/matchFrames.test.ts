import { describe, expect, it } from "vitest";
import type { Layout } from "../layout/solve";
import { matchFrames } from "./matchFrames";

const LAYOUT: Layout = {
  width: 200,
  height: 120,
  frames: [],
  mix: { small: 2, medium: 2, large: 1 },
  gaps: { min: 5, max: 5 },
  pins: [],
  heights: [120],
  hasOthers: true,
  counts: {
    total: [3, 5, 7, 8, 9],
    small: [0, 1, 2, 3, 4, 5],
    medium: [0, 1, 2, 3, 4],
    large: [0, 1, 2],
  },
};

describe("matchFrames", () => {
  it("asks for as many frames as pictures", () => {
    expect(matchFrames(LAYOUT, [], 7)).toEqual({ count: 7, pins: [{ of: "total", count: 7 }] });
    expect(matchFrames(LAYOUT, [], 3)).toEqual({ count: 3, pins: [{ of: "total", count: 3 }] });
  });

  it("keeps the pins on the sizes", () => {
    const pins = [{ of: "large", count: 2 } as const, { of: "total", count: 5 } as const];
    expect(matchFrames(LAYOUT, pins, 7)?.pins).toEqual([
      { of: "large", count: 2 },
      { of: "total", count: 7 },
    ]);
  });

  it("takes the first number above when no layout has as many frames as pictures", () => {
    expect(matchFrames(LAYOUT, [], 6)?.count).toBe(7);
  });

  it("takes as many as the wall holds when there are more pictures", () => {
    expect(matchFrames(LAYOUT, [], 40)?.count).toBe(9);
    expect(matchFrames({ ...LAYOUT, mix: { small: 5, medium: 3, large: 1 } }, [], 40)).toBeNull();
  });

  it("stays away when every picture already has a frame", () => {
    expect(matchFrames(LAYOUT, [], 5)).toBeNull();
    expect(matchFrames(LAYOUT, [], 4)).toBeNull();
    expect(matchFrames(LAYOUT, [], 2)).toBeNull();
  });

  it("stays away without pictures or without a layout", () => {
    expect(matchFrames(LAYOUT, [], 0)).toBeNull();
    expect(matchFrames(null, [], 7)).toBeNull();
  });
});
