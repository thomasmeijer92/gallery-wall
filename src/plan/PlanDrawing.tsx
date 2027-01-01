import { centreOf, type Design } from "../design/design";
import { centimetres } from "./centimetres";
import type { HangingPlan } from "./hangingPlan";

interface PlanDrawingProps {
  readonly design: Design;
  readonly plan: HangingPlan;
}

const MARGIN = { side: 14, top: 22 };
const TEXT = { frame: 10, label: 8.5 };
const TICK = 2.5;

/** The wall seen from the front as line art, with the frames numbered in the order in which you hang them. */
export function PlanDrawing({ design: { room }, plan: { frames, block, levelLine } }: PlanDrawingProps) {
  const up = (height: number) => room.ceiling - height;
  const cotLeft = centreOf(room) - room.cot.width / 2;
  const widthLabel = up(block.top) - 7;
  const heightLabel = block.left - 6;

  return (
    <svg
      className="plan-drawing"
      viewBox={`${-MARGIN.side} ${-MARGIN.top} ${room.wallWidth + 2 * MARGIN.side} ${room.ceiling + MARGIN.top}`}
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
        <text x={centreOf(room)} y={up(room.cot.height / 2)} fontSize={TEXT.label}>
          bedje
        </text>
      </g>
      <g className="plan-level">
        <line x1={0} y1={up(levelLine)} x2={room.wallWidth} y2={up(levelLine)} />
        <text x={2} y={up(levelLine) + 11} fontSize={TEXT.label}>
          {`ophanglijn ${centimetres(levelLine)} cm`}
        </text>
      </g>
      {frames.map(({ step, left, right, bottom, top }) => (
        <g key={step} className="plan-frame">
          <rect x={left} y={up(top)} width={right - left} height={top - bottom} />
          <text x={(left + right) / 2} y={up((bottom + top) / 2)} fontSize={TEXT.frame}>
            {step}
          </text>
        </g>
      ))}
      <g className="plan-measure">
        <path
          d={`M${block.left} ${widthLabel - TICK}v${2 * TICK}M${block.left} ${widthLabel}H${block.right}m0 ${-TICK}v${2 * TICK}`}
        />
        <text x={(block.left + block.right) / 2} y={widthLabel - 4} fontSize={TEXT.label}>
          {`${centimetres(block.right - block.left)} cm`}
        </text>
        <path
          d={`M${heightLabel - TICK} ${up(block.top)}h${2 * TICK}M${heightLabel} ${up(block.top)}V${up(block.bottom)}m${-TICK} 0h${2 * TICK}`}
        />
        <text
          x={heightLabel - 4}
          y={up((block.bottom + block.top) / 2)}
          fontSize={TEXT.label}
          transform={`rotate(-90 ${heightLabel - 4} ${up((block.bottom + block.top) / 2)})`}
        >
          {`${centimetres(block.top - block.bottom)} cm`}
        </text>
      </g>
    </svg>
  );
}
