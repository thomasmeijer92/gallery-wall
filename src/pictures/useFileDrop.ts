import { useEffect, useEffectEvent, useState } from "react";

/**
 * Takes files that land anywhere on the page, and tells whether some are held above it.
 * Left alone, a browser leaves the page to open a file that lands on it.
 */
export function useFileDrop(onDrop: (files: readonly File[]) => void): boolean {
  const [isHeldAbove, setIsHeldAbove] = useState(false);
  const take = useEffectEvent(onDrop);

  useEffect(() => {
    const listening = new AbortController();
    const listen = (type: "dragover" | "dragleave" | "drop", act: (event: DragEvent) => void) =>
      window.addEventListener(type, act, { signal: listening.signal });

    listen("dragover", (event) => {
      if (!holdsFiles(event)) return;
      event.preventDefault();
      setIsHeldAbove(true);
    });
    listen("dragleave", (event) => {
      if (event.relatedTarget === null) setIsHeldAbove(false);
    });
    listen("drop", (event) => {
      if (!holdsFiles(event)) return;
      event.preventDefault();
      setIsHeldAbove(false);
      take([...(event.dataTransfer?.files ?? [])]);
    });
    return () => listening.abort();
  }, []);

  return isHeldAbove;
}

function holdsFiles({ dataTransfer }: DragEvent): boolean {
  return dataTransfer?.types.includes("Files") ?? false;
}
