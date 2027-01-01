interface SteadyNoteProps {
  /** The longest texts that can come here. The note keeps room for each, so that nothing moves when its text changes. */
  readonly roomFor: readonly string[];
  readonly children: string;
}

export function SteadyNote({ roomFor, children }: SteadyNoteProps) {
  return (
    <p className="note steady-note">
      <span>{children}</span>
      {roomFor.map((text) => (
        <span key={text} data-text={text} aria-hidden="true" />
      ))}
    </p>
  );
}
