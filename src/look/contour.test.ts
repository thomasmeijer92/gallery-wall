import { describe, expect, it } from "vitest";
import { contour, FACE_WIDTH } from "./contour";

const sizes = [
  [16, 21],
  [33, 43],
  [73, 53],
] as const;

describe.each(["wavy", "ribbed"] as const)("a %s edge", (edge) => {
  it.each(sizes)("fills %i by %i cm without crossing it, so frames can touch", (width, height) => {
    const points = contour(width, height, edge);
    const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)];
    expect(Math.min(...xs, ...ys)).toBeGreaterThanOrEqual(-1e-9);
    expect(Math.min(...xs)).toBeLessThan(0.1);
    expect(Math.min(...ys)).toBeLessThan(0.1);
    expect(Math.max(...xs)).toBeLessThanOrEqual(width + 1e-9);
    expect(Math.max(...xs)).toBeGreaterThan(width - 0.1);
    expect(Math.max(...ys)).toBeLessThanOrEqual(height + 1e-9);
    expect(Math.max(...ys)).toBeGreaterThan(height - 0.1);
  });

  it.each(sizes)("closes without a jump at %i by %i cm", (width, height) => {
    const points = contour(width, height, edge);
    const steps = points.map((point, i) => {
      const next = points[(i + 1) % points.length] ?? point;
      return Math.hypot(next.x - point.x, next.y - point.y);
    });
    expect(Math.max(...steps)).toBeLessThan(1);
  });

  it.each(sizes)("is the same left and right, and above and below, at %i by %i cm", (width, height) => {
    const points = contour(width, height, edge);
    const distanceTo = (x: number, y: number) => Math.min(...points.map((point) => Math.hypot(point.x - x, point.y - y)));
    const furthest = Math.max(...points.map(({ x, y }) => Math.max(distanceTo(width - x, y), distanceTo(x, height - y))));
    expect(furthest).toBeLessThan(0.01);
  });

  it("leaves some of the frame in front of the picture, also in the valleys", () => {
    const [width, height] = [33, 43];
    const inside = FACE_WIDTH[edge];
    const deepest = contour(width, height, edge).filter(({ y }) => y > 6 && y < height - 6);
    expect(Math.max(...deepest.map(({ x }) => Math.min(x, width - x)))).toBeLessThan(inside - 0.5);
  });
});
