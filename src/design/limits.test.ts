import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Design } from "./design";
import { clampDesign, clampTo, limitOf, setMeasurement, type Measurement } from "./limits";

const example = EXAMPLE_DESIGN;

const settledWith = (design: Design, measurement: Measurement, value: number) =>
  clampDesign(setMeasurement(design, measurement, value));

describe("the limits of a measurement", () => {
  it("keeps the cot between the ends of the gallery wall", () => {
    expect(limitOf(example, "to").min).toBe(example.room.from + example.room.cot.width);
    expect(limitOf(example, "from").max).toBe(example.room.to - example.room.cot.width);
    expect(limitOf(settledWith(example, "to", 200), "cotWidth").max).toBe(200 - example.room.from);
  });

  it("keeps the ends of the gallery wall on the wall", () => {
    const narrow = settledWith(example, "wallWidth", 160);
    expect(limitOf(narrow, "to").max).toBe(160);
    expect(narrow.room.to).toBeLessThanOrEqual(160);
    expect(narrow.room.from).toBeLessThan(narrow.room.to);
  });

  it("keeps the mattress under the rail", () => {
    expect(limitOf(example, "mattress").max).toBe(example.room.cot.height - 5);
    const low = settledWith(example, "cotHeight", 40);
    expect(low.room.cot.mattress).toBeLessThanOrEqual(35);
  });

  it("keeps the window in the room and under the ceiling", () => {
    expect(limitOf(example, "windowFrom").max).toBe(example.room.depth - example.room.window.width);
    expect(limitOf(example, "sill").max).toBe(example.room.ceiling - example.room.window.height);
    const shallow = settledWith(example, "depth", 100);
    expect(shallow.room.window.from + shallow.room.window.width).toBeLessThanOrEqual(100);
    const low = settledWith(example, "ceiling", 200);
    expect(low.room.window.sill + low.room.window.height).toBeLessThanOrEqual(200);
  });

  it("leaves room above the cot however low the ceiling is", () => {
    const low = settledWith(example, "ceiling", 200);
    const { min, max } = limitOf(low, "clearance");
    expect(min).toBe(20);
    expect(max).toBeGreaterThanOrEqual(min);
    expect(low.hanging.clearance).toBeGreaterThanOrEqual(min);
    expect(low.hanging.clearance).toBeLessThanOrEqual(max);
  });

  it("climbs higher above the cot when the user owns no frames", () => {
    const owned = limitOf(example, "clearance").max;
    const none = settledWith(example, "ownedCount", 0);
    expect(limitOf(none, "clearance").max).toBeGreaterThan(owned);
  });
});

describe("settling a design", () => {
  it("gives back a design that is already within its limits, so that the view can tell nothing changed", () => {
    expect(clampDesign(example)).toBe(example);
  });

  it("gives the same result when it runs twice", () => {
    const squeezed = clampDesign({ ...example, room: { ...example.room, wallWidth: 150, ceiling: 200, depth: 100 } });
    expect(clampDesign(squeezed)).toEqual(squeezed);
  });

  it("pulls wild numbers into a room that can exist", () => {
    const wild = clampDesign({
      ...example,
      room: {
        wallWidth: -5000,
        ceiling: Number.NaN,
        depth: 1e9,
        from: 900,
        to: 2,
        cot: { width: 9000, depth: -1, height: 1000, mattress: 999 },
        window: { from: -40, width: 1e6, sill: 5000, height: 0 },
      },
    });
    const { room } = wild;
    expect(room.wallWidth).toBe(150);
    expect(room.ceiling).toBe(200);
    expect(room.from).toBeLessThan(room.to);
    expect(room.to).toBeLessThanOrEqual(room.wallWidth);
    expect(room.cot.width).toBeLessThanOrEqual(room.to - room.from);
    expect(room.cot.mattress).toBeLessThan(room.cot.height);
    expect(room.window.from + room.window.width).toBeLessThanOrEqual(room.depth);
    expect(room.window.sill + room.window.height).toBeLessThanOrEqual(room.ceiling);
  });

  it("keeps a wide cot between the ends of a narrow wall", () => {
    const { room } = clampDesign({
      ...example,
      room: { ...example.room, wallWidth: 160, cot: { ...example.room.cot, width: 9000 } },
    });
    expect(room.to).toBeLessThanOrEqual(room.wallWidth);
    expect(room.cot.width).toBe(room.to - room.from);
  });

  it("keeps a cot the size of a bed in the largest room, because its slats slow the daylight down", () => {
    const cot = { ...example.room.cot, width: 9000, depth: 9000 };
    const { room } = clampDesign({ ...example, room: { ...example.room, wallWidth: 1200, to: 1200, depth: 1200, cot } });
    expect([room.cot.width, room.cot.depth]).toEqual([220, 220]);
  });

  it("keeps a narrow window inside a room it sits at the end of", () => {
    const { room } = clampDesign({
      ...example,
      room: { ...example.room, window: { from: 318, width: 2, sill: 268, height: 1 } },
    });
    expect(room.window.from + room.window.width).toBeLessThanOrEqual(room.depth);
    expect(room.window.sill + room.window.height).toBeLessThanOrEqual(room.ceiling);
  });

  it("gives back the design itself when a measurement is set to what it already is", () => {
    expect(setMeasurement(example, "wallWidth", example.room.wallWidth)).toBe(example);
    expect(setMeasurement(example, "wallWidth", 400)).not.toBe(example);
  });

  it("rounds a measurement to whole centimetres and the clearance to five", () => {
    expect(settledWith(example, "cotWidth", 120.4).room.cot.width).toBe(120);
    expect(settledWith(example, "clearance", 52).hanging.clearance).toBe(50);
  });

  it("measures the room above the cot against the formats it keeps, not against the ones it drops", () => {
    const high = { ...example.hanging, owned: { format: "50x70", count: 0 }, clearance: 100 } as const;
    const kept = clampDesign({ ...example, hanging: high });
    const dropped = clampDesign({ ...example, hanging: { ...high, formats: [] } });
    expect(dropped.hanging.clearance).toBe(kept.hanging.clearance);
  });

  it("settles decimals to whole centimetres that still fit together", () => {
    const { room } = clampDesign({
      ...example,
      room: {
        ...example.room,
        to: 345.6,
        from: 300.2,
        cot: { ...example.room.cot, width: 94.4 },
        window: { from: 200.3, width: 119.5, sill: 87.5, height: 210.5 },
      },
    });
    const { cot, window, ...sides } = room;
    for (const cm of Object.values({ ...sides, ...cot, ...window })) expect(Number.isInteger(cm)).toBe(true);
    expect(cot.width).toBeLessThanOrEqual(room.to - room.from);
    expect(window.from + window.width).toBeLessThanOrEqual(room.depth);
    expect(window.sill + window.height).toBeLessThanOrEqual(room.ceiling);
  });

  it("keeps at least one format and one colour", () => {
    const bare = clampDesign({
      ...example,
      hanging: { ...example.hanging, formats: [] },
      look: { ...example.look, frames: { ...example.look.frames, palette: [] } },
    });
    expect(bare.hanging.formats.length).toBeGreaterThan(0);
    expect(bare.look.frames.palette.length).toBeGreaterThan(0);
  });
});

describe("clamping one value", () => {
  it("snaps to the nearest step inside the limits", () => {
    const limit = { min: 20, max: 110, step: 5 };
    expect(clampTo(52, limit)).toBe(50);
    expect(clampTo(53, limit)).toBe(55);
    expect(clampTo(5, limit)).toBe(20);
    expect(clampTo(1e9, limit)).toBe(110);
    expect(clampTo(Number.NaN, limit)).toBe(20);
  });
});
