import { DEFAULT_FORMATS, FORMATS, type FormatId } from "../layout/formats";
import { PALETTES } from "../look/colours";
import {
  CEILING_MARGIN,
  type Cot,
  type Design,
  type Hanging,
  type Room,
  type RoomWindow,
  type SettledDesign,
  type Wishes,
} from "./design";

/** What a measurement may be, in whole steps from min to max. */
export interface Limit {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** One number of the design that the user sets, with the room that holds it. */
interface Measure {
  readonly read: (design: Design) => number;
  readonly set: (design: Design, value: number) => Design;
  readonly limit: (design: Design) => Limit;
}

export type Measurement =
  | "wallWidth"
  | "ceiling"
  | "depth"
  | "from"
  | "to"
  | "cotWidth"
  | "cotDepth"
  | "cotHeight"
  | "mattress"
  | "windowFrom"
  | "windowWidth"
  | "sill"
  | "windowHeight"
  | "rim"
  | "hook"
  | "gap"
  | "clearance"
  | "ownedCount";

/** More colours than a wall has use for, and few enough for a link. */
export const MOST_COLOURS = 24;
/** The lowest that frames can hang above the cot. */
export const LEAST_CLEARANCE = 20;
const CLEARANCE_STEP = 5;
const LEAST_COT_WIDTH = 40;
/** The longest bed there is. Every slat costs time in the daylight, so a cot as big as the room would never get its light. */
const MOST_COT = 220;
const LEAST_WINDOW = 30;
const MATTRESS_UNDER_RAIL = 5;

/** A limit can lean on a measurement that is not settled yet and still has decimals, so both ends move inwards. */
const whole = (min: number, max: number): Limit => {
  const least = Math.ceil(min);
  return { min: least, max: Math.max(least, Math.floor(max)), step: 1 };
};

/**
 * Every measurement, in the order in which clampDesign settles them. A limit leaves room for every measurement that
 * follows, which keeps a room possible whatever the user types or a link holds.
 */
const MEASURES: Readonly<Record<Measurement, Measure>> = {
  wallWidth: {
    read: ({ room }) => room.wallWidth,
    set: (design, wallWidth) => withRoom(design, { wallWidth }),
    limit: () => whole(150, 1200),
  },
  ceiling: {
    read: ({ room }) => room.ceiling,
    set: (design, ceiling) => withRoom(design, { ceiling }),
    limit: () => whole(200, 400),
  },
  depth: {
    read: ({ room }) => room.depth,
    set: (design, depth) => withRoom(design, { depth }),
    limit: () => whole(100, 1200),
  },
  from: {
    read: ({ room }) => room.from,
    set: (design, from) => withRoom(design, { from }),
    limit: ({ room }) => whole(0, Math.min(room.to, room.wallWidth) - spanFor(room.cot)),
  },
  to: {
    read: ({ room }) => room.to,
    set: (design, to) => withRoom(design, { to }),
    limit: ({ room }) => whole(Math.min(room.from + spanFor(room.cot), room.wallWidth), room.wallWidth),
  },
  cotWidth: {
    read: ({ room }) => room.cot.width,
    set: (design, width) => withCot(design, { width }),
    limit: ({ room }) => whole(LEAST_COT_WIDTH, Math.min(MOST_COT, room.to - room.from)),
  },
  cotDepth: {
    read: ({ room }) => room.cot.depth,
    set: (design, depth) => withCot(design, { depth }),
    limit: ({ room }) => whole(30, Math.min(MOST_COT, room.depth)),
  },
  cotHeight: {
    read: ({ room }) => room.cot.height,
    set: (design, height) => withCot(design, { height }),
    limit: ({ room }) => whole(40, Math.min(150, room.ceiling - CEILING_MARGIN)),
  },
  mattress: {
    read: ({ room }) => room.cot.mattress,
    set: (design, mattress) => withCot(design, { mattress }),
    limit: ({ room }) => whole(5, room.cot.height - MATTRESS_UNDER_RAIL),
  },
  windowFrom: {
    read: ({ room }) => room.window.from,
    set: (design, from) => withWindow(design, { from }),
    limit: ({ room }) => whole(0, room.depth - Math.max(LEAST_WINDOW, room.window.width)),
  },
  windowWidth: {
    read: ({ room }) => room.window.width,
    set: (design, width) => withWindow(design, { width }),
    limit: ({ room }) => whole(LEAST_WINDOW, room.depth - room.window.from),
  },
  sill: {
    read: ({ room }) => room.window.sill,
    set: (design, sill) => withWindow(design, { sill }),
    limit: ({ room }) => whole(0, room.ceiling - Math.max(LEAST_WINDOW, room.window.height)),
  },
  windowHeight: {
    read: ({ room }) => room.window.height,
    set: (design, height) => withWindow(design, { height }),
    limit: ({ room }) => whole(LEAST_WINDOW, room.ceiling - room.window.sill),
  },
  rim: {
    read: ({ hanging }) => hanging.rim,
    set: (design, rim) => withHanging(design, { rim }),
    limit: () => whole(0, 7),
  },
  hook: {
    read: ({ hanging }) => hanging.hook,
    set: (design, hook) => withHanging(design, { hook }),
    limit: () => whole(0, 10),
  },
  gap: {
    read: ({ hanging }) => hanging.gap,
    set: (design, gap) => withHanging(design, { gap }),
    limit: () => whole(0, 15),
  },
  clearance: {
    read: ({ hanging }) => hanging.clearance,
    set: (design, clearance) => withHanging(design, { clearance }),
    limit: ({ room, hanging }) => ({
      min: LEAST_CLEARANCE,
      max: Math.max(LEAST_CLEARANCE, Math.floor(mostClearance(room, hanging) / CLEARANCE_STEP) * CLEARANCE_STEP),
      step: CLEARANCE_STEP,
    }),
  },
  ownedCount: {
    read: ({ hanging }) => hanging.owned.count,
    set: (design, count) => withHanging(design, { owned: { ...design.hanging.owned, count } }),
    limit: () => whole(0, 4),
  },
};

export function limitOf(design: Design, measurement: Measurement): Limit {
  return MEASURES[measurement].limit(design);
}

export function valueOf(design: Design, measurement: Measurement): number {
  return MEASURES[measurement].read(design);
}

/** Asks for one measurement. Whether it fits is up to clampDesign. The number that is already there changes nothing. */
export function setMeasurement(wished: Wishes, measurement: Measurement, value: number): Wishes {
  const { read, set } = MEASURES[measurement];
  return value === read(wished) ? wished : set(wished, value);
}

/**
 * Moves every measurement into its limits and keeps the lists that the tool needs filled. Safe to run twice, and it
 * gives back the design itself when there is nothing to settle, so that the parts that follow a design can tell.
 */
export function clampDesign(design: Design): SettledDesign {
  return Object.values(MEASURES).reduce(settle, filled(design)) as SettledDesign;
}

/**
 * Fills the lists first, because the room above the cot is measured against the formats that are left.
 * When there are too many colours, the newest stay.
 */
function filled(design: Design): Design {
  const { palette: colours } = design.look.frames;
  const formats = design.hanging.formats.length > 0 ? design.hanging.formats : DEFAULT_FORMATS;
  const some = colours.length > 0 ? colours : (PALETTES[0] ?? []);
  const palette = some.length > MOST_COLOURS ? some.slice(-MOST_COLOURS) : some;
  if (formats === design.hanging.formats && palette === design.look.frames.palette) return design;
  return withHanging(withFrames(design, { palette }), { formats });
}

export function clampTo(value: number, { min, max, step }: Limit): number {
  if (!Number.isFinite(value)) return min;
  const stepped = min + Math.round((value - min) / step) * step;
  return Math.min(Math.max(stepped, min), max);
}

/** The highest the underside can go while the shortest frame that must hang there stays under the ceiling. */
export function mostClearance({ ceiling, cot }: Room, { owned, rim, formats }: Hanging): number {
  const shortest = owned.count > 0 ? FORMATS[owned.format].short : shortestOf(formats);
  return Math.max(0, ceiling - CEILING_MARGIN - shortest - rim - cot.height);
}

function shortestOf(formats: readonly FormatId[]): number {
  return Math.min(...formats.map((id) => FORMATS[id].short));
}

/** The width the ends of the gallery wall must leave free, so that the cot always fits between them. */
function spanFor(cot: Cot): number {
  return Math.min(MOST_COT, Math.max(LEAST_COT_WIDTH, cot.width));
}

function settle(design: Design, { read, set, limit }: Measure): Design {
  const value = read(design);
  const settled = clampTo(value, limit(design));
  return settled === value ? design : set(design, settled);
}

function withRoom(design: Design, change: Partial<Room>): Design {
  return { ...design, room: { ...design.room, ...change } };
}

function withCot(design: Design, change: Partial<Cot>): Design {
  return withRoom(design, { cot: { ...design.room.cot, ...change } });
}

function withWindow(design: Design, change: Partial<RoomWindow>): Design {
  return withRoom(design, { window: { ...design.room.window, ...change } });
}

function withHanging(design: Design, change: Partial<Hanging>): Design {
  return { ...design, hanging: { ...design.hanging, ...change } };
}

function withFrames(design: Design, change: Partial<Design["look"]["frames"]>): Design {
  return { ...design, look: { ...design.look, frames: { ...design.look.frames, ...change } } };
}
