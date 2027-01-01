import { describe, expect, it } from "vitest";
import { DEFAULT_FORMATS, FORMATS, FORMAT_IDS } from "./formats";
import { fitsOnlyOwned, solveLayout } from "./solve";
import { pin, solve, total, wall } from "./solve.fixture";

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

  it.each(FORMAT_IDS.filter((id) => FORMATS[id].sizeClass === "small"))(
    "never leave one frame of %s alone on the wall, whichever other sizes take part",
    (format) => {
      const others = FORMAT_IDS.filter((other) => other !== format);
      const choices = [...others.map((other) => [other]), others.filter((other) => FORMATS[other].long >= 50)];
      for (const formats of choices) {
        const { frames } = solve({ idealHeight: 75, formats, owned: { format, count: 1 } });
        expect(frames.length, formats.join(" ")).toBeGreaterThan(3);
      }
    },
  );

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
    const layout = solve({ maxWidth: 160, maxHeight: 60 });
    expect(layout.frames.map((frame) => frame.owned)).toEqual([true, true]);
    expect(fitsOnlyOwned(layout)).toBe(true);
  });

  it("do not hang alone on a narrow wall where more fits, unless the user asks for that", () => {
    for (const [maxWidth, seed] of [[119, 7], [125, 27], [129, 7]] as const) {
      const narrow = { maxWidth, maxHeight: 105, idealHeight: 75, seed };
      expect(solve(narrow).frames.length).toBeGreaterThan(2);
      expect(solve({ ...narrow, pins: [total(2)] }).frames.map((frame) => frame.owned)).toEqual([true, true]);
    }
  });

  it("can hang alone because few frames are asked for, while more would fit", () => {
    const layout = solve({ owned: { format: "10x15", count: 2 }, pins: [total(2)] });
    expect(layout.frames.every((frame) => frame.owned)).toBe(true);
    expect(fitsOnlyOwned(layout)).toBe(false);
  });

  it("leave no layout when they do not fit on the wall", () => {
    expect(solveLayout({ ...wall, maxHeight: 40 })).toBeNull();
    expect(solveLayout({ ...wall, maxWidth: 60 })).toBeNull();
    expect(solveLayout({ ...wall, maxWidth: 60, pins: [total(6)] })).toBeNull();
  });
});
