/** One way to divide the pictures over the frames. */
export interface Division {
  readonly seed: number;
  /** The frame that the first picture in turn has to leave, by frame id. So every new division changes something. */
  readonly leaves: string | null;
}

export const FIRST_DIVISION: Division = { seed: 1, leaves: null };
const KEY = "gallery-wall-division";

/** The division that the visitor chose last. It waits on this device, next to the pictures. */
export function keptDivision(): Division {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return isDivision(kept) ? kept : FIRST_DIVISION;
  } catch {
    return FIRST_DIVISION;
  }
}

/** In a browser that allows no storage the division lasts for this visit. */
export function keepDivision(division: Division): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(division));
  } catch {
    return;
  }
}

function isDivision(value: unknown): value is Division {
  if (typeof value !== "object" || value === null || !("seed" in value) || !("leaves" in value)) return false;
  return Number.isSafeInteger(value.seed) && (value.leaves === null || typeof value.leaves === "string");
}
