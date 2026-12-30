import { nearest } from "../nearest";
import type { Layout } from "./solve";

interface Headroom {
  /** The space on the wall, or the one that the user asks for while its layout is on its way. */
  readonly space: number;
  /** Every space that the slider can stop at, smallest first. */
  readonly stops: readonly number[];
}

/**
 * The space between a block and the ceiling, in whole centimetres. The one on the wall is always a stop. It can lie
 * between those of two heights, because the gaps in a block give a little.
 */
export function headroomOf(
  layout: Pick<Layout, "height" | "heights">,
  spaceAbove: number,
  onItsWay: number | null,
): Headroom {
  const spaceFor = (height: number) => Math.round(spaceAbove - height);
  const onTheWall = spaceFor(layout.height);
  const stops = [...new Set([onTheWall, ...layout.heights.map(spaceFor)])].sort((a, b) => a - b);
  return { space: onItsWay === null ? onTheWall : nearest(stops, onItsWay), stops };
}
