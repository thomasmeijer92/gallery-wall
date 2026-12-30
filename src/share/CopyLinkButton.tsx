import { useEffect, useState } from "react";
import "./copy-link.css";

type Copying = "idle" | "done" | "failed";

const SHOWN_FOR = 1800;

interface CopyLinkButtonProps {
  /** The address to hand over, which holds the whole design. */
  readonly link: string;
}

export function CopyLinkButton({ link }: CopyLinkButtonProps) {
  const [copying, setCopying] = useState<Copying>("idle");

  useEffect(() => {
    if (copying !== "done") return;
    const timer = window.setTimeout(() => setCopying("idle"), SHOWN_FOR);
    return () => window.clearTimeout(timer);
  }, [copying]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopying("done");
    } catch {
      setCopying("failed");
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
