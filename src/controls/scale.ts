import { nearest } from "../nearest";

export interface Scale {
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** The only values to choose from, from low to high, when some steps are missing. */
  readonly stops?: readonly number[];
}

/** A scale that offers these values and nothing in between, from low to high. */
export function scaleOf(stops: readonly number[]): Scale {
  return { min: stops[0] ?? 0, max: stops.at(-1) ?? 0, step: 1, stops };
}

/** The place of a value on the slider, from 0 to 1. */
export function shareOf(value: number, { min, max }: Scale): number {
  return max > min ? clamp((value - min) / (max - min), 0, 1) : 0;
}

/** The nearest value to a place on the slider. */
export function valueAt(share: number, { min, max, step, stops }: Scale): number {
  const place = clamp(share, 0, 1) * (max - min);
  if (stops) return nearest(stops, min + place);
  return clamp(min + Math.round(place / step) * step, min, max);
}

/** Whether a place on the slider is less than half a step away from a value. */
export function isAt(share: number, value: number, scale: Scale): boolean {
  const range = scale.max - scale.min;
  const away = Math.abs(share - shareOf(value, scale));
  return range > 0 ? away * range <= scale.step / 2 : away === 0;
}

/** The value for a key press that asks for a step. It passes over the missing steps, so a key always gets further. */
export function stepTo(wanted: number, value: number, { stops = [] }: Scale): number {
  const next = wanted > value ? stops.find((stop) => stop >= wanted) : stops.findLast((stop) => stop <= wanted);
  return next ?? wanted;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
