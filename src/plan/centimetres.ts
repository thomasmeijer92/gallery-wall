/** A measurement written the Dutch way, with a comma and without a trailing zero. */
export function centimetres(cm: number): string {
  return cm.toFixed(1).replace(/\.0$/, "").replace(".", ",");
}
