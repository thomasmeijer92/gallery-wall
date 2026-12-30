import { memo, type CSSProperties } from "react";
import { centreOf, undersideOf, type Design } from "../design/design";
import type { Layout, PlacedFrame } from "../layout/solve";
import { CotFront } from "./CotFront";
import { FrontMeasures } from "./FrontMeasures";
import { useCmPerPixel } from "./useCmPerPixel";
import "./front-view.css";

interface FrontViewProps {
  readonly design: Design;
  readonly layout: Layout | null;
}

const MARGIN = { side: 12, top: 10, floor: 16 };
const FAR = 2000;
const SKIRTING = 7;
const SOCKET = { size: 8, height: 30 };
const SIZE_LABEL_WIDTH_PX = 32;

/** The wall seen straight from the front, to scale. One unit in the drawing is one centimetre. */
export const FrontView = memo(function FrontView({ design, layout }: FrontViewProps) {
  const { room, hanging, look } = design;
  const width = room.wallWidth + 2 * MARGIN.side;
  const height = room.ceiling + MARGIN.top + MARGIN.floor;
  const { svg, cmPerPixel } = useCmPerPixel(width, height);
  const underside = undersideOf(room, hanging);

  return (
    <svg
      ref={svg}
      className="front-view"
      viewBox={`${-MARGIN.side} ${-MARGIN.top} ${width} ${height}`}
      preserveAspectRatio="xMidYMin"
      style={{ "--cm-per-px": cmPerPixel, "--wall": look.wall } as CSSProperties}
      role="img"
      aria-label={describe(layout, underside)}
    >
      <rect className="wall" width={room.wallWidth} height={room.ceiling} />
      <rect className="side-wall" x={-FAR} width={FAR} height={room.ceiling} />
      <rect className="side-wall" x={room.wallWidth} width={FAR} height={room.ceiling} />
      <rect className="ceiling" x={-FAR} y={-FAR} width={3 * FAR} height={FAR} />
      <rect className="floor" x={-FAR} y={room.ceiling} width={3 * FAR} height={FAR} />
      <rect className="skirting" x={-FAR} y={room.ceiling - SKIRTING} width={3 * FAR} height={SKIRTING} />
      {[room.from, room.to].map((x) => (
        <rect
          key={x}
          className="socket"
          x={x - SOCKET.size / 2}
          y={room.ceiling - SOCKET.height}
          width={SOCKET.size}
          height={SOCKET.size}
          rx={1.4}
        />
      ))}
      <CotFront cot={room.cot} x={centreOf(room) - room.cot.width / 2} floor={room.ceiling} />
      {layout && (
        <>
          <g transform={`translate(${centreOf(room) - layout.width / 2} ${room.ceiling - underside})`}>
            {layout.frames.map((frame) => (
              <FrameFront
                key={frame.id}
                frame={frame}
                rim={hanging.rim}
                hasLabel={(frame.width - hanging.rim) / cmPerPixel >= SIZE_LABEL_WIDTH_PX}
              />
            ))}
          </g>
          <FrontMeasures design={design} layout={layout} cmPerPixel={cmPerPixel} />
        </>
      )}
    </svg>
  );
});

interface FrameFrontProps {
  readonly frame: PlacedFrame;
  readonly rim: number;
  readonly hasLabel: boolean;
}

function FrameFront({ frame: { x, y, width, height, format, owned }, rim, hasLabel }: FrameFrontProps) {
  return (
    <g className="frame" data-owned={owned || undefined} style={{ transform: `translate(${x}px, ${-y - height}px)` }}>
      <rect className="frame-shadow" x={0.6} y={1.2} width={width} height={height} />
      <rect className="frame-edge" width={width} height={height} />
      <rect className="frame-paper" x={rim / 2} y={rim / 2} width={width - rim} height={height - rim} />
      {hasLabel && (
        <text className="frame-size" x={width / 2} y={height / 2}>
          {format.replace("x", "×")}
        </text>
      )}
    </g>
  );
}

function describe(layout: Layout | null, underside: number): string {
  if (!layout) return "Vooraanzicht van de muur zonder lijsten";
  const size = `${Math.round(layout.width)} bij ${Math.round(layout.height)} cm`;
  return `Vooraanzicht van de muur met ${layout.frames.length} lijsten in een blok van ${size}, onderkant op ${underside} cm`;
}
