import { describe, expect, it } from "vitest";
import { FORMATS } from "./formats";
import { countOf, type Layout, type PlacedFrame } from "./solve";
import { high, pin, solve, total, wall } from "./solve.fixture";

describe("a straight, aligned block", () => {
  for (const gap of [0, 2, 5, 9, 15]) {
    it(`fills its rectangle without holes or overlaps for every number of frames at a gap of ${gap} cm`, () => {
      const { counts } = solve({ gap });
      expect(counts.total.length).toBeGreaterThan(8);
      for (const count of counts.total) {
        const layout = solve({ gap, pins: [total(count)] });
        const play = Math.max(1, gap / 5) + 0.001;
        expect(layout.width).toBeLessThanOrEqual(wall.maxWidth + 0.001);
        expect(layout.height).toBeLessThanOrEqual(wall.maxHeight + 0.001);
        expect(layout.gaps.min).toBeGreaterThanOrEqual(Math.max(0, gap - play));
        expect(layout.gaps.max).toBeLessThanOrEqual(gap + play);
        expect(closestPair(layout.frames)).toBeGreaterThanOrEqual(layout.gaps.min - 0.001);
        expect(widestHole(layout)).toBeLessThanOrEqual(layout.gaps.max + 0.001);
      }
    });
  }

  it("keeps every frame at its outer size, upright or on its side", () => {
    for (const frame of solve().frames) {
      const { short, long } = FORMATS[frame.format];
      const sides = [frame.width - wall.rim, frame.height - wall.rim].sort((a, b) => a - b);
      expect(sides[0]).toBeCloseTo(short);
      expect(sides[1]).toBeCloseTo(long);
    }
  });
});

describe("the height of the block", () => {
  const low = { idealHeight: 75 };
  const seeds = Array.from({ length: 12 }, (_, seed) => seed);

  it("stays near the ideal height while the tool chooses the frames", () => {
    for (const seed of seeds) expect(solve({ ...low, seed }).height).toBeLessThan(80);
  });

  it("grows when the user asks for more frames than hang well in it", () => {
    for (const seed of seeds) expect(solve({ ...low, seed, pins: [total(25)] }).height).toBeGreaterThan(90);
  });

  it("is the height that the user sets, for every height that a layout offers", () => {
    for (const gap of [0, 3, 7, 10, 15]) {
      const { heights } = solve({ ...low, gap });
      expect(heights.length).toBeGreaterThan(4);
      for (const height of heights) {
        const layout = solve({ ...low, gap, height: high(height) });
        expect(layout.height).toBeCloseTo(height);
        expect(layout.heights).toEqual(heights);
      }
    }
  });

  it("is the nearest height that exists when the user asks for another, and the counts follow", () => {
    const { heights, counts } = solve(low);
    expect(solve({ ...low, height: high(-1000) }).height).toBeCloseTo(heights[0] ?? NaN);
    expect(solve({ ...low, height: high(1000) }).height).toBeGreaterThanOrEqual(heights.at(-1) ?? NaN);
    expect(solve({ ...low, height: high(1000) }).counts.total[0]).toBeGreaterThan(counts.total[0] ?? NaN);
  });

  it("does not trade the variety of the frames for a lower block", () => {
    for (const seed of seeds) {
      const { mix } = solve({ ...low, seed, pins: [total(18)] });
      expect(mix.small).toBeLessThan(15);
      expect(mix.medium).toBeGreaterThan(1);
    }
  });
});

describe("the numbers that a slider offers", () => {
  it("each have a layout, and the numbers it leaves out have none", () => {
    const narrow = { maxWidth: 200, gap: 8 };
    const { counts } = solve(narrow);
    expect(counts.total).not.toContain(5);
    for (const of of ["total", "small", "medium", "large"] as const) {
      for (let count = 0; count <= Math.max(...counts[of]); count++) {
        const { mix } = solve({ ...narrow, pins: [pin(of, count)] });
        expect(countOf(mix, of) === count).toBe(counts[of].includes(count));
      }
    }
  });
});

function closestPair(frames: readonly PlacedFrame[]): number {
  return Math.min(...frames.flatMap((a, i) => frames.slice(i + 1).map((b) => distance(a, b))));
}

/** Twice the distance from the emptiest point in the block to its nearest frame. */
function widestHole({ frames, width, height }: Layout): number {
  let widest = 0;
  for (let x = 0; x <= width; x += 1) {
    for (let y = 0; y <= height; y += 1) widest = Math.max(widest, nearestFrame(frames, x, y, widest));
  }
  return 2 * widest;
}

/** The distance to the nearest frame. The search ends at a frame that is no farther than what is known already. */
function nearestFrame(frames: readonly PlacedFrame[], x: number, y: number, known: number): number {
  let nearest = Infinity;
  for (const frame of frames) {
    nearest = Math.min(nearest, distance(frame, { x, y, width: 0, height: 0 }));
    if (nearest <= known) break;
  }
  return nearest;
}

function distance(a: Pick<PlacedFrame, "x" | "y" | "width" | "height">, b: typeof a): number {
  return Math.max(a.x - b.x - b.width, b.x - a.x - a.width, a.y - b.y - b.height, b.y - a.y - a.height);
}
