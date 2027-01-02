import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { EXAMPLE_DESIGN, layoutRequestFor, type Design } from "../design/design";
import { nameOf } from "../layout/formats";
import { solveLayout } from "../layout/solve";
import { dressFrames } from "../look/dress";
import { FrontView } from "./FrontView";

const LEAST_LETTER_PX = 7.7;

it.each(["50x70", "70x100"] as const)("puts the size of a frame of %s on a label that holds all of it", (format) => {
  const design: Design = {
    ...EXAMPLE_DESIGN,
    room: { ...EXAMPLE_DESIGN.room, ceiling: 300 },
    hanging: { ...EXAMPLE_DESIGN.hanging, owned: { format, count: 2 } },
  };
  const layout = solveLayout(layoutRequestFor(design.room, design.hanging));
  if (!layout) throw new Error("The room must hold a wall of frames");
  const outfits = dressFrames(layout.frames, design.look.frames);
  const drawing = renderToStaticMarkup(
    <FrontView design={design} layout={layout} outfits={outfits} pictures={new Map()} />,
  );
  const name = nameOf(format);
  const [, label] = new RegExp(`width="([\\d.]+)"[^>]*></rect><text[^>]*>${name}`).exec(drawing) ?? [];
  expect(Number(label)).toBeGreaterThan(name.length * LEAST_LETTER_PX);
});
