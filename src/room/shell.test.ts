import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { skirting } from "./shell";
import { openingOf, sillNose, windowParts } from "./window";

const { room } = EXAMPLE_DESIGN;
const TO_THE_FLOOR = openingOf({ ...room.window, sill: 0 });

describe("a window that comes down to the floor", () => {
  it("has no skirting in front of it", () => {
    const inFront = skirting(room, TO_THE_FLOOR).filter(
      ({ min, max }) => min[0] === 0 && max[2] > TO_THE_FLOOR.near && min[2] < TO_THE_FLOOR.far,
    );
    expect(inFront).toEqual([]);
  });

  it("has no sill level with the floor of the room", () => {
    const level = windowParts(TO_THE_FLOOR).filter(({ max }) => max[0] > 0 && max[1] === 0);
    expect(level).toEqual([]);
  });
});

it("runs the skirting on under a window with a sill", () => {
  const boards = skirting(room, openingOf(room.window));
  expect(boards.some(({ min, max }) => min[0] === 0 && min[2] === 0 && max[2] === room.depth)).toBe(true);
});

it.each([0, 1, 3, 10])("keeps the sill out of a cot that stands %d cm from the window", (left) => {
  const beside: Room = { ...room, from: 0, to: 2 * left + room.cot.width, window: { ...room.window, from: 20 } };
  const opening = openingOf(beside.window);
  const reach = Math.max(...windowParts(opening, sillNose(beside, opening)).map(({ max }) => max[0]));
  // The legs of the cot are rounded, so a sill that is flush with the wall does not touch them.
  expect(reach).toBeLessThanOrEqual(Math.max(left, 0.5));
});

it("keeps the sill of a high window out of the frames that hang in the same corner", () => {
  const corner: Room = { ...room, from: 1, window: { ...room.window, from: 3, sill: 110, height: 100 } };
  expect(sillNose(corner, openingOf(corner.window))).toBeLessThanOrEqual(corner.from);
});
