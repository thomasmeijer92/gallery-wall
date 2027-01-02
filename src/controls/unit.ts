export type OneOrMany = readonly [one: string, many: string];

export type Unit = "cm" | OneOrMany;

export function withUnit(count: number, unit: Unit): string {
  return `${count} ${unitFor(count, unit)}`;
}

export function unitFor(count: number, unit: Unit): string {
  if (typeof unit === "string") return unit;
  const [one, many] = unit;
  return count === 1 ? one : many;
}
