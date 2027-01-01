import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { EXAMPLE_DESIGN, layoutRequestFor, type Design } from "../design/design";
import { solveLayout } from "../layout/solve";
import { FrontMeasures } from "./FrontMeasures";
import { LABEL_PX } from "./Measure";

it.each([270, 320, 350, 400])("keeps the height of the middle above the buttons under a ceiling of %i cm", (ceiling) => {
  const design: Design = { ...EXAMPLE_DESIGN, room: { ...EXAMPLE_DESIGN.room, ceiling } };
  const layout = solveLayout(layoutRequestFor(design.room, design.hanging));
  if (!layout) throw new Error("The room must hold a wall of frames");
  const [cmPerPixel, buttonsY] = [1.2, ceiling - 50];
  const drawing = renderToStaticMarkup(
    <FrontMeasures design={design} layout={layout} cmPerPixel={cmPerPixel} buttonsY={buttonsY} />,
  );
  const [, middle] = /translate\(\S+ (\S+)\) rotate\(-90\)">midden op/.exec(drawing) ?? [];
  expect(Number(middle) + (LABEL_PX.widthWithWords / 2) * cmPerPixel).toBeLessThanOrEqual(buttonsY);
});
