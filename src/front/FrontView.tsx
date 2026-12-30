import { memo, useMemo, type CSSProperties } from "react";
import { centreOf, undersideOf, type Design } from "../design/design";
import type { Layout, PlacedFrame } from "../layout/solve";
import { contour, FACE_WIDTH, toPath } from "../look/contour";
import type { Outfit } from "../look/dress";
import { drawMotif } from "../look/motifs";
import { readableOn } from "../look/readable";
import { cropFor } from "../pictures/crop";
import type { Picture } from "../pictures/picture";
import { CotFront } from "./CotFront";
import { FrontMeasures } from "./FrontMeasures";
import { useCmPerPixel } from "./useCmPerPixel";
import "./front-view.css";

interface FrontViewProps {
  readonly design: Design;
  readonly layout: Layout | null;
  readonly outfits: ReadonlyMap<string, Outfit>;
  /** The picture that hangs in a frame, by frame id. The others keep their motif. */
  readonly pictures: ReadonlyMap<string, Picture>;
}

const MARGIN = { side: 12, top: 10, floor: 16 };
const FAR = 2000;
const SKIRTING = 7;
const SOCKET = { size: 8, height: 30 };
const SIZE_LABEL_PX = { width: 38, height: 16, bottom: 3, leastSheet: 68 };

/** The wall seen straight from the front, to scale. One unit in the drawing is one centimetre. */
export const FrontView = memo(function FrontView({ design, layout, outfits, pictures }: FrontViewProps) {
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
      style={{ "--cm-per-px": cmPerPixel, "--wall": look.wall, "--on-wall": readableOn(look.wall) } as CSSProperties}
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
            {layout.frames.map((frame) => {
              const outfit = outfits.get(frame.id);
              return (
                outfit && (
                  <FrameFront
                    key={frame.id}
                    frame={frame}
                    outfit={outfit}
                    picture={pictures.get(frame.id) ?? null}
                    cmPerPixel={cmPerPixel}
                  />
                )
              );
            })}
          </g>
          <FrontMeasures design={design} layout={layout} cmPerPixel={cmPerPixel} />
        </>
      )}
    </svg>
  );
});

interface FrameFrontProps {
  readonly frame: PlacedFrame;
  readonly outfit: Outfit;
  readonly picture: Picture | null;
  readonly cmPerPixel: number;
}

function FrameFront({ frame, outfit: { colour, edge, motif, paper }, picture, cmPerPixel }: FrameFrontProps) {
  const { x, y, width, height, format } = frame;
  const face = FACE_WIDTH[edge];
  const sheet = { width: width - 2 * face, height: height - 2 * face };
  const outline = useMemo(() => toPath(contour(width, height, edge)), [width, height, edge]);
  const shapes = useMemo(() => drawMotif(motif, sheet.width, sheet.height), [motif, sheet.width, sheet.height]);
  const crop = picture && cropFor(picture, sheet.width, sheet.height);
  const hasLabel = sheet.width / cmPerPixel >= SIZE_LABEL_PX.width && sheet.height / cmPerPixel >= SIZE_LABEL_PX.leastSheet;
  return (
    <g className="frame" style={{ transform: `translate(${x}px, ${-y - height}px)` }}>
      <path className="frame-shadow" d={outline} />
      <path className="frame-edge" d={outline} style={{ fill: colour }} />
      <g transform={`translate(${face} ${face})`}>
        <rect className="frame-paper" width={sheet.width} height={sheet.height} style={{ fill: paper }} />
        {picture && crop ? (
          <svg
            width={sheet.width}
            height={sheet.height}
            viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`}
            preserveAspectRatio="none"
          >
            <image href={picture.url} width={picture.width} height={picture.height} preserveAspectRatio="none" />
          </svg>
        ) : (
          shapes.map(({ d, fill = "none", stroke, strokeWidth }) => (
            <path key={d} d={d} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
          ))
        )}
        {hasLabel && (
          <g
            className={picture ? "frame-size frame-size-on-picture" : "frame-size"}
            transform={`translate(${sheet.width / 2} ${sheet.height - SIZE_LABEL_PX.bottom * cmPerPixel}) scale(${cmPerPixel})`}
          >
            <rect
              x={-SIZE_LABEL_PX.width / 2}
              y={-SIZE_LABEL_PX.height}
              width={SIZE_LABEL_PX.width}
              height={SIZE_LABEL_PX.height}
              rx={SIZE_LABEL_PX.height / 2}
              fill={picture ? "#ffffff" : paper}
            />
            <text y={-SIZE_LABEL_PX.height / 2}>{format.replace("x", "×")}</text>
          </g>
        )}
      </g>
    </g>
  );
}

function describe(layout: Layout | null, underside: number): string {
  if (!layout) return "Vooraanzicht van de muur zonder lijsten";
  const size = `${Math.round(layout.width)} bij ${Math.round(layout.height)} cm`;
  return `Vooraanzicht van de muur met ${layout.frames.length} lijsten in een blok van ${size}, onderkant op ${underside} cm`;
}
