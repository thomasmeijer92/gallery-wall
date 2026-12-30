import type { Pin } from "./solve";

/**
 * The pins to show. A layout knows which of the pins that it was asked for it meets, and with what count. While one for
 * other pins is on its way, a new pin shows the count that the user asks for, and an older one the count that hangs. A pin
 * that gave way stays out of sight until a layout meets it again.
 */
export function pinsInForce(pins: readonly Pin[], asked: readonly Pin[], met: readonly Pin[]): readonly Pin[] {
  if (pins === asked) return met;
  return pins.flatMap((pin) => (asked.includes(pin) ? met.filter(({ of }) => of === pin.of) : [pin]));
}

/**
 * The pins after the user sets a number. It keeps its seed when it was set already, so that a step up and back ends on
 * the wall where it started.
 */
export function setPin(pins: readonly Pin[], inForce: readonly Pin[], { of, count, seed }: Pin): readonly Pin[] {
  const own = inForce.find((pin) => pin.of === of);
  return [...pins.filter((pin) => pin.of !== of), { of, count, seed: own?.seed ?? seed }];
}
