import { groupBy } from "../groupBy";
import { nearest } from "../nearest";
import { appeal, mixCost, type Wall } from "./appeal";
import { buildBlocks, countFrames, overlap, type Block, type Flex, type Mix, type Range } from "./blocks";
import { optionsPerHeight, type HeightOption } from "./columns";
import { FORMAT_IDS, type FormatId, type SizeClass } from "./formats";
import { place, type Placement, type Rect } from "./place";
import { seededRandom, type Random } from "./random";

export type Counted = "total" | SizeClass;

/** A number of frames that the user has set. */
export interface Pin {
  readonly of: Counted;
  readonly count: number;
}

export interface LayoutRequest {
  readonly maxWidth: number;
  readonly maxHeight: number;
  /** The height the block aims for. More or larger frames than fit well in it push the block up, as far as maxHeight. */
  readonly idealHeight: number;
  /** The height that the user has set, or null to leave it to the tool. The block gets the nearest height that exists. */
  readonly height: number | null;
  readonly gap: number;
  /** How much wider and higher a frame is than the picture size it is sold by. */
  readonly rim: number;
  readonly formats: readonly FormatId[];
  /** Frames that must be in every layout, because the user already has them. */
  readonly owned: { readonly format: FormatId; readonly count: number };
  /** Oldest first. When pins cannot all be met, the newest wins. */
  readonly pins: readonly Pin[];
  readonly seed: number;
}

/** Measured from the bottom left corner of the block. */
export interface PlacedFrame extends Rect {
  readonly id: string;
  readonly format: FormatId;
  readonly owned: boolean;
}

export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly frames: readonly PlacedFrame[];
  readonly mix: Mix;
  readonly gaps: Range;
  /** The pins that this layout meets, each moved to the nearest count that fits. */
  readonly pins: readonly Pin[];
  /** The numbers of frames that a layout of this height can have, lowest first. A number between them can be missing. */
  readonly counts: Readonly<Record<Counted, readonly number[]>>;
  /** Every height that a block on this wall can have, lowest first, whatever height the user has set. */
  readonly heights: readonly number[];
}

interface Candidate {
  readonly mix: Mix;
  readonly option: HeightOption;
}

/** The frames that the user owns stand apart when they can. On a tight wall they may share a column, or hang alone. */
const HANGING_RULES = [
  { ownedPerBlock: 1, fewestFrames: 3 },
  { ownedPerBlock: 4, fewestFrames: 1 },
] as const;
const TRIES = 260;
const MOST_GOOD_MIXES = 24;
const WORSE_AT_MOST = 3;
const CLOSE_CALL = 0.3;
/** Lets a layout win that is almost as good as the best, so a mix does not hang the same way every time. */
const WHIM = 2;
const SAME_HEIGHT = 3;
const REMEMBERED_WALLS = 6;
const SLIM_COLUMN = 40;
const LEAST_PLAY = 1;
const MOST_PLAY = 3;
const HARD_TO_SEE_SHARE = 0.2;

export function solveLayout(request: LayoutRequest): Layout | null {
  const gap = flexGap(request.gap);
  const everything = candidatesFor(request, gap);
  if (everything.length === 0) return null;

  const heights = heightsOf(everything);
  const height = request.height === null ? null : nearest(heights, request.height);
  const candidates = height === null ? everything : everything.filter(({ option }) => option.height === height);
  const wall: Wall = { ...request, idealHeight: height ?? request.idealHeight };
  const { pins, matching } = honour(request.pins, candidates);
  const totalIsFree = !pins.some((pin) => pin.of === "total");
  const mixes = goodMixes(matching, ({ mix, option }) => mixCost(mix, option.height, wall, totalIsFree));
  const turn = mixes[request.seed % mixes.length];
  if (!turn) return null;

  const { mix, options } = turn;
  const random = seededRandom(request.seed);
  const landscapeShare = 0.3 + random.next() * 0.3;
  const tries = Array.from({ length: TRIES }, () => {
    const placement = arrange(random.pick(options).draw(mix, random), request, gap, random);
    return { placement, score: appeal(placement, wall, landscapeShare) + random.next() * WHIM };
  });
  const { placement } = tries.reduce((best, next) => (next.score > best.score ? next : best));
  return {
    width: placement.width,
    height: placement.height,
    frames: nameFrames(placement, request.owned),
    mix,
    gaps: spread(placement.gaps),
    pins,
    counts: countsOf(candidates),
    heights,
  };
}

export function countOf(mix: Mix, counted: Counted): number {
  return counted === "total" ? countFrames(mix) : mix[counted];
}

function flexGap(gap: number): Flex {
  const play = Math.min(MOST_PLAY, Math.max(LEAST_PLAY, gap * HARD_TO_SEE_SHARE));
  return { min: Math.max(0, gap - play), ideal: gap, max: gap + play };
}

const remembered = new Map<string, readonly Candidate[]>();

function candidatesFor(request: LayoutRequest, gap: Flex): readonly Candidate[] {
  const { maxWidth, maxHeight, rim, owned } = request;
  const formats = FORMAT_IDS.filter((id) => request.formats.includes(id) || (owned.count > 0 && id === owned.format));
  const mayAddOwned = request.formats.includes(owned.format);
  const key = JSON.stringify([maxWidth, maxHeight, gap, rim, formats, owned.count > 0 && { ...owned, mayAddOwned }]);
  const known = remembered.get(key);
  if (known) return known;
  let candidates: readonly Candidate[] = [];
  for (const { ownedPerBlock, fewestFrames } of HANGING_RULES) {
    if (candidates.length > 0) break;
    const ownedFormat = owned.count > 0 ? owned.format : null;
    const blocks = buildBlocks({ formats, rim, gap, maxHeight, owned: ownedFormat, ownedPerBlock });
    const space = { maxWidth, gap, owned: owned.count, mayAddOwned, fewestFrames };
    candidates = optionsPerHeight(blocks, space).flatMap((option) => option.mixes.map((mix) => ({ mix, option })));
  }
  remembered.set(key, candidates);
  const [oldest] = remembered.keys();
  if (remembered.size > REMEMBERED_WALLS && oldest !== undefined) remembered.delete(oldest);
  return candidates;
}

interface GoodMix {
  readonly mix: Mix;
  readonly options: readonly HeightOption[];
}

/** The mixes worth hanging, best first. Seeds take turns with them, so the next seed always brings another mix. */
function goodMixes(candidates: readonly Candidate[], costOf: (candidate: Candidate) => number): readonly GoodMix[] {
  const priced = candidates.map((candidate) => ({ ...candidate, cost: costOf(candidate) }));
  const byMix = groupBy(priced, ({ mix }) => `${mix.small},${mix.medium},${mix.large}`);
  const ranked = [...byMix.values()]
    .map((same) => ({ same, cost: Math.min(...same.map(({ cost }) => cost)) }))
    .sort((a, b) => a.cost - b.cost);
  const lowest = ranked[0]?.cost ?? 0;
  return ranked.slice(0, MOST_GOOD_MIXES).flatMap(({ same, cost }) => {
    const [first] = same;
    if (!first || cost > lowest + WORSE_AT_MOST) return [];
    return { mix: first.mix, options: same.filter((one) => one.cost < cost + CLOSE_CALL).map(({ option }) => option) };
  });
}

function honour(pins: readonly Pin[], candidates: readonly Candidate[]) {
  let matching = candidates;
  const met: Pin[] = [];
  for (const pin of pins.toReversed()) {
    const count = met.length === 0 ? nearest(candidates.map(({ mix }) => countOf(mix, pin.of)), pin.count) : pin.count;
    const narrowed = matching.filter(({ mix }) => countOf(mix, pin.of) === count);
    if (narrowed.length === 0) continue;
    matching = narrowed;
    met.unshift({ of: pin.of, count });
  }
  return { pins: met, matching };
}

function arrange(columns: readonly Block[], request: LayoutRequest, gap: Flex, random: Random): Placement {
  const ordered = ownedToTheEnds(columns, random);
  const height = overlap(...ordered.map((column) => column.height));
  if (!height) throw new Error("Columns of one height option must share a height");
  const gapCount = ordered.length - 1;
  const width = ordered.reduce((sum, column) => sum + column.width.ideal, gap.ideal * gapCount);
  const wished = Math.min(Math.max(request.height ?? height.ideal, height.min), height.max);
  const size = { width: Math.min(width, request.maxWidth), height: Math.min(wished, request.maxHeight) };
  return place(ordered, size, gap);
}

function ownedToTheEnds(columns: readonly Block[], random: Random): Block[] {
  const mixed = random.shuffle(columns);
  const others = mixed.filter((column) => column.owned === 0);
  const [first, ...rest] = mixed.filter((column) => column.owned > 0);
  if (!first) return others;
  const slim = others.filter((column) => column.width.ideal < SLIM_COLUMN);
  const flanked = slim.length >= 2 && random.next() < 0.35;
  const [left, right] = flanked ? [slim.slice(0, 1), slim.slice(1, 2)] : [[], []];
  for (const column of [...left, ...right]) others.splice(others.indexOf(column), 1);
  const order = [...left, first];
  for (const [i, column] of rest.entries()) {
    order.push(...others.splice(0, Math.ceil(others.length / (rest.length - i))), column);
  }
  return [...order, ...others, ...right];
}

function nameFrames({ spots }: Placement, owned: LayoutRequest["owned"]): PlacedFrame[] {
  const byPlace = [...spots].sort((a, b) => a.x - b.x || a.y - b.y);
  const candidates = byPlace.filter((spot) => spot.format === owned.format);
  const half = Math.ceil(owned.count / 2);
  const mine = new Set([...candidates.slice(0, half), ...candidates.slice(candidates.length - (owned.count - half))]);
  const seen = new Map<string, number>();
  return byPlace.map((spot) => {
    const kind = `${spot.format}-${spot.width > spot.height ? "wide" : "tall"}`;
    const nth = (seen.get(kind) ?? 0) + 1;
    seen.set(kind, nth);
    return { ...spot, id: `${kind}-${nth}`, owned: mine.has(spot) };
  });
}

/** Of heights that look the same only the one with the most mixes counts, so every step to the next is worth taking. */
function heightsOf(candidates: readonly Candidate[]): readonly number[] {
  const options = [...new Set(candidates.map(({ option }) => option))].sort((a, b) => a.height - b.height);
  const steps: HeightOption[] = [];
  let lowest = -Infinity;
  for (const option of options) {
    const step = steps.at(-1);
    if (!step || option.height >= lowest + SAME_HEIGHT) {
      steps.push(option);
      lowest = option.height;
    } else if (option.mixes.length > step.mixes.length) {
      steps[steps.length - 1] = option;
    }
  }
  return steps.map(({ height }) => height);
}

function countsOf(candidates: readonly Candidate[]): Layout["counts"] {
  const counts = (counted: Counted) =>
    [...new Set(candidates.map(({ mix }) => countOf(mix, counted)))].sort((a, b) => a - b);
  return { total: counts("total"), small: counts("small"), medium: counts("medium"), large: counts("large") };
}

function spread(values: readonly number[]): Range {
  return values.reduce<Range>(
    (range, value) => ({ min: Math.min(range.min, value), max: Math.max(range.max, value) }),
    { min: values[0] ?? 0, max: values[0] ?? 0 },
  );
}
