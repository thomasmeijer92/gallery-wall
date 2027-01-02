import { memo, useMemo, useState, type CSSProperties } from "react";
import { describeWall } from "../design/describeWall";
import { centreOf, socketsOf, undersideOf, type Design } from "../design/design";
import { nameOf } from "../layout/formats";
import type { Layout, PlacedFrame } from "../layout/solve";
import { contour, FACE_WIDTH, toPath } from "../look/contour";
import type { Outfit } from "../look/dress";
import { drawMotif } from "../look/motifs";
import { readableOn } from "../look/readable";
import { cropFor } from "../pictures/crop";
import type { Picture } from "../pictures/picture";
import { CotFront } from "./CotFront";
import { FrontMeasures } from "./FrontMeasures";
import { frontPicture } from "./frontPicture";
import { usePixelSize } from "./usePixelSize";
import "./front-view.css";

interface FrontViewProps {
  readonly design: Design;
  readonly layout: Layout | null;
  readonly outfits: ReadonlyMap<string, Outfit>;
  /** The picture that hangs in a frame, by frame id. The others keep their motif. */
  readonly pictures: ReadonlyMap<string, Picture>;
}

const FAR = 2000;
const SKIRTING = 7;
const SOCKET = { size: 8, height: 30 };
const SIZE_LABEL_PX = { letter: 7.6, height: 16, bottom: 3, leastSheet: 68 };
const BUTTONS_PX = 60;

/** The wall seen straight from the front, to scale. One unit in the drawing is one centimetre. */
export const FrontView = memo(function FrontView({ design, layout, outfits, pictures }: FrontViewProps) {
  const { room, hanging, look } = design;
  const { svg, size } = usePixelSize();
  const { x, y, width, height, cmPerPixel } = frontPicture(room, size);
  const underside = undersideOf(room, hanging);
  const [firstLayout] = useState(layout);

  return (
    <svg
      ref={svg}
      className="front-view"
      data-changed={layout !== firstLayout || undefined}
      viewBox={`${x} ${y} ${width} ${height}`}
      preserveAspectRatio="xMidYMin"
      style={{ "--cm-per-px": cmPerPixel, "--wall": look.wall, "--on-wall": readableOn(look.wall) } as CSSProperties}
      role="img"
      aria-label={`Vooraanzicht van de muur ${describeWall(layout, underside, pictures.size)}`}
    >
      <rect className="wall" width={room.wallWidth} height={room.ceiling} />
      <rect className="side-wall" x={-FAR} width={FAR} height={room.ceiling} />
      <rect className="side-wall" x={room.wallWidth} width={FAR} height={room.ceiling} />
      <rect className="ceiling" x={-FAR} y={-FAR} width={3 * FAR} height={FAR} />
      <rect className="floor" x={-FAR} y={room.ceiling} width={3 * FAR} height={FAR} />
      <rect className="skirting" x={-FAR} y={room.ceiling - SKIRTING} width={3 * FAR} height={SKIRTING} />
      {socketsOf(room).map((x) => (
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
          <g transform={`translate(${centreOf(room)} ${room.ceiling - underside})`} aria-hidden="true">
            {layout.frames.toSorted(byId).map((frame) => {
              const outfit = outfits.get(frame.id);
              return (
                outfit && (
                  <FrameFront
                    key={frame.id}
                    frame={frame}
                    x={frame.x - layout.width / 2}
                    outfit={outfit}
                    picture={pictures.get(frame.id) ?? null}
                    cmPerPixel={cmPerPixel}
                  />
                )
              );
            })}
          </g>
          <FrontMeasures
            design={design}
            layout={layout}
            cmPerPixel={cmPerPixel}
            buttonsY={y + (size.height - BUTTONS_PX) * cmPerPixel}
          />
        </>
      )}
    </svg>
  );
});

/** React takes an element out of the page to give it another rank, and that ends its glide. */
function byId(a: PlacedFrame, b: PlacedFrame): number {
  return a.id < b.id ? -1 : 1;
}

interface FrameFrontProps {
  readonly frame: PlacedFrame;
  /** From the middle of the cot, which stands still while the block grows. */
  readonly x: number;
  readonly outfit: Outfit;
  readonly picture: Picture | null;
  readonly cmPerPixel: number;
}

function FrameFront({ frame, x, outfit: { colour, edge, motif, paper }, picture, cmPerPixel }: FrameFrontProps) {
  const { y, width, height, format } = frame;
  const face = FACE_WIDTH[edge];
  const sheet = { width: width - 2 * face, height: height - 2 * face };
  const outline = useMemo(() => toPath(contour(width, height, edge)), [width, height, edge]);
  const shapes = useMemo(() => drawMotif(motif, sheet.width, sheet.height), [motif, sheet.width, sheet.height]);
  const crop = picture && cropFor(picture, sheet.width, sheet.height);
  const size = nameOf(format);
  const labelWidth = size.length * SIZE_LABEL_PX.letter;
  const hasLabel = sheet.width / cmPerPixel >= labelWidth && sheet.height / cmPerPixel >= SIZE_LABEL_PX.leastSheet;
  const labelColour = picture ? "#ffffff" : paper;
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
              x={-labelWidth / 2}
              y={-SIZE_LABEL_PX.height}
              width={labelWidth}
              height={SIZE_LABEL_PX.height}
              rx={SIZE_LABEL_PX.height / 2}
              fill={labelColour}
            />
            <text y={-SIZE_LABEL_PX.height / 2} fill={readableOn(labelColour)}>
              {size}
            </text>
          </g>
        )}
      </g>
    </g>
  );
}
