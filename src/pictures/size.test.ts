import { describe, expect, it } from "vitest";
import { scaleWithin } from "./size";

describe("scaleWithin", () => {
  it("leaves a small picture alone", () => {
    expect(scaleWithin({ width: 800, height: 600 }, 1600)).toEqual({ width: 800, height: 600 });
  });

  it("brings the longest side down to the limit", () => {
    expect(scaleWithin({ width: 4000, height: 3000 }, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(scaleWithin({ width: 3000, height: 4000 }, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it("keeps the proportions within a pixel", () => {
    const { width, height } = scaleWithin({ width: 4032, height: 3021 }, 1600);
    expect(Math.max(width, height)).toBe(1600);
    expect(width / height).toBeCloseTo(4032 / 3021, 2);
  });

  it("never gives a side of nothing", () => {
    expect(scaleWithin({ width: 2000, height: 3 }, 32)).toEqual({ width: 32, height: 1 });
  });
});
