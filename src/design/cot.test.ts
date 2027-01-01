import { describe, expect, it } from "vitest";
import { insideOf } from "./cot";
import { EXAMPLE_DESIGN } from "./design";

describe("the inside of the cot", () => {
  it("has a mattress of one thickness above the rail, from the highest position down to the floor", () => {
    for (let mattress = 1; mattress <= 80; mattress++) {
      const { underside, bottomRail } = insideOf({ ...EXAMPLE_DESIGN.room.cot, mattress });
      expect(mattress - underside).toBe(Math.min(13, mattress));
      expect(bottomRail).toBeGreaterThanOrEqual(0);
      expect(bottomRail).toBeLessThanOrEqual(Math.min(20, underside));
    }
  });
});
