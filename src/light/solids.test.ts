import { describe, expect, it } from "vitest";
import { groupSolids, isBlocked } from "./solids";

const TABLE = [
  { min: [0, 70, 0], max: [100, 74, 60] },
  { min: [0, 0, 0], max: [5, 70, 5] },
] as const;
const GROUPS = groupSolids([TABLE, []]);

describe("isBlocked", () => {
  it("stops a ray that goes through a part", () => {
    expect(isBlocked(GROUPS, [50, 0, 30], [0, 100, 0], 1)).toBe(true);
  });

  it("lets a ray pass through the open space inside a piece of furniture", () => {
    expect(isBlocked(GROUPS, [50, 30, -10], [0, 0, 100], 1)).toBe(false);
  });

  it("ignores what stands behind the end of the ray", () => {
    expect(isBlocked(GROUPS, [50, 0, 30], [0, 100, 0], 0.5)).toBe(false);
  });

  it("ignores what stands behind the start of the ray", () => {
    expect(isBlocked(GROUPS, [50, 80, 30], [0, 100, 0], 1)).toBe(false);
  });
});
