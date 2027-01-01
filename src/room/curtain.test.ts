import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { curtainSurface } from "./curtain";
import { sizeOf, wrongWayRound } from "./testGeometry";

const { room } = EXAMPLE_DESIGN;
const NEAR = room.window.from;

/** A room with the cot this far from the wall with the window. */
const withCotAt = (left: number): Room => ({ ...room, from: 0, to: 2 * left + room.cot.width });

function reachOf(measured: Room, near = NEAR): number | null {
  const curtain = curtainSurface(measured, near);
  return curtain && (sizeOf(curtain.surface.geometry).max[0] ?? null);
}

describe("curtainSurface", () => {
  it.each([8, 10, 14])("stays out of a cot that stands %d cm from the wall", (left) => {
    const reach = reachOf(withCotAt(left));
    expect(reach).not.toBeNull();
    expect(reach).toBeLessThanOrEqual(left);
  });

  it("goes when the cot takes its place", () => {
    expect(reachOf(withCotAt(0))).toBeNull();
  });

  it("keeps its folds when it hangs past the cot", () => {
    expect(reachOf(withCotAt(0), 180)).toBe(reachOf(room, 180));
  });

  it("shows the camera the side that its light was worked out for", () => {
    const geometry = curtainSurface(room, NEAR)?.surface.geometry;
    if (!geometry) throw new Error("Expected a curtain");
    const triangles = (geometry.getIndex()?.count ?? 0) / 3;
    // In the sharpest folds the light turns the corner a little before the cloth does.
    expect(wrongWayRound(geometry)).toBeLessThan(triangles / 50);
  });
});
