import { describe, expect, it } from "vitest";
import type { Layout } from "../layout/solve";
import { pinsForPictures } from "./matchFrames";

const LAYOUT: Layout = {
  width: 200,
  height: 120,
  frames: [],
  mix: { small: 2, medium: 2, large: 1 },
  gaps: { min: 5, max: 5 },
  pins: [],
  heights: [120],
  counts: {
    total: [3, 5, 7, 8, 9],
    small: [0, 1, 2, 3, 4, 5],
    medium: [0, 1, 2, 3, 4],
    large: [0, 1, 2],
  },
};

describe("pinsForPictures", () => {
  it("pins the total on the number of pictures", () => {
    expect(pinsForPictures(LAYOUT, [], 7)).toEqual([{ of: "total", count: 7 }]);
  });

  it("keeps the pins on the sizes", () => {
    const pins = [{ of: "large", count: 2 } as const, { of: "total", count: 5 } as const];
    expect(pinsForPictures(LAYOUT, pins, 7)).toEqual([
      { of: "large", count: 2 },
      { of: "total", count: 7 },
    ]);
  });

  it("stays away when the wall already holds that many", () => {
    expect(pinsForPictures(LAYOUT, [], 5)).toBeNull();
  });

  it("stays away when no layout of this wall holds that many", () => {
    expect(pinsForPictures(LAYOUT, [], 2)).toBeNull();
    expect(pinsForPictures(LAYOUT, [], 4)).toBeNull();
    expect(pinsForPictures(LAYOUT, [], 10)).toBeNull();
  });

  it("stays away without pictures or without a layout", () => {
    expect(pinsForPictures(LAYOUT, [], 0)).toBeNull();
    expect(pinsForPictures(null, [], 7)).toBeNull();
  });
});
