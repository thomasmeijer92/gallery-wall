import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { knobs } from "./decor";
import { CABINET, cabinetParts, cabinetPlaces, cotParts, cotPlace } from "./furniture";
import { sizeOf } from "./testGeometry";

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

describe("cabinetPlaces", () => {
  it("leaves the corner to a deep cot that stands in it", () => {
    const { wallWidth } = room;
    const cot = { width: 200, depth: 90, height: 85, mattress: 35 };
    const corner = { ...room, from: 150, to: wallWidth, cot };
    const front = Math.max(...cotParts(corner).map(({ max }) => max[2]));
    const cabinets = cabinetPlaces(corner).flatMap((from) => cabinetParts(wallWidth, from));
    expect(Math.min(...cabinets.map(({ min }) => min[2]))).toBeGreaterThan(front);
  });

  it("keeps the knobs out of a deep cot that ends just in front of the cabinets", () => {
    const right = room.wallWidth - CABINET.depth - 1;
    const beside = { ...room, from: right - 70, to: right, cot: { ...room.cot, width: 70, depth: 140 } };
    const { front } = cotPlace(beside);
    const reached = cabinetPlaces(beside)
      .flatMap((from) => knobs(room.wallWidth, from))
      .map(({ geometry }) => sizeOf(geometry).min)
      .filter(([x = 0, , z = 0]) => x < right && z < front);
    expect(reached).toEqual([]);
  });
});
