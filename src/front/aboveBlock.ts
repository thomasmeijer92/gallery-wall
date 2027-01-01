/** From the frames up to the line for the width. It comes closer where the usual place leaves no room for a label. */
const LINE_PX = { usual: 15, tight: 10 };
/** From that line up to the middle of the label for the space above the frames. */
const LABEL_FROM_LINE_PX = 12;
const HALF_LABEL_PX = 8;

interface AboveBlock {
  /** From the frames up to the line for the width, in pixels on the screen. */
  readonly line: number;
  readonly hasWidth: boolean;
  /** Where the label sits on the line from the ceiling down to the frames, from 0 to 1. */
  readonly labelAt: number;
}

/** Puts the two measurements above the frames where they stay clear of each other and of the ceiling. */
export function aboveBlock(spacePx: number): AboveBlock {
  const isTight = spacePx < LINE_PX.usual + LABEL_FROM_LINE_PX + HALF_LABEL_PX;
  const line = isTight ? LINE_PX.tight : LINE_PX.usual;
  const label = line + LABEL_FROM_LINE_PX;
  return { line, hasWidth: spacePx > label, labelAt: Math.min(0.5, 1 - label / spacePx) };
}
