/** A window in the wall at x = 0, with a venetian blind that covers its upper part. */
export interface WindowOpening {
  readonly near: number;
  readonly far: number;
  readonly bottom: number;
  readonly top: number;
  /** Height of the underside of the blind. */
  readonly blind: number;
}

/** A slat of the blind: from its front to its back, and from one slat to the next. */
export const SLAT = { depth: 5, every: 4.4 };

/** Which part of the light passes at height `y` for a ray that climbs by `slope` per centimetre outwards. */
export function opennessTowards({ blind }: WindowOpening, y: number, slope: number): number {
  return y < blind ? 1 : Math.max(0, 1 - (Math.abs(slope) * SLAT.depth) / SLAT.every);
}
