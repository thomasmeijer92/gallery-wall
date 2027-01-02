import { lazy, Suspense, useState, type ReactNode } from "react";
import { Boundary } from "./Boundary";
import { canDrawRoom } from "./canDrawRoom";
import { SteadyText } from "./controls/SteadyText";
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

const OTHERS = "Andere indeling";

interface StageProps {
  readonly design: Design;
  readonly layout: Layout | null;
  readonly outfits: ReadonlyMap<string, Outfit>;
  /** The picture that hangs in a frame, by frame id. The others keep their motif. */
  readonly pictures: ReadonlyMap<string, Picture>;
  /** True while the visitor holds photos above the page. */
  readonly isReceiving: boolean;
  /** Without a room the front view takes over. */
  readonly hasRoom: boolean;
  readonly onRoomFail: () => void;
  readonly onShuffle: () => void;
  readonly children: ReactNode;
}

export function Stage({
  design,
  layout,
  outfits,
  pictures,
  isReceiving,
  hasRoom,
  onRoomFail,
  onShuffle,
  children,
}: StageProps) {
  const [wanted, setWanted] = usePlace<View>("view", VIEWS, () => (canDrawRoom(QUICKLY) ? "room" : "front"));
  const [hasSeenRoom, setHasSeenRoom] = useState(wanted === "room");
  const view = hasRoom ? wanted : "front";

  const shuffleLabel = layout?.hasOthers ? OTHERS : "Enige indeling";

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
              <Boundary onFail={onRoomFail}>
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
          {layout && children}
          {layout && (
            <button
              className="button stage-shuffle"
              type="button"
              aria-label={shuffleLabel}
              aria-disabled={!layout.hasOthers}
              onClick={layout.hasOthers ? onShuffle : undefined}
            >
              <ShuffleIcon />
              <SteadyText roomFor={[OTHERS]}>{shuffleLabel}</SteadyText>
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

/** Without a graphics card one picture of the room takes a second. Then it only opens when someone asks for it. */
const QUICKLY: WebGLContextAttributes = { failIfMajorPerformanceCaveat: true };
