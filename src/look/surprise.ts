import { seededRandom } from "../layout/random";
import { PALETTES } from "./colours";
import type { EdgeChoice, FrameStyle } from "./dress";

const EDGES: readonly EdgeChoice[] = ["mix", "mix", "wavy", "ribbed"];

/** Picks other colours and an edge, and leaves the frames that the user already has alone. */
export function surprise(style: FrameStyle): FrameStyle {
  const seed = style.seed + 1;
  const random = seededRandom(seed);
  const current = [...style.palette].sort().join();
  const others = PALETTES.filter((palette) => [...palette].sort().join() !== current);
  return { ...style, seed, palette: random.pick(others), edge: random.pick(EDGES) };
}
