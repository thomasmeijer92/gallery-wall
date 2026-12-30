import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { cotParts } from "./furniture";

const { room } = EXAMPLE_DESIGN;

describe.each([5, 15, 35, 80])("cotParts for a mattress that ends at %d cm", (mattress) => {
  const parts = cotParts({ ...room, cot: { ...room.cot, mattress } } satisfies Room);
  const bed = parts.find(({ finish }) => finish === "sheet");

  it("has no part that is inside out", () => {
    for (const { min, max } of parts) max.forEach((value, axis) => expect(value).toBeGreaterThan(min[axis] ?? value));
  });

  it("puts a mattress of a normal thickness at the height that was asked", () => {
    expect(bed?.max[1]).toBe(mattress);
    expect(bed?.min[1]).toBe(Math.max(0, mattress - 13));
  });
});
