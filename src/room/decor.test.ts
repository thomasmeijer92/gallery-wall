import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { rugPlace } from "./decor";
import { CABINET, cotPlace } from "./furniture";
import { legsOf, seatPlace } from "./seat";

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
  ["a cot with its head against the wall", withCot(35, 345, 76, 146)],
  ["a deep cot in the right corner", withCot(230, 380, 60, 200)],
  ["a deep cot right next to the chair", withCot(118, 238, 120, 140)],
])("rugPlace for %s", (_, measured) => {
  const {
    centre: [x, , z],
    radius,
  } = rugPlace(measured);

  it("lies clear of the legs of the cot", () => {
    const { left, right, back, front, post } = cotPlace(measured);
    for (const foot of [left, left + post, right - post, right]) {
      for (const depth of [back, back + post, front - post, front]) {
        expect(Math.hypot(foot - x, depth - z)).toBeGreaterThan(radius);
      }
    }
  });

  it("lies clear of the whole front of a cot that rests on the floor", () => {
    const resting = { ...measured, cot: { ...measured.cot, mattress: 5 } };
    const { left, right, back, front } = cotPlace(resting);
    const rug = rugPlace(resting);
    const [across, , along] = rug.centre;
    const apart = [Math.max(0, left - across, across - right), Math.max(0, back - along, along - front)];
    expect(Math.hypot(...apart)).toBeGreaterThan(rug.radius);
  });

  it("lies under the front legs of the chair, if there is one", () => {
    const seat = seatPlace(measured);
    const chairLegs = seat ? legsOf(seat).slice(0, 4) : [];
    const onRug = chairLegs.filter(({ at }) => Math.hypot(at[0] - x, at[2] - z) < radius);
    expect(onRug.length).toBeGreaterThanOrEqual(chairLegs.length / 2);
  });

  it("lies between the wall with the window and the cabinets", () => {
    expect(x - radius).toBeGreaterThan(0);
    expect(x + radius).toBeLessThan(measured.wallWidth - CABINET.depth);
  });
});
