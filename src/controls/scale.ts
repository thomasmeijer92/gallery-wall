export interface Scale {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** The place of a value on the slider, from 0 to 1. */
export function shareOf(value: number, { min, max }: Scale): number {
  return max > min ? clamp((value - min) / (max - min), 0, 1) : 1;
}

/** The nearest whole step to a place on the slider. */
export function valueAt(share: number, { min, max, step }: Scale): number {
  const steps = Math.round((clamp(share, 0, 1) * (max - min)) / step);
  return clamp(min + steps * step, min, max);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
