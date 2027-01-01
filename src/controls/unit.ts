/** What stands after a number: one text for every number, or one text for exactly one and another for the rest. */
export type Unit = string | readonly [one: string, many: string];

export function withUnit(count: number, unit: Unit): string {
  return `${count} ${unitFor(count, unit)}`;
}

export function unitFor(count: number, unit: Unit): string {
  if (typeof unit === "string") return unit;
  const [one, many] = unit;
  return count === 1 ? one : many;
}
