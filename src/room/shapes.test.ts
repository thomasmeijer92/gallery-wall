import { describe, expect, it } from "vitest";
import { panel, softBox, turned } from "./shapes";
import { sizeOf, wrongWayRound } from "./testGeometry";

describe("softBox", () => {
  const box = { min: [10, 0, -5], max: [14, 80, 60] } as const;

  it.each([0, 0.5, 2])("faces outwards and fills its box with a radius of %f", (radius) => {
    const geometry = softBox(box, { radius });
    expect(wrongWayRound(geometry)).toBe(0);
    const { min, max } = sizeOf(geometry);
    min.forEach((value, i) => expect(value).toBeCloseTo(box.min[i] ?? Number.NaN, 3));
    max.forEach((value, i) => expect(value).toBeCloseTo(box.max[i] ?? Number.NaN, 3));
  });
});

describe("panel", () => {
  it("faces the way that its first side times its second side points", () => {
    const { geometry, grid } = panel([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 50, 100], [0, 200]);
    expect(wrongWayRound(geometry)).toBe(0);
    expect(geometry.getAttribute("normal").getY(0)).toBe(1);
    expect(grid).toEqual({ columns: 3, rows: 2 });
  });
});

describe("turned", () => {
  it.each([
    [[0, 1, 0]],
    [[0, 0, 1]],
    [[-1, 0, 0]],
  ] as const)("faces outwards around the axis %j", (axis) => {
    const rings = [
      { radius: 2, out: 0, tilt: 90 },
      { radius: 2, out: 3, tilt: 90 },
      { radius: 1, out: 4, tilt: 45 },
      { radius: 0, out: 4.2, tilt: 0 },
    ];
    expect(wrongWayRound(turned([5, 5, 5], axis, rings))).toBe(0);
  });
});
