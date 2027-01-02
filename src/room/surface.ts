import type { BufferGeometry } from "three";
import type { Sheet } from "../light/bake";
import type { Solid } from "../light/solids";
import type { FinishName, SheetFinish } from "./finishes";

/** Points and triangles with one finish. */
export interface Surface {
  readonly finish: FinishName | SheetFinish;
  readonly geometry: BufferGeometry;
  /** Set when the points form one sheet. */
  readonly grid?: Omit<Sheet, "first">;
}

/** A straight piece with one finish, such as a board, a slat, or a door. */
export interface Part extends Solid {
  readonly finish: FinishName;
  readonly radius?: number;
  /** How far the part moves along z for every centimetre that it rises. Its foot stays where it is. */
  readonly lean?: number;
}
