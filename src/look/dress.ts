import type { PlacedFrame } from "../layout/solve";
import { FORMATS } from "../layout/formats";
import { seededRandom } from "../layout/random";
import type { EdgeStyle } from "./contour";

export type EdgeChoice = EdgeStyle | "mix";

export interface FrameStyle {
  readonly edge: EdgeChoice;
  /** Colours for the frames that the user does not have yet, as #rrggbb. */
  readonly palette: readonly string[];
  /** Colour of the frames that the user already has. */
  readonly owned: string;
  readonly seed: number;
}

export interface Outfit {
  readonly colour: string;
  readonly edge: EdgeStyle;
}

const NEAR = 10;
const SWEEPS = 4;
const COLOUR_CLASH = 3;
const EDGE_CLASH = 0.35;
const MIX: Record<EdgeStyle, number> = { straight: 0.4, wavy: 0.35, ribbed: 0.25 };

/** Gives every frame a colour and an edge. Neighbours differ where they can, and each choice gets its share. */
export function dressFrames(frames: readonly PlacedFrame[], style: FrameStyle): ReadonlyMap<string, Outfit> {
  const neighbours = new Map(frames.map((frame) => [frame, frames.filter((other) => isNear(frame, other))]));
  const colours = divide(frames, neighbours, {
    seed: `${style.seed}-colour`,
    optionsFor: (frame) => (frame.owned ? [style.owned] : style.palette),
    shareOf: () => 1 / style.palette.length,
    clashOf: () => COLOUR_CLASH,
  });
  const edges = divide(frames, neighbours, {
    seed: `${style.seed}-edge`,
    optionsFor: (frame) => edgesFor(frame, style.edge),
    shareOf: (edge) => MIX[edge],
    clashOf: (edge) => (edge === "straight" ? 0 : EDGE_CLASH),
  });
  return new Map(
    frames.map((frame) => [
      frame.id,
      { colour: colours.get(frame) ?? style.owned, edge: edges.get(frame) ?? "straight" },
    ]),
  );
}

function edgesFor(frame: PlacedFrame, choice: EdgeChoice): readonly EdgeStyle[] {
  if (frame.owned) return ["straight"];
  if (choice !== "mix") return [choice];
  return FORMATS[frame.format].sizeClass === "large" ? ["straight", "wavy"] : ["straight", "wavy", "ribbed"];
}

interface Division<Option extends string> {
  readonly seed: string;
  readonly optionsFor: (frame: PlacedFrame) => readonly Option[];
  /** Part of all frames that should get this option. */
  readonly shareOf: (option: Option) => number;
  /** How bad it is when a neighbour has the same option. */
  readonly clashOf: (option: Option) => number;
}

function divide<Option extends string>(
  frames: readonly PlacedFrame[],
  neighbours: ReadonlyMap<PlacedFrame, readonly PlacedFrame[]>,
  { seed, optionsFor, shareOf, clashOf }: Division<Option>,
): ReadonlyMap<PlacedFrame, Option> {
  const chosen = new Map<PlacedFrame, Option>();
  const costOf = (frame: PlacedFrame, option: Option) => {
    const used = [...chosen.values()].filter((other) => other === option).length;
    const clashes = (neighbours.get(frame) ?? []).filter((other) => chosen.get(other) === option).length;
    const taste = seededRandom(hash(`${seed}-${frame.id}-${option}`)).next();
    return clashes * clashOf(option) + (used + 1) / (shareOf(option) * frames.length) + taste;
  };
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    for (const frame of frames) {
      chosen.delete(frame);
      const [best] = optionsFor(frame)
        .map((option) => ({ option, cost: costOf(frame, option) }))
        .sort((a, b) => a.cost - b.cost);
      if (best) chosen.set(frame, best.option);
    }
  }
  return chosen;
}

function isNear(a: PlacedFrame, b: PlacedFrame): boolean {
  return (
    a !== b &&
    a.x - NEAR < b.x + b.width &&
    b.x - NEAR < a.x + a.width &&
    a.y - NEAR < b.y + b.height &&
    b.y - NEAR < a.y + a.height
  );
}

function hash(text: string): number {
  let value = 2166136261;
  for (const character of text) value = Math.imul(value ^ (character.codePointAt(0) ?? 0), 16777619);
  return value >>> 0;
}
