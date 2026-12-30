import { useLayoutEffect, useRef, useState } from "react";

export interface PixelSize {
  readonly width: number;
  readonly height: number;
}

/** Follows the size of a drawing on the screen. */
export function usePixelSize() {
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<PixelSize>({ width: 1000, height: 750 });

  useLayoutEffect(() => {
    const element = svg.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) setSize({ width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { svg, size };
}
