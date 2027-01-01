import { centreOf, undersideOf, type Design } from "../design/design";
import type { FormatId } from "../layout/formats";
import type { Layout } from "../layout/solve";

/** One screw, in centimetres from the left corner of the wall and from the floor. */
export interface Screw {
  readonly x: number;
  readonly height: number;
}

/** The sides of a frame on the wall, in centimetres from the left corner of the wall and from the floor. */
export interface PlannedFrame {
  /** The place of this frame in the hanging order, counted from one. */
  readonly step: number;
  readonly id: string;
  readonly format: FormatId;
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
  readonly screws: readonly [Screw, Screw];
}

export interface Block {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

export interface HangingPlan {
  /** In the order in which you hang them: the row on the level line first, then up. */
  readonly frames: readonly PlannedFrame[];
  readonly block: Block;
  /** Height of the level line above the floor, where the underside of the block comes. */
  readonly levelLine: number;
  /** Height of the middle of the block above the floor, in whole centimetres as the rest of the tool gives it. */
  readonly middle: number;
}

const HALF = 0.5;
const ALMOST = 1e-6;

/**
 * Turns a layout into measurements you can set out on the wall. Every side is rounded to half a centimetre.
 * Rounding each side on its own keeps the order of the frames, so frames never land on top of each other
 * and the outside edges of the block stay in one line.
 */
export function hangingPlan({ room, hanging }: Design, layout: Layout): HangingPlan {
  const blockLeft = centreOf(room) - layout.width / 2;
  const underside = undersideOf(room, hanging);
  const frames = layout.frames
    .map((frame) => {
      const left = toHalf(blockLeft + frame.x);
      const right = toHalf(blockLeft + frame.x + frame.width);
      const top = toHalf(underside + frame.y + frame.height);
      const inset = toHalf((right - left) / 4);
      const height = toHalf(top - hanging.hook);
      return {
        id: frame.id,
        format: frame.format,
        left,
        right,
        bottom: toHalf(underside + frame.y),
        top,
        screws: [
          { x: left + inset, height },
          { x: right - inset, height },
        ] as const,
      };
    })
    .sort((a, b) => a.bottom - b.bottom || a.left - b.left)
    .map((frame, index) => ({ ...frame, step: index + 1 }));

  return {
    frames,
    block: {
      left: toHalf(blockLeft),
      right: toHalf(blockLeft + layout.width),
      bottom: toHalf(underside),
      top: toHalf(underside + layout.height),
    },
    levelLine: toHalf(underside),
    middle: Math.round(underside + layout.height / 2),
  };
}

/** Two sides that both fall on a quarter must go the same way, also when a sum ends just below it. */
function toHalf(cm: number): number {
  return Math.round(cm / HALF + ALMOST) * HALF;
}
