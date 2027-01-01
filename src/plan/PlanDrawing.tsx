import { centreOf, type Design } from "../design/design";
import { centimetres } from "./centimetres";
import type { HangingPlan } from "./hangingPlan";

interface PlanDrawingProps {
  readonly design: Design;
  readonly plan: HangingPlan;
}

/** Text sizes and distances in centimetres on a wall of BASE_WALL wide. A wider wall is drawn smaller, so they grow along. */
const BASE_WALL = 380;
const MARGIN = { side: 20, top: 22 };
const TEXT = 10;
const TICK = 2.5;
/** Keeps the line of the floor inside the picture. */
const FLOOR_LINE = 1;
/** The part of the short side of a frame that a number of two digits may fill. */
const NUMBER_FIT = 0.75;
const BED_LABEL_FIT = 0.35;

/** The wall seen from the front as line art, with the frames numbered in the order in which you hang them. */
export function PlanDrawing({ design: { room }, plan: { frames, block, levelLine } }: PlanDrawingProps) {
  const up = (height: number) => room.ceiling - height;
  const cotLeft = centreOf(room) - room.cot.width / 2;
  const scale = Math.max(1, room.wallWidth / BASE_WALL);
  const margin = { side: MARGIN.side * scale, top: MARGIN.top * scale };
  const text = TEXT * scale;
  const tick = TICK * scale;
  const widthLabel = up(block.top) - 7 * scale;
  const heightLabel = block.left - 6 * scale;

  return (
    <svg
      className="plan-drawing"
      viewBox={`${-margin.side} ${-margin.top} ${room.wallWidth + 2 * margin.side} ${room.ceiling + margin.top + FLOOR_LINE}`}
      role="img"
      aria-label={`Vooraanzicht van de muur met ${frames.length} genummerde lijsten`}
    >
      <rect className="plan-wall" width={room.wallWidth} height={room.ceiling} />
      <g className="plan-cot">
        <rect x={cotLeft} y={up(room.cot.height)} width={room.cot.width} height={room.cot.height} />
        <line
          x1={cotLeft}
          y1={up(room.cot.mattress)}
          x2={cotLeft + room.cot.width}
          y2={up(room.cot.mattress)}
        />
        <text
          x={centreOf(room)}
          y={up((room.cot.mattress + room.cot.height) / 2)}
          fontSize={Math.min(text, room.cot.width * BED_LABEL_FIT)}
        >
          bedje
        </text>
      </g>
      <g className="plan-level">
        <line x1={0} y1={up(levelLine)} x2={room.wallWidth} y2={up(levelLine)} />
        <text x={2 * scale} y={up(levelLine) + 11 * scale} fontSize={text}>
          {`streep op ${centimetres(levelLine)} cm`}
        </text>
      </g>
      {frames.map(({ step, left, right, bottom, top }) => (
        <g key={step} className="plan-frame">
          <rect x={left} y={up(top)} width={right - left} height={top - bottom} />
          <text
            x={(left + right) / 2}
            y={up((bottom + top) / 2)}
            fontSize={Math.min(text, Math.min(right - left, top - bottom) * NUMBER_FIT)}
          >
            {step}
          </text>
        </g>
      ))}
      <g className="plan-measure">
        <path
          d={`M${block.left} ${widthLabel - tick}v${2 * tick}M${block.left} ${widthLabel}H${block.right}m0 ${-tick}v${2 * tick}`}
        />
        <text x={(block.left + block.right) / 2} y={widthLabel - 4 * scale} fontSize={text}>
          {`${centimetres(block.right - block.left)} cm`}
        </text>
        <path
          d={`M${heightLabel - tick} ${up(block.top)}h${2 * tick}M${heightLabel} ${up(block.top)}V${up(block.bottom)}m${-tick} 0h${2 * tick}`}
        />
        <text
          x={heightLabel - 4 * scale}
          y={up((block.bottom + block.top) / 2)}
          fontSize={text}
          transform={`rotate(-90 ${heightLabel - 4 * scale} ${up((block.bottom + block.top) / 2)})`}
        >
          {`${centimetres(block.top - block.bottom)} cm`}
        </text>
      </g>
    </svg>
  );
}
