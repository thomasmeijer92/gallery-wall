import { DEFAULT_FORMATS, FORMATS, type FormatId } from "../layout/formats";
import type { LayoutRequest, Pin } from "../layout/solve";
import { PALETTES } from "../look/colours";
import type { FrameStyle } from "../look/dress";

/** Measurements of the room in centimetres. */
export interface Room {
  readonly wallWidth: number;
  readonly ceiling: number;
  /** The part of the wall that may hold frames, measured from its left corner. The cot stands in the middle of it. */
  readonly from: number;
  readonly to: number;
  readonly cot: Cot;
}

export interface Cot {
  readonly width: number;
  /** From the floor to the top of the rail. */
  readonly height: number;
  /** From the floor to the top of the mattress. */
  readonly mattress: number;
}

/** Everything that decides which frames hang where. */
export interface Hanging {
  /** From the rail of the cot to the underside of the gallery wall. */
  readonly clearance: number;
  readonly gap: number;
  readonly rim: number;
  readonly formats: readonly FormatId[];
  readonly owned: { readonly format: FormatId; readonly count: number };
  readonly pins: readonly Pin[];
  readonly seed: number;
}

export interface Look {
  readonly wall: string;
  readonly frames: FrameStyle;
}

/** All the choices of one user. The layout, the drawings, and the lists are worked out from it. */
export interface Design {
  readonly room: Room;
  readonly hanging: Hanging;
  readonly look: Look;
}

export const CEILING_MARGIN = 20;
const TALLEST_BLOCK = 160;

export const EXAMPLE_DESIGN: Design = {
  room: { wallWidth: 380, ceiling: 270, from: 35, to: 345, cot: { width: 125, height: 85, mattress: 35 } },
  hanging: {
    clearance: 50,
    gap: 5,
    rim: 3,
    formats: DEFAULT_FORMATS,
    owned: { format: "50x70", count: 2 },
    pins: [],
    seed: 1,
  },
  look: {
    wall: "#e6dccb",
    frames: { edge: "mix", palette: PALETTES[0] ?? [], owned: "#c39a6b", seed: 1 },
  },
};

export function undersideOf({ cot }: Room, { clearance }: Hanging): number {
  return cot.height + clearance;
}

export function centreOf({ from, to }: Room): number {
  return (from + to) / 2;
}

export function layoutRequestFor(room: Room, hanging: Hanging): LayoutRequest {
  const { gap, rim, formats, owned, pins, seed } = hanging;
  const maxHeight = Math.min(room.ceiling - CEILING_MARGIN - undersideOf(room, hanging), TALLEST_BLOCK);
  return { maxWidth: room.to - room.from, maxHeight, gap, rim, formats, owned, pins, seed };
}

/** The highest the underside can go while the frames that the user already has still fit under the ceiling. */
export function mostClearance({ ceiling, cot }: Room, { owned, rim }: Hanging): number {
  const lowestBlock = FORMATS[owned.format].short + rim;
  return Math.max(0, ceiling - CEILING_MARGIN - lowestBlock - cot.height);
}
