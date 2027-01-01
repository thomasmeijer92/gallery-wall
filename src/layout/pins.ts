import type { Pin } from "./solve";

/**
 * The pins to show. A layout knows which of the pins that it was asked for it meets, and with what count. While one for
 * other pins is on its way, these are the newest pin and the ones that the last layout met. A pin that gave way stays out
 * of sight until a layout meets it again.
 */
export function pinsInForce(pins: readonly Pin[], asked: readonly Pin[], met: readonly Pin[]): readonly Pin[] {
  if (pins === asked) return met;
  const newest = pins.at(-1);
  return pins.filter((pin) => pin === newest || met.some(({ of }) => of === pin.of));
}
