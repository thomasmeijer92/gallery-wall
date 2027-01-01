import { describe, expect, it } from "vitest";
import type { Layout, Pin } from "../layout/solve";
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

const FREE = { pins: [], headroom: null, seed: 4 };
const total = (count: number): Pin => ({ of: "total", count, seed: 4, nth: 1 });
const totalOf = (count: number) => ({ count, isMade: false, wishes: { headroom: null, pins: [total(count)] } });

describe("matchFrames", () => {
  it("asks for as many frames as pictures", () => {
    expect(matchFrames(LAYOUT, FREE, 7)).toEqual(totalOf(7));
    expect(matchFrames(LAYOUT, FREE, 3)).toEqual(totalOf(3));
  });

  it("keeps the pins on the sizes", () => {
    const large: Pin = { of: "large", count: 2, seed: 1 };
    const pins: Pin[] = [large, { of: "total", count: 5, seed: 2 }];
    expect(matchFrames(LAYOUT, { ...FREE, pins }, 7)?.wishes.pins).toEqual([large, total(7)]);
  });

  it("takes the first number above when no layout has as many frames as pictures", () => {
    expect(matchFrames(LAYOUT, FREE, 6)?.count).toBe(7);
  });

  it("takes as many as the wall holds when there are more pictures", () => {
    expect(matchFrames(LAYOUT, FREE, 40)?.count).toBe(9);
  });

  it.each([5, 6, 40])("tells that the wall has the number once it does, for %i pictures", (pictures) => {
    const { count } = matchFrames({ ...LAYOUT, mix: { small: 2, medium: 1, large: 0 } }, FREE, pictures) ?? {};
    const after = { ...LAYOUT, mix: { small: count ?? 0, medium: 0, large: 0 } };
    expect(matchFrames(after, FREE, pictures)).toMatchObject({ count, isMade: true });
  });

  it("stays away when the wall has more frames than it needs and cannot have as many as pictures", () => {
    expect(matchFrames(LAYOUT, FREE, 2)).toBeNull();
  });

  it("stays away without pictures or without a layout", () => {
    expect(matchFrames(LAYOUT, FREE, 0)).toBeNull();
    expect(matchFrames(null, FREE, 7)).toBeNull();
  });
});
