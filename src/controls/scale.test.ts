import { describe, expect, it } from "vitest";
import { shareOf, valueAt } from "./scale";

const frames = { min: 5, max: 25, step: 1 };

describe("a slider scale", () => {
  it("puts the lowest and highest value at the ends", () => {
    expect(shareOf(5, frames)).toBe(0);
    expect(shareOf(25, frames)).toBe(1);
    expect(valueAt(0, frames)).toBe(5);
    expect(valueAt(1, frames)).toBe(25);
  });

  it("changes the value halfway between two steps", () => {
    expect(valueAt(0.524, frames)).toBe(15);
    expect(valueAt(0.526, frames)).toBe(16);
  });

  it("stays on the scale when the pointer leaves the slider", () => {
    expect(valueAt(-3, frames)).toBe(5);
    expect(valueAt(7, frames)).toBe(25);
    expect(shareOf(400, frames)).toBe(1);
  });

  it("counts in the given step", () => {
    expect(valueAt(0.4, { min: 1, max: 3, step: 0.5 })).toBe(2);
  });

  it("is full when there is only one value to choose", () => {
    expect(shareOf(2, { min: 2, max: 2, step: 1 })).toBe(1);
    expect(valueAt(0.3, { min: 2, max: 2, step: 1 })).toBe(2);
  });
});
