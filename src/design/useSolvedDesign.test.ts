import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { solveLayout, type Layout, type LayoutRequest } from "../layout/solve";
import { EXAMPLE_DESIGN, layoutRequestFor, type Hanging } from "./design";
import { shownFor, startSolver } from "./useSolvedDesign";

const { room, hanging } = EXAMPLE_DESIGN;

class FakeWorker {
  static last: FakeWorker;
  onmessage: ((event: { data: Layout | null }) => void) | null = null;
  onerror: (() => void) | null = null;
  readonly asked: LayoutRequest[] = [];
  readonly terminate = vi.fn();

  constructor() {
    FakeWorker.last = this;
  }

  postMessage(request: LayoutRequest) {
    this.asked.push(request);
  }
}

const withGap = (gap: number): Hanging => ({ ...hanging, gap });
const layoutWithGap = (gap: number) => solveLayout(layoutRequestFor(room, withGap(gap)));

describe("shownFor", () => {
  const other: Hanging = {
    clearance: 60,
    headroom: { cm: 40, seed: 2 },
    gap: 9,
    rim: 5,
    hook: 12,
    formats: ["30x40", "50x70"],
    owned: { format: "30x40", count: 1 },
    pins: [{ of: "large", count: 3, seed: 2 }],
    seed: 7,
  };
  const keys = Object.keys(other) as (keyof Hanging)[];

  it.each(keys)("holds %s back until the layout for it is there, or shows it at once when no layout depends on it", (key) => {
    const next: Hanging = { ...hanging, [key]: other[key] };
    const waits = JSON.stringify(layoutRequestFor(room, next)) !== JSON.stringify(layoutRequestFor(room, hanging));
    const shown = shownFor({ room, hanging }, { ...EXAMPLE_DESIGN, hanging: next });
    expect(shown.hanging[key]).toEqual((waits ? hanging : next)[key]);
  });
});

describe("startSolver", () => {
  beforeEach(() => {
    vi.stubGlobal("Worker", FakeWorker);
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("skips to the newest question while one is under way", () => {
    const solver = startSolver(vi.fn());
    for (const gap of [3, 4, 6]) solver.ask({ room, hanging: withGap(gap) });
    const worker = FakeWorker.last;
    worker.onmessage?.({ data: null });
    expect(worker.asked).toEqual([3, 6].map((gap) => layoutRequestFor(room, withGap(gap))));
  });

  it("answers the newest question and all that follow when the worker fails", () => {
    const onSolved = vi.fn();
    const solver = startSolver(onSolved);
    for (const gap of [3, 4]) solver.ask({ room, hanging: withGap(gap) });
    FakeWorker.last.onerror?.();
    solver.ask({ room, hanging: withGap(6) });
    vi.runAllTimers();
    expect(onSolved.mock.calls).toEqual(
      [4, 6].map((gap) => [{ room, hanging: withGap(gap), layout: layoutWithGap(gap) }]),
    );
  });

  it("keeps an error in a layout away from the control that asked for it when the worker fails", () => {
    const solver = startSolver(vi.fn());
    FakeWorker.last.onerror?.();
    expect(() => solver.ask({ room, hanging: { ...hanging, formats: null as never } })).not.toThrow();
  });
});
