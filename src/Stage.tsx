import { lazy, Suspense, useState } from "react";
import { Boundary } from "./Boundary";
import { labelOf, Tabs } from "./controls/Tabs";
import type { Design } from "./design/design";
import { FrontView } from "./front/FrontView";
import type { Layout } from "./layout/solve";
import { Loading } from "./Loading";
import type { Outfit } from "./look/dress";
import type { Picture } from "./pictures/picture";
import { usePlace } from "./share/usePlace";
import { ShuffleIcon } from "./ShuffleIcon";

const RoomView = lazy(() => import("./room/RoomView"));

type View = "room" | "front";

const VIEWS = [
  { id: "room", label: "Kamer" },
  { id: "front", label: "Vooraanzicht" },
] as const satisfies readonly { id: View; label: string }[];

interface StageProps {
  readonly design: Design;
  readonly layout: Layout | null;
  readonly outfits: ReadonlyMap<string, Outfit>;
  /** The picture that hangs in a frame, by frame id. The others keep their motif. */
  readonly pictures: ReadonlyMap<string, Picture>;
  /** True while the visitor holds photos above the page. */
  readonly isReceiving: boolean;
  /** The front view takes over when the room breaks. */
  readonly onRoomFail: () => void;
  readonly onShuffle: () => void;
}

export function Stage({ design, layout, outfits, pictures, isReceiving, onRoomFail, onShuffle }: StageProps) {
  const [hasRoom, setHasRoom] = useState(() => canDrawRoom());
  const [wanted, setWanted] = usePlace<View>("view", VIEWS, () => (canDrawRoom(QUICKLY) ? "room" : "front"));
  const [hasSeenRoom, setHasSeenRoom] = useState(wanted === "room");
  const view = hasRoom ? wanted : "front";

  const giveUpRoom = () => {
    setHasRoom(false);
    onRoomFail();
  };

  const shuffleLabel = layout?.hasOthers ? "Andere indeling" : "Enige indeling";

  const show = (next: View) => {
    setWanted(next);
    if (next === "room") setHasSeenRoom(true);
  };

  return (
    <main className="stage">
      <div className="stage-view" data-view={view}>
        <div id="view" role={hasRoom ? "tabpanel" : undefined} aria-label={hasRoom ? labelOf(VIEWS, view) : undefined}>
          {hasRoom && hasSeenRoom && (
            <div className="stage-picture" hidden={view !== "room"}>
              <Boundary onFail={giveUpRoom}>
                <Suspense fallback={<Loading />}>
                  <RoomView
                    design={design}
                    layout={layout}
                    outfits={outfits}
                    pictures={pictures}
                    isShown={view === "room"}
                  />
                </Suspense>
              </Boundary>
            </div>
          )}
          {view === "front" && (
            <div className="stage-picture">
              <FrontView design={design} layout={layout} outfits={outfits} pictures={pictures} />
            </div>
          )}
        </div>
        {!layout && (
          <p className="stage-note" role="status">
            Je lijsten passen hier niet. Geef ze meer plek bij Maten of hang ze lager boven het bedje.
          </p>
        )}
        {isReceiving && <p className="stage-drop">Laat los om je foto’s op te hangen</p>}
        <div className="stage-bar">
          {hasRoom && <Tabs label="Weergave" tabs={VIEWS} selected={view} onSelect={show} controls="view" />}
          {layout && (
            <button
              className="button stage-shuffle"
              type="button"
              aria-label={shuffleLabel}
              aria-disabled={!layout.hasOthers}
              onClick={layout.hasOthers ? onShuffle : undefined}
            >
              <ShuffleIcon />
              <span>{shuffleLabel}</span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

/** Without a graphics card one picture of the room takes a second. Then it only opens when someone asks for it. */
const QUICKLY: WebGLContextAttributes = { failIfMajorPerformanceCaveat: true };

function canDrawRoom(demands?: WebGLContextAttributes): boolean {
  const context = document.createElement("canvas").getContext("webgl2", demands);
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}
