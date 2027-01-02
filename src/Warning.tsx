import { CloseIcon } from "./CloseIcon";

interface MessageProps {
  readonly problem: string;
  readonly shown: string;
  readonly onClose: () => void;
}

type WarningProps = MessageProps &
  (
    | { readonly cause: string; readonly onRetry?: never }
    | { readonly cause?: never; readonly onRetry: () => void }
  );

/** Says what went wrong and what you see in its place. It stays until the user closes it. */
export function Warning({ problem, cause, shown, onRetry, onClose }: WarningProps) {
  return (
    <div className="panel-warning" role="status">
      <p>
        {`${cause ? `${problem}, ${cause}` : problem}. Je ziet nu ${shown}.`}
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
