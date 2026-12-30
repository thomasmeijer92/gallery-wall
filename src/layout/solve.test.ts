import { describe, expect, it } from "vitest";
import { DEFAULT_FORMATS, FORMATS } from "./formats";
import {
  countOf,
  looksTheSame,
  solveLayout,
  type Layout,
  type LayoutRequest,
  type Pin,
  type PinnedLength,
  type PlacedFrame,
} from "./solve";

const wall: LayoutRequest = {
  maxWidth: 280,
  maxHeight: 110,
  idealHeight: 110,
  height: null,
  gap: 5,
  rim: 3,
  formats: DEFAULT_FORMATS,
  owned: { format: "50x70", count: 2 },
  pins: [],
  seed: 1,
};

function solve(change: Partial<LayoutRequest> = {}): Layout {
  const layout = solveLayout({ ...wall, ...change });
  if (!layout) throw new Error("Expected a layout");
  return layout;
}

const pin = (of: Pin["of"], count: number, seed = wall.seed): Pin => ({ of, count, seed });
const total = (count: number) => pin("total", count);
const high = (cm: number, seed = wall.seed): PinnedLength => ({ cm, seed });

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

describe("the frames the user already has", () => {
  it("are in every layout, one on each half of the wall, with others between them", () => {
    for (const change of [{}, { idealHeight: 75, pins: [total(6)] }]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { frames, width, gaps } = solve({ seed, ...change });
        const owned = frames.filter((frame) => frame.owned);
        expect(owned.map((frame) => frame.format)).toEqual(["50x70", "50x70"]);
        const centres = owned.map((frame) => frame.x + frame.width / 2);
        expect(Math.min(...centres)).toBeLessThan(width / 2);
        expect(Math.max(...centres)).toBeGreaterThan(width / 2);
        const between = Math.max(...owned.map(({ x }) => x)) - Math.min(...owned.map((frame) => frame.x + frame.width));
        expect(between).toBeGreaterThan(2 * gaps.max);
      }
    }
  });

  it("fill a block together with more of their size when they are small, and do not hang in a strip", () => {
    for (const format of ["10x15", "13x18", "21x30"] as const) {
      const others = DEFAULT_FORMATS.filter((other) => other !== format);
      for (const formats of [others, [...others, format]]) {
        for (const count of [1, 2]) {
          const { frames, height } = solve({ idealHeight: 75, formats, owned: { format, count } });
          expect(height).toBeGreaterThan(60);
          expect(frames.filter((frame) => frame.owned)).toHaveLength(count);
        }
      }
    }
  });

  it("stay in when their size is switched off for new frames, and no other frame gets that size", () => {
    const formats = DEFAULT_FORMATS.filter((format) => format !== "50x70");
    for (let seed = 1; seed <= 20; seed++) {
      const { frames } = solve({ formats, seed, pins: [pin("large", 4)] });
      expect(frames.filter((frame) => frame.format === "50x70").map((frame) => frame.owned)).toEqual([true, true]);
    }
  });

  it("hang above each other when the wall is too narrow to hang them side by side", () => {
    for (const change of [{ maxWidth: 90 }, { maxWidth: 160, owned: { format: "50x70", count: 3 } }] as const) {
      const { frames, width, height } = solve(change);
      expect(frames.filter((frame) => frame.owned)).toHaveLength("owned" in change ? 3 : 2);
      expect(width).toBeLessThanOrEqual(change.maxWidth);
      expect(height).toBeLessThanOrEqual(wall.maxHeight);
    }
  });

  it("hang without other frames when nothing else fits", () => {
    const { frames } = solve({ maxWidth: 160, maxHeight: 60 });
    expect(frames.map((frame) => frame.owned)).toEqual([true, true]);
  });

  it("leave no layout when they do not fit on the wall", () => {
    expect(solveLayout({ ...wall, maxHeight: 40 })).toBeNull();
    expect(solveLayout({ ...wall, maxWidth: 60 })).toBeNull();
    expect(solveLayout({ ...wall, maxWidth: 60, pins: [total(6)] })).toBeNull();
  });
});

describe("the numbers the user sets", () => {
  it("are met while the other sizes fill the wall", () => {
    for (const [of, count] of [["small", 3], ["large", 3], ["medium", 5]] as const) {
      const layout = solve({ pins: [pin(of, count)] });
      expect(layout.mix[of]).toBe(count);
      expect(layout.pins).toEqual([pin(of, count)]);
    }
  });

  it("are met together when a mix exists", () => {
    const pins = [total(14), pin("large", 3)];
    const layout = solve({ pins });
    expect(layout.frames).toHaveLength(14);
    expect(layout.mix.large).toBe(3);
    expect(layout.pins).toEqual(pins);
  });

  it("give way from old to new when they contradict each other", () => {
    const layout = solve({ pins: [total(8), pin("small", 12)] });
    expect(layout.mix.small).toBe(12);
    expect(layout.pins).toEqual([pin("small", 12)]);
  });

  it("leave the wall as it is when they are the numbers in view", () => {
    for (const gap of [2, 5, 9]) {
      for (let seed = 1; seed <= 6; seed++) {
        const seen = { gap, seed, idealHeight: 75 };
        const { mix, frames, height } = solve(seen);
        expect(solve({ ...seen, height: high(Math.round(height), seed) }).frames).toEqual(frames);
        const pins: Pin[] = [];
        for (const of of ["large", "total", "small", "medium"] as const) {
          pins.push(pin(of, countOf(mix, of), seed));
          const locked = solve({ ...seen, pins });
          expect(locked.frames).toEqual(frames);
          expect(locked.pins).toEqual(pins);
        }
      }
    }
  });

  it("stay on their sliders when a lock keeps a wall of a height that no other wall gets", () => {
    for (const seed of [1, 3, 4, 6]) {
      const seen = { maxWidth: 180, idealHeight: 75, gap: 2, seed };
      const { mix, counts } = solve({ ...seen, height: high(Math.round(solve(seen).height), seed) });
      for (const of of ["total", "small", "medium", "large"] as const) expect(counts[of]).toContain(countOf(mix, of));
    }
  });

  it("all move to the nearest number that fits when a newer wish leaves no room for them", () => {
    const pins = [pin("small", 9), total(12)];
    const { heights } = solve({ idealHeight: 75, pins });
    const lowest = solve({ idealHeight: 75, pins, height: high(heights[0] ?? NaN) });
    expect(lowest.pins.map(({ of }) => of)).toEqual(["small", "total"]);
    expect(lowest.mix.small).toBe(lowest.pins[0]?.count);
  });

  it("move to the nearest number that fits", () => {
    const { counts } = solve();
    expect(solve({ pins: [total(99)] }).frames).toHaveLength(Math.max(...counts.total));
    expect(solve({ pins: [pin("large", 0)] }).mix.large).toBe(2);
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

describe("the seed", () => {
  it("gives the same layout every time, so a shared link shows the same wall", () => {
    expect(solve({ seed: 7 })).toEqual(solve({ seed: 7 }));
  });

  it("gives another layout when it changes", () => {
    const layouts = Array.from({ length: 10 }, (_, seed) => JSON.stringify(solve({ seed }).frames));
    expect(new Set(layouts).size).toBeGreaterThan(8);
  });

  it("always brings another mix of sizes than the seed before, on a narrow wall too", () => {
    for (const maxWidth of [180, 280, 600]) {
      const mixes = Array.from({ length: 10 }, (_, seed) => JSON.stringify(solve({ maxWidth, idealHeight: 75, seed }).mix));
      for (const [i, mix] of mixes.entries()) expect(mix).not.toBe(mixes[i + 1]);
    }
  });

  it("brings another layout after a lock on what is in view", () => {
    for (const seed of [1, 3, 5]) {
      const seen = { maxWidth: 250, idealHeight: 75, gap: 3, seed };
      const { frames, height, mix } = solve(seen);
      for (const lock of [{ height: high(Math.round(height), seed) }, { pins: [pin("total", countOf(mix, "total"), seed)] }]) {
        expect(looksTheSame(solve({ ...seen, ...lock }).frames, frames)).toBe(true);
        const next = [1, 2].map((press) => solve({ ...seen, ...lock, seed: seed + press }));
        expect(next.some((layout) => !looksTheSame(layout.frames, frames))).toBe(true);
      }
    }
  });

  it("brings another layout for every number of frames, unless that layout is the only one", () => {
    const narrow = { maxWidth: 200, idealHeight: 75 };
    const alone: number[] = [];
    for (const count of solve(narrow).counts.total) {
      const layouts = Array.from({ length: 6 }, (_, seed) => solve({ ...narrow, seed, pins: [total(count)] }));
      const looks = layouts.map(({ frames }) => JSON.stringify(frames));
      const repeats = looks.filter((look, i) => look === looks[i + 1]).length;
      const isAlone = layouts.every((layout) => !layout.hasOthers);
      expect(repeats).toBe(isAlone ? 5 : 0);
      if (isAlone) alone.push(count);
    }
    expect(alone).toContain(5);
    expect(alone).not.toContain(6);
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
