import { isLocked, type Pin, type PinnedLength } from "./solve";

/** Everything that the user has set on the sliders. */
export interface Wishes {
  readonly pins: readonly Pin[];
  readonly headroom: PinnedLength | null;
}

/**
 * The pins that count now, with the open ones that still hold the wall. A layout knows which of the pins that it was asked
 * for it meets, and with what count. While one for other pins is on its way, a new pin has the count that the user asks for,
 * and an older one the count that hangs. A pin that gave way stays out of sight until a layout meets it again.
 */
export function pinsInForce(pins: readonly Pin[], asked: readonly Pin[], met: readonly Pin[]): readonly Pin[] {
  if (pins === asked) return met;
  return pins.flatMap((pin) => (asked.includes(pin) ? met.filter(({ of }) => of === pin.of) : [pin]));
}

/**
 * Sets a number of frames, which brings another wall. A number that was locked already keeps its seed, so that a step up
 * and back ends on the wall where it started.
 */
export function setCount(wishes: Wishes, inForce: readonly Pin[], { of, count, seed }: Pin): Wishes {
  const own = inForce.find((pin) => pin.of === of && isLocked(pin));
  return withNewest(onlyLocked(wishes), { of, count, seed: own?.seed ?? seed });
}

/** Sets the space up to the ceiling, in the same way. */
export function setHeadroom(wishes: Wishes, { cm, seed }: PinnedLength): Wishes {
  const { pins, headroom } = onlyLocked(wishes);
  return { pins, headroom: { cm, seed: headroom?.seed ?? seed } };
}

/** Opens or closes the lock on a number of frames, given what hangs now. A lock that opens and closes again is the same. */
export function toggleCount(wishes: Wishes, inForce: readonly Pin[], inView: Pin): Wishes {
  const { of, seed } = inView;
  const own = inForce.find((pin) => pin.of === of);
  const turned = (pin: Pin) => (isLocked(pin) ? { ...pin, openAt: seed } : closed(pin));
  if (own) return { ...wishes, pins: wishes.pins.map((pin) => (pin.of === of ? turned(pin) : pin)) };
  return withNewest(wishes, inView);
}

/** Opens or closes the lock on the space up to the ceiling, in the same way. */
export function toggleHeadroom(wishes: Wishes, inView: PinnedLength): Wishes {
  const { headroom } = wishes;
  if (headroom && isLocked(headroom)) return { ...wishes, headroom: { ...headroom, openAt: inView.seed } };
  return { ...wishes, headroom: headroom?.openAt === inView.seed ? closed(headroom) : inView };
}

function withNewest({ pins, headroom }: Wishes, newest: Pin): Wishes {
  const { of } = newest;
  return {
    pins: [...pins.filter((pin) => pin.of !== of), newest],
    headroom: headroom && { ...headroom, olderThan: [...new Set([...(headroom.olderThan ?? []), of])] },
  };
}

function onlyLocked({ pins, headroom }: Wishes): Wishes {
  return { pins: pins.filter(isLocked), headroom: headroom && isLocked(headroom) ? headroom : null };
}

function closed(wish: Pin): Pin;
function closed(wish: PinnedLength): PinnedLength;
function closed({ openAt: _openAt, ...wish }: Pin | PinnedLength): Pin | PinnedLength {
  return wish;
}
