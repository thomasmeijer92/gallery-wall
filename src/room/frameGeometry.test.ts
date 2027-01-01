import { describe, expect, it } from "vitest";
import { frameGeometry } from "./frameGeometry";
import { sizeOf, wrongWayRound } from "./testGeometry";

describe("frameGeometry", () => {
  it.each(["straight", "wavy", "ribbed"] as const)("makes a %s frame of the right size with room for the picture", (edge) => {
    const geometry = frameGeometry(33, 43, edge);
    expect(wrongWayRound(geometry)).toBe(0);
    const { min, max } = sizeOf(geometry);
    expect(max[0] - min[0]).toBeCloseTo(33, 1);
    expect(max[1] - min[1]).toBeCloseTo(43, 1);
    const places = geometry.getAttribute("position");
    const isInMiddle = Array.from({ length: places.count }, (_, i) => Math.hypot(places.getX(i), places.getY(i)) < 10);
    expect(isInMiddle).not.toContain(true);
  });
});
