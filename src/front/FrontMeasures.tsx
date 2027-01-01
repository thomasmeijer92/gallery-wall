import { centreOf, socketsOf, undersideOf, type Design } from "../design/design";
import type { Layout } from "../layout/solve";
import { aboveBlock } from "./aboveBlock";
import { LABEL_PX, Measure, TICK_PX } from "./Measure";

interface FrontMeasuresProps {
  readonly design: Design;
  readonly layout: Layout;
  readonly cmPerPixel: number;
  readonly buttonsY: number;
}

const OFFSET_PX = 15;
/** From the middle of a level label to an upright label that it does not touch. */
const CLEAR_OF_LABEL_PX = LABEL_PX.width / 2 + TICK_PX;

export function FrontMeasures({ design: { room, hanging }, layout, cmPerPixel, buttonsY }: FrontMeasuresProps) {
  const underside = undersideOf(room, hanging);
  const centre = centreOf(room);
  const offset = OFFSET_PX * cmPerPixel;
  const [left, right] = [centre - layout.width / 2, centre + layout.width / 2];
  const bottomY = room.ceiling - underside;
  const topY = bottomY - layout.height;
  const railY = room.ceiling - room.cot.height;
  const beside = left - offset;
  const above = aboveBlock(topY / cmPerPixel);
  const widthY = topY - above.line * cmPerPixel;
  const isAtSocket = socketsOf(room).includes(room.to) && Math.abs(right + offset - room.to) < offset;
  const opposite = Math.max((isAtSocket ? room.to : right) + offset, centre + CLEAR_OF_LABEL_PX * cmPerPixel);
  const middleY = (topY + bottomY) / 2;
  const lowestLabel = buttonsY - (LABEL_PX.widthWithWords / 2) * cmPerPixel;
  return (
    <g aria-hidden="true">
      <Measure
        from={{ x: beside, y: 0 }}
        to={{ x: beside, y: topY }}
        cmPerPixel={cmPerPixel}
        labelAt={above.labelAt}
        hasLevelLabel
      />
      {above.hasWidth && (
        <Measure from={{ x: left, y: widthY }} to={{ x: right, y: widthY }} cmPerPixel={cmPerPixel} />
      )}
      <Measure from={{ x: beside, y: topY }} to={{ x: beside, y: bottomY }} cmPerPixel={cmPerPixel} />
      <Measure
        from={{ x: opposite, y: middleY }}
        to={{ x: opposite, y: room.ceiling }}
        cmPerPixel={cmPerPixel}
        label="midden op"
        labelAt={Math.min(0.5, (lowestLabel - middleY) / (room.ceiling - middleY))}
      />
      <Measure from={{ x: centre, y: bottomY }} to={{ x: centre, y: railY }} cmPerPixel={cmPerPixel} hasLevelLabel />
    </g>
  );
}
