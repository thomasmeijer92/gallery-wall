import { useMemo, useRef, useState } from "react";
import { canDrawRoom } from "./canDrawRoom";
import { labelOf, Tabs } from "./controls/Tabs";
import type { Look, Wishes } from "./design/design";
import { setMeasurement } from "./design/limits";
import { useSolvedDesign } from "./design/useSolvedDesign";
import { fitsOnlyOwned } from "./layout/solve";
import { dressFrames } from "./look/dress";
import { LayoutControls } from "./panel/LayoutControls";
import { PictureControls } from "./panel/PictureControls";
import { RoomColours } from "./panel/RoomColours";
import { RoomControls } from "./panel/RoomControls";
import { StyleControls } from "./panel/StyleControls";
import { useShuffle } from "./panel/useShuffle";
import { useTabStart } from "./panel/useTabStart";
import { PlanDialog } from "./plan/PlanDialog";
import { hangPictures, nextDivision } from "./pictures/hangPictures";
import { matchFrames } from "./pictures/matchFrames";
import { useFileDrop } from "./pictures/useFileDrop";
import { usePictures } from "./pictures/usePictures";
import { CopyLinkButton } from "./share/CopyLinkButton";
import { useLinkedDesign } from "./share/useLinkedDesign";
import { usePlace } from "./share/usePlace";
import { Stage } from "./Stage";
import { useStrayPress } from "./useStrayPress";
import { Warning } from "./Warning";

type PanelTab = "layout" | "style" | "pictures" | "room";

const PANEL_TABS = [
  { id: "layout", label: "Indeling" },
  { id: "style", label: "Stijl" },
  { id: "pictures", label: "Foto’s" },
  { id: "room", label: "Maten" },
] as const satisfies readonly { id: PanelTab; label: string }[];

export function App() {
  useStrayPress();
  const { design, wished, link, setDesign, wasBroken, forget } = useLinkedDesign();
  const [tab, setTab] = usePlace<PanelTab>("tab", PANEL_TABS, () => "layout");
  const { panel, bar, content } = useTabStart(tab);
  const [undo, setUndo] = useState<Wishes | null>(null);
  const { shown, layout, isUpToDate } = useSolvedDesign(design);
  const outfits = useMemo(() => dressFrames(layout?.frames ?? [], shown.look.frames), [layout, shown.look.frames]);
  const pictures = usePictures();
  const hung = useMemo(
    () => hangPictures(layout?.frames ?? [], pictures.pictures, pictures.division),
    [layout, pictures.pictures, pictures.division],
  );
  const match = matchFrames(layout, design.hanging, pictures.expectedCount);
  const isReceiving = useFileDrop((files) => {
    pictures.add(files);
    setTab("pictures");
  });

  const [room, setRoom] = useState<"works" | "failed" | "impossible">(() => (canDrawRoom() ? "works" : "impossible"));
  const [isRoomNewsClosed, setRoomNewsClosed] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const focusTitle = () => title.current?.focus({ preventScroll: true });
  const close = (hide: () => void) => () => {
    hide();
    focusTitle();
  };
  /** The tabs above the picture go away with the room, also while the keyboard is on one of them. */
  const loseRoom = () => {
    if (document.activeElement?.closest("main [role=tablist]")) focusTitle();
    setRoom("failed");
  };

  const changeHanging = (change: Partial<Wishes["hanging"]>) =>
    setDesign((old) => ({ ...old, hanging: { ...old.hanging, ...change } }));
  const shuffle = useShuffle(layout, isUpToDate, () =>
    setDesign((old) => ({ ...old, hanging: { ...old.hanging, seed: old.hanging.seed + 1 } })),
  );
  const changeLook = (change: Partial<Look>) => setDesign((old) => ({ ...old, look: { ...old.look, ...change } }));

  return (
    <div className="app">
      <Stage
        design={shown}
        layout={layout}
        outfits={outfits}
        pictures={hung}
        isReceiving={isReceiving}
        hasRoom={room === "works"}
        onRoomFail={loseRoom}
        onShuffle={shuffle}
      >
        {room === "failed" && !isRoomNewsClosed && (
          <Warning
            problem="De kamer kon niet laden"
            shown="het vooraanzicht"
            onRetry={() => window.location.reload()}
            onClose={close(() => setRoomNewsClosed(true))}
          />
        )}
        {room === "impossible" && !isRoomNewsClosed && (
          <Warning
            problem="Deze browser kan de kamer niet tekenen"
            cause="misschien staat 3D uit"
            shown="het vooraanzicht"
            onClose={close(() => setRoomNewsClosed(true))}
          />
        )}
      </Stage>
      <aside className="panel" ref={panel}>
        <div className="panel-head">
          <h1 className="panel-title" ref={title} tabIndex={-1}>Gallery wall</h1>
          <CopyLinkButton link={link} />
        </div>
        {wasBroken && (
          <Warning
            problem="Deze link werkt niet"
            cause="misschien mist er een stuk"
            shown="het voorbeeld"
            onClose={close(forget)}
          />
        )}
        <div className="panel-body">
          <div className="panel-tabs" ref={bar}>
            <Tabs label="Instellingen" tabs={PANEL_TABS} selected={tab} onSelect={setTab} controls="settings" />
          </div>
          <div ref={content} className="settings" id="settings" role="tabpanel" aria-label={labelOf(PANEL_TABS, tab)}>
            {tab === "layout" && (
              <LayoutControls design={design} shown={shown} layout={layout} onChange={changeHanging} />
            )}
            {tab === "style" && (
              <>
                <StyleControls
                  style={design.look.frames}
                  frames={layout?.frames ?? []}
                  hasOwned={design.hanging.owned.count > 0}
                  onChange={(frames) => changeLook({ frames })}
                />
                <RoomColours look={design.look} onChange={changeLook} />
              </>
            )}
            {tab === "pictures" && (
              <PictureControls
                pictures={pictures}
                hanging={hung.size}
                match={match}
                onMatchFrames={() => match && changeHanging(match.wishes)}
                onDivide={() =>
                  pictures.divide(nextDivision(layout?.frames ?? [], pictures.pictures, pictures.division))
                }
              />
            )}
            {tab === "room" && (
              <RoomControls
                design={design}
                wished={wished}
                fitsOnlyOwned={layout !== null && fitsOnlyOwned(layout)}
                onChange={setDesign}
                undo={undo}
                onUndoChange={setUndo}
              />
            )}
          </div>
          <PlanDialog
            design={shown}
            layout={layout}
            outfits={outfits}
            wishedHook={wished.hanging.hook}
            onHook={(hook) => setDesign((old) => setMeasurement(old, "hook", hook))}
          />
        </div>
      </aside>
    </div>
  );
}
