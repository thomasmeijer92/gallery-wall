/** x, y, z of a place or a direction, or red, green, blue of a colour. */
export type Triple = readonly [number, number, number];

export type Axis = 0 | 1 | 2;

export function mapTriple(values: Triple, change: (value: number, axis: Axis) => number): Triple {
  return [change(values[0], 0), change(values[1], 1), change(values[2], 2)];
}

/** Adds a share of `b` to `a`. */
export function plus(a: Triple, b: Triple, share = 1): Triple {
  return [a[0] + b[0] * share, a[1] + b[1] * share, a[2] + b[2] * share];
}

export function times(a: Triple, b: Triple): Triple {
  return [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
}

export function unit([x, y, z]: Triple): Triple {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

/** Turns a place or a direction around the y axis. A positive turn brings what faces into the room towards the right. */
export function turnedBy([x, y, z]: Triple, turn: number): Triple {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [x * cos + z * sin, y, z * cos - x * sin];
}

/** Two directions at right angles to the given one and to each other. The first times the second gives it back. */
export function basisAround([x, y, z]: Triple): readonly [Triple, Triple] {
  const side = Math.abs(y) < 0.9 ? unit([z, 0, -x]) : unit([0, -z, y]);
  return [side, [y * side[2] - z * side[1], z * side[0] - x * side[2], x * side[1] - y * side[0]]];
}
