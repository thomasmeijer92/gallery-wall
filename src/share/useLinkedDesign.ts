import { useCallback, useEffect, useRef, useState, type SetStateAction } from "react";
import { EXAMPLE_DESIGN, type Design, type SettledDesign, type Wishes } from "../design/design";
import { clampDesign } from "../design/limits";
import { settleWishes } from "../design/wishes";
import { decodeDesign, encodeDesign } from "./designLink";
import { replaceAddress } from "./replaceAddress";

/** Long enough to hold back a slider that is still moving, short enough that the address keeps up with the page. */
const WRITE_AFTER = 250;

interface LinkedDesign {
  readonly design: SettledDesign;
  readonly wished: Wishes;
  /** The address of the page with this design in it, even while the address bar is still catching up. */
  readonly link: string;
  readonly setDesign: (update: SetStateAction<Wishes>) => void;
  /** True while the page shows the example because the link that opened it could not be read. */
  readonly wasBroken: boolean;
  readonly forget: () => void;
}

interface Opened {
  readonly design: SettledDesign;
  readonly wished: Wishes;
  readonly wasBroken: boolean;
}

/** Keeps the design in the address of the page, so a visitor can keep one or send it on. Nothing goes to a server. */
export function useLinkedDesign(): LinkedDesign {
  const [opened, setOpened] = useState(readHash);
  const text = encodeDesign(opened.design);
  /** The text the address stands for. A link the tool could not read stays until the visitor changes something. */
  const written = useRef<string | null>(null);
  written.current ??= text;

  const setDesign = useCallback((update: SetStateAction<Wishes>) => {
    setOpened((old) => {
      const wished = typeof update === "function" ? update(old.wished) : update;
      return { design: settleWishes(wished, old.design), wished, wasBroken: old.wasBroken };
    });
  }, []);

  useEffect(() => {
    if (text === written.current) return;
    const timer = window.setTimeout(() => {
      written.current = text;
      replaceAddress(`#${text}`);
    }, WRITE_AFTER);
    return () => window.clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    const onOtherLink = () => {
      const arrived = window.location.hash.slice(1);
      const next = readHash();
      written.current = arrived === "" || next.wasBroken ? encodeDesign(next.design) : arrived;
      setOpened(next);
    };
    window.addEventListener("hashchange", onOtherLink);
    return () => window.removeEventListener("hashchange", onOtherLink);
  }, []);

  const forget = useCallback(() => setOpened((old) => (old.wasBroken ? { ...old, wasBroken: false } : old)), []);
  return {
    design: opened.design,
    wished: opened.wished,
    link: addressWith(text),
    setDesign,
    wasBroken: opened.wasBroken,
    forget,
  };
}

/** Leaves out which tab and view are open. The device that opens the link knows best what to start with. */
function addressWith(text: string): string {
  const address = new URL(window.location.href);
  address.search = "";
  address.hash = text;
  return address.href;
}

function readHash(): Opened {
  const text = window.location.hash.slice(1);
  if (text === "") return asGiven(EXAMPLE_DESIGN);
  const design = decodeDesign(text);
  return design === null ? { ...asGiven(EXAMPLE_DESIGN), wasBroken: true } : asGiven(design);
}

function asGiven(design: Design): Opened {
  return { design: clampDesign(design), wished: design, wasBroken: false };
}
