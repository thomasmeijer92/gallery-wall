import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import type { Texture } from "three";
import type { Look } from "../design/design";
import { coloursFor, FINISHES, surfaceMaterial, type Surroundings } from "./finishes";
import type { RoomModel } from "./model";
import { tileOf, type PaintName } from "./paint";

interface StillRoomProps {
  readonly model: RoomModel;
  readonly look: Look;
  readonly textures: Record<PaintName, Texture>;
  readonly surroundings: Surroundings;
}

/** Everything in the room that stays put while you design. */
export function StillRoom({ model, look, textures, surroundings }: StillRoomProps) {
  const invalidate = useThree((state) => state.invalidate);
  const painted = useMemo(
    () =>
      model.surfaces.map(({ finish, geometry }) => {
        const { paint, castsShadow = false, ...rest } = FINISHES[finish];
        const options = { ...rest, texture: textures[paint], tile: tileOf(paint), surroundings };
        return { finish, geometry, castsShadow, material: surfaceMaterial({ ...options, light: "baked" }) };
      }),
    [model, textures, surroundings],
  );

  useLayoutEffect(() => {
    const colours = coloursFor(look);
    for (const { finish, material } of painted) material.uniforms["colour"]?.value.set(colours[finish]);
    invalidate();
  }, [painted, look, invalidate]);

  useEffect(() => () => painted.forEach(({ material }) => material.dispose()), [painted]);

  return painted.map(({ finish, geometry, material, castsShadow }) => (
    <mesh key={finish} geometry={geometry} material={material} castShadow={castsShadow} receiveShadow />
  ));
}
