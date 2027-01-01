import { FORMATS, type FormatId, type SizeClass } from "./formats";

export type Mix = Readonly<Record<SizeClass, number>>;

export interface Range {
  readonly min: number;
  readonly max: number;
}

/** A size that can flex because the gaps inside it can. At `ideal` those gaps are what the user asked for. */
export interface Flex extends Range {
  readonly ideal: number;
}

interface Measured {
  readonly width: Flex;
  readonly height: Flex;
  readonly mix: Mix;
  readonly owned: number;
}

export interface FrameBlock extends Measured {
  readonly kind: "frame";
  readonly format: FormatId;
}

export interface GroupBlock extends Measured {
  readonly kind: "row" | "stack";
  readonly parts: readonly Block[];
}

export type Block = FrameBlock | GroupBlock;

export interface BlockRules {
  readonly formats: readonly FormatId[];
  readonly owned: FormatId | null;
  /** The most frames of the owned format that may share a block. */
  readonly ownedPerBlock: number;
  readonly rim: number;
  readonly gap: Flex;
  readonly maxHeight: number;
}

export const EPSILON = 1e-6;
const MAX_BLOCK_WIDTH = 135;
const MAX_FRAMES_PER_BLOCK = 7;
const ALTERNATIVES_PER_SHAPE = 3;
const MAX_BLOCKS_PER_SIZE = 6000;

/** Builds small arrangements of frames that all end in a straight rectangle. Frames never stretch. */
export function buildBlocks(rules: BlockRules): Block[] {
  const bySize: Block[][] = [[], frameBlocks(rules)];
  for (let size = 2; size <= MAX_FRAMES_PER_BLOCK; size++) {
    const shapes = new Map<string, Block[]>();
    for (let left = 1; left < size; left++) {
      for (const a of bySize[left] ?? []) {
        for (const b of bySize[size - left] ?? []) {
          if (a.owned + b.owned > rules.ownedPerBlock) continue;
          for (const kind of ["row", "stack"] as const) {
            const block = join(kind, a, b, rules);
            if (block) keep(shapes, block);
          }
        }
      }
    }
    bySize.push([...shapes.values()].flat().slice(0, MAX_BLOCKS_PER_SIZE));
  }
  return bySize.flat();
}

function frameBlocks({ formats, owned, rim, maxHeight }: BlockRules): FrameBlock[] {
  return formats.flatMap((format) => {
    const { short, long, sizeClass } = FORMATS[format];
    const sides = short === long ? [[short, long]] : [[short, long], [long, short]];
    return sides.flatMap(([width = 0, height = 0]) => {
      if (height + rim > maxHeight + EPSILON) return [];
      return {
        kind: "frame" as const,
        format,
        width: rigid(width + rim),
        height: rigid(height + rim),
        mix: { small: 0, medium: 0, large: 0, [sizeClass]: 1 },
        owned: format === owned ? 1 : 0,
      };
    });
  });
}

function join(kind: "row" | "stack", chain: Block, part: Block, { gap, maxHeight }: BlockRules): GroupBlock | null {
  if (part.kind === kind) return null;
  const isRow = kind === "row";
  const [first, next] = isRow ? [chain.width, part.width] : [chain.height, part.height];
  const length = {
    min: first.min + gap.min + next.min,
    ideal: first.ideal + gap.ideal + next.ideal,
    max: first.max + gap.max + next.max,
  };
  if (length.min > (isRow ? MAX_BLOCK_WIDTH : maxHeight) + EPSILON) return null;
  const shared = isRow ? overlap(chain.height, part.height) : overlap(chain.width, part.width);
  if (!shared) return null;
  return {
    kind,
    parts: chain.kind === kind ? [...chain.parts, part] : [chain, part],
    width: isRow ? length : shared,
    height: isRow ? shared : length,
    mix: addMix(chain.mix, part.mix),
    owned: chain.owned + part.owned,
  };
}

function keep(shapes: Map<string, Block[]>, block: Block) {
  const { width, height, mix, kind, owned } = block;
  const size = [width.min, width.max, height.min, height.max].map((cm) => cm.toFixed(1)).join();
  const key = `${kind}|${size}|${mix.small},${mix.medium},${mix.large},${owned}`;
  const alternatives = shapes.get(key);
  if (!alternatives) shapes.set(key, [block]);
  else if (alternatives.length < ALTERNATIVES_PER_SHAPE) alternatives.push(block);
}

/** The sizes that every item can take, with an ideal halfway between their own ideals. */
export function overlap(...items: readonly Flex[]): Flex | null {
  let min = -Infinity;
  let max = Infinity;
  let lowest = Infinity;
  let highest = -Infinity;
  for (const item of items) {
    min = Math.max(min, item.min);
    max = Math.min(max, item.max);
    lowest = Math.min(lowest, item.ideal);
    highest = Math.max(highest, item.ideal);
  }
  if (min > max + EPSILON) return null;
  return { min, ideal: Math.min(Math.max((lowest + highest) / 2, min), max), max: Math.max(min, max) };
}

function rigid(size: number): Flex {
  return { min: size, ideal: size, max: size };
}

export function addMix(a: Mix, b: Mix): Mix {
  return { small: a.small + b.small, medium: a.medium + b.medium, large: a.large + b.large };
}

export function countFrames({ small, medium, large }: Mix): number {
  return small + medium + large;
}
