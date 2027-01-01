import "./field-head.css";

interface FieldHeadProps {
  readonly inputId: string;
  readonly label: string;
  /** Points the input to the hint, so a screen reader reads it with the field. */
  readonly hintId: string;
  /** A few words for when the field could not take what the user typed. */
  readonly hint: string | null;
}

/** The label of a field. A hint sits next to it, so the fields below stay where they are. */
export function FieldHead({ inputId, label, hintId, hint }: FieldHeadProps) {
  return (
    <div className="field-head">
      <label htmlFor={inputId}>{label}</label>
      <span className="field-hint" id={hintId} role="status">
        {hint}
      </span>
    </div>
  );
}
