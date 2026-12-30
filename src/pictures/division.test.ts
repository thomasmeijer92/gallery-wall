import { afterEach, describe, expect, it, vi } from "vitest";
import { FIRST_DIVISION, keepDivision, keptDivision } from "./division";

function browserWith(kept: string | null) {
  const shelf = new Map(kept === null ? [] : [["gallery-wall-division", kept]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => shelf.get(key) ?? null,
    setItem: (key: string, value: string) => shelf.set(key, value),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the division over the frames", () => {
  it("is still there on the next visit", () => {
    browserWith(null);
    expect(keptDivision()).toEqual(FIRST_DIVISION);
    keepDivision({ seed: 7, leaves: "30x40-2" });
    expect(keptDivision()).toEqual({ seed: 7, leaves: "30x40-2" });
  });

  it("starts over when something else was kept", () => {
    const strange = ['{"seed":"7","leaves":null}', '{"seed":1e999,"leaves":null}', '{"seed":2,"leaves":3}'];
    for (const kept of ["", "seven", "7", "{}", ...strange]) {
      browserWith(kept);
      expect(keptDivision()).toEqual(FIRST_DIVISION);
    }
  });

  it("works for one visit in a browser that allows no storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("SecurityError");
      },
    });
    expect(() => keepDivision({ seed: 7, leaves: null })).not.toThrow();
    expect(keptDivision()).toEqual(FIRST_DIVISION);
  });
});
