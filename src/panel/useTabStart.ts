import { useLayoutEffect, useRef } from "react";

/**
 * Opens a tab at its start, also when the one before was scrolled down. The bar with the tabs stays where it is, because
 * the pointer is still on it. On a phone the page scrolls, and next to the picture the panel does.
 */
export function useTabStart(tab: string) {
  const panel = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    for (const scroller of [panel.current, window]) {
      if (!bar.current || !content.current) return;
      const covered = bar.current.getBoundingClientRect().bottom - content.current.getBoundingClientRect().top;
      if (covered > 0) scroller?.scrollBy(0, -covered);
    }
  }, [tab]);

  return { panel, bar, content };
}
