import "./lock-button.css";

interface LockButtonProps {
  readonly subject: string;
  readonly isLocked: boolean;
  readonly onToggle: () => void;
}

/** Shows who chooses a value: the user (locked) or the tool (free). */
export function LockButton({ subject, isLocked, onToggle }: LockButtonProps) {
  const state = isLocked ? "vast" : "vrij";
  return (
    <button
      type="button"
      className="lock"
      aria-pressed={isLocked}
      aria-label={`${subject} vastzetten, nu ${state}`}
      title={isLocked ? "Laat de tool dit kiezen" : "Zet dit vast"}
      onClick={onToggle}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path className="lock-shackle" d="M5 7.5V5a3 3 0 0 1 6 0v2.5" />
        <rect className="lock-body" x="3" y="7" width="10" height="7" rx="2" />
      </svg>
      <span className="steady" aria-hidden="true">
        <span>{state}</span>
        <span data-text="vast" />
      </span>
    </button>
  );
}
