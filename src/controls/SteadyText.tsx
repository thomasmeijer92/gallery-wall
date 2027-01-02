interface SteadyTextProps {
  /** The longest texts that can come here. There is room for each, so that nothing moves when the text changes. */
  readonly roomFor: readonly string[];
  readonly children: string;
}

export function SteadyText({ roomFor, children }: SteadyTextProps) {
  return (
    <span className="steady">
      <span>{children}</span>
      {roomFor.map((text) => (
        <span key={text} data-text={text} aria-hidden="true" />
      ))}
    </span>
  );
}
