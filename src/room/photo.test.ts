import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN } from "../design/design";
import { composePhoto, sharpnessOn } from "./photo";

const { room } = EXAMPLE_DESIGN;

describe.each([0.6, 0.9, 1.2, 1.8, 3.5])("composePhoto for a picture with aspect %f", (aspect) => {
  const { left, right, bottom, top } = composePhoto(room, aspect);

  it("shows the whole gallery wall from the floor to the ceiling", () => {
    expect(left).toBeLessThan(0);
    expect(right).toBeGreaterThan(room.wallWidth);
    expect(bottom).toBeLessThan(0);
    expect(top).toBeGreaterThan(room.ceiling);
  });

  it("does not stretch the wall", () => {
    expect((right - left) / (top - bottom)).toBeCloseTo(aspect, 5);
  });
});

describe("sharpnessOn", () => {
  it("is full on a phone and a laptop", () => {
    expect(sharpnessOn({ width: 390, height: 844 })).toEqual([1.5, 2]);
    expect(sharpnessOn({ width: 1728, height: 1117 })).toEqual([1.5, 2]);
  });

  it.each([
    [3840, 2160],
    [5120, 2880],
  ])("keeps a photo that fills a screen of %i by %i within twelve million pixels", (width, height) => {
    const [least, most] = sharpnessOn({ width, height });
    expect(least).toBeLessThanOrEqual(most);
    expect(width * most * height * most).toBeLessThanOrEqual(12e6 + 1);
  });
});
