import { withUnit } from "./centimetres";

/** Mean vertical grip reach of boys and girls, in whole centimetres. Source: DINBelg 2005, https://www.dinbelg.be */
const GRIP_REACH = { two: 100, three: 110 } as const;

/**
 * Says how the underside of the gallery wall compares to what a child reaches from the mattress. It never calls the
 * frames out of reach, because about half of the children reach higher than the mean.
 */
export function reachNote(underside: number, mattress: number): string {
  const two = mattress + GRIP_REACH.two;
  const three = mattress + GRIP_REACH.three;
  const height = `De onderkant komt op ${withUnit(underside)}.`;
  if (underside > three) {
    return `${height} Een kind van 3 reikt vanaf de matras gemiddeld tot ${withUnit(three)}. Ongeveer de helft reikt hoger.`;
  }
  const [alsoTwo, alsoThree] = underside > two ? ["", "al "] : ["al ", ""];
  return `${height} Een kind van 2 reikt vanaf de matras gemiddeld ${alsoTwo}tot ${withUnit(two)}, een kind van 3 ${alsoThree}tot ${withUnit(three)}.`;
}

/** Every text that the note about reach can have above a mattress. */
export function reachNotes(mattress: number): readonly string[] {
  const { two, three } = GRIP_REACH;
  return [two, three, three + 1].map((above) => reachNote(mattress + above, mattress));
}
