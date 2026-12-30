import { describe, expect, it } from "vitest";
import { groupSolids, isBlocked } from "./solids";

const TABLE = [
  { min: [0, 70, 0], max: [100, 74, 60] },
  { min: [0, 0, 0], max: [5, 70, 5] },
] as const;
const GROUPS = groupSolids([{ parts: TABLE }, { parts: [] }]);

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

  it("follows a piece that is turned", () => {
    const plank = { parts: [{ min: [40, 0, -5], max: [140, 10, 5] }] } as const;
    const up = (turn: number, x: number, z: number) => isBlocked(groupSolids([{ ...plank, turn }]), [x, -10, z], [0, 5, 0], 9);
    expect([up(0, 130, 0), up(0, 0, -130)]).toEqual([true, false]);
    expect([up(Math.PI / 2, 130, 0), up(Math.PI / 2, 0, -130)]).toEqual([false, true]);
    expect([up(Math.PI / 4, 70, -70), up(Math.PI / 4, 70, -50)]).toEqual([true, false]);
  });
});
