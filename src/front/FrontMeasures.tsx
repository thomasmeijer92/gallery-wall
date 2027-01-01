import { centreOf, socketsOf, undersideOf, type Design } from "../design/design";
import type { Layout } from "../layout/solve";
import { aboveBlock } from "./aboveBlock";
import { Measure } from "./Measure";

interface FrontMeasuresProps {
  readonly design: Design;
  readonly layout: Layout;
  readonly cmPerPixel: number;
}

const OFFSET_PX = 15;

export function FrontMeasures({ design: { room, hanging }, layout, cmPerPixel }: FrontMeasuresProps) {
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
  const opposite = (isAtSocket ? room.to : right) + offset;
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
        from={{ x: opposite, y: (topY + bottomY) / 2 }}
        to={{ x: opposite, y: room.ceiling }}
        cmPerPixel={cmPerPixel}
        label="midden op"
      />
      <Measure from={{ x: centre, y: bottomY }} to={{ x: centre, y: railY }} cmPerPixel={cmPerPixel} hasLevelLabel />
    </g>
  );
}
