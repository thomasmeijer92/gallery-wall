import { withUnit } from "./centimetres";

const LOW_CEILING = 240;
const HIGH_CEILING = 300;
const HARD_TO_SEE = 5;
const RATHER_NOT_ABOVE = 170;

/** Height above the floor where the middle of a gallery wall looks best, by the height of the room. */
export function eyeLevelFor(ceiling: number): number {
  if (ceiling < LOW_CEILING) return 140;
  return ceiling > HIGH_CEILING ? 155 : 150;
}

/** Says how high the middle of the gallery wall hangs and how that compares to eye level. */
export function middleNote(middle: number, ceiling: number): string {
  const eyeLevel = eyeLevelFor(ceiling);
  const height = `Het midden hangt op ${withUnit(Math.round(middle))}`;
  if (middle < eyeLevel - HARD_TO_SEE) return `${height}. Dat is onder ooghoogte, die ligt rond ${withUnit(eyeLevel)}.`;
  if (middle <= eyeLevel + HARD_TO_SEE) return `${height}, op ooghoogte.`;
  if (middle <= RATHER_NOT_ABOVE) {
    return `${height}. Dat is iets boven ooghoogte. De ruimte boven het bedje gaat voor.`;
  }
  return `${height}. Ooghoogte ligt rond ${withUnit(eyeLevel)}. Hang het midden liever niet boven ${withUnit(RATHER_NOT_ABOVE)}.`;
}

/** Every text that the note about the middle can have in a room. */
export function middleNotes(ceiling: number): readonly string[] {
  const eyeLevel = eyeLevelFor(ceiling);
  const middles = [eyeLevel - 2 * HARD_TO_SEE, eyeLevel, RATHER_NOT_ABOVE, RATHER_NOT_ABOVE + 1];
  return middles.map((middle) => middleNote(middle, ceiling));
}
