import { describe, expect, it } from "vitest";
import { isAt, shareOf, stepTo, valueAt } from "./scale";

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

  it("is at its start when there is only one value", () => {
    expect(shareOf(2, { min: 2, max: 2, step: 1 })).toBe(0);
    expect(valueAt(0.3, { min: 2, max: 2, step: 1 })).toBe(2);
    expect(isAt(0, 2, { min: 2, max: 2, step: 1 })).toBe(true);
    expect(isAt(0.3, 2, { min: 2, max: 2, step: 1 })).toBe(false);
  });

  it("knows whether the grip is at a value", () => {
    expect(isAt(0.52, 15, frames)).toBe(true);
    expect(isAt(0.52, 16, frames)).toBe(false);
  });
});

describe("a slider scale with missing steps", () => {
  const scale = { min: 0, max: 14, step: 1, stops: [0, 7, 14] };

  it("offers only the values that exist, whichever is nearest to the pointer", () => {
    expect(valueAt(3 / 14, scale)).toBe(0);
    expect(valueAt(4 / 14, scale)).toBe(7);
    expect(valueAt(1, scale)).toBe(14);
  });

  it("lets a key press pass over the missing steps in both directions", () => {
    expect(stepTo(1, 0, scale)).toBe(7);
    expect(stepTo(6, 7, scale)).toBe(0);
    expect(stepTo(14, 0, scale)).toBe(14);
  });

  it("leaves a key press alone when every step exists", () => {
    expect(stepTo(6, 5, frames)).toBe(6);
  });
});
