import { FORMATS, type FormatId } from "../layout/formats";
import type { Layout, PlacedFrame } from "../layout/solve";
import { FRAME_COLOURS } from "../look/colours";
import type { EdgeStyle } from "../look/contour";
import type { Outfit } from "../look/dress";

/** Frames that are the same buy: one size, one edge, one colour. */
export interface FrameGroup {
  readonly format: FormatId;
  readonly edge: EdgeStyle;
  readonly colour: string;
  /** The Dutch name of the colour, or its hex code when the colour has no name. */
  readonly colourName: string;
  readonly count: number;
}

export interface ShoppingList {
  readonly toBuy: readonly FrameGroup[];
  readonly owned: readonly FrameGroup[];
}

/** Counts the frames of a wall per size, edge, and colour, largest size first. */
export function shoppingList(layout: Layout, outfits: ReadonlyMap<string, Outfit>): ShoppingList {
  return {
    toBuy: group(
      layout.frames.filter((frame) => !frame.owned),
      outfits,
    ),
    owned: group(
      layout.frames.filter((frame) => frame.owned),
      outfits,
    ),
  };
}

/** The Dutch name of a frame colour, or its hex code when the colour has no name. */
export function colourName(hex: string): string {
  return FRAME_COLOURS.find((colour) => colour.hex.toLowerCase() === hex.toLowerCase())?.name ?? hex;
}

function group(frames: readonly PlacedFrame[], outfits: ReadonlyMap<string, Outfit>): readonly FrameGroup[] {
  const groups = new Map<string, FrameGroup>();
  for (const frame of frames) {
    const outfit = outfits.get(frame.id);
    if (!outfit) continue;
    const key = `${frame.format}-${outfit.edge}-${outfit.colour}`;
    const counted = groups.get(key);
    groups.set(
      key,
      counted
        ? { ...counted, count: counted.count + 1 }
        : {
            format: frame.format,
            edge: outfit.edge,
            colour: outfit.colour,
            colourName: colourName(outfit.colour),
            count: 1,
          },
    );
  }
  return [...groups.values()].sort(largestFirst);
}

function largestFirst(a: FrameGroup, b: FrameGroup): number {
  return (
    areaOf(b.format) - areaOf(a.format) ||
    a.format.localeCompare(b.format) ||
    a.colourName.localeCompare(b.colourName) ||
    a.edge.localeCompare(b.edge)
  );
}

function areaOf(format: FormatId): number {
  return FORMATS[format].short * FORMATS[format].long;
}
