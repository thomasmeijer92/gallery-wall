import { describe, expect, it } from "vitest";
import { withUnit } from "./unit";

describe("a number with its unit", () => {
  it("uses the singular for exactly one", () => {
    expect([0, 1, 2].map((count) => withUnit(count, ["lijst", "lijsten"]))).toEqual(["0 lijsten", "1 lijst", "2 lijsten"]);
  });

  it("keeps a unit that has one form", () => {
    expect([1, 2].map((count) => withUnit(count, "cm"))).toEqual(["1 cm", "2 cm"]);
  });
});
