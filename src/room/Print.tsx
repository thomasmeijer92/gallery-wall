import { useEffect, useMemo } from "react";
import type { Outfit } from "../look/dress";
import { cropFor } from "../pictures/crop";
import type { Picture } from "../pictures/picture";
import { surfaceMaterial, type Surroundings } from "./finishes";
import { motifTexture } from "./motifTexture";
import { usePictureTexture } from "./usePictureTexture";

interface PrintProps {
  readonly width: number;
  readonly height: number;
  readonly outfit: Outfit;
  /** Hangs in the frame instead of its motif. */
  readonly picture: Picture | null;
  readonly surroundings: Surroundings;
}

/** What is behind the glass of a frame. A motif takes the place of a picture until that has opened. */
export function Print({ width, height, outfit: { motif, paper }, picture, surroundings }: PrintProps) {
  const photo = usePictureTexture(picture);
  const drawing = useMemo(
    () => (photo ? null : motifTexture(motif, paper, width, height)),
    [photo, motif, paper, width, height],
  );
  const material = useMemo(
    () =>
      surfaceMaterial({
        texture: photo ?? drawing,
        ...(photo && picture ? partOf(picture, width, height) : WHOLE),
        gloss: 0.035,
        blur: 0.07,
        surroundings,
        light: "wall",
      }),
    [photo, drawing, picture, width, height, surroundings],
  );

  useEffect(() => () => drawing?.dispose(), [drawing]);
  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh material={material} receiveShadow>
      <planeGeometry args={[width, height]} />
    </mesh>
  );
}

const WHOLE = { start: [0, 0], tile: [1, 1] } as const;

/** The part of the picture that fills the sheet. A texture starts at the bottom, a picture at the top. */
function partOf(picture: Picture, sheetWidth: number, sheetHeight: number) {
  const { x, y, width, height } = cropFor(picture, sheetWidth, sheetHeight);
  return {
    start: [x / picture.width, 1 - (y + height) / picture.height],
    tile: [picture.width / width, picture.height / height],
  } as const;
}
