import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, layoutRequestFor, type Hanging } from "../design/design";
import { headroomOnItsWay, pinsInForce, setCount, setHeadroom, toggleCount, toggleHeadroom } from "./pins";
import { countOf, isLocked, solveLayout, type Counted, type Layout, type Pin } from "./solve";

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
  return { ...hanging, ...toggleHeadroom(hanging, { cm: Math.round(spaceAbove(hanging) - layout.height), seed }) };
}

/** From the underside of the wall to the ceiling. */
function spaceAbove({ clearance }: Hanging): number {
  const { ceiling, cot } = EXAMPLE_DESIGN.room;
  return ceiling - cot.height - clearance;
}

const later = (hanging: Hanging, presses = 1): Hanging => ({ ...hanging, seed: hanging.seed + presses });

describe("the pins in force", () => {
  it("are the ones that the layout meets for as long as the user sets no other", () => {
    const pins = [total, large, small];
    const met = [large, { ...small, count: 9 }];
    expect(pinsInForce(pins, pins, met)).toBe(met);
  });
});

describe("the pins in force while a layout for other pins is on its way", () => {
  it("are the newest one and the ones that the last layout met", () => {
    expect(pinsInForce([total, large, small], [total, large], [large])).toEqual([large, small]);
  });

  it("have the count that the user has just set, also when the last layout met another", () => {
    expect(pinsInForce([large, small], [large], [large, { ...small, count: 9 }])).toEqual([large, small]);
  });

  it("keep the count that an older one had to move to", () => {
    const moved = { ...small, count: 9 };
    expect(pinsInForce([small, large], [small], [moved])).toEqual([moved, large]);
    expect(pinsInForce([small], [small, large], [moved, large])).toEqual([moved]);
  });

  it("keep the count that hangs when only the lock of a pin opens or closes", () => {
    const open = { ...small, openAt: 1 };
    const moved = { ...small, count: 9 };
    expect(pinsInForce([open], [small], [moved])).toEqual([{ ...moved, openAt: 1 }]);
    expect(pinsInForce([small], [open], [{ ...moved, openAt: 1 }])).toEqual([moved]);
  });

  it("have the count that the user asks for again, because the newest wish wins", () => {
    const again = { ...small };
    expect(pinsInForce([large, again], [small, large], [{ ...small, count: 9 }, large])).toEqual([large, small]);
  });

  it("have the count that the user asks for again after a wall that had let go of it", () => {
    const again = { ...small, seed: 7, nth: 2 };
    expect(pinsInForce([again], [{ ...small, nth: 1, openAt: 1 }], [])).toEqual([again]);
  });

  it("lose a pin as soon as the user lets go of it", () => {
    expect(pinsInForce([large], [large, small], [large, small])).toEqual([large]);
    expect(pinsInForce([], [large], [large])).toEqual([]);
  });

  it("know that a lock was opened just now, so that a second press closes it", () => {
    const open = { ...small, openAt: 1 };
    expect(pinsInForce([large, open], [large, small], [large, small])).toEqual([large, open]);
  });
});

describe("the space up to the ceiling while its layout is on its way", () => {
  const set = { cm: 68, seed: 1, nth: 1 };

  it("is the one that the user has just set, also the same one again after a wall that had let go of it", () => {
    expect(headroomOnItsWay(set, null)).toBe(68);
    expect(headroomOnItsWay({ ...set, cm: 71 }, set)).toBe(71);
    expect(headroomOnItsWay({ ...set, seed: 7, nth: 2 }, { ...set, openAt: 1 })).toBe(68);
  });

  it("is the one on the wall when only its lock opens or closes, or when the user has set none", () => {
    expect(headroomOnItsWay({ ...set, openAt: 1 }, set)).toBeNull();
    expect(headroomOnItsWay(set, { ...set, openAt: 1 })).toBeNull();
    expect(headroomOnItsWay(null, set)).toBeNull();
    expect(headroomOnItsWay(null, null)).toBeNull();
  });
});

describe("setting a number", () => {
  it("puts it last, because the newest wish wins", () => {
    const more = { ...total, count: 12 };
    expect(setCount({ ...start, pins: [total, large] }, [total, large], more).pins).toEqual([large, { ...more, nth: 1 }]);
    expect(setCount({ ...start, pins: [large] }, [large], small).pins).toEqual([large, { ...small, nth: 1 }]);
  });

  it("lets go of every number whose lock is open", () => {
    const wishes = { pins: [{ ...large, openAt: 3 }], headroom: { cm: 40, seed: 1, openAt: 3 } };
    expect(setCount(wishes, [], small)).toEqual({ pins: [{ ...small, nth: 1 }], headroom: null });
    expect(setHeadroom(wishes, { cm: 60, seed: 3 })).toEqual({ pins: [], headroom: { cm: 60, seed: 3, nth: 1 } });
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
  const isShut = (hanging: Hanging) => {
    const wish = lock === "headroom" ? hanging.headroom : hang(hanging).pins.find(({ of }) => of === lock);
    return wish ? isLocked(wish) : false;
  };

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

  it("closes on what hangs now when its number had to give way after it opened", () => {
    if (lock === "headroom") return;
    const others = COUNTED.filter((of) => of !== lock);
    for (const newer of others) {
      const tooMany = { of: lock, count: 60, seed: 1, openAt: 1 };
      const crowded = { ...start, pins: [tooMany, { of: newer, count: 1, seed: 1 }] };
      const wall = hang(crowded);
      const shut = press(lock, crowded);
      expect(isShut(shut), newer).toBe(true);
      expect(hang(shut).frames, newer).toEqual(wall.frames);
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
  it("leave the wall as it is, also when a wall without the first has the same height by chance", () => {
    for (const seed of [2, 3]) {
      for (const height of hang({ ...start, seed }).heights) {
        const lower = { ...start, seed, ...setHeadroom(start, { cm: Math.round(spaceAbove(start) - height), seed }) };
        const { frames } = hang(lower);
        for (const of of COUNTED) expect(hang(press(of, lower)).frames, `${seed} ${height} ${of}`).toEqual(frames);
      }
    }
  });

  it("give the wall back after a step away and back on the number that was set first", () => {
    for (const seed of [1, 2]) {
      for (const [first, second] of [["total", "small"], ["large", "total"], ["small", "total"]] as const) {
        const { counts, mix, pins } = hang({ ...start, seed });
        const more = counts[first].find((count) => count > countOf(mix, first)) ?? 0;
        const set = { ...start, seed, ...setCount(start, pins, { of: first, count: more, seed }) };
        const locked = press(second, set);
        const wall = hang(locked);
        for (const step of wall.counts[first].filter((count) => Math.abs(count - more) === 1)) {
          const away = { ...locked, ...setCount(locked, wall.pins, { of: first, count: step, seed }) };
          const back = { ...away, ...setCount(away, hang(away).pins, { of: first, count: more, seed }) };
          expect(hang(back).frames, `${seed} ${first} ${more} ${step}`).toEqual(wall.frames);
        }
      }
    }
  });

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
