import type { BufferGeometry } from "three";
import { contour, FACE_WIDTH, type EdgeStyle } from "../look/contour";
import { MeshBuilder } from "./shapes";

const BEVEL = 0.35;
/** The most that one side of the profile takes of a narrow part of the frame, as a share. So the two never meet. */
const HALFWAY = 0.42;
/** The picture lies this far under the front of the frame. */
export const LIP = 0.9;

/** How far a frame stands out from the wall. Bigger frames are thicker. */
export function depthOf(width: number, height: number): number {
  return 1.9 + Math.min(1.3, (width + height) / 100);
}

interface Spot {
  readonly x: number;
  readonly y: number;
}

interface Post {
  readonly outside: Spot;
  readonly inside: Spot;
  /** Which way the outer edge faces, and which way the edge around the picture does. */
  readonly out: Spot;
  readonly outInside: Spot;
  readonly along: number;
}

const made = new Map<string, BufferGeometry>();

/** The frame around its own middle, without the picture. The grain of the wood follows the sides. */
export function frameGeometry(width: number, height: number, edge: EdgeStyle): BufferGeometry {
  const key = `${width}x${height}-${edge}`;
  const known = made.get(key);
  if (known) return known;
  const outline = contour(width, height, edge).map(({ x, y }) => ({ x: x - width / 2, y: height / 2 - y }));
  const opening = { x: width / 2 - FACE_WIDTH[edge], y: height / 2 - FACE_WIDTH[edge] };
  const strips = edge === "straight" ? straightStrips(outline, opening) : [curvedStrip(outline, opening)];
  const mesh = new MeshBuilder();
  const profile = profileFor(depthOf(width, height), edge === "straight" ? 0 : 0.55);
  for (const strip of strips) {
    mesh.grid(
      strip.map((_, i) => i),
      profile.map((_, i) => i),
      (u, v) => {
        const post = strip[u];
        const ring = profile[v];
        if (!post || !ring) throw new Error("The grid only asks for posts and rings that exist");
        const { outside, inside, along } = post;
        const out = ring.from === "outside" ? post.out : post.outInside;
        const across = Math.hypot(outside.x - inside.x, outside.y - inside.y);
        const inwards = Math.min(ring.inwards / across, HALFWAY);
        const share = ring.from === "outside" ? inwards : 1 - inwards;
        return {
          place: [outside.x + (inside.x - outside.x) * share, outside.y + (inside.y - outside.y) * share, ring.z],
          normal: [out.x * ring.lean, out.y * ring.lean, Math.sqrt(1 - ring.lean * ring.lean)],
          uv: [along, ring.z + share * across],
        };
      },
    );
  }
  const geometry = mesh.build();
  made.set(key, geometry);
  return geometry;
}

interface Ring {
  readonly from: "outside" | "inside";
  readonly inwards: number;
  readonly z: number;
  /** How far the surface faces outwards: 1 is the side, 0 the front, and -1 the inside of the lip. */
  readonly lean: number;
}

function profileFor(depth: number, dome: number): readonly Ring[] {
  const shoulder = depth - dome;
  return [
    { from: "outside", inwards: 0, z: 0, lean: 1 },
    { from: "outside", inwards: 0, z: shoulder - BEVEL, lean: 1 },
    { from: "outside", inwards: BEVEL * 0.3, z: shoulder - BEVEL * 0.3, lean: 0.72 },
    { from: "outside", inwards: BEVEL, z: shoulder, lean: dome > 0 ? 0.5 : 0 },
    ...(dome > 0
      ? [
          { from: "outside", inwards: BEVEL * 2.4, z: shoulder + dome * 0.75, lean: 0.24 } as const,
          { from: "inside", inwards: BEVEL * 2.8, z: depth, lean: 0 } as const,
          { from: "inside", inwards: BEVEL * 1.2, z: shoulder + dome * 0.8, lean: -0.3 } as const,
        ]
      : [{ from: "inside", inwards: BEVEL * 0.8, z: shoulder, lean: 0 } as const]),
    { from: "inside", inwards: BEVEL * 0.2, z: shoulder - BEVEL * 0.3, lean: -0.7 },
    { from: "inside", inwards: 0, z: shoulder - BEVEL, lean: -1 },
    { from: "inside", inwards: 0, z: depth - LIP - 0.2, lean: -1 },
  ];
}

function straightStrips(corners: readonly Spot[], opening: Spot): readonly (readonly Post[])[] {
  return corners.map((from, i) => {
    const to = corners[(i + 1) % corners.length] ?? from;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const out = { x: -(to.y - from.y) / length, y: (to.x - from.x) / length };
    return [to, from].map((outside) => ({
      outside,
      inside: { x: Math.sign(outside.x) * opening.x, y: Math.sign(outside.y) * opening.y },
      out,
      outInside: out,
      along: i * 90 + (Math.abs(out.x) > 0.5 ? outside.y : outside.x),
    }));
  });
}

function curvedStrip(outline: readonly Spot[], opening: Spot): readonly Post[] {
  let along = 0;
  const count = outline.length;
  return Array.from({ length: count + 1 }, (_, step) => {
    const at = (count - step) % count;
    const [before, outside, after] = [outline[(at + count - 1) % count], outline[at], outline[(at + 1) % count]];
    if (!before || !outside || !after) throw new Error("An outline is closed");
    const length = Math.hypot(after.x - before.x, after.y - before.y);
    if (step > 0) along += length / 2;
    const inside = { x: clamp(outside.x, opening.x), y: clamp(outside.y, opening.y) };
    const across = Math.hypot(outside.x - inside.x, outside.y - inside.y);
    return {
      outside,
      inside,
      out: { x: -(after.y - before.y) / length, y: (after.x - before.x) / length },
      outInside: { x: (outside.x - inside.x) / across, y: (outside.y - inside.y) / across },
      along,
    };
  });
}

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}
