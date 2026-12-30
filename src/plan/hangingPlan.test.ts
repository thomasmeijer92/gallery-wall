import { describe, expect, it } from "vitest";
import { centreOf, undersideOf } from "../design/design";
import { hangingPlan, type PlannedFrame } from "./hangingPlan";
import { wallOf } from "./wall.fixture";

const WALLS = [
  { count: 5, gap: 5 },
  { count: 18, gap: 5 },
  { count: 23, gap: 5 },
  { count: 18, gap: 0 },
];

describe("the hanging plan", () => {
  it.each(WALLS)("numbers every frame once ($count frames, gap $gap cm)", (wall) => {
    const { design, layout } = wallOf(wall);
    const { frames } = hangingPlan(design, layout);
    expect(frames).toHaveLength(layout.frames.length);
    expect(new Set(frames.map(({ id }) => id)).size).toBe(layout.frames.length);
    expect(frames.map(({ step }) => step)).toEqual(layout.frames.map((_, index) => index + 1));
  });

  it.each(WALLS)("hangs the row on the level line first and then up ($count frames, gap $gap cm)", (wall) => {
    const { design, layout } = wallOf(wall);
    const { frames, block, levelLine } = hangingPlan(design, layout);
    expect(block.bottom).toBe(levelLine);
    expect(frames[0]?.bottom).toBe(levelLine);
    for (const [index, frame] of frames.entries()) {
      const next = frames[index + 1];
      if (!next) continue;
      expect(next.bottom > frame.bottom || (next.bottom === frame.bottom && next.left > frame.left)).toBe(true);
    }
  });

  it.each(WALLS)("keeps every frame on the wall and under the ceiling ($count frames, gap $gap cm)", (wall) => {
    const { design, layout } = wallOf(wall);
    const { frames, block } = hangingPlan(design, layout);
    for (const frame of frames) {
      expect(frame.left).toBeGreaterThanOrEqual(0);
      expect(frame.right).toBeLessThanOrEqual(design.room.wallWidth);
      expect(frame.bottom).toBeGreaterThan(design.room.cot.height);
      expect(frame.top).toBeLessThanOrEqual(design.room.ceiling);
      expect(frame.left).toBeLessThan(frame.right);
      expect(frame.bottom).toBeLessThan(frame.top);
    }
    expect(Math.min(...frames.map(({ left }) => left))).toBe(block.left);
    expect(Math.max(...frames.map(({ right }) => right))).toBe(block.right);
    expect(Math.min(...frames.map(({ bottom }) => bottom))).toBe(block.bottom);
    expect(Math.max(...frames.map(({ top }) => top))).toBe(block.top);
  });

  it.each(WALLS)("leaves the frames room after rounding ($count frames, gap $gap cm)", (wall) => {
    const { design, layout } = wallOf(wall);
    const { frames } = hangingPlan(design, layout);
    for (const [index, frame] of frames.entries()) {
      for (const other of frames.slice(index + 1)) {
        expect(overlap(frame, other)).toBe(false);
        expect(distance(frame, other)).toBeGreaterThanOrEqual(layout.gaps.min - 0.5);
      }
    }
  });

  it.each(WALLS)("keeps the frame sizes of the layout ($count frames, gap $gap cm)", (wall) => {
    const { design, layout } = wallOf(wall);
    const planned = new Map(hangingPlan(design, layout).frames.map((frame) => [frame.id, frame]));
    for (const frame of layout.frames) {
      const plan = planned.get(frame.id);
      if (!plan) throw new Error(`Frame ${frame.id} is missing from the plan`);
      expect(Math.abs(plan.right - plan.left - frame.width)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(plan.top - plan.bottom - frame.height)).toBeLessThanOrEqual(0.5);
    }
  });

  it("gives a sheet of paper the size of its frame, also when a side ends a hair under a quarter", () => {
    const { design, layout } = wallOf({ count: 5 });
    const blockLeft = centreOf(design.room) - layout.width / 2;
    const [frame] = layout.frames;
    if (!frame) throw new Error("The wall must have a frame");
    for (let place = 60; place < 130; place++) {
      const x = place + 0.25 - blockLeft - 32 * Number.EPSILON;
      const { frames } = hangingPlan(design, { ...layout, frames: [{ ...frame, x, width: 74 }] });
      expect(frames.map(({ left, right }) => right - left)).toEqual([74]);
    }
  });

  it("gives the same height for the middle as the panel and the front view", () => {
    const { design, layout } = wallOf({ count: 5 });
    const underside = undersideOf(design.room, design.hanging);
    for (const height of [96.4, 96.8, 97, 97.2]) {
      expect(hangingPlan(design, { ...layout, height }).middle).toBe(Math.round(underside + height / 2));
    }
  });

  it.each(WALLS)("measures in half centimetres ($count frames, gap $gap cm)", (wall) => {
    const { design, layout } = wallOf(wall);
    const { frames, block, levelLine } = hangingPlan(design, layout);
    const measurements = [
      levelLine,
      ...Object.values(block),
      ...frames.flatMap(({ left, right, bottom, top, screws }) => [
        left,
        right,
        bottom,
        top,
        ...screws.flatMap(({ x, height }) => [x, height]),
      ]),
    ];
    for (const value of measurements) expect(value * 2).toBe(Math.round(value * 2));
  });

  it.each(WALLS)("puts both screws as far from their side of the frame ($count frames, gap $gap cm)", (wall) => {
    const { design, layout } = wallOf(wall);
    for (const frame of hangingPlan(design, layout).frames) {
      const [left, right] = frame.screws;
      expect(left.x).toBeGreaterThan(frame.left);
      expect(left.x).toBeLessThan(right.x);
      expect(right.x).toBeLessThan(frame.right);
      expect(left.x - frame.left).toBe(frame.right - right.x);
      expect(Math.abs(right.x - left.x - (frame.right - frame.left) / 2)).toBeLessThanOrEqual(0.5);
      expect(left.height).toBe(right.height);
      expect(frame.top - left.height).toBe(design.hanging.hook);
      expect(left.height).toBeGreaterThan(frame.bottom);
    }
  });

  it("moves the screws along with the hooks of your own frames", () => {
    const { design, layout } = wallOf({ count: 8 });
    const lower = { ...design, hanging: { ...design.hanging, hook: 7 } };
    const heights = (from: typeof design) => hangingPlan(from, layout).frames.map(({ screws }) => screws[0].height);
    expect(heights(lower)).toEqual(heights(design).map((height) => height - 4));
  });
});

function overlap(a: PlannedFrame, b: PlannedFrame): boolean {
  return a.left < b.right && b.left < a.right && a.bottom < b.top && b.bottom < a.top;
}

function distance(a: PlannedFrame, b: PlannedFrame): number {
  return Math.max(a.left - b.right, b.left - a.right, a.bottom - b.top, b.bottom - a.top);
}
