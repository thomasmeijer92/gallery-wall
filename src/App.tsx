import { useDeferredValue, useMemo, useState } from "react";
import { EXAMPLE_DESIGN, layoutRequestFor, type Hanging } from "./design/design";
import { FrontView } from "./front/FrontView";
import { solveLayout } from "./layout/solve";
import { LayoutControls } from "./panel/LayoutControls";
import { ShuffleIcon } from "./ShuffleIcon";

export function App() {
  const [design, setDesign] = useState(EXAMPLE_DESIGN);
  const shown = useDeferredValue(design);
  const layout = useMemo(
    () => solveLayout(layoutRequestFor(shown.room, shown.hanging)),
    [shown.room, shown.hanging],
  );

  const changeHanging = (change: Partial<Hanging>) =>
    setDesign((old) => ({ ...old, hanging: { ...old.hanging, ...change } }));

  return (
    <div className="app">
      <main className="stage">
        <FrontView design={shown} layout={layout} />
        {layout ? (
          <div className="stage-bar">
            <button className="button" type="button" onClick={() => changeHanging({ seed: design.hanging.seed + 1 })}>
              <ShuffleIcon />
              Andere indeling
            </button>
          </div>
        ) : (
          <p className="stage-note" role="status">
            De lijsten die je al hebt passen hier niet. Geef de muur meer ruimte of hang ze lager boven het bedje.
          </p>
        )}
      </main>
      <aside className="panel">
        <h1 className="panel-title">Gallery wall</h1>
        <LayoutControls
          room={design.room}
          hanging={design.hanging}
          layout={layout}
          isUpToDate={shown.hanging === design.hanging}
          onChange={changeHanging}
        />
      </aside>
    </div>
  );
}
