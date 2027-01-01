import { useMemo, useState } from "react";
import { Tabs } from "./controls/Tabs";
import { EXAMPLE_DESIGN, type Hanging } from "./design/design";
import { useSolvedDesign } from "./design/useSolvedDesign";
import { FrontView } from "./front/FrontView";
import { dressFrames, type FrameStyle } from "./look/dress";
import { LayoutControls } from "./panel/LayoutControls";
import { StyleControls } from "./panel/StyleControls";
import { ShuffleIcon } from "./ShuffleIcon";

type PanelTab = "layout" | "style";

const PANEL_TABS = [
  { id: "layout", label: "Indeling" },
  { id: "style", label: "Stijl" },
] as const satisfies readonly { id: PanelTab; label: string }[];

export function App() {
  const [design, setDesign] = useState(EXAMPLE_DESIGN);
  const [tab, setTab] = useState<PanelTab>("layout");
  const { shown, layout, isUpToDate } = useSolvedDesign(design);
  const outfits = useMemo(() => dressFrames(layout?.frames ?? [], shown.look.frames), [layout, shown.look.frames]);

  const changeHanging = (change: Partial<Hanging>) =>
    setDesign((old) => ({ ...old, hanging: { ...old.hanging, ...change } }));
  const changeFrames = (frames: FrameStyle) => setDesign((old) => ({ ...old, look: { ...old.look, frames } }));

  return (
    <div className="app">
      <main className="stage">
        <div className="stage-view">
          <FrontView design={shown} layout={layout} outfits={outfits} />
          {layout ? (
            <div className="stage-bar">
              <button
                className="button"
                type="button"
                onClick={() => changeHanging({ seed: design.hanging.seed + 1 })}
              >
                <ShuffleIcon />
                Andere indeling
              </button>
            </div>
          ) : (
            <p className="stage-note" role="status">
              De lijsten die je al hebt passen hier niet. Geef de muur meer ruimte of hang ze lager boven het bedje.
            </p>
          )}
        </div>
      </main>
      <aside className="panel">
        <h1 className="panel-title">Gallery wall</h1>
        <div className="panel-tabs">
          <Tabs label="Instellingen" tabs={PANEL_TABS} selected={tab} onSelect={setTab} controls="settings" />
        </div>
        <div className="settings" id="settings" role="tabpanel" aria-label={labelOf(tab)}>
          {tab === "layout" && (
            <LayoutControls
              room={design.room}
              hanging={design.hanging}
              layout={layout}
              isUpToDate={isUpToDate}
              onChange={changeHanging}
            />
          )}
          {tab === "style" && <StyleControls style={design.look.frames} onChange={changeFrames} />}
        </div>
      </aside>
    </div>
  );
}

function labelOf(tab: PanelTab): string {
  return PANEL_TABS.find(({ id }) => id === tab)?.label ?? "";
}
