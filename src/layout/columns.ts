import { groupBy } from "../groupBy";
import { addMix, countFrames, EPSILON, type Block, type Flex, type Mix } from "./blocks";
import type { Random } from "./random";

export interface WallSpace {
  readonly maxWidth: number;
  readonly gap: Flex;
  readonly owned: number;
  /** False when the user has the only frames of the owned format, because it is switched off for new ones. */
  readonly mayAddOwned: boolean;
  readonly fewestFrames: number;
}

/** All the ways to stand columns of one height next to each other. */
export interface HeightOption {
  readonly height: number;
  readonly mixes: readonly Mix[];
  /** Gives what draws such a way at random. That remembers what it worked out, so it gets quicker with every try. */
  readonly drawer: (mix: Mix) => (random: Random) => Block[];
}

interface Column {
  readonly mix: Mix;
  readonly owned: number;
  readonly narrowest: number;
  readonly blocks: readonly Block[];
}

/** A column that can hang next, and the least width that the frames after it take. */
interface Step {
  readonly column: Column;
  readonly rest: Mix;
  readonly restWidth: number;
}

const MOST_FRAMES = 30;
const MOST = { small: MOST_FRAMES, medium: 20, large: 8, owned: 4 } as const;
const EMPTY: Mix = { small: 0, medium: 0, large: 0 };

export function optionsPerHeight(blocks: readonly Block[], space: WallSpace): HeightOption[] {
  const columns = blocks.filter((block) => block.kind !== "row");
  return heightsThatColumnsShare(columns).flatMap((height) => {
    const fitting = columns.filter((c) => c.height.min <= height + EPSILON && height <= c.height.max + EPSILON);
    const option = heightOption(height, groupByMix(fitting), space);
    return option.mixes.length > 0 ? option : [];
  });
}

function heightsThatColumnsShare(columns: readonly Block[]): number[] {
  const starts = [...new Set(columns.map((c) => c.height.min))].sort((a, b) => a - b);
  const ends = columns.map((c) => c.height.max).sort((a, b) => a - b);
  return starts.filter((start, i) => {
    const next = starts[i + 1] ?? Infinity;
    return ends.some((end) => end >= start - EPSILON && end < next - EPSILON);
  });
}

function groupByMix(blocks: readonly Block[]): Column[] {
  const groups = groupBy(blocks, ({ mix, owned }) => `${mix.small},${mix.medium},${mix.large},${owned}`);
  return [...groups.values()].flatMap((group) => {
    const [first] = group.sort((a, b) => a.width.min - b.width.min);
    return first ? { mix: first.mix, owned: first.owned, narrowest: first.width.min, blocks: group } : [];
  });
}

function heightOption(height: number, columns: readonly Column[], space: WallSpace): HeightOption {
  const { maxWidth, gap, owned, mayAddOwned, fewestFrames } = space;
  const narrowest = new Float64Array(stateIndex(MOST, MOST.owned) + 1).fill(Infinity);
  narrowest[0] = -gap.min;
  const byCount: { mix: Mix; owned: number }[][] = Array.from({ length: MOST_FRAMES + 1 }, () => []);
  byCount[0]?.push({ mix: EMPTY, owned: 0 });
  const mixes: Mix[] = [];

  for (const [count, states] of byCount.entries()) {
    for (const state of states) {
      const width = widthOf(state.mix, state.owned);
      if (state.owned === owned && count >= fewestFrames) mixes.push(state.mix);
      for (const column of columns) {
        const next = width + gap.min + column.narrowest;
        if (next > maxWidth + EPSILON) continue;
        if (!mayAddOwned && state.owned + column.owned > owned) continue;
        const mix = addMix(state.mix, column.mix);
        if (!withinMost(mix)) continue;
        const nextOwned = Math.min(owned, state.owned + column.owned);
        const index = stateIndex(mix, nextOwned);
        const known = narrowest[index] ?? Infinity;
        if (known === Infinity) byCount[countFrames(mix)]?.push({ mix, owned: nextOwned });
        if (next < known) narrowest[index] = next;
      }
    }
  }

  function widthOf(mix: Mix, ownedCount: number): number {
    return narrowest[stateIndex(mix, ownedCount)] ?? Infinity;
  }

  function drawer(target: Mix) {
    const known = new Map<number, readonly Step[]>();
    function stepsFrom(left: Mix, ownedLeft: number): readonly Step[] {
      const index = stateIndex(left, ownedLeft);
      const steps = known.get(index) ?? columns.flatMap((column) => stepWith(column, left, ownedLeft) ?? []);
      known.set(index, steps);
      return steps;
    }

    return (random: Random) => {
      const chosen: Block[] = [];
      let left = target;
      let ownedLeft = owned;
      let used = 0;
      while (countFrames(left) > 0) {
        const roomWith = ({ column, restWidth }: Step) => maxWidth - used - column.narrowest - gap.min - restWidth;
        const step = random.pick(stepsFrom(left, ownedLeft).filter((one) => roomWith(one) >= -EPSILON));
        const { column, rest } = step;
        const widest = column.narrowest + roomWith(step) + EPSILON;
        const block = random.pick(column.blocks.filter(({ width }) => width.min <= widest));
        chosen.push(block);
        left = rest;
        ownedLeft = Math.max(0, ownedLeft - column.owned);
        used += block.width.min + gap.min;
      }
      return chosen;
    };
  }

  function stepWith(column: Column, left: Mix, ownedLeft: number): Step | null {
    const rest = subtractMix(left, column.mix);
    if (!rest) return null;
    const restWidth = narrowestRest(rest, ownedLeft - column.owned);
    return restWidth < Infinity ? { column, rest, restWidth } : null;
  }

  function narrowestRest(rest: Mix, ownedAtLeast: number): number {
    const ownedAtMost = mayAddOwned ? owned : ownedAtLeast;
    let width = Infinity;
    for (let n = Math.max(0, ownedAtLeast); n <= ownedAtMost; n++) width = Math.min(width, widthOf(rest, n));
    return width;
  }

  return { height, mixes, drawer };
}

function subtractMix(a: Mix, b: Mix): Mix | null {
  const rest = { small: a.small - b.small, medium: a.medium - b.medium, large: a.large - b.large };
  return rest.small < 0 || rest.medium < 0 || rest.large < 0 ? null : rest;
}

function withinMost(mix: Mix): boolean {
  return (
    mix.small <= MOST.small &&
    mix.medium <= MOST.medium &&
    mix.large <= MOST.large &&
    countFrames(mix) <= MOST_FRAMES
  );
}

function stateIndex({ small, medium, large }: Mix, owned: number): number {
  return ((small * (MOST.medium + 1) + medium) * (MOST.large + 1) + large) * (MOST.owned + 1) + owned;
}
