import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { describeWall } from "../design/describeWall";
import { hangingPlan } from "./hangingPlan";
import { PlanDrawing } from "./PlanDrawing";
import { wallOf } from "./wall.fixture";

it("says as much about the wall as the other views, for whoever cannot see the drawing", () => {
  const { design, layout } = wallOf({ count: 8 });
  const plan = hangingPlan(design, layout);
  const drawing = renderToStaticMarkup(<PlanDrawing design={design} layout={layout} plan={plan} />);
  expect(drawing).toContain(describeWall(layout, plan.levelLine, 0));
});
