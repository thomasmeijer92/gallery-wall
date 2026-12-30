import { hashText, seededRandom } from "../layout/random";
import type { PlacedFrame } from "../layout/solve";
import { cropLoss } from "./crop";
import type { Picture } from "./picture";

const CROP_WEIGHT = 2.4;
/** Over this distance in centimetres two pictures no longer crowd each other. */
const CROWD_REACH = 60;
const TASTE = 0.12;

/**
 * Hangs every picture in the frame that crops it the least, as far from the other pictures as the wall allows.
 * With fewer pictures than frames the rest keep their motif, with more pictures than frames the rest wait.
 */
export function hangPictures(
  frames: readonly PlacedFrame[],
  pictures: readonly Picture[],
  seed: number,
): ReadonlyMap<string, Picture> {
  const hung = new Map<string, Picture>();
  const free = new Set(frames);
  const taken: PlacedFrame[] = [];
  for (const picture of inTurn(pictures, seed).slice(0, frames.length)) {
    const frame = cheapest(free, picture, taken, seed);
    if (!frame) break;
    free.delete(frame);
    taken.push(frame);
    hung.set(frame.id, picture);
  }
  return hung;
}

/** The turn of a picture follows its name, so that one more or one less leaves the turns of the others alone. */
function inTurn(pictures: readonly Picture[], seed: number): readonly Picture[] {
  const turnOf = ({ id }: Picture) => hashText(`${seed}-${id}`);
  return pictures.toSorted((a, b) => turnOf(a) - turnOf(b));
}

function cheapest(
  free: ReadonlySet<PlacedFrame>,
  picture: Picture,
  taken: readonly PlacedFrame[],
  seed: number,
): PlacedFrame | null {
  let best: { frame: PlacedFrame; cost: number } | null = null;
  for (const frame of free) {
    const cost = costOf(frame, picture, taken, seed);
    if (!best || cost < best.cost) best = { frame, cost };
  }
  return best?.frame ?? null;
}

function costOf(frame: PlacedFrame, picture: Picture, taken: readonly PlacedFrame[], seed: number): number {
  const taste = seededRandom(hashText(`${seed}-${frame.id}-${picture.id}`)).next() * TASTE;
  return CROP_WEIGHT * cropLoss(picture, frame.width, frame.height) + crowding(frame, taken) + taste;
}

/** How close a frame sits to the pictures that hang already. */
function crowding(frame: PlacedFrame, taken: readonly PlacedFrame[]): number {
  return taken.reduce((sum, other) => sum + CROWD_REACH / (CROWD_REACH + between(frame, other)), 0);
}

function between(a: PlacedFrame, b: PlacedFrame): number {
  const across = a.x + a.width / 2 - (b.x + b.width / 2);
  const down = a.y + a.height / 2 - (b.y + b.height / 2);
  return Math.hypot(across, down);
}
