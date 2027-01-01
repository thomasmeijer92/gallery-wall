import { describe, expect, it } from "vitest";
import { focusOf, type Pixels } from "./focus";

interface Patch {
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  readonly colour: readonly [number, number, number];
}

function pixels(width: number, height: number, patches: readonly Patch[] = []): Pixels {
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (const { from, to, colour } of patches) {
    for (let down = from[1]; down < to[1]; down++) {
      for (let across = from[0]; across < to[0]; across++) {
        const start = (down * width + across) * 4;
        data.set(colour, start);
      }
    }
  }
  return { data, width, height };
}

describe("focusOf", () => {
  it("holds the middle of a wide picture with nothing in it", () => {
    expect(focusOf(pixels(24, 16))).toEqual({ x: 0.5, y: 0.5 });
  });

  it("sits a little above the middle of an upright picture with nothing in it", () => {
    const { x, y } = focusOf(pixels(16, 24));
    expect(x).toBe(0.5);
    expect(y).toBeLessThan(0.5);
    expect(y).toBeGreaterThan(0.4);
  });

  it("moves towards a colourful subject", () => {
    const left = focusOf(pixels(32, 24, [{ from: [3, 4], to: [11, 12], colour: [220, 40, 30] }]));
    expect(left.x).toBeLessThan(0.45);
    const right = focusOf(pixels(32, 24, [{ from: [21, 4], to: [29, 12], colour: [220, 40, 30] }]));
    expect(right.x).toBeGreaterThan(0.55);
  });

  it("moves towards a subject in front of a lawn and a sky", () => {
    const outdoors: Patch[] = [
      { from: [0, 0], to: [32, 10], colour: [135, 185, 235] },
      { from: [0, 10], to: [32, 24], colour: [90, 145, 60] },
    ];
    for (const colour of [
      [210, 60, 50],
      [245, 240, 232],
      [60, 45, 40],
    ] as const) {
      expect(focusOf(pixels(32, 24, [...outdoors, { from: [4, 7], to: [10, 19], colour }])).x).toBeLessThan(0.42);
      expect(focusOf(pixels(32, 24, [...outdoors, { from: [22, 7], to: [28, 19], colour }])).x).toBeGreaterThan(0.58);
    }
  });

  it("holds on to a subject that fills most of the picture", () => {
    const { x } = focusOf(pixels(32, 24, [{ from: [10, 2], to: [31, 23], colour: [225, 180, 155] }]));
    expect(x).toBeGreaterThan(0.5);
  });

  it("keeps some of the pull towards the middle", () => {
    const { x, y } = focusOf(pixels(32, 24, [{ from: [0, 0], to: [6, 6], colour: [10, 90, 200] }]));
    expect(x).toBeGreaterThan(0.1);
    expect(y).toBeGreaterThan(0.1);
  });

  it("favours the subject in the middle over a busy border", () => {
    const border: Patch[] = [
      { from: [0, 0], to: [32, 2], colour: [20, 180, 60] },
      { from: [0, 22], to: [32, 24], colour: [20, 60, 180] },
    ];
    const { y } = focusOf(pixels(32, 24, [...border, { from: [12, 9], to: [20, 15], colour: [230, 60, 40] }]));
    expect(y).toBeGreaterThan(0.42);
    expect(y).toBeLessThan(0.58);
  });

  it("stays between 0 and 1 for every corner", () => {
    for (const [left, top] of [
      [0, 0],
      [26, 0],
      [0, 18],
      [26, 18],
    ] as const) {
      const { x, y } = focusOf(pixels(32, 24, [{ from: [left, top], to: [left + 6, top + 6], colour: [240, 10, 10] }]));
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
  });

  it("gives the middle for a picture too small to read", () => {
    expect(focusOf(pixels(1, 1))).toEqual({ x: 0.5, y: 0.5 });
  });
});
