import { SteadyText } from "../controls/SteadyText";

interface SteadyNoteProps<Text extends string> {
  readonly roomFor: readonly Text[];
  readonly children: NoInfer<Text>;
}

export function SteadyNote<Text extends string>(props: SteadyNoteProps<Text>) {
  return (
    <p className="note">
      <SteadyText {...props} />
    </p>
  );
}
