import { useMemo, useState } from "react";
import { Tabs } from "./controls/Tabs";
import { EXAMPLE_DESIGN, type Hanging } from "./design/design";
import { useSolvedDesign } from "./design/useSolvedDesign";
import { dressFrames, type FrameStyle } from "./look/dress";
import { LayoutControls } from "./panel/LayoutControls";
import { PictureControls } from "./panel/PictureControls";
import { StyleControls } from "./panel/StyleControls";
import { hangPictures } from "./pictures/hangPictures";
import { pinsForPictures } from "./pictures/matchFrames";
import { usePictures } from "./pictures/usePictures";
import { Stage } from "./Stage";

type PanelTab = "layout" | "style" | "pictures";

const PANEL_TABS = [
  { id: "layout", label: "Indeling" },
  { id: "style", label: "Stijl" },
  { id: "pictures", label: "Foto's" },
] as const satisfies readonly { id: PanelTab; label: string }[];

export function App() {
  const [design, setDesign] = useState(EXAMPLE_DESIGN);
  const [tab, setTab] = useState<PanelTab>("layout");
  const { shown, layout, isUpToDate } = useSolvedDesign(design);
  const outfits = useMemo(() => dressFrames(layout?.frames ?? [], shown.look.frames), [layout, shown.look.frames]);
  const pictures = usePictures();
  const hung = useMemo(
    () => hangPictures(layout?.frames ?? [], pictures.pictures, pictures.seed),
    [layout, pictures.pictures, pictures.seed],
  );
  const matchingPins = pinsForPictures(layout, design.hanging.pins, pictures.pictures.length);

  const changeHanging = (change: Partial<Hanging>) =>
    setDesign((old) => ({ ...old, hanging: { ...old.hanging, ...change } }));
  const changeFrames = (frames: FrameStyle) => setDesign((old) => ({ ...old, look: { ...old.look, frames } }));

  return (
    <div className="app">
      <Stage
        design={shown}
        layout={layout}
        outfits={outfits}
        pictures={hung}
        onShuffle={() => changeHanging({ seed: design.hanging.seed + 1 })}
      />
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
          {tab === "pictures" && (
            <PictureControls
              pictures={pictures}
              hanging={hung.size}
              onMatchFrames={matchingPins && (() => changeHanging({ pins: matchingPins }))}
            />
          )}
        </div>
      </aside>
    </div>
  );
}

function labelOf(tab: PanelTab): string {
  return PANEL_TABS.find(({ id }) => id === tab)?.label ?? "";
}
