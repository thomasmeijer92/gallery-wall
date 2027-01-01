import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN } from "../design/design";
import { skirting } from "./shell";
import { openingOf, windowParts } from "./window";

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
