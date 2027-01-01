/** How far a finger wobbles while it means to stay in one place, in CSS pixels. */
const WOBBLE = 6;

/** Where a finger is, counted from where it came down. */
export interface Travel {
  readonly x: number;
  readonly y: number;
}

/** A finger that left its place more sideways than up or down moves the slider. Until then it may be scrolling. */
export function isSideways({ x, y }: Travel): boolean {
  return Math.abs(x) > WOBBLE && Math.abs(x) > Math.abs(y);
}

export function isTap({ x, y }: Travel): boolean {
  return Math.hypot(x, y) <= WOBBLE;
}
