import { countOf, type Layout, type Pin } from "../layout/solve";

/**
 * The pins that give the wall exactly as many frames as there are pictures.
 * Null when the wall already holds that many, or when no layout of this wall does.
 */
export function pinsForPictures(
  layout: Layout | null,
  pins: readonly Pin[],
  pictures: number,
): readonly Pin[] | null {
  if (!layout || pictures === 0) return null;
  const { min, max } = layout.limits.total;
  if (pictures < min || pictures > max) return null;
  if (countOf(layout.mix, "total") === pictures) return null;
  return [...pins.filter((pin) => pin.of !== "total"), { of: "total", count: pictures }];
}
