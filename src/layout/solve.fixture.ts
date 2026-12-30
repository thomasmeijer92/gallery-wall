import { DEFAULT_FORMATS } from "./formats";
import { solveLayout, type Layout, type LayoutRequest, type Pin, type PinnedLength } from "./solve";

export const wall: LayoutRequest = {
  maxWidth: 280,
  maxHeight: 110,
  idealHeight: 110,
  height: null,
  gap: 5,
  rim: 3,
  formats: DEFAULT_FORMATS,
  owned: { format: "50x70", count: 2 },
  pins: [],
  seed: 1,
};

export function solve(change: Partial<LayoutRequest> = {}): Layout {
  const layout = solveLayout({ ...wall, ...change });
  if (!layout) throw new Error("Expected a layout");
  return layout;
}

export const pin = (of: Pin["of"], count: number, seed = wall.seed): Pin => ({ of, count, seed });
export const total = (count: number) => pin("total", count);
export const high = (cm: number, seed = wall.seed): PinnedLength => ({ cm, seed });
