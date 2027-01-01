import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN } from "../design/design";
import { composePhoto } from "./photo";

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
