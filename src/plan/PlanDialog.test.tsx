import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { EXAMPLE_DESIGN, layoutRequestFor } from "../design/design";
import { solveLayout, type Layout } from "../layout/solve";
import { dressFrames } from "../look/dress";
import { PlanDialog } from "./PlanDialog";

function openButton(layout: Layout | null): string | undefined {
  const outfits = dressFrames(layout?.frames ?? [], EXAMPLE_DESIGN.look.frames);
  const plan = { design: EXAMPLE_DESIGN, layout, outfits, wishedHook: EXAMPLE_DESIGN.hanging.hook, onHook: vi.fn() };
  return /<button[^>]*plan-open-button[^>]*>/.exec(renderToStaticMarkup(<PlanDialog {...plan} />))?.[0];
}

it("keeps the button to the plan in its place when nothing fits", () => {
  const layout = solveLayout(layoutRequestFor(EXAMPLE_DESIGN.room, EXAMPLE_DESIGN.hanging));
  expect(openButton(layout)).toContain('aria-disabled="false"');
  expect(openButton(null)).toContain('aria-disabled="true"');
});
