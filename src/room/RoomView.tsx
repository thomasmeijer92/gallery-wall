import { Canvas, useThree } from "@react-three/fiber";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { NeutralToneMapping, PCFShadowMap } from "three";
import { describeWall } from "../design/describeWall";
import { centreOf, undersideOf, type Design } from "../design/design";
import type { Layout } from "../layout/solve";
import { Loading } from "../Loading";
import type { Outfit } from "../look/dress";
import type { Picture } from "../pictures/picture";
import { newSurroundings } from "./finishes";
import { HangingFrame } from "./HangingFrame";
import { Outdoors } from "./Outdoors";
import { paintTextures } from "./paint";
import { sharpnessOn } from "./photo";
import { PhotoCamera } from "./PhotoCamera";
import { StillRoom } from "./StillRoom";
import { useLitRoom } from "./useLitRoom";

interface RoomViewProps {
  readonly design: Design;
  readonly layout: Layout | null;
  readonly outfits: ReadonlyMap<string, Outfit>;
  readonly pictures: ReadonlyMap<string, Picture>;
  /** The room stands still while another view is in front of it. */
  readonly isShown: boolean;
}

/** Milliseconds for the browser to give a lost graphics card back. After that a new canvas asks for one. */
const PATIENCE = 5000;

/** The room as a photo from one fixed place. One unit in the scene is one centimetre. */
function RoomView({ design, layout, outfits, pictures, isShown }: RoomViewProps) {
  const [isLit, setLit] = useState(false);
  const [isLost, setLost] = useState(false);
  const [restarts, setRestarts] = useState(0);
  const [wasShown, setWasShown] = useState(isShown);
  const [still, setStill] = useState(layout);
  if (wasShown !== isShown || (!isLit && still !== layout)) {
    setWasShown(isShown);
    setStill(layout);
  }

  const showLight = useCallback(() => setLit(true), []);
  const hideLight = useCallback(() => {
    setLit(false);
    setLost(true);
  }, []);

  /** The painted textures only exist on the graphics card, so they are gone when the browser takes it away. */
  const startAgain = useCallback(() => {
    setLost(false);
    setRestarts((count) => count + 1);
  }, []);

  useEffect(() => {
    if (!isLost) return;
    const patience = setTimeout(startAgain, PATIENCE);
    return () => clearTimeout(patience);
  }, [isLost, startAgain]);

  return (
    <>
      <Canvas
        key={restarts}
        className="room-view"
        data-lit={isLit || undefined}
        frameloop={isShown ? "demand" : "never"}
        shadows={{ type: PCFShadowMap }}
        dpr={sharpnessOn(screen)}
        camera={{ manual: true, position: [0, 0, 100], rotation: [0, 0, 0] }}
        gl={{ toneMapping: NeutralToneMapping }}
        role="img"
        aria-label={`De kamer ${describeWall(layout, undersideOf(design.room, design.hanging), pictures.size)}`}
      >
        <GraphicsCard onLost={hideLight} onBack={startAgain} />
        <Scene
          design={design}
          layout={layout}
          isStill={layout === still}
          outfits={outfits}
          pictures={pictures}
          onLit={showLight}
        />
      </Canvas>
      {!isLit && <Loading />}
    </>
  );
}

const staysOutOfView = (before: RoomViewProps, now: RoomViewProps) => !before.isShown && !now.isShown;

export default memo(RoomView, staysOutOfView);

interface GraphicsCardProps {
  readonly onLost: () => void;
  readonly onBack: () => void;
}

/** Tells when the browser takes the graphics card away and when it gives it back. */
function GraphicsCard({ onLost, onBack }: GraphicsCardProps) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onBack);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onBack);
    };
  }, [canvas, onLost, onBack]);
  return null;
}

interface SceneProps extends Omit<RoomViewProps, "isShown"> {
  readonly isStill: boolean;
  readonly onLit: () => void;
}

function Scene({ design: { room: wanted, hanging, look }, layout, isStill, outfits, pictures, onLit }: SceneProps) {
  const renderer = useThree((state) => state.gl);
  const textures = useMemo(() => paintTextures(renderer), [renderer]);
  const surroundings = useMemo(newSurroundings, []);
  const lit = useLitRoom(wanted, look.wall, surroundings);
  const isLit = lit !== null;

  useEffect(() => {
    if (isLit) onLit();
  }, [isLit, onLit]);

  if (!lit) return null;
  const { room, model } = lit;
  const centre = centreOf(room);
  return (
    <>
      <PhotoCamera room={room} />
      <Outdoors room={room} surroundings={surroundings} />
      <StillRoom model={model} look={look} textures={textures} surroundings={surroundings} />
      <group position={[centre, undersideOf(room, hanging), 0]}>
        {layout?.frames.map((frame) => {
          const outfit = outfits.get(frame.id);
          const picture = pictures.get(frame.id) ?? null;
          const shared = { x: frame.x - layout.width / 2, centre, isStill, textures, surroundings };
          return outfit && <HangingFrame key={frame.id} frame={frame} outfit={outfit} picture={picture} {...shared} />;
        })}
      </group>
    </>
  );
}
