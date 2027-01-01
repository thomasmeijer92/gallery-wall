import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Design, type Room } from "./design";
import { setMeasurement, valueOf, type Measurement } from "./limits";
import { settleWishes } from "./wishes";

const PANEL: readonly Measurement[] = [
  "wallWidth",
  "depth",
  "ceiling",
  "from",
  "to",
  "cotWidth",
  "cotDepth",
  "cotHeight",
  "mattress",
  "windowFrom",
  "windowWidth",
  "sill",
  "windowHeight",
];

const ATTIC: Room = {
  wallWidth: 260,
  depth: 300,
  ceiling: 215,
  from: 60,
  to: 230,
  cot: { width: 124, depth: 66, height: 82, mattress: 30 },
  window: { from: 90, width: 80, sill: 95, height: 100 },
};
const WIDE: Room = {
  wallWidth: 520,
  depth: 480,
  ceiling: 290,
  from: 260,
  to: 500,
  cot: { width: 145, depth: 78, height: 95, mattress: 42 },
  window: { from: 210, width: 220, sill: 40, height: 230 },
};

/** Fills in the numbers one by one, the way the fields do. */
function fillIn(numbers: readonly (readonly [Measurement, number])[], start = EXAMPLE_DESIGN) {
  let wished: Design = start;
  let design: Design = start;
  for (const [measurement, value] of numbers) {
    wished = setMeasurement(wished, measurement, value);
    design = settleWishes(wished, design);
  }
  return { wished, design };
}

describe("filling in a room", () => {
  it.each([
    ["from top to bottom", PANEL],
    ["from bottom to top", PANEL.toReversed()],
    ["the furniture first", [...PANEL.slice(5), ...PANEL.slice(0, 5)]],
  ])("ends with the numbers that were typed, %s", (_, order) => {
    for (const room of [ATTIC, WIDE]) {
      const own = { ...EXAMPLE_DESIGN, room };
      const { design } = fillIn(order.map((measurement) => [measurement, valueOf(own, measurement)] as const));
      expect(design.room).toEqual(room);
    }
  });

  it("gives back what a lower ceiling or a narrower wall held back", () => {
    const low = fillIn([["ceiling", 200], ["wallWidth", 160]]);
    expect(low.design.room.window.height).toBeLessThan(EXAMPLE_DESIGN.room.window.height);
    expect(low.design.hanging.clearance).toBeLessThan(EXAMPLE_DESIGN.hanging.clearance);
    const again = fillIn([["ceiling", 270], ["wallWidth", 380]], low.wished);
    expect(again.design.room).toEqual(EXAMPLE_DESIGN.room);
    expect(again.design.hanging).toEqual(EXAMPLE_DESIGN.hanging);
  });

  it("keeps the room the same object when a wish does not move it, so that its light stays", () => {
    const { wished, design } = fillIn([["ceiling", 200]]);
    const blue = settleWishes({ ...wished, look: { ...wished.look, wall: "#0000ff" } }, design);
    expect(blue.room).toBe(design.room);
    expect(blue.hanging).toBe(design.hanging);
    expect(blue.look.wall).toBe("#0000ff");
  });
});
