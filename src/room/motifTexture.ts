import { CanvasTexture, SRGBColorSpace, type Texture } from "three";
import { drawMotif, type Motif } from "../look/motifs";

const LEAST_PIXELS = 280;
const PIXELS_PER_CM = 9;

export function motifTexture(motif: Motif, paper: string, width: number, height: number): Texture {
  const scale = Math.max(PIXELS_PER_CM, LEAST_PIXELS / Math.min(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = paper;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.scale(canvas.width / width, canvas.height / height);
    for (const { d, fill, stroke, strokeWidth } of drawMotif(motif, width, height)) {
      const path = new Path2D(d);
      if (fill) {
        context.fillStyle = fill;
        context.fill(path);
      }
      if (stroke) {
        context.strokeStyle = stroke;
        context.lineWidth = strokeWidth ?? 1;
        context.stroke(path);
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
