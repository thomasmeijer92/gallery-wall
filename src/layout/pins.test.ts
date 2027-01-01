import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, layoutRequestFor, type Hanging } from "../design/design";
import { pinsInForce, setCount, setHeadroom, toggleCount, toggleHeadroom } from "./pins";
import { countOf, solveLayout, type Counted, type Layout, type Pin } from "./solve";

const total: Pin = { of: "total", count: 17, seed: 1 };
const large: Pin = { of: "large", count: 4, seed: 1 };
const small: Pin = { of: "small", count: 12, seed: 1 };

const COUNTED = ["total", "small", "medium", "large"] as const satisfies readonly Counted[];
const start = EXAMPLE_DESIGN.hanging;

function hang(hanging: Hanging): Layout {
  const layout = solveLayout(layoutRequestFor(EXAMPLE_DESIGN.room, hanging));
  if (!layout) throw new Error("Expected a layout");
  return layout;
}

/** The design after a press on the lock of a number, with the number that hangs on the wall. */
function press(lock: Counted | "headroom", hanging: Hanging): Hanging {
  const layout = hang(hanging);
  const { seed } = hanging;
  if (lock !== "headroom") {
    return { ...hanging, ...toggleCount(hanging, layout.pins, { of: lock, count: countOf(layout.mix, lock), seed }) };
  }
  const { room } = EXAMPLE_DESIGN;
  const cm = Math.round(room.ceiling - room.cot.height - hanging.clearance - layout.height);
  return { ...hanging, ...toggleHeadroom(hanging, { cm, seed }) };
}

const later = (hanging: Hanging, presses = 1): Hanging => ({ ...hanging, seed: hanging.seed + presses });

describe("the pins to show", () => {
  it("are the ones that the layout meets for as long as the user sets no other", () => {
    const pins = [total, large, small];
    const met = [large, { ...small, count: 9 }];
    expect(pinsInForce(pins, pins, met)).toBe(met);
  });
});

describe("the pins to show while a layout for other pins is on its way", () => {
  it("are the newest one and the ones that the last layout met", () => {
    expect(pinsInForce([total, large, small], [total, large], [large])).toEqual([large, small]);
  });

  it("show the count that the user has just set, also when the last layout met another", () => {
    expect(pinsInForce([large, small], [large], [large, { ...small, count: 9 }])).toEqual([large, small]);
  });

  it("keep the count that an older one had to move to", () => {
    const moved = { ...small, count: 9 };
    expect(pinsInForce([small, large], [small], [moved])).toEqual([moved, large]);
    expect(pinsInForce([small], [small, large], [moved, large])).toEqual([moved]);
  });

  it("lose a pin as soon as the user lets go of it", () => {
    expect(pinsInForce([large], [large, small], [large, small])).toEqual([large]);
    expect(pinsInForce([], [large], [large])).toEqual([]);
    expect(pinsInForce([large, { ...small, openAt: 1 }], [large, small], [large, small])).toEqual([large]);
  });
});

describe("setting a number", () => {
  it("puts it last, because the newest wish wins", () => {
    const more = { ...total, count: 12 };
    expect(setCount({ ...start, pins: [total, large] }, [total, large], more).pins).toEqual([large, more]);
    expect(setCount({ ...start, pins: [large] }, [large], small).pins).toEqual([large, small]);
  });

  it("lets go of every number whose lock is open", () => {
    const wishes = { pins: [{ ...large, openAt: 3 }], headroom: { cm: 40, seed: 1, openAt: 3 } };
    expect(setCount(wishes, [], small)).toEqual({ pins: [small], headroom: null });
    expect(setHeadroom(wishes, { cm: 60, seed: 3 })).toEqual({ pins: [], headroom: { cm: 60, seed: 3 } });
  });

  it.each(COUNTED)("gives the wall back after a step up or down and back again, also later than the lock on %s", (of) => {
    for (const seed of [1, 2, 3, 4]) {
      for (const presses of [0, 1, 2, 5]) {
        const locked = later(press(of, { ...start, seed }), presses);
        const wall = hang(locked);
        const count = countOf(wall.mix, of);
        const steps = wall.counts[of];
        for (const step of [steps[steps.indexOf(count) - 1], steps[steps.indexOf(count) + 1]]) {
          if (step === undefined) continue;
          const away = { ...locked, ...setCount(locked, wall.pins, { of, count: step, seed: locked.seed }) };
          const back = { ...away, ...setCount(away, hang(away).pins, { of, count, seed: locked.seed }) };
          expect(hang(back).frames).toEqual(wall.frames);
        }
      }
    }
  });
});

describe.each([...COUNTED, "headroom"] as const)("the lock on %s", (lock) => {
  const isShut = (hanging: Hanging) =>
    lock === "headroom"
      ? hanging.headroom !== null && hanging.headroom.openAt === undefined
      : hang(hanging).pins.some(({ of }) => of === lock);

  it("leaves the wall as it is when it closes, when it opens, and when it closes again", () => {
    for (const seed of [1, 2, 3, 4]) {
      for (const presses of [0, 1, 2, 5]) {
        const locked = later(press(lock, { ...start, seed }), presses);
        const open = press(lock, locked);
        expect(isShut(locked)).toBe(true);
        expect(isShut(open)).toBe(false);
        expect(hang(open).frames).toEqual(hang(locked).frames);
        const again = press(lock, open);
        expect(isShut(again)).toBe(true);
        expect(hang(again)).toEqual(hang(locked));
      }
    }
  });

  it("leaves the next wall free once it is open", () => {
    for (const seed of [1, 2, 3, 4]) {
      const open = press(lock, later(press(lock, { ...start, seed })));
      expect(hang(open).hasOthers).toBe(true);
      expect(hang(later(open))).toEqual(hang({ ...start, seed: seed + 2 }));
    }
  });
});

describe("two locks", () => {
  it("leave the wall as it is, in whichever order they open and close", () => {
    for (const seed of [1, 2, 3]) {
      const locked = later(press("headroom", press("large", press("small", { ...start, seed }))), 2);
      const { frames } = hang(locked);
      let now = locked;
      for (const lock of ["small", "headroom", "total", "small", "large", "headroom", "large"] as const) {
        now = press(lock, now);
        expect(hang(now).frames, lock).toEqual(frames);
      }
    }
  });
});
