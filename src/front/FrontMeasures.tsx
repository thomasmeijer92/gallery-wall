import { centreOf, socketsOf, undersideOf, type Design } from "../design/design";
import type { Layout } from "../layout/solve";
import { Measure } from "./Measure";

interface FrontMeasuresProps {
  readonly design: Design;
  readonly layout: Layout;
  readonly cmPerPixel: number;
}

const OFFSET_PX = 15;
/** What a label takes up above the block: the line for the width, and the text around it. */
const LABEL_ABOVE_PX = 27;

export function FrontMeasures({ design: { room, hanging }, layout, cmPerPixel }: FrontMeasuresProps) {
  const underside = undersideOf(room, hanging);
  const centre = centreOf(room);
  const offset = OFFSET_PX * cmPerPixel;
  const [left, right] = [centre - layout.width / 2, centre + layout.width / 2];
  const bottomY = room.ceiling - underside;
  const topY = bottomY - layout.height;
  const railY = room.ceiling - room.cot.height;
  const beside = left - offset;
  const isAtSocket = socketsOf(room).includes(room.to) && Math.abs(right + offset - room.to) < offset;
  const opposite = (isAtSocket ? room.to : right) + offset;
  return (
    <g className="measures" aria-hidden="true">
      <Measure
        from={{ x: beside, y: 0 }}
        to={{ x: beside, y: topY }}
        cmPerPixel={cmPerPixel}
        labelAt={Math.min(0.5, 1 - (LABEL_ABOVE_PX * cmPerPixel) / topY)}
        hasLevelLabel
      />
      {topY > LABEL_ABOVE_PX * cmPerPixel && (
        <Measure from={{ x: left, y: topY - offset }} to={{ x: right, y: topY - offset }} cmPerPixel={cmPerPixel} />
      )}
      <Measure from={{ x: beside, y: topY }} to={{ x: beside, y: bottomY }} cmPerPixel={cmPerPixel} />
      <Measure
        from={{ x: opposite, y: (topY + bottomY) / 2 }}
        to={{ x: opposite, y: room.ceiling }}
        cmPerPixel={cmPerPixel}
        label="midden op"
      />
      <Measure from={{ x: centre, y: bottomY }} to={{ x: centre, y: railY }} cmPerPixel={cmPerPixel} hasLevelLabel />
    </g>
  );
}
