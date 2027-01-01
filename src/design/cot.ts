import type { Cot } from "./design";

const BOTTOM_RAIL = 20;
const MATTRESS = { thick: 13, aboveRail: 2 };

/** How high the underside of the mattress and the lowest rail lie. A low mattress takes the rail down with it. */
export function insideOf({ mattress }: Cot): { readonly underside: number; readonly bottomRail: number } {
  const underside = Math.max(0, mattress - MATTRESS.thick);
  return { underside, bottomRail: Math.min(BOTTOM_RAIL, Math.max(0, underside - MATTRESS.aboveRail)) };
}
