import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import { shareOf, valueAt, type Scale } from "./scale";

interface PillDragOptions {
  readonly value: number;
  readonly scale: Scale;
  readonly onChange: (value: number) => void;
  readonly input: RefObject<HTMLInputElement | null>;
}

interface Drag {
  readonly pointerId: number;
  readonly gripOffset: number;
  readonly startValue: number;
  readonly isUndecidedTouch: boolean;
}

/** How the fill travels to a new place. The matching transitions are in pill-slider.css. */
type Motion = "settle" | "catch-up" | "track" | "at-once";

const GRAB_RADIUS = 28;
const CATCH_UP_MS = 140;

/**
 * Lets the fill follow the pointer between two whole steps. The place is written straight to the
 * element, so a drag renders React only when the value changes.
 */
export function usePillDrag({ value, scale, onChange, input }: PillDragOptions) {
  const { min, max, step } = scale;
  const pill = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const share = useRef(shareOf(value, scale));
  const drag = useRef<Drag | null>(null);
  const catchUp = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [isDragging, setIsDragging] = useState(false);
  const [initialStyle] = useState(() => ({ "--share": share.current }) as CSSProperties);

  function draw(next: number, motion: Motion) {
    share.current = next;
    pill.current?.style.setProperty("--share", String(next));
    setMotion(motion);
  }

  function setMotion(motion: Motion) {
    if (pill.current) pill.current.dataset.motion = motion;
  }

  useLayoutEffect(() => {
    if (isDragging || valueAt(share.current, { min, max, step }) === value) return;
    draw(shareOf(value, { min, max, step }), pill.current?.dataset.motion === "at-once" ? "at-once" : "settle");
  }, [value, min, max, step, isDragging]);

  function gripX(): number {
    const box = rail.current?.getBoundingClientRect();
    return box ? box.left + share.current * box.width : 0;
  }

  function follow(clientX: number, { gripOffset }: Drag) {
    const box = rail.current?.getBoundingClientRect();
    if (!box) return;
    const next = Math.min(Math.max((clientX + gripOffset - box.left) / box.width, 0), 1);
    draw(next, pill.current?.dataset.motion === "track" ? "track" : "catch-up");
    const reached = valueAt(next, scale);
    if (reached !== value) onChange(reached);
  }

  function release() {
    clearTimeout(catchUp.current);
    drag.current = null;
    setMotion("settle");
    setIsDragging(false);
  }

  function hideFocusRing(hidden: boolean) {
    pill.current?.toggleAttribute("data-focus-by-pointer", hidden);
  }

  return {
    pill,
    rail,
    onKeyDown() {
      setMotion("at-once");
      hideFocusRing(false);
    },
    onBlur: () => hideFocusRing(false),
    pillProps: {
      style: initialStyle,
      "data-dragging": isDragging || undefined,
      onPointerDown(event: PointerEvent<HTMLDivElement>) {
        if (event.button !== 0 || drag.current) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        hideFocusRing(true);
        input.current?.focus({ preventScroll: true });
        const distance = gripX() - event.clientX;
        const isOnGrip = Math.abs(distance) <= GRAB_RADIUS;
        const isUndecidedTouch = event.pointerType === "touch";
        drag.current = {
          pointerId: event.pointerId,
          gripOffset: isOnGrip ? distance : 0,
          startValue: value,
          isUndecidedTouch,
        };
        setIsDragging(true);
        setMotion(isOnGrip ? "track" : "catch-up");
        clearTimeout(catchUp.current);
        catchUp.current = setTimeout(() => setMotion("track"), CATCH_UP_MS);
        if (!isUndecidedTouch) follow(event.clientX, drag.current);
      },
      onPointerMove(event: PointerEvent<HTMLDivElement>) {
        if (drag.current?.pointerId !== event.pointerId) return;
        drag.current = { ...drag.current, isUndecidedTouch: false };
        follow(event.clientX, drag.current);
      },
      onPointerUp(event: PointerEvent<HTMLDivElement>) {
        if (drag.current?.pointerId !== event.pointerId) return;
        if (drag.current.isUndecidedTouch) follow(event.clientX, drag.current);
        release();
      },
      onPointerCancel(event: PointerEvent<HTMLDivElement>) {
        if (drag.current?.pointerId !== event.pointerId) return;
        const { startValue } = drag.current;
        release();
        draw(shareOf(startValue, scale), "settle");
        if (startValue !== value) onChange(startValue);
      },
    },
  };
}
