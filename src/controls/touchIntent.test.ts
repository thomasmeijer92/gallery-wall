import { describe, expect, it } from "vitest";
import { isSideways, isTap } from "./touchIntent";

describe("a finger on a slider", () => {
  it("moves the slider once it clearly goes sideways", () => {
    expect(isSideways({ x: 9, y: 2 })).toBe(true);
    expect(isSideways({ x: -9, y: -8 })).toBe(true);
  });

  it("leaves the slider alone while it goes up or down", () => {
    expect(isSideways({ x: 0, y: -40 })).toBe(false);
    expect(isSideways({ x: 12, y: 30 })).toBe(false);
    expect(isSideways({ x: 20, y: 20 })).toBe(false);
  });

  it("taps when it wobbles, and no longer when it travelled", () => {
    expect(isTap({ x: 3, y: -4 })).toBe(true);
    expect(isSideways({ x: 3, y: 1 })).toBe(false);
    expect(isTap({ x: 0, y: 30 })).toBe(false);
  });
});
