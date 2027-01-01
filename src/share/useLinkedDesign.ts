import { useCallback, useEffect, useRef, useState, type SetStateAction } from "react";
import { EXAMPLE_DESIGN, type Design } from "../design/design";
import { clampDesign } from "../design/limits";
import { decodeDesign, encodeDesign } from "./designLink";

/** Long enough to hold back a slider that is still moving, short enough that the address keeps up with the page. */
const WRITE_AFTER = 250;

interface LinkedDesign {
  readonly design: Design;
  /** The address of the page with this design in it, even while the address bar is still catching up. */
  readonly link: string;
  readonly setDesign: (update: SetStateAction<Design>) => void;
  /** True while the page shows the example because the link that opened it could not be read. */
  readonly wasBroken: boolean;
  readonly forget: () => void;
}

interface Opened {
  readonly design: Design;
  readonly wasBroken: boolean;
}

/** Keeps the design in the address of the page, so a visitor can keep one or send it on. Nothing goes to a server. */
export function useLinkedDesign(): LinkedDesign {
  const [opened, setOpened] = useState(readHash);
  const text = encodeDesign(opened.design);
  /** The text the address stands for. A link the tool could not read counts as read, so it is never written over. */
  const written = useRef<string | null>(null);
  written.current ??= text;

  const setDesign = useCallback((update: SetStateAction<Design>) => {
    setOpened(({ design, wasBroken }) => ({
      design: clampDesign(typeof update === "function" ? update(design) : update),
      wasBroken,
    }));
  }, []);

  useEffect(() => {
    if (text === written.current) return;
    const timer = window.setTimeout(() => {
      written.current = text;
      window.history.replaceState(null, "", `#${text}`);
    }, WRITE_AFTER);
    return () => window.clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    const onOtherLink = () => {
      const arrived = window.location.hash.slice(1);
      if (arrived === "" || arrived === written.current) return;
      const next = designIn(arrived);
      written.current = next.wasBroken ? encodeDesign(next.design) : arrived;
      setOpened(next);
    };
    window.addEventListener("hashchange", onOtherLink);
    return () => window.removeEventListener("hashchange", onOtherLink);
  }, []);

  const forget = useCallback(() => setOpened((old) => (old.wasBroken ? { ...old, wasBroken: false } : old)), []);
  return {
    design: opened.design,
    link: addressWith(text),
    setDesign,
    wasBroken: opened.wasBroken,
    forget,
  };
}

function addressWith(text: string): string {
  const address = new URL(window.location.href);
  address.hash = text;
  return address.href;
}

function readHash(): Opened {
  const text = window.location.hash.slice(1);
  return text === "" ? { design: EXAMPLE_DESIGN, wasBroken: false } : designIn(text);
}

function designIn(text: string): Opened {
  const design = decodeDesign(text);
  return design === null ? { design: EXAMPLE_DESIGN, wasBroken: true } : { design, wasBroken: false };
}
