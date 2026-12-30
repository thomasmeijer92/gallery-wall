import { centreOf, type Room } from "../design/design";
import type { PixelSize } from "./usePixelSize";

/** The part of the wall and its surroundings that the front view shows, in centimetres, and its scale on the screen. */
export interface FrontPicture {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly cmPerPixel: number;
}

const MARGIN = { side: 12, top: 10, floor: 16 };
/**
 * The room that the measurements need beside the frames: a level label on the left, an upright one on the right. Next to
 * narrow frames the upright one also clears the label in the middle.
 */
const LABELS_PX = { left: 42, right: 28, rightOfMiddle: 45 };
const ROUNDS = 6;

/**
 * Fits the wall in the drawing and leaves room for the measurements, also when the frames may hang up to a corner. The
 * labels keep their size on the screen, so a smaller scale asks for a wider margin, which makes the scale smaller
 * again. That settles within a few rounds.
 */
export function frontPicture(room: Room, size: PixelSize): FrontPicture {
  const { wallWidth, ceiling, from, to } = room;
  const height = MARGIN.top + ceiling + MARGIN.floor;
  let [left, right, cmPerPixel] = [MARGIN.side, MARGIN.side, 0];
  for (let round = 0; round < ROUNDS; round++) {
    cmPerPixel = Math.max((left + wallWidth + right) / size.width, height / size.height);
    left = Math.max(MARGIN.side, LABELS_PX.left * cmPerPixel - from);
    const reach = Math.max(to + LABELS_PX.right * cmPerPixel, centreOf(room) + LABELS_PX.rightOfMiddle * cmPerPixel);
    right = Math.max(MARGIN.side, reach - wallWidth);
  }
  return { x: -left, y: -MARGIN.top, width: left + wallWidth + right, height, cmPerPixel };
}
