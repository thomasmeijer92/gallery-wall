import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { EXAMPLE_DESIGN, layoutRequestFor, type Design } from "./design/design";
import { solveLayout } from "./layout/solve";
import { Stage } from "./Stage";

const NEWS = "De kamer kon niet laden.";
const TOO_TIGHT = "Je lijsten passen hier niet.";

beforeEach(() => {
  vi.stubGlobal("window", { location: { search: "?view=front" } });
});

function stageFor(hanging: Partial<Design["hanging"]>): string {
  const design: Design = { ...EXAMPLE_DESIGN, hanging: { ...EXAMPLE_DESIGN.hanging, ...hanging } };
  return renderToStaticMarkup(
    <Stage
      design={design}
      layout={solveLayout(layoutRequestFor(design.room, design.hanging))}
      outfits={new Map()}
      pictures={new Map()}
      isReceiving={false}
      hasRoom={false}
      onRoomFail={vi.fn()}
      onShuffle={vi.fn()}
    >
      {NEWS}
    </Stage>,
  );
}

it("says what is wrong with the room", () => {
  expect(stageFor({})).toContain(NEWS);
});

it("says first that the frames do not fit, because the two can need the same place", () => {
  const stage = stageFor({ clearance: 150 });
  expect(stage).toContain(TOO_TIGHT);
  expect(stage).not.toContain(NEWS);
});
