import { useLayoutEffect, useRef, useState } from "react";

/** Keeps lines and labels the same size on screen, however far a drawing of `width` by `height` cm is scaled down. */
export function useCmPerPixel(width: number, height: number) {
  const svg = useRef<SVGSVGElement>(null);
  const [cmPerPixel, setCmPerPixel] = useState(0.4);

  useLayoutEffect(() => {
    const element = svg.current;
    if (!element) return;
    const measure = () => {
      const box = element.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) setCmPerPixel(Math.max(width / box.width, height / box.height));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [width, height]);

  return { svg, cmPerPixel };
}
