import { useEffect, useMemo, useRef, useState } from "react";
import { solveLayout, type Layout } from "../layout/solve";
import SolverWorker from "../layout/solver.worker?worker&inline";
import { layoutRequestFor, type Design, type SettledDesign } from "./design";

type Question = Pick<Design, "room" | "hanging">;

interface Solved extends Question {
  readonly layout: Layout | null;
}

interface Solver {
  readonly ask: (question: Question) => void;
  readonly stop: () => void;
}

/** Follows the design with a layout that is worked out on another thread, so that the sliders never wait for it. */
export function useSolvedDesign(design: SettledDesign) {
  const { room, hanging, look } = design;
  const [solved, setSolved] = useState<Solved>(() => ({
    room,
    hanging,
    layout: solveLayout(layoutRequestFor(room, hanging)),
  }));
  const solver = useRef<Solver>(null);
  const isUpToDate = solved.room === room && solved.hanging === hanging;

  useEffect(() => {
    const started = startSolver(setSolved);
    solver.current = started;
    return started.stop;
  }, []);

  useEffect(() => {
    if (!isUpToDate) solver.current?.ask({ room, hanging });
  }, [room, hanging, isUpToDate]);

  const shown = useMemo(() => shownFor(solved, design), [solved, look, hanging.hook]);
  return { shown, layout: solved.layout, isUpToDate };
}

/** The design that belongs to a layout, with the newest of everything that a layout does not depend on. */
export function shownFor({ room, hanging }: Question, { hanging: { hook }, look }: Design): Design {
  return { room, hanging: { ...hanging, hook }, look };
}

/**
 * Holds back all questions but the newest while one is under way, so a slow device skips steps and does not fall behind.
 * When the other thread fails, this one answers, so that the controls keep working.
 */
export function startSolver(onSolved: (solved: Solved) => void): Solver {
  const worker = new SolverWorker();
  let hasFailed = false;
  let underWay: Question | null = null;
  let newest: Question | null = null;

  function send(question: Question) {
    underWay = question;
    worker.postMessage(layoutRequestFor(question.room, question.hanging));
  }

  worker.onmessage = ({ data }: MessageEvent<Layout | null>) => {
    if (underWay) onSolved({ ...underWay, layout: data });
    underWay = null;
    if (newest) send(newest);
    newest = null;
  };

  worker.onerror = () => {
    worker.terminate();
    hasFailed = true;
    const unanswered = newest ?? underWay;
    if (unanswered) solveHere(unanswered);
  };

  /** Outside the caller, so that an error in one layout does not take the page down. */
  function solveHere({ room, hanging }: Question) {
    setTimeout(() => onSolved({ room, hanging, layout: solveLayout(layoutRequestFor(room, hanging)) }));
  }

  return {
    ask(question) {
      if (hasFailed) solveHere(question);
      else if (underWay) newest = question;
      else send(question);
    },
    stop: () => worker.terminate(),
  };
}
