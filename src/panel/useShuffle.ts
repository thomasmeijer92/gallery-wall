import { useEffect, useRef } from "react";
import { looksTheSame, type Layout } from "../layout/solve";

const MOST_SKIPS = 8;

/**
 * Takes the next seed, and one more for as long as that brings back the wall that was in view. With a number locked, two
 * seeds in a row can end on the same wall.
 */
export function useShuffle(layout: Layout | null, isUpToDate: boolean, takeNextSeed: () => void): () => void {
  const leaving = useRef<{ readonly layout: Layout; readonly skips: number }>(null);

  useEffect(() => {
    const left = leaving.current;
    if (!left || !layout || !isUpToDate) return;
    const isBack = left.skips < MOST_SKIPS && looksTheSame(left.layout.frames, layout.frames);
    leaving.current = isBack ? { ...left, skips: left.skips + 1 } : null;
    if (isBack) takeNextSeed();
  }, [layout, isUpToDate]);

  return () => {
    leaving.current = layout && { layout, skips: 0 };
    takeNextSeed();
  };
}
