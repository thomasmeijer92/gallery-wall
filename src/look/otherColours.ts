import type { PlacedFrame } from "../layout/solve";
import { dressFrames, type FrameStyle } from "./dress";

const MOST_TRIES = 20;

export function withOtherColours(frames: readonly PlacedFrame[], style: FrameStyle): FrameStyle {
  const coloursFor = (seed: number) =>
    [...dressFrames(frames, { ...style, seed }).values()].map(({ colour }) => colour).join();
  const next = style.seed + 1;
  const seeds = style.palette.length > 1 ? Array.from({ length: MOST_TRIES }, (_, i) => next + i) : [];
  const now = coloursFor(style.seed);
  return { ...style, seed: seeds.find((seed) => coloursFor(seed) !== now) ?? next };
}
