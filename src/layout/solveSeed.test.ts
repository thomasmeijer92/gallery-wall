import { describe, expect, it } from "vitest";
import { countOf, looksTheSame } from "./solve";
import { high, pin, solve, total } from "./solve.fixture";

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
