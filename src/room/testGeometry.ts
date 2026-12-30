import { Box3, type BufferGeometry } from "three";

/** Counts triangles that a camera would skip, because they are wound the other way than their normals point. */
export function wrongWayRound(geometry: BufferGeometry): number {
  const [places, normals, index] = [geometry.getAttribute("position"), geometry.getAttribute("normal"), geometry.getIndex()];
  if (!index) throw new Error("Every shape has an index");
  let wrong = 0;
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const edge = (to: number) => [
      places.getX(to) - places.getX(a),
      places.getY(to) - places.getY(a),
      places.getZ(to) - places.getZ(a),
    ];
    const [[ux = 0, uy = 0, uz = 0], [vx = 0, vy = 0, vz = 0]] = [edge(b), edge(c)];
    const facing =
      (uy * vz - uz * vy) * (normals.getX(a) + normals.getX(b) + normals.getX(c)) +
      (uz * vx - ux * vz) * (normals.getY(a) + normals.getY(b) + normals.getY(c)) +
      (ux * vy - uy * vx) * (normals.getZ(a) + normals.getZ(b) + normals.getZ(c));
    if (facing < -1e-6) wrong++;
  }
  return wrong;
}

export function sizeOf(geometry: BufferGeometry) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox ?? new Box3();
  return { min: min.toArray(), max: max.toArray() };
}
