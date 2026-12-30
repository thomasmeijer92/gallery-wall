import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { solveLayout, type Layout, type LayoutRequest } from "../layout/solve";
import { EXAMPLE_DESIGN, layoutRequestFor, type Hanging } from "./design";
import { startSolver } from "./useSolvedDesign";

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
});
