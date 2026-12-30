/** Reads centimetres the way people type them, with a comma or a point. */
export function readCm(text: string): number | null {
  const typed = text.trim().replace(",", ".");
  if (typed === "" || !/^-?\d*\.?\d*$/.test(typed)) return null;
  const value = Number(typed);
  return Number.isFinite(value) ? value : null;
}
