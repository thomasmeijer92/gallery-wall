import { useEffect } from "react";

interface Press {
  readonly on: Element;
  readonly x: number;
  readonly y: number;
  readonly at: number;
}

/** What a press can take away with it: its own button, or the dialog that it closes. */
const TAKEN = "button, label, dialog";
const SOON = 500;
const NEAR = 30;

/**
 * True for the second press of a double click when the first one took its own button away. It lands on whatever lies
 * there by then. Only a list that closes up is meant to take one press after the other.
 */
export function isStray(first: Press, second: Press): boolean {
  const isDoubleClick = second.at - first.at < SOON && Math.hypot(second.x - first.x, second.y - first.y) < NEAR;
  const isGone = first.on.getClientRects().length === 0;
  const isNextInList = first.on.closest("li") !== null && second.on.closest("li") !== null;
  return isDoubleClick && isGone && !isNextInList;
}

/** Lets a stray press count for nothing, wherever it lands on the page. */
export function useStrayPress() {
  useEffect(() => {
    let last: Press | null = null;
    let skips = false;
    const onPress = (event: MouseEvent) => {
      const isByKey = event.type === "click" && event.detail === 0;
      if (isByKey || !(event.target instanceof Element)) return;
      const press = { on: event.target, x: event.clientX, y: event.clientY, at: event.timeStamp };
      if (event.type === "pointerdown") skips = last !== null && isStray(last, press);
      if (skips) {
        event.stopPropagation();
        event.preventDefault();
        skips = event.type !== "click";
      } else if (event.type === "click") {
        const taken = event.target.closest(TAKEN);
        last = taken && { ...press, on: taken };
      }
    };
    const types = ["pointerdown", "mousedown", "click"] as const;
    for (const type of types) window.addEventListener(type, onPress, { capture: true });
    return () => {
      for (const type of types) window.removeEventListener(type, onPress, { capture: true });
    };
  }, []);
}
