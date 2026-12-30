import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { describeWall } from "../design/describeWall";
import { EXAMPLE_DESIGN, layoutRequestFor, type Design, type Room } from "../design/design";
import { solveLayout } from "../layout/solve";
import { hangingPlan } from "./hangingPlan";
import { PlanDrawing } from "./PlanDrawing";

const { room, hanging } = EXAMPLE_DESIGN;

function drawn(given: Partial<Room>, clearance = hanging.clearance) {
  const design: Design = { ...EXAMPLE_DESIGN, room: { ...room, ...given }, hanging: { ...hanging, clearance } };
  const layout = solveLayout(layoutRequestFor(design.room, design.hanging));
  if (!layout) throw new Error("The room must hold a wall of frames");
  const plan = hangingPlan(design, layout);
  return { layout, plan, markup: renderToStaticMarkup(<PlanDrawing design={design} layout={layout} plan={plan} />) };
}

/** A number from the tag around a text, by the name that stands before it. */
function numberAt(markup: string, words: RegExp, name: string): number {
  const tag = [...markup.matchAll(/<text([^>]*)>([^<]*)/g)].find(([, , text = ""]) => words.test(text))?.[1] ?? "";
  return Number(new RegExp(`${name}[:=]"?(-?[\\d.]+)`).exec(tag)?.[1]);
}

it("says as much about the wall as the other views, for whoever cannot see the drawing", () => {
  const { layout, plan, markup } = drawn({});
  expect(markup).toContain(describeWall(layout, plan.levelLine, 0));
});

it("keeps the height of a low block beside that block, however wide the wall is", () => {
  const { plan, markup } = drawn({ wallWidth: 1200, from: 300, to: 700 });
  const height = plan.block.top - plan.block.bottom;
  const letters = `${height} cm`.length;
  expect(numberAt(markup, new RegExp(`^${height}.cm$`), "--fit") * letters * 0.55).toBeLessThanOrEqual(height);
});

it("names the cot under a mattress that lies too close to the rail for the word", () => {
  const { markup } = drawn({ cot: { ...room.cot, mattress: 70 } });
  expect(numberAt(markup, /bedje/, " y")).toBeGreaterThan(room.ceiling - 70);
});

it("keeps the words for the level line clear of a cot right under it", () => {
  const wallWidth = 1000;
  const { markup } = drawn({ wallWidth, from: 0, to: 320 }, 20);
  expect(numberAt(markup, /^streep/, " x")).toBeGreaterThan(wallWidth / 2);
});
