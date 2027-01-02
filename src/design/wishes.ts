import type { Design, SettledDesign, Wishes } from "./design";
import { clampDesign } from "./limits";

/**
 * The design that comes closest to what the user asked for. A number that does not fit is held back and not forgotten,
 * so it returns as soon as the rest of the room leaves space for it.
 * A part that comes out the same stays the same object, so that the views only follow real changes.
 */
export function settleWishes(wished: Wishes, before: Design): SettledDesign {
  const settled = clampDesign(wished);
  return { ...settled, room: unlessSame(before.room, settled.room), hanging: unlessSame(before.hanging, settled.hanging) };
}

function unlessSame<Part>(before: unknown, next: Part): Part {
  return JSON.stringify(before) === JSON.stringify(next) ? (before as Part) : next;
}
