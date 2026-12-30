export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Shrinks a size until its longest side fits, and keeps its proportions. A size that already fits stays as it is. */
export function scaleWithin({ width, height }: Size, longest: number): Size {
  const factor = Math.min(1, longest / Math.max(width, height));
  return { width: whole(width * factor), height: whole(height * factor) };
}

function whole(side: number): number {
  return Math.max(1, Math.round(side));
}
