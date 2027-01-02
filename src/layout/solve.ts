import { groupBy } from "../groupBy";
import { nearest } from "../nearest";
import { appeal, mixCost, type Wall } from "./appeal";
import { buildBlocks, countFrames, overlap, type Block, type Flex, type Mix, type Range } from "./blocks";
import { optionsPerHeight, type HeightOption } from "./columns";
import { FORMAT_IDS, needsCompany, type FormatId, type SizeClass } from "./formats";
import { place, type FrameSpot, type Placement } from "./place";
import { seededRandom, type Random } from "./random";
import { oncePerOrder, remember } from "./remember";

export type Counted = "total" | SizeClass;

/** Something that the user has locked. */
export interface Wish {
  /** The seed of the wall that was in view at that moment. */
  readonly seed: number;
  /** The seed of the wall that was in view when the user opened the lock again. That wall stays, and the next is free. */
  readonly openAt?: number;
  /** The place in the order in which the locks were made. A number that moves keeps it. */
  readonly nth?: number;
}

/** A number of frames that the user has set. */
export interface Pin extends Wish {
  readonly of: Counted;
  readonly count: number;
}

export type MetPin = Omit<Pin, "seed">;

/** A length that the user has set. */
export interface PinnedLength extends Wish {
  readonly cm: number;
}

export interface LayoutRequest {
  readonly maxWidth: number;
  readonly maxHeight: number;
  /** The height the block aims for. More or larger frames than fit well in it push the block up, as far as maxHeight. */
  readonly idealHeight: number;
  /** The height that the user has set, or null to leave it to the tool. The block gets the nearest height that exists. */
  readonly height: PinnedLength | null;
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
export interface PlacedFrame extends FrameSpot {
  readonly id: string;
  readonly owned: boolean;
}

export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly frames: readonly PlacedFrame[];
  readonly mix: Mix;
  readonly gaps: Range;
  /** The pins that this layout meets, each moved to the nearest count that fits. An open one is met while it holds the wall. */
  readonly pins: readonly MetPin[];
  /**
   * The numbers of frames that a layout of this height can have, and those of this layout, lowest first. A number
   * between them can be missing.
   */
  readonly counts: Readonly<Record<Counted, readonly number[]>>;
  /** Every height that a block on this wall can have, lowest first, whatever height the user has set. */
  readonly heights: readonly number[];
  /** False when this is the only good layout for these wishes, whatever the seed. */
  readonly hasOthers: boolean;
}

interface Candidate {
  readonly mix: Mix;
  readonly option: HeightOption;
}

/**
 * The frames that the user owns stand apart when they can. On a tight wall they may share a column, or hang alone. The
 * same goes for small ones, which only fill a column together with more of their size.
 */
const HANGING_RULES = [
  { ownedPerBlock: 1, fewestFrames: 3 },
  { ownedPerBlock: 4, fewestFrames: 1 },
] as const;
/** A block that is lower than both looks like a strip. */
const STRIP = { height: 50, shareOfWall: 0.6 };
const TRIES = 260;
const MOST_GOOD_MIXES = 24;
const WORSE_AT_MOST = 3;
const CLOSE_CALL = 0.3;
/** Lets a layout win that is almost as good as the best, so a mix does not hang the same way every time. */
const WHIM = 2;
/** Two heights of a block look the same when they are closer than this, and so do two places of a frame. */
const LOOKS_THE_SAME = 3;
const REMEMBERED_ROOMS = 6;
const REMEMBERED_WALLS = 16;
const SLIM_COLUMN = 40;
const LEAST_PLAY = 1;
const MOST_PLAY = 3;
const HARD_TO_SEE_SHARE = 0.2;

/** Finds a layout for all the wishes. A wall stays as it is when the user locks what is already in view, or opens a lock. */
export function solveLayout(request: LayoutRequest): Layout | null {
  const { height, pins, seed } = request;
  const wallFor = (holds: (wish: Wish) => boolean) =>
    solveWishes({ ...request, height: height && holds(height) ? height : null, pins: pins.filter(holds) });
  const free = wallFor(isLocked);
  const isHeld = ({ openAt }: Wish) => openAt === seed;
  if (!free || !(pins.some(isHeld) || (height && isHeld(height)))) return free;
  const inView = wallFor((wish) => isLocked(wish) || isHeld(wish));
  return inView && keptInView(inView, free);
}

export function isLocked({ openAt }: Pick<Wish, "openAt">): boolean {
  return openAt === undefined;
}

/** Whether nothing fits next to the frames of the user. They can also hang alone because the user asked for few frames. */
export function fitsOnlyOwned({ frames, counts }: Layout): boolean {
  return frames.every(({ owned }) => owned) && counts.total.every((count) => count <= frames.length);
}

function solveWishes(request: LayoutRequest): Layout | null {
  const fresh = wallOnce(request, () => hang(request));
  const inView = fresh && wallInView(request);
  return inView ? keptInView(inView, fresh) : fresh;
}

/** The wall in view, with everything that the user can choose from there. */
function keptInView(inView: Layout, fresh: Layout): Layout {
  const hasOthers = fresh.hasOthers || !looksTheSame(fresh.frames, inView.frames);
  return { ...inView, counts: withInView(fresh.counts, inView.mix), hasOthers };
}

/** The wall in view can have a height that no fresh wall gets, so its own numbers can be missing in the lists. */
function withInView(counts: Layout["counts"], mix: Mix): Layout["counts"] {
  const also = (of: Counted) => [...new Set([...counts[of], countOf(mix, of)])].sort((a, b) => a - b);
  return { total: also("total"), small: also("small"), medium: also("medium"), large: also("large") };
}

/**
 * The layout without one of the wishes, when the user made that wish with this layout in view and it is met already.
 * Any later seed hangs a new wall, or the next one would often be this one again.
 * The last lock goes first. A wall without an older one can meet that by chance, and it was never in view.
 */
function wallInView(request: LayoutRequest): Layout | null {
  const last = lastMade(request.pins);
  return (request.height?.nth ?? 0) > (last?.nth ?? 0)
    ? (withoutHeight(request) ?? withoutPin(request, last))
    : (withoutPin(request, last) ?? withoutHeight(request));
}

function lastMade(pins: readonly Pin[]): Pin | undefined {
  return [...pins].sort((a, b) => (a.nth ?? 0) - (b.nth ?? 0)).at(-1);
}

function withoutHeight(request: LayoutRequest): Layout | null {
  const { height, seed } = request;
  if (height?.seed !== seed) return null;
  const before = solveWishes({ ...request, height: null });
  return before && Math.round(height.cm - before.height) === 0 ? before : null;
}

function withoutPin(request: LayoutRequest, pin: Pin | undefined): Layout | null {
  const { pins, seed } = request;
  if (pin?.seed !== seed) return null;
  const before = solveWishes({ ...request, pins: pins.filter((other) => other !== pin) });
  return before && countOf(before.mix, pin.of) === pin.count ? { ...before, pins: [...before.pins, pin] } : null;
}

const wallOnce = remember<Layout | null>(REMEMBERED_WALLS);

function hang(request: LayoutRequest): Layout | null {
  const gap = flexGap(request.gap);
  const everything = candidatesFor(request, gap);
  if (everything.length === 0) return null;

  const heights = heightsOf(everything);
  const height = request.height === null ? null : nearest(heights, request.height.cm);
  const candidates = height === null ? everything : everything.filter(({ option }) => option.height === height);
  const wall: Wall = { ...request, idealHeight: height ?? request.idealHeight };
  const { pins, matching } = honour(request.pins, candidates);
  const totalIsFree = !pins.some((pin) => pin.of === "total");
  const filled = matching.filter(({ mix }) => countFrames(mix) > request.owned.count);
  const worthHanging = totalIsFree && filled.length > 0 ? filled : matching;
  const mixes = goodMixes(worthHanging, ({ mix, option }) => mixCost(mix, option.height, wall, totalIsFree));
  const turn = mixes[request.seed % mixes.length];
  if (!turn) return null;

  const { mix, options } = turn;
  const isOnlyMix = mixes.length === 1;
  const random = seededRandom(isOnlyMix ? 0 : request.seed);
  const landscapeShare = 0.3 + random.next() * 0.3;
  const drawers = options.map((option) => option.drawer(mix));
  const judgeOnce = oncePerOrder((columns: readonly Block[]) => {
    const placement = arrange(columns, request, gap);
    return { placement, appeal: appeal(placement, wall, landscapeShare) };
  });
  const scores = new Map<Placement, number>();
  for (let i = 0; i < TRIES; i++) {
    const columns = ownedToTheEnds(random.pick(drawers)(random), random);
    const { placement, appeal } = judgeOnce(columns);
    const score = appeal + random.next() * WHIM;
    if (score > (scores.get(placement) ?? -Infinity)) scores.set(placement, score);
  }
  const ranked = [...scores].sort(([, a], [, b]) => b - a);
  const ways = isOnlyMix ? goodWays(ranked) : ranked.slice(0, 1).map(([best]) => best);
  const placement = ways[request.seed % ways.length];
  if (!placement) return null;
  return {
    width: placement.width,
    height: placement.height,
    frames: nameFrames(placement, request.owned),
    mix,
    gaps: spread(placement.gaps),
    pins,
    counts: countsOf(candidates),
    heights,
    hasOthers: !isOnlyMix || ways.length > 1,
  };
}

export function countOf(mix: Mix, counted: Counted): number {
  return counted === "total" ? countFrames(mix) : mix[counted];
}

function flexGap(gap: number): Flex {
  const play = Math.min(MOST_PLAY, Math.max(LEAST_PLAY, gap * HARD_TO_SEE_SHARE));
  return { min: Math.max(0, gap - play), ideal: gap, max: gap + play };
}

const candidatesOnce = remember<readonly Candidate[]>(REMEMBERED_ROOMS);

function candidatesFor(request: LayoutRequest, gap: Flex): readonly Candidate[] {
  const { maxWidth, maxHeight, rim, owned } = request;
  const formats = FORMAT_IDS.filter((id) => request.formats.includes(id) || (owned.count > 0 && id === owned.format));
  const mayAddOwned = request.formats.includes(owned.format) || needsCompany(owned.format);
  const ownedFormat = owned.count > 0 ? owned.format : null;
  return candidatesOnce([maxWidth, maxHeight, gap, rim, formats, ownedFormat, owned.count, mayAddOwned], () => {
    let candidates: readonly Candidate[] = [];
    for (const { ownedPerBlock, fewestFrames } of HANGING_RULES) {
      if (tallestOf(candidates) >= Math.min(STRIP.height, STRIP.shareOfWall * maxHeight)) break;
      const blocks = buildBlocks({ formats, rim, gap, maxHeight, owned: ownedFormat, ownedPerBlock });
      const space = { maxWidth, gap, owned: owned.count, mayAddOwned, fewestFrames };
      const found = optionsPerHeight(blocks, space).flatMap((option) => option.mixes.map((mix) => ({ mix, option })));
      if (tallestOf(found) > tallestOf(candidates)) candidates = found;
    }
    return candidates;
  });
}

function tallestOf(candidates: readonly Candidate[]): number {
  return Math.max(0, ...new Set(candidates.map(({ option }) => option.height)));
}

interface GoodMix {
  readonly mix: Mix;
  readonly options: readonly HeightOption[];
}

/** The mixes worth hanging, best first. The seeds take turns with them, so the next seed brings another one if it can. */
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

/**
 * The ways to hang one mix that come close to the best and look different, best first. When no other mix is left, the
 * seeds take turns with these.
 */
function goodWays(ranked: readonly (readonly [Placement, number])[]): readonly Placement[] {
  const least = (ranked[0]?.[1] ?? 0) - WHIM;
  const ways: Placement[] = [];
  for (const [placement, score] of ranked) {
    if (score >= least && !ways.some((way) => looksTheSame(way.spots, placement.spots))) ways.push(placement);
  }
  return ways;
}

/** Whether every frame of one wall has a frame of the same size at the same place on the other. */
export function looksTheSame(one: readonly FrameSpot[], other: readonly FrameSpot[]): boolean {
  const isNear = (a: number, b: number) => Math.abs(a - b) < LOOKS_THE_SAME;
  const hasTwin = (a: FrameSpot) =>
    other.some((b) => a.format === b.format && isNear(a.width, b.width) && isNear(a.x, b.x) && isNear(a.y, b.y));
  return one.length === other.length && one.every(hasTwin);
}

function honour(pins: readonly Pin[], candidates: readonly Candidate[]) {
  let matching = candidates;
  const met: Pin[] = [];
  for (const pin of pins.toReversed()) {
    const count = nearest(candidates.map(({ mix }) => countOf(mix, pin.of)), pin.count);
    const narrowed = matching.filter(({ mix }) => countOf(mix, pin.of) === count);
    if (narrowed.length === 0) continue;
    matching = narrowed;
    met.unshift({ ...pin, count });
  }
  return { pins: met, matching };
}

function arrange(columns: readonly Block[], request: LayoutRequest, gap: Flex): Placement {
  const height = overlap(...columns.map((column) => column.height));
  if (!height) throw new Error("Columns of one height option must share a height");
  const gapCount = columns.length - 1;
  const width = columns.reduce((sum, column) => sum + column.width.ideal, gap.ideal * gapCount);
  const wished = Math.min(Math.max(request.height?.cm ?? height.ideal, height.min), height.max);
  const size = { width: Math.min(width, request.maxWidth), height: Math.min(wished, request.maxHeight) };
  return place(columns, size, gap);
}

function ownedToTheEnds(columns: readonly Block[], random: Random): Block[] {
  const mixed = random.shuffle(columns);
  const others = mixed.filter((column) => column.owned === 0);
  const [first, ...rest] = mixed.filter((column) => column.owned > 0);
  if (!first) return others;
  const slim = others.filter((column) => column.width.ideal < SLIM_COLUMN);
  const canFlank = slim.length >= 2 && others.length >= rest.length + 2;
  const flanked = canFlank && random.next() < 0.35;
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
    if (!step || option.height >= lowest + LOOKS_THE_SAME) {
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
