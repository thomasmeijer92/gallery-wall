import { useEffect, useState } from "react";
import { CanvasTexture, SRGBColorSpace, type Texture } from "three";
import type { Picture } from "../pictures/picture";

const LONGEST_SIDE = 960;

/** Every picture goes to the graphics card once, whole, so that it can move to another frame without work. */
const textures = new WeakMap<Picture, Texture>();

/** The picture as a texture, or null while the browser opens it. */
export function usePictureTexture(picture: Picture | null): Texture | null {
  const [, setOpened] = useState<Picture | null>(null);

  useEffect(() => {
    if (!picture || textures.has(picture)) return;
    let isWanted = true;
    void textureOf(picture).then(
      (texture) => {
        textures.set(picture, texture);
        if (isWanted) setOpened(picture);
      },
      () => undefined,
    );
    return () => {
      isWanted = false;
    };
  }, [picture]);

  return (picture && textures.get(picture)) ?? null;
}

async function textureOf({ url, width, height }: Picture): Promise<Texture> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const scale = Math.min(1, LONGEST_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (context) context.imageSmoothingQuality = "high";
  context?.drawImage(image, 0, 0, canvas.width, canvas.height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
