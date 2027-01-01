import type { Layout } from "../layout/solve";

/** Says how the wall looks now, for whoever cannot see the picture of it. It follows the name of a view. */
export function describeWall(layout: Layout | null, underside: number, pictures: number): string {
  if (!layout) return "zonder lijsten";
  const count = layout.frames.length;
  const own = pictures > 0 ? `, waarvan ${pictures} met een eigen foto,` : "";
  const size = `${Math.round(layout.width)} bij ${Math.round(layout.height)} cm`;
  return `met ${count} ${count === 1 ? "lijst" : "lijsten"}${own} in een blok van ${size}, onderkant op ${underside} cm`;
}
