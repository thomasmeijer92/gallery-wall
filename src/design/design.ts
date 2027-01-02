import { DEFAULT_FORMATS, type FormatId } from "../layout/formats";
import type { LayoutRequest, Pin, PinnedLength } from "../layout/solve";
import { PALETTES } from "../look/colours";
import type { FrameStyle } from "../look/dress";
import { eyeLevelFor } from "./eyeLevel";

/** Measurements of the room in centimetres. */
export interface Room {
  readonly wallWidth: number;
  readonly ceiling: number;
  /** From the gallery wall to the wall across the room. */
  readonly depth: number;
  /** The part of the wall that may hold frames, measured from its left corner. The cot stands in the middle of it. */
  readonly from: number;
  readonly to: number;
  readonly cot: Cot;
  /** Sits in the wall to the left of the gallery wall. */
  readonly window: RoomWindow;
}

export interface Cot {
  readonly width: number;
  readonly depth: number;
  /** From the floor to the top of the rail. */
  readonly height: number;
  /** From the floor to the top of the mattress. */
  readonly mattress: number;
}

export interface RoomWindow {
  /** From the gallery wall to the nearest side of the window. */
  readonly from: number;
  readonly width: number;
  /** From the floor to the underside of the window. */
  readonly sill: number;
  readonly height: number;
}

/** Everything that decides which frames hang where. */
export interface Hanging {
  /** From the rail of the cot to the underside of the gallery wall. */
  readonly clearance: number;
  /**
   * From the top of the gallery wall to the ceiling, or null to leave it to the tool, which hangs the middle near eye
   * level. Like a pin it is a wish: the layout comes as close to it as the frames allow.
   */
  readonly headroom: PinnedLength | null;
  readonly gap: number;
  readonly rim: number;
  /** From the top edge of a frame down to the hooks on its back. */
  readonly hook: number;
  readonly formats: readonly FormatId[];
  readonly owned: { readonly format: FormatId; readonly count: number };
  readonly pins: readonly Pin[];
  readonly seed: number;
}

export interface Look {
  readonly wall: string;
  /** Colour of the cabinets in the room. */
  readonly accent: string;
  readonly curtain: string;
  readonly frames: FrameStyle;
}

/** All the choices of one user. The layout, the drawings, and the lists are worked out from it. */
export interface Design {
  readonly room: Room;
  readonly hanging: Hanging;
  readonly look: Look;
}

declare const isSettled: unique symbol;

export interface SettledDesign extends Design {
  readonly room: Room & { readonly [isSettled]: true };
  readonly hanging: Hanging & { readonly [isSettled]: true };
}

export interface Wishes extends Design {
  readonly room: Room & { readonly [isSettled]?: never };
  readonly hanging: Hanging & { readonly [isSettled]?: never };
}

export const CEILING_MARGIN = 20;
const TALLEST_BLOCK = 160;
/** Holds an upright 50x70 or two rows. Anything lower looks like a strip. */
const LEAST_IDEAL_BLOCK = 75;

export const EXAMPLE_DESIGN: Design = {
  room: {
    wallWidth: 380,
    ceiling: 270,
    depth: 320,
    from: 35,
    to: 345,
    cot: { width: 125, depth: 65, height: 80, mattress: 30 },
    window: { from: 55, width: 140, sill: 20, height: 210 },
  },
  hanging: {
    clearance: 50,
    headroom: null,
    gap: 5,
    rim: 3,
    hook: 3,
    formats: DEFAULT_FORMATS,
    owned: { format: "50x70", count: 2 },
    pins: [],
    seed: 1,
  },
  look: {
    wall: "#e6dccb",
    accent: "#a7c8dc",
    curtain: "#b8a58f",
    frames: { edge: "mix", palette: PALETTES[0] ?? [], owned: "#c39a6b", seed: 1 },
  },
};

export function undersideOf({ cot }: Room, { clearance }: Hanging): number {
  return cot.height + clearance;
}

export function centreOf({ from, to }: Room): number {
  return (from + to) / 2;
}

const HALF_DOUBLE_SOCKET = 8;

/** Where the sockets sit: at both ends of the place for the frames, unless that end lies in a corner of the room. */
export function socketsOf({ from, to, wallWidth }: Room): readonly number[] {
  return [from, to].filter((x) => x >= HALF_DOUBLE_SOCKET && x <= wallWidth - HALF_DOUBLE_SOCKET);
}

/** The cot decides where the underside hangs, so only the height of the block can bring its middle near eye level. */
export function layoutRequestFor(room: Room, hanging: Hanging): LayoutRequest {
  const { headroom, gap, rim, formats, owned, pins, seed } = hanging;
  const spaceAbove = room.ceiling - undersideOf(room, hanging);
  const maxHeight = Math.min(spaceAbove - CEILING_MARGIN, TALLEST_BLOCK);
  const aroundEyeLevel = Math.max(2 * (eyeLevelFor(room.ceiling) - undersideOf(room, hanging)), LEAST_IDEAL_BLOCK);
  return {
    maxWidth: room.to - room.from,
    maxHeight,
    idealHeight: Math.min(aroundEyeLevel, maxHeight),
    height: headroom && { ...headroom, cm: spaceAbove - headroom.cm },
    gap,
    rim,
    formats,
    owned,
    pins,
    seed,
  };
}
