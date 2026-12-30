import { focusOf, type Pixels } from "./focus";
import { freshPictureId, type StoredPicture } from "./picture";
import { scaleWithin, type Size } from "./size";

/** More than a screen shows of the largest frame, and small enough to keep a few dozen on a phone. */
const LONGEST_SIDE = 1600;
const THUMBNAIL_SIDE = 32;
const QUALITY = 0.86;
const WHITE = "#ffffff";

export interface Reading {
  readonly pictures: readonly StoredPicture[];
  /** The names of the files that this browser cannot open, such as HEIC in Chrome. */
  readonly unreadable: readonly string[];
}

/** Turns files into pictures, one after the other, so that a stack of photos does not block the page at once. */
export async function readPictures(files: readonly File[]): Promise<Reading> {
  const pictures: StoredPicture[] = [];
  const unreadable: string[] = [];
  for (const file of files) {
    const picture = await readPicture(file).catch(() => null);
    if (picture) pictures.push(picture);
    else unreadable.push(file.name);
  }
  return { pictures, unreadable };
}

async function readPicture(file: File): Promise<StoredPicture> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const size = scaleWithin(bitmap, LONGEST_SIDE);
    const { canvas } = drawOn(bitmap, size);
    const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: QUALITY });
    const thumbnail = drawOn(canvas, scaleWithin(size, THUMBNAIL_SIDE));
    return {
      id: freshPictureId(),
      name: file.name,
      blob,
      width: size.width,
      height: size.height,
      focus: focusOf(pixelsOf(thumbnail)),
      addedAt: Date.now(),
    };
  } finally {
    bitmap.close();
  }
}

/** Draws the picture on white, so that a picture with see-through corners keeps a paper of its own. */
function drawOn(picture: ImageBitmap | OffscreenCanvas, { width, height }: Size): OffscreenCanvasRenderingContext2D {
  const paper = new OffscreenCanvas(width, height).getContext("2d");
  if (!paper) throw new Error("This browser cannot draw on a canvas");
  paper.fillStyle = WHITE;
  paper.fillRect(0, 0, width, height);
  paper.imageSmoothingQuality = "high";
  paper.drawImage(picture, 0, 0, width, height);
  return paper;
}

function pixelsOf(paper: OffscreenCanvasRenderingContext2D): Pixels {
  return paper.getImageData(0, 0, paper.canvas.width, paper.canvas.height);
}
