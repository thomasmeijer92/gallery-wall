import type { Picture } from "./picture";

/** A part of a picture, in its own pixels, measured from its top left corner. */
export interface Crop {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The largest part of the picture that has the proportions of the sheet, around the focus of the picture.
 * A canvas draws it with `drawImage(picture, crop.x, crop.y, crop.width, crop.height, 0, 0, sheetWidth, sheetHeight)`.
 */
export function cropFor({ width, height, focus }: Picture, sheetWidth: number, sheetHeight: number): Crop {
  const sheet = sheetWidth / sheetHeight;
  const size =
    width / height > sheet ? { width: height * sheet, height } : { width, height: width / sheet };
  return {
    x: within(focus.x * width - size.width / 2, width - size.width),
    y: within(focus.y * height - size.height / 2, height - size.height),
    width: size.width,
    height: size.height,
  };
}

/** The share of the picture that cropping to the sheet throws away, from 0 to 1. */
export function cropLoss(picture: Picture, sheetWidth: number, sheetHeight: number): number {
  const crop = cropFor(picture, sheetWidth, sheetHeight);
  return 1 - (crop.width * crop.height) / (picture.width * picture.height);
}

function within(value: number, most: number): number {
  return Math.min(Math.max(value, 0), most);
}
