import { useMemo, useState } from "react";
import { Tabs } from "./controls/Tabs";
import type { Hanging } from "./design/design";
import { useSolvedDesign } from "./design/useSolvedDesign";
import { dressFrames, type FrameStyle } from "./look/dress";
import { LayoutControls } from "./panel/LayoutControls";
import { PictureControls } from "./panel/PictureControls";
import { StyleControls } from "./panel/StyleControls";
import { hangPictures } from "./pictures/hangPictures";
import { pinsForPictures } from "./pictures/matchFrames";
import { usePictures } from "./pictures/usePictures";
import { CopyLinkButton } from "./share/CopyLinkButton";
import { useLinkedDesign } from "./share/useLinkedDesign";
import { Stage } from "./Stage";

type PanelTab = "layout" | "style" | "pictures";

const PANEL_TABS = [
  { id: "layout", label: "Indeling" },
  { id: "style", label: "Stijl" },
  { id: "pictures", label: "Foto's" },
] as const satisfies readonly { id: PanelTab; label: string }[];

export function App() {
  const { design, link, setDesign, wasBroken, forget } = useLinkedDesign();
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
        <div className="panel-head">
          <h1 className="panel-title">Gallery wall</h1>
          <CopyLinkButton link={link} />
        </div>
        {wasBroken && (
          <p className="panel-warning" role="status">
            Deze link kon de tool niet lezen. Je ziet het voorbeeld.
            <button className="panel-warning-close" type="button" onClick={forget} aria-label="Melding sluiten">
              <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6 6l8 8M14 6l-8 8" />
              </svg>
            </button>
          </p>
        )}
        <div className="panel-tabs">
          <Tabs label="Instellingen" tabs={PANEL_TABS} selected={tab} onSelect={setTab} controls="settings" />
        </div>
        <div className="settings" id="settings" role="tabpanel" aria-label={labelOf(tab)}>
          {tab === "layout" && (
            <LayoutControls
              design={design}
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
