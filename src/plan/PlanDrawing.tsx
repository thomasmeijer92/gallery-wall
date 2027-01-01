import { withUnit } from "../design/centimetres";
import type { CSSProperties } from "react";
import { describeWall } from "../design/describeWall";
import { centreOf, type Cot, type Design } from "../design/design";
import type { Layout } from "../layout/solve";
import type { HangingPlan } from "./hangingPlan";

interface PlanDrawingProps {
  readonly design: Design;
  readonly layout: Layout;
  readonly plan: HangingPlan;
}

/** Distances in centimetres on a wall of BASE_WALL wide. A wider wall is drawn smaller, so they grow along with it. */
const BASE_WALL = 380;
const MARGIN = { side: 26, top: 22 };
const TICK = 2.5;
/** Keeps the line of the floor inside the picture. */
const FLOOR_LINE = 1;
/** The part of the short side of a frame that a number of two digits may fill. */
const NUMBER_FIT = 0.75;
const BED_LABEL_FIT = 0.35;

/** The wall seen from the front as line art, with the frames numbered in the order in which you hang them. */
export function PlanDrawing({ design: { room }, layout, plan: { frames, block, levelLine } }: PlanDrawingProps) {
  const up = (height: number) => room.ceiling - height;
  const cotLeft = centreOf(room) - room.cot.width / 2;
  const scale = Math.max(1, room.wallWidth / BASE_WALL);
  const margin = { side: MARGIN.side * scale, top: MARGIN.top * scale };
  const tick = TICK * scale;
  const widthLabel = up(block.top) - 7 * scale;
  const heightLabel = block.left - 6 * scale;
  const [width, height] = [block.right - block.left, block.top - block.bottom];
  const bed = placeInCot(room.cot, LINE * scale);
  /** Close above the cot the words for the level line go to the side where the wall has the most room beside it. */
  const isLevelRight = levelLine - room.cot.height < LINE * scale && centreOf(room) < room.wallWidth / 2;

  return (
    <svg
      className="plan-drawing"
      style={{ "--scale": scale } as CSSProperties}
      viewBox={`${-margin.side} ${-margin.top} ${room.wallWidth + 2 * margin.side} ${room.ceiling + margin.top + FLOOR_LINE}`}
      role="img"
      aria-label={`Genummerd vooraanzicht van de muur ${describeWall(layout, levelLine, 0)}`}
    >
      <rect className="plan-wall" width={room.wallWidth} height={room.ceiling} />
      <g className="plan-cot" aria-hidden="true">
        <rect x={cotLeft} y={up(room.cot.height)} width={room.cot.width} height={room.cot.height} />
        <line
          x1={cotLeft}
          y1={up(room.cot.mattress)}
          x2={cotLeft + room.cot.width}
          y2={up(room.cot.mattress)}
        />
        <text
          x={centreOf(room)}
          y={up((bed.from + bed.to) / 2)}
          style={noLargerThan(Math.min(room.cot.width * BED_LABEL_FIT, (bed.to - bed.from) * LINE_FIT))}
        >
          bedje
        </text>
      </g>
      <g className="plan-level" aria-hidden="true">
        <line x1={0} y1={up(levelLine)} x2={room.wallWidth} y2={up(levelLine)} />
        <text
          x={isLevelRight ? room.wallWidth - 2 * scale : 2 * scale}
          y={up(levelLine) + 3 * scale}
          style={{ textAnchor: isLevelRight ? "end" : "start" }}
        >
          {`streep op ${withUnit(levelLine)}`}
        </text>
      </g>
      {frames.map(({ step, left, right, bottom, top }) => (
        <g key={step} className="plan-frame" aria-hidden="true">
          <rect x={left} y={up(top)} width={right - left} height={top - bottom} />
          <text
            x={(left + right) / 2}
            y={up((bottom + top) / 2)}
            style={noLargerThan(Math.min(right - left, top - bottom) * NUMBER_FIT)}
          >
            {step}
          </text>
        </g>
      ))}
      <g className="plan-measure" aria-hidden="true">
        <path
          d={`M${block.left} ${widthLabel - tick}v${2 * tick}M${block.left} ${widthLabel}H${block.right}m0 ${-tick}v${2 * tick}`}
        />
        <text x={(block.left + block.right) / 2} y={widthLabel - 4 * scale} style={noLongerThan(width, withUnit(width))}>
          {withUnit(width)}
        </text>
        <path
          d={`M${heightLabel - tick} ${up(block.top)}h${2 * tick}M${heightLabel} ${up(block.top)}V${up(block.bottom)}m${-tick} 0h${2 * tick}`}
        />
        <text
          x={heightLabel - 4 * scale}
          y={up((block.bottom + block.top) / 2)}
          transform={`rotate(-90 ${heightLabel - 4 * scale} ${up((block.bottom + block.top) / 2)})`}
          style={noLongerThan(height, withUnit(height))}
        >
          {withUnit(height)}
        </text>
      </g>
    </svg>
  );
}

/** Keeps a text inside what it names. The style sheet sets the size, which is larger on a phone. */
function noLargerThan(size: number): CSSProperties {
  return { "--fit": size } as CSSProperties;
}

/** About how wide a letter is, as a part of its size. */
const LETTER = 0.6;

/** Keeps a text on the line that it measures. */
function noLongerThan(length: number, text: string): CSSProperties {
  return noLargerThan(length / (text.length * LETTER));
}

/** The height that a line of words needs with the letters of a phone, and the part of a height that the letters may fill. */
const LINE = 17;
const LINE_FIT = 0.75;

/** The part of the cot above the mattress, or the part under it when the mattress lies close to the rail. */
function placeInCot({ height, mattress }: Cot, line: number): { readonly from: number; readonly to: number } {
  return height - mattress < Math.min(line, mattress) ? { from: 0, to: mattress } : { from: mattress, to: height };
}
