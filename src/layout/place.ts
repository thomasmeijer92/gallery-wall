import type { Block, Flex } from "./blocks";
import type { FormatId } from "./formats";

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface FrameSpot extends Rect {
  readonly format: FormatId;
}

export interface Placement {
  readonly width: number;
  readonly height: number;
  readonly spots: readonly FrameSpot[];
  readonly gaps: readonly number[];
  /** Straight lines between frames that run from edge to edge of a group. */
  readonly seams: readonly number[];
}

export function place(columns: readonly Block[], size: { width: number; height: number }, gap: Flex): Placement {
  const spots: FrameSpot[] = [];
  const gaps: number[] = [];
  const seams: number[] = [];

  function placeGroup(kind: "row" | "stack", parts: readonly Block[], x: number, y: number, width: number, height: number) {
    const isRow = kind === "row";
    const flexed = shareThePlay(parts.map((part) => (isRow ? part.width : part.height)), isRow ? width : height, gap);
    const gapSize = flexed(gap);
    let offset = 0;
    for (const part of parts) {
      const length = flexed(isRow ? part.width : part.height);
      const partX = isRow ? x + offset : x;
      const partY = isRow ? y : y + offset;
      const partWidth = isRow ? length : width;
      const partHeight = isRow ? height : length;
      if (part.kind === "frame") spots.push({ x: partX, y: partY, width: partWidth, height: partHeight, format: part.format });
      else placeGroup(part.kind, part.parts, partX, partY, partWidth, partHeight);
      if (offset > 0) {
        gaps.push(gapSize);
        seams.push(isRow ? height : width);
      }
      offset += length + gapSize;
    }
  }

  placeGroup("row", columns, 0, 0, size.width, size.height);
  return { ...size, spots, gaps, seams };
}

/** Gives every part, and the gap between them, its own share of the centimetres that are left or short. */
function shareThePlay(parts: readonly Flex[], total: number, gap: Flex): (flex: Flex) => number {
  const gapCount = parts.length - 1;
  let min = gap.min * gapCount;
  let ideal = gap.ideal * gapCount;
  let max = gap.max * gapCount;
  for (const part of parts) {
    min += part.min;
    ideal += part.ideal;
    max += part.max;
  }
  const isLong = total > ideal;
  const play = (isLong ? max : min) - ideal;
  const share = play === 0 ? 0 : (total - ideal) / play;
  return (flex) => flex.ideal + share * ((isLong ? flex.max : flex.min) - flex.ideal);
}
