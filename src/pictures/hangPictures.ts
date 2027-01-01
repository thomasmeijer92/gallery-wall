import { hashText, seededRandom } from "../layout/random";
import type { PlacedFrame } from "../layout/solve";
import { cropLoss } from "./crop";
import type { Division } from "./division";
import type { Picture } from "./picture";

const CROP_WEIGHT = 2.4;
/** The distance in centimetres at which two pictures crowd each other half as much as in one place. */
const CROWD_REACH = 60;
const TASTE = 0.12;
const HAS_TO_LEAVE = 100;

/**
 * Hangs every picture in the frame that crops it the least, as far from the other pictures as the wall allows.
 * With fewer pictures than frames the rest keep their motif, with more pictures than frames the rest wait.
 */
export function hangPictures(
  frames: readonly PlacedFrame[],
  pictures: readonly Picture[],
  { seed, leaves }: Division,
): ReadonlyMap<string, Picture> {
  const hung = new Map<string, Picture>();
  const free = new Set(frames);
  const taken: PlacedFrame[] = [];
  const turns = inTurn(pictures, seed);
  /** In a wall of one frame the first picture has no other place to go to, so the next one takes over. */
  const isStuck = frames.length === 1 && frames[0]?.id === leaves && turns.length > 1;
  for (const picture of isStuck ? turns.slice(1, 2) : turns.slice(0, frames.length)) {
    const isFirst = taken.length === 0;
    const frame = cheapest(
      free,
      (one) => costOf(one, picture, taken, seed) + (isFirst && one.id === leaves ? HAS_TO_LEAVE : 0),
    );
    if (!frame) break;
    free.delete(frame);
    taken.push(frame);
    hung.set(frame.id, picture);
  }
  return hung;
}

/** Another division than the one on the wall, unless there is only one frame with one picture. */
export function nextDivision(frames: readonly PlacedFrame[], pictures: readonly Picture[], now: Division): Division {
  const seed = now.seed + 1;
  const [first] = inTurn(pictures, seed);
  const place = [...hangPictures(frames, pictures, now)].find(([, picture]) => picture === first);
  return { seed, leaves: place?.[0] ?? null };
}

/** The turn of a picture follows its name, so that one more or one less leaves the turns of the others alone. */
function inTurn(pictures: readonly Picture[], seed: number): readonly Picture[] {
  const turnOf = ({ id }: Picture) => hashText(`${seed}-${id}`);
  return pictures.toSorted((a, b) => turnOf(a) - turnOf(b));
}

function cheapest(free: ReadonlySet<PlacedFrame>, priceOf: (frame: PlacedFrame) => number): PlacedFrame | null {
  let best: { frame: PlacedFrame; cost: number } | null = null;
  for (const frame of free) {
    const cost = priceOf(frame);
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
