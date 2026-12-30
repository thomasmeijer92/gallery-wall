/** Reads centimetres the way people type or paste them, with a comma or a point, and with or without the unit. */
export function readCm(text: string): number | null {
  const typed = text.trim().replace(/\s*cm$/i, "").replace(",", ".");
  if (typed === "" || !/^-?\d*\.?\d*$/.test(typed)) return null;
  const value = Number(typed);
  return Number.isFinite(value) ? value : null;
}
