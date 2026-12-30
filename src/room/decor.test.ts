import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { rugPlace } from "./decor";
import { CABINET, cotPlace } from "./furniture";

const { room } = EXAMPLE_DESIGN;
const withCot = (from: number, to: number, width: number, depth: number): Room => ({
  ...room,
  from,
  to,
  cot: { ...room.cot, width, depth },
});

describe.each([
  ["the example", room],
  ["a cot in the left corner", withCot(0, 100, 90, 60)],
  ["a cot in the right corner", withCot(230, 380, 140, 90)],
  ["a cot along the whole wall", withCot(0, 380, 370, 65)],
])("rugPlace for %s", (_, measured) => {
  const {
    centre: [x, , z],
    radius,
  } = rugPlace(measured);

  it("lies clear of the legs of the cot", () => {
    const { left, right, front, post } = cotPlace(measured);
    for (const leg of [left, left + post, right - post, right]) expect(Math.hypot(leg - x, front - z)).toBeGreaterThan(radius);
  });

  it("lies between the wall with the window and the cabinets", () => {
    expect(x - radius).toBeGreaterThan(0);
    expect(x + radius).toBeLessThan(measured.wallWidth - CABINET.depth);
  });
});
