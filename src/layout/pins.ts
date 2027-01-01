import { isLocked, type Pin, type PinnedLength, type Wish } from "./solve";

/** Everything that the user has set on the sliders. */
export interface Wishes {
  readonly pins: readonly Pin[];
  readonly headroom: PinnedLength | null;
}

/**
 * The pins that count now, with the open ones that still hold the wall. A layout knows which of the pins that it was asked
 * for it meets, and with what count. While one for other pins is on its way, a number that the user has just set has the
 * count that they asked for. An older one has the count that hangs, also when its lock has just opened or closed. A pin
 * that gave way stays out of sight until a layout meets it again.
 */
export function pinsInForce(pins: readonly Pin[], asked: readonly Pin[], met: readonly Pin[]): readonly Pin[] {
  if (pins === asked) return met;
  return pins.flatMap((pin) => {
    const before = asked.find(({ of }) => of === pin.of);
    const isOlder = pin === before || (pin.count === before?.count && onlyLockTurned(pin, before));
    return isOlder ? met.filter(({ of }) => of === pin.of).map(({ count }) => ({ ...pin, count })) : [pin];
  });
}

/** The space up to the ceiling that the user has just set, or null when the one on the wall counts. */
export function headroomOnItsWay(headroom: PinnedLength | null, asked: PinnedLength | null): number | null {
  if (!headroom || headroom === asked) return null;
  return headroom.cm === asked?.cm && onlyLockTurned(headroom, asked) ? null : headroom.cm;
}

/** For the same number. Who sets it again, because the newest wish wins, leaves the lock as it was. */
function onlyLockTurned(wish: Wish, before: Wish): boolean {
  return wish.nth === before.nth && isLocked(wish) !== isLocked(before);
}

/**
 * Sets a number of frames, which brings another wall. A number that was locked already keeps its seed and its place in
 * the order, so that a step up and back ends on the wall where it started.
 */
export function setCount(wishes: Wishes, inForce: readonly Pin[], { of, count, seed }: Pin): Wishes {
  const own = inForce.find((pin) => pin.of === of && isLocked(pin));
  return withNewest(onlyLocked(wishes), { of, count, seed: own?.seed ?? seed, nth: own?.nth ?? nextNth(wishes) });
}

/** Sets the space up to the ceiling, in the same way. */
export function setHeadroom(wishes: Wishes, { cm, seed }: PinnedLength): Wishes {
  const { pins, headroom } = onlyLocked(wishes);
  return { pins, headroom: { cm, seed: headroom?.seed ?? seed, nth: headroom?.nth ?? nextNth(wishes) } };
}

/** Opens or closes the lock on a number of frames, given what hangs now. A lock that opens and closes again is the same. */
export function toggleCount(wishes: Wishes, inForce: readonly Pin[], inView: Pin): Wishes {
  const { of, seed } = inView;
  const own = inForce.find((pin) => pin.of === of);
  const turned = (pin: Pin) => (isLocked(pin) ? { ...pin, openAt: seed } : closed(pin));
  if (own) return { ...wishes, pins: wishes.pins.map((pin) => (pin.of === of ? turned(pin) : pin)) };
  return withNewest(wishes, { ...inView, nth: nextNth(wishes) });
}

/** Opens or closes the lock on the space up to the ceiling, in the same way. */
export function toggleHeadroom(wishes: Wishes, inView: PinnedLength): Wishes {
  const { headroom } = wishes;
  if (headroom && isLocked(headroom)) return { ...wishes, headroom: { ...headroom, openAt: inView.seed } };
  if (headroom?.openAt === inView.seed) return { ...wishes, headroom: closed(headroom) };
  return { ...wishes, headroom: { ...inView, nth: nextNth(wishes) } };
}

function withNewest({ pins, headroom }: Wishes, newest: Pin): Wishes {
  return { pins: [...pins.filter((pin) => pin.of !== newest.of), newest], headroom };
}

function nextNth({ pins, headroom }: Wishes): number {
  return 1 + Math.max(0, ...[...pins, headroom].map((wish) => wish?.nth ?? 0));
}

function onlyLocked({ pins, headroom }: Wishes): Wishes {
  return { pins: pins.filter(isLocked), headroom: headroom && isLocked(headroom) ? headroom : null };
}

function closed(wish: Pin): Pin;
function closed(wish: PinnedLength): PinnedLength;
function closed({ openAt: _openAt, ...wish }: Pin | PinnedLength): Pin | PinnedLength {
  return wish;
}
