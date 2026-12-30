import type { Pin } from "./solve";

/**
 * The pins to show while the next layout is on its way: the newest one, and the ones that the last layout met. A pin
 * that gave way stays out of sight until a layout meets it again.
 */
export function pinsInForce(pins: readonly Pin[], met: readonly Pin[]): readonly Pin[] {
  const newest = pins.at(-1);
  return pins.filter((pin) => pin === newest || met.some(({ of }) => of === pin.of));
}
