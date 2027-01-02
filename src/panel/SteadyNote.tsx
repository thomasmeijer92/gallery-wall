import type { ComponentProps } from "react";
import { SteadyText } from "../controls/SteadyText";

export function SteadyNote(props: ComponentProps<typeof SteadyText>) {
  return (
    <p className="note">
      <SteadyText {...props} />
    </p>
  );
}
