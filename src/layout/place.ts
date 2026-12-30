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
    const along = isRow ? "width" : "height";
    const { sizes, gapSize } = shareThePlay(parts.map((part) => part[along]), isRow ? width : height, gap);
    let offset = 0;
    for (const [i, part] of parts.entries()) {
      const length = sizes[i] ?? 0;
      const partX = isRow ? x + offset : x;
      const partY = isRow ? y : y + offset;
      const partWidth = isRow ? length : width;
      const partHeight = isRow ? height : length;
      if (part.kind === "frame") spots.push({ x: partX, y: partY, width: partWidth, height: partHeight, format: part.format });
      else placeGroup(part.kind, part.parts, partX, partY, partWidth, partHeight);
      if (i > 0) {
        gaps.push(gapSize);
        seams.push(isRow ? height : width);
      }
      offset += length + gapSize;
    }
  }

  placeGroup("row", columns, 0, 0, size.width, size.height);
  return { ...size, spots, gaps, seams };
}

function shareThePlay(parts: readonly Flex[], total: number, gap: Flex): { sizes: number[]; gapSize: number } {
  const gapCount = parts.length - 1;
  const sum = (key: keyof Flex) => parts.reduce((cm, part) => cm + part[key], gap[key] * gapCount);
  const ideal = sum("ideal");
  const limit = total > ideal ? "max" : "min";
  const play = sum(limit) - ideal;
  const share = play === 0 ? 0 : (total - ideal) / play;
  const flexed = (flex: Flex) => flex.ideal + share * (flex[limit] - flex.ideal);
  return { sizes: parts.map(flexed), gapSize: flexed(gap) };
}
