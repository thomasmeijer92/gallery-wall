/** Mean vertical grip reach of boys, rounded to whole centimetres. Source: DINBelg 2005, https://www.dinbelg.be */
const GRIP_REACH = { two: 99, three: 110 } as const;

/** Says how the underside of the gallery wall compares to what a child reaches from the mattress. */
export function reachNote(underside: number, mattress: number): string {
  const two = mattress + GRIP_REACH.two;
  const three = mattress + GRIP_REACH.three;
  const height = `De onderkant hangt op ${underside} cm.`;
  if (underside >= three) {
    return `${height} Een kind van 3 reikt vanaf de matras gemiddeld tot ${three} cm, dus de lijsten blijven ook dan buiten bereik.`;
  }
  if (underside >= two) {
    return `${height} Dat is gemiddeld buiten bereik tot ongeveer 2 jaar. Een kind van 3 reikt vanaf de matras tot ${three} cm.`;
  }
  return `${height} Een kind van 2 reikt vanaf de matras gemiddeld al tot ${two} cm.`;
}
