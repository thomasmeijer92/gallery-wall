import { describe, expect, it } from "vitest";
import { countOf, type Pin } from "./solve";
import { high, pin, solve, total } from "./solve.fixture";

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
