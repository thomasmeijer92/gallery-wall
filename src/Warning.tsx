import type { ReactNode } from "react";
import { CloseIcon } from "./CloseIcon";

interface WarningProps {
  readonly children: ReactNode;
  readonly onRetry?: () => void;
  readonly onClose: () => void;
}

/** Says what went wrong and what you see in its place. It stays until the user closes it. */
export function Warning({ children, onRetry, onClose }: WarningProps) {
  return (
    <div className="panel-warning" role="status">
      <p>
        {children}
        {onRetry && (
          <button className="panel-warning-retry" type="button" onClick={onRetry}>
            Probeer opnieuw
          </button>
        )}
      </p>
      <button className="panel-warning-close" type="button" onClick={onClose} aria-label="Melding sluiten">
        <CloseIcon />
      </button>
    </div>
  );
}
