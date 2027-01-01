import { useRef, useState } from "react";
import "./copy-link.css";

type Copying = "idle" | "done" | "failed";

const SHOWN_FOR = 1800;

interface CopyLinkButtonProps {
  /** The address to hand over, which holds the whole design. */
  readonly link: string;
}

export function CopyLinkButton({ link }: CopyLinkButtonProps) {
  const [copying, setCopying] = useState<Copying>("idle");
  const timer = useRef(0);

  function show(result: "done" | "failed") {
    window.clearTimeout(timer.current);
    setCopying(result);
    if (result === "done") timer.current = window.setTimeout(() => setCopying("idle"), SHOWN_FOR);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      show("done");
    } catch {
      show("failed");
    }
  }

  return (
    <>
      <button className="button button-quiet copy-link" type="button" onClick={() => void copy()}>
        {copying === "done" ? "Gekopieerd" : "Kopieer link"}
      </button>
      <span className="copy-link-status" role="status">
        {copying === "done" && "Link gekopieerd"}
      </span>
      {copying === "failed" && (
        <label className="copy-link-fallback">
          Kopieer de link hieronder
          <input autoFocus readOnly value={link} onFocus={(event) => event.target.select()} />
        </label>
      )}
    </>
  );
}
