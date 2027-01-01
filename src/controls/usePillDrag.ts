import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import { isAt, shareOf, valueAt, type Scale } from "./scale";
import { isSideways, isTap, type Travel } from "./touchIntent";

interface PillDragOptions {
  readonly value: number;
  readonly scale: Scale;
  readonly onChange: (value: number) => void;
  readonly input: RefObject<HTMLInputElement | null>;
}

interface Drag {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  /** The finger came down to stop the page that was still gliding, so letting go is no tap. */
  readonly stopsScroll: boolean;
  readonly gripOffset: number;
  /** A finger that may still be on its way to scroll the page. It changes nothing until it goes sideways or lifts. */
  readonly isUndecidedTouch: boolean;
}

/** How the fill travels to a new place. The matching transitions are in pill-slider.css. */
type Motion = "settle" | "track" | "at-once";

const GRAB_RADIUS = 28;
const CATCH_UP = { duration: 140, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
const GLIDE_MS = 100;

/**
 * Lets the fill follow the pointer between two whole steps. The place is written straight to the
 * element, so a drag renders React only when the value changes.
 */
export function usePillDrag({ value, scale, onChange, input }: PillDragOptions) {
  const { min, max, step } = scale;
  const pill = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const mostLabel = useRef<HTMLSpanElement>(null);
  const share = useRef(shareOf(value, scale));
  const drag = useRef<Drag | null>(null);
  const scrolledAt = useRef(-Infinity);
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
    if (isDragging || isAt(share.current, value, { min, max, step })) return;
    draw(shareOf(value, { min, max, step }), pill.current?.dataset.motion === "at-once" ? "at-once" : "settle");
  }, [value, min, max, step, isDragging]);

  useEffect(() => {
    const onScroll = (event: Event) => {
      scrolledAt.current = event.timeStamp;
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", onScroll, { capture: true });
  }, []);

  /** Tells the style sheet where the fill reaches the label of the largest value, so the label is gone by then. */
  useLayoutEffect(() => {
    if (!mostLabel.current || !rail.current) return;
    const observer = new ResizeObserver(() => {
      if (!mostLabel.current || !rail.current?.offsetWidth) return;
      const room = mostLabel.current.offsetLeft - rail.current.offsetLeft;
      const reached = room / rail.current.offsetWidth;
      mostLabel.current.style.setProperty("--reached", String(reached));
    });
    observer.observe(mostLabel.current);
    observer.observe(rail.current);
    return () => observer.disconnect();
  }, []);

  function gripX(): number {
    const box = rail.current?.getBoundingClientRect();
    return box ? box.left + share.current * box.width : 0;
  }

  function follow(clientX: number, { gripOffset }: Drag) {
    const box = rail.current?.getBoundingClientRect();
    if (!box) return;
    const next = Math.min(Math.max((clientX + gripOffset - box.left) / box.width, 0), 1);
    draw(next, "track");
    const reached = valueAt(next, scale);
    if (reached !== value) onChange(reached);
  }

  /** A transition starts over with every move of the pointer, and then it never gets anywhere. */
  function catchUp(clientX: number, grabbed: Drag) {
    if (!pill.current || !mostLabel.current) return;
    const now = getComputedStyle(mostLabel.current);
    const from = Number(now.getPropertyValue("--place")) + Number(now.getPropertyValue("--behind"));
    follow(clientX, grabbed);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    pill.current.animate({ "--behind": [from - share.current, 0] }, CATCH_UP);
  }

  function release() {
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
    mostLabel,
    onKeyDown() {
      setMotion("at-once");
      hideFocusRing(false);
    },
    onBlur() {
      if (!drag.current) setMotion("settle");
      hideFocusRing(false);
    },
    pillProps: {
      style: initialStyle,
      "data-dragging": isDragging || undefined,
      onPointerDown(event: PointerEvent<HTMLDivElement>) {
        if (event.button !== 0 || drag.current || input.current?.disabled) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        hideFocusRing(true);
        input.current?.focus({ preventScroll: true });
        const distance = gripX() - event.clientX;
        const isOnGrip = Math.abs(distance) <= GRAB_RADIUS;
        const isUndecidedTouch = event.pointerType === "touch";
        drag.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          stopsScroll: event.timeStamp - scrolledAt.current < GLIDE_MS,
          gripOffset: isOnGrip ? distance : 0,
          isUndecidedTouch,
        };
        setIsDragging(true);
        if (!isUndecidedTouch) catchUp(event.clientX, drag.current);
      },
      onPointerMove(event: PointerEvent<HTMLDivElement>) {
        if (drag.current?.pointerId !== event.pointerId) return;
        if (drag.current.isUndecidedTouch) {
          if (!isSideways(travelOf(event, drag.current))) return;
          drag.current = { ...drag.current, isUndecidedTouch: false };
          catchUp(event.clientX, drag.current);
        } else follow(event.clientX, drag.current);
      },
      onPointerUp(event: PointerEvent<HTMLDivElement>) {
        if (drag.current?.pointerId !== event.pointerId) return;
        const { isUndecidedTouch, stopsScroll } = drag.current;
        const hasTapped = isUndecidedTouch && !stopsScroll && isTap(travelOf(event, drag.current));
        if (hasTapped) follow(event.clientX, drag.current);
        release();
      },
      onLostPointerCapture(event: PointerEvent<HTMLDivElement>) {
        if (drag.current?.pointerId !== event.pointerId) return;
        release();
      },
    },
  };
}

function travelOf({ clientX, clientY }: PointerEvent, { startX, startY }: Drag): Travel {
  return { x: clientX - startX, y: clientY - startY };
}
