import { EXAMPLE_DESIGN, type Cot, type Design, type Hanging, type Look, type Room, type RoomWindow } from "../design/design";
import { clampDesign, MOST_COLOURS } from "../design/limits";
import { FORMAT_IDS, isFormatId, type FormatId } from "../layout/formats";
import type { Counted, Pin, PinnedLength } from "../layout/solve";
import type { EdgeChoice, FrameStyle } from "../look/dress";
import { hexFrom } from "../look/hex";

/** Tells the format of the text apart from the ones a later version may write. */
const VERSION = "1";

const MOST = 100000;
const MOST_PINS = 4;
const MOST_COUNT = 400;
const MOST_SEED = 1000000;

const COUNTED: Readonly<Record<Counted, true>> = {
  total: true,
  small: true,
  medium: true,
  large: true,
};
const EDGES: Readonly<Record<EdgeChoice, true>> = {
  straight: true,
  wavy: true,
  ribbed: true,
  mix: true,
};

/** The whole design as one piece of text, short enough to live in the address of the page. */
export function encodeDesign(design: Design): string {
  return VERSION + toBase64Url(JSON.stringify(design));
}

/**
 * Reads a design out of a link, which can come from anyone, and never throws. It gives null when a field is missing or
 * of the wrong type, and for a colour that is not a hex code, a measurement above MOST, and owned frames of a format
 * that this version does not know. Only the headroom, the hooks and the pins fall back to a start value. Any other
 * number out of range is pulled into its limits, and any other unknown format, or an unknown pin, is left out.
 */
export function decodeDesign(text: string): Design | null {
  if (!text.startsWith(VERSION)) return null;
  const json = fromBase64Url(text.slice(VERSION.length));
  const raw = json === null ? null : parsed(json);
  if (!isRecord(raw)) return null;
  const room = roomFrom(raw["room"]);
  const hanging = hangingFrom(raw["hanging"]);
  const look = lookFrom(raw["look"]);
  if (room === null || hanging === null || look === null) return null;
  return clampDesign({ room, hanging, look });
}

function roomFrom(value: unknown): Room | null {
  if (!isRecord(value)) return null;
  const wallWidth = numberFrom(value["wallWidth"]);
  const ceiling = numberFrom(value["ceiling"]);
  const depth = numberFrom(value["depth"]);
  const from = numberFrom(value["from"]);
  const to = numberFrom(value["to"]);
  const cot = cotFrom(value["cot"]);
  const window = windowFrom(value["window"]);
  if (wallWidth === null || ceiling === null || depth === null || from === null || to === null) return null;
  if (cot === null || window === null) return null;
  return { wallWidth, ceiling, depth, from, to, cot, window };
}

function cotFrom(value: unknown): Cot | null {
  if (!isRecord(value)) return null;
  const width = numberFrom(value["width"]);
  const depth = numberFrom(value["depth"]);
  const height = numberFrom(value["height"]);
  const mattress = numberFrom(value["mattress"]);
  if (width === null || depth === null || height === null || mattress === null) return null;
  return { width, depth, height, mattress };
}

function windowFrom(value: unknown): RoomWindow | null {
  if (!isRecord(value)) return null;
  const from = numberFrom(value["from"]);
  const width = numberFrom(value["width"]);
  const sill = numberFrom(value["sill"]);
  const height = numberFrom(value["height"]);
  if (from === null || width === null || sill === null || height === null) return null;
  return { from, width, sill, height };
}

function hangingFrom(value: unknown): Hanging | null {
  if (!isRecord(value)) return null;
  const clearance = numberFrom(value["clearance"]);
  const gap = numberFrom(value["gap"]);
  const rim = numberFrom(value["rim"]);
  const seed = seedFrom(value["seed"]);
  const formats = formatsFrom(value["formats"]);
  const owned = ownedFrom(value["owned"]);
  if (clearance === null || gap === null || rim === null || seed === null) return null;
  if (formats === null || owned === null) return null;
  return {
    clearance,
    headroom: headroomFrom(value["headroom"], seed),
    gap,
    rim,
    hook: numberFrom(value["hook"]) ?? EXAMPLE_DESIGN.hanging.hook,
    formats,
    owned,
    pins: pinsFrom(value["pins"], seed),
    seed,
  };
}

/** An older link holds only the centimetres. */
function headroomFrom(value: unknown, now: number): PinnedLength | null {
  const wish = isRecord(value) ? value : { cm: value };
  const headroom = numberFrom(wish["cm"]);
  if (headroom === null) return null;
  const since = Array.isArray(wish["olderThan"]) ? wish["olderThan"].filter(isCounted) : [];
  return {
    cm: Math.max(0, Math.round(headroom)),
    ...lockFrom(wish, now),
    ...(since.length > 0 && { olderThan: [...new Set(since)] }),
  };
}

function lockFrom({ seed, openAt }: Readonly<Record<string, unknown>>, now: number): Pick<Pin, "seed" | "openAt"> {
  const opened = seedFrom(openAt);
  return { seed: seedFrom(seed) ?? now, ...(opened !== null && { openAt: opened }) };
}

function ownedFrom(value: unknown): Hanging["owned"] | null {
  if (!isRecord(value)) return null;
  const count = numberFrom(value["count"]);
  const format = value["format"];
  if (count === null || !isFormatId(format)) return null;
  return { format, count };
}

function formatsFrom(value: unknown): readonly FormatId[] | null {
  if (!Array.isArray(value) || value.length > FORMAT_IDS.length) return null;
  return [...new Set(value.filter(isFormatId))];
}

function pinsFrom(value: unknown, now: number): readonly Pin[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, MOST_PINS).flatMap((entry) => {
    if (!isRecord(entry)) return [];
    const of = entry["of"];
    const count = numberFrom(entry["count"]);
    if (!isCounted(of) || count === null || count < 0 || count > MOST_COUNT) return [];
    return { of, count: Math.round(count), ...lockFrom(entry, now) };
  });
}

function lookFrom(value: unknown): Look | null {
  if (!isRecord(value)) return null;
  const wall = colourFrom(value["wall"]);
  const accent = colourFrom(value["accent"]);
  const curtain = colourFrom(value["curtain"]);
  const frames = framesFrom(value["frames"]);
  if (wall === null || accent === null || curtain === null || frames === null) return null;
  return { wall, accent, curtain, frames };
}

function framesFrom(value: unknown): FrameStyle | null {
  if (!isRecord(value)) return null;
  const edge = value["edge"];
  const owned = colourFrom(value["owned"]);
  const palette = paletteFrom(value["palette"]);
  const seed = seedFrom(value["seed"]);
  if (!isEdgeChoice(edge) || owned === null || palette === null || seed === null) return null;
  return { edge, palette, owned, seed };
}

function paletteFrom(value: unknown): readonly string[] | null {
  if (!Array.isArray(value) || value.length > MOST_COLOURS) return null;
  const colours = value.flatMap((entry) => {
    const colour = colourFrom(entry);
    return colour === null ? [] : colour;
  });
  return colours.length === value.length ? [...new Set(colours)] : null;
}

function colourFrom(value: unknown): string | null {
  return typeof value === "string" ? hexFrom(value) : null;
}

function numberFrom(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= MOST ? value : null;
}

/** Any whole number is a seed. The buttons count on from it, so it may be higher than a measurement. */
function seedFrom(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.abs(Math.round(value)) % MOST_SEED;
}

function isCounted(value: unknown): value is Counted {
  return typeof value === "string" && Object.hasOwn(COUNTED, value);
}

function isEdgeChoice(value: unknown): value is EdgeChoice {
  return typeof value === "string" && Object.hasOwn(EDGES, value);
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsed(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function fromBase64Url(text: string): string | null {
  try {
    const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
    return new TextDecoder().decode(Uint8Array.from(binary, (character) => character.charCodeAt(0)));
  } catch {
    return null;
  }
}
