import { describe, expect, it } from "vitest";
import { headroomOf } from "./headroom";

const layout = { height: 73.6, heights: [60, 75, 90] };

describe("the space up to the ceiling", () => {
  it("is the one on the wall, which is always a stop of the slider", () => {
    expect(headroomOf(layout, 140, null)).toEqual({ space: 66, stops: [50, 65, 66, 80] });
  });

  it("does not jump when someone locks what is on the wall", () => {
    const { space } = headroomOf(layout, 140, null);
    expect(headroomOf(layout, 140, space).space).toBe(space);
  });

  it("is the nearest stop while a layout with another space is on its way", () => {
    expect(headroomOf(layout, 140, 52).space).toBe(50);
    expect(headroomOf(layout, 140, 200).space).toBe(80);
  });

  it("offers every space once", () => {
    expect(headroomOf({ height: 75.2, heights: [60, 75, 90] }, 140, null).stops).toEqual([50, 65, 80]);
  });
});
