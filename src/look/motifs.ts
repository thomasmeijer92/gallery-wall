/** A flat shape as SVG path data, so an SVG and a canvas can both draw it. */
export interface Shape {
  readonly d: string;
  readonly fill?: string;
  readonly stroke?: string;
  readonly strokeWidth?: number;
}

export const MOTIFS = ["sun", "rainbow", "moon", "mountains", "circles", "plant", "boat"] as const;
export type Motif = (typeof MOTIFS)[number];

export const PAPERS = ["#f6ebdd", "#e4eef2", "#f9e9c8", "#e9f0e1", "#f7e1da", "#ede6f3"] as const;

const RED = "#dd6b55";
const BRICK = "#c8623f";
const YELLOW = "#f0b24a";
const ORANGE = "#e8875b";
const BLUE = "#6fa3c7";
const NIGHT = "#5d7fa8";
const SLATE = "#7e93b5";
const GREEN = "#8fb59a";
const LIGHT_GREEN = "#b4cfb5";
const LEAF = "#7daa86";
const STEM = "#5f8f6c";

/** Draws a simple picture that fills a sheet of the given size, measured from its top left corner. */
export function drawMotif(motif: Motif, width: number, height: number): readonly Shape[] {
  return DRAWINGS[motif]({ width, height, size: Math.min(width, height), x: width / 2, y: height / 2 });
}

interface Sheet {
  readonly width: number;
  readonly height: number;
  /** The shortest side. Sizes follow it, so a motif keeps its shape on every format. */
  readonly size: number;
  /** The middle. */
  readonly x: number;
  readonly y: number;
}

const DRAWINGS: Record<Motif, (sheet: Sheet) => readonly Shape[]> = {
  sun: ({ width, height, size, x, y }) => [
    { d: circle(x, y - size * 0.1, size * 0.2), fill: YELLOW },
    { d: hills(width, height, 0.66, -0.12), fill: LIGHT_GREEN },
    { d: hills(width, height, 0.74, 0.14), fill: GREEN },
  ],
  rainbow: ({ size, x, y }) =>
    [
      { radius: 0.34, stroke: RED },
      { radius: 0.255, stroke: YELLOW },
      { radius: 0.17, stroke: BLUE },
    ].map(({ radius, stroke }) => ({
      d: `M${x - size * radius} ${y + size * 0.16}a${size * radius} ${size * radius} 0 0 1 ${2 * size * radius} 0`,
      stroke,
      strokeWidth: size * 0.075,
    })),
  moon: ({ width, height, size, x, y }) => [
    { d: crescent(x, y - size * 0.02, size * 0.26), fill: NIGHT },
    ...(
      [
        [0.2, 0.2, 0.05],
        [0.8, 0.28, 0.065],
        [0.24, 0.74, 0.055],
        [0.72, 0.8, 0.04],
      ] as const
    ).map(([left, top, radius]) => ({ d: star(width * left, height * top, size * radius), fill: YELLOW })),
  ],
  mountains: ({ width, height, size }) => [
    { d: circle(width * 0.76, height * 0.27, size * 0.09), fill: ORANGE },
    { d: `M${width * 0.44} ${height * 0.78}L${width * 0.7} ${height * 0.42}L${width * 0.95} ${height * 0.78}Z`, fill: BLUE },
    { d: `M${width * 0.05} ${height * 0.78}L${width * 0.38} ${height * 0.28}L${width * 0.72} ${height * 0.78}Z`, fill: SLATE },
  ],
  circles: ({ width, height, size }) =>
    (
      [
        [0.32, 0.32, 0.14, RED],
        [0.66, 0.38, 0.18, BLUE],
        [0.42, 0.65, 0.16, YELLOW],
        [0.74, 0.72, 0.085, GREEN],
      ] as const
    ).map(([left, top, radius, fill]) => ({ d: circle(width * left, height * top, size * radius), fill })),
  plant: ({ size, x, y }) => [
    { d: `M${x} ${y + size * 0.34}V${y - size * 0.3}`, stroke: STEM, strokeWidth: size * 0.035 },
    ...(
      [
        [1, -0.2],
        [-1, -0.08],
        [1, 0.05],
        [-1, 0.17],
      ] as const
    ).map(([side, down]) => ({
      d: leaf(x + side * size * 0.13, y + down * size, size * 0.14, size * 0.062, side * -32),
      fill: LEAF,
    })),
  ],
  boat: ({ width, height, size, x, y }) => [
    { d: `M${x} ${y + size * 0.07}V${y - size * 0.34}L${x + size * 0.25} ${y + size * 0.07}Z`, fill: BLUE },
    { d: `M${x - size * 0.04} ${y + size * 0.07}V${y - size * 0.2}L${x - size * 0.2} ${y + size * 0.07}Z`, fill: YELLOW },
    { d: `M${x - size * 0.3} ${y + size * 0.12}h${size * 0.6}l${-size * 0.1} ${size * 0.15}h${-size * 0.4}Z`, fill: BRICK },
    { d: `M0 ${height}V${y + size * 0.27}H${width}V${height}Z`, fill: "#bcd6e4" },
  ],
};

function circle(x: number, y: number, radius: number): string {
  return `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0Z`;
}

function leaf(x: number, y: number, long: number, short: number, degrees: number): string {
  const turn = (degrees * Math.PI) / 180;
  const [acrossX, acrossY] = [Math.cos(turn) * long, Math.sin(turn) * long];
  const arc = `a${long} ${short} ${degrees} 1 0`;
  return `M${x - acrossX} ${y - acrossY}${arc} ${2 * acrossX} ${2 * acrossY}${arc} ${-2 * acrossX} ${-2 * acrossY}Z`;
}

function crescent(x: number, y: number, radius: number): string {
  const tip = (degrees: number) => {
    const turn = (degrees * Math.PI) / 180;
    return `${x + radius * Math.cos(turn)} ${y + radius * Math.sin(turn)}`;
  };
  const inner = radius * 0.8;
  return `M${tip(-85)}A${radius} ${radius} 0 1 0 ${tip(25)}A${inner} ${inner} 0 0 1 ${tip(-85)}Z`;
}

function star(x: number, y: number, radius: number): string {
  const to = (tipX: number, tipY: number) => `Q${x} ${y} ${x + tipX * radius} ${y + tipY * radius}`;
  return `M${x} ${y - radius}${to(1, 0)}${to(0, 1)}${to(-1, 0)}${to(0, -1)}Z`;
}

/** One wave over the full width. It starts at `top` and goes up or down by `bend`, both as parts of the height. */
function hills(width: number, height: number, top: number, bend: number): string {
  const half = width / 2;
  const swing = height * bend;
  return `M0 ${height * top}q${half / 2} ${swing} ${half} 0t${half} 0V${height}H0Z`;
}
