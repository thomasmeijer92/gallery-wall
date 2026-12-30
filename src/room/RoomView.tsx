import { Canvas, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useState } from "react";
import { NeutralToneMapping, PCFShadowMap } from "three";
import type { Design } from "../design/design";
import { Loading } from "../Loading";
import { newSurroundings } from "./finishes";
import { Outdoors } from "./Outdoors";
import { paintTextures } from "./paint";
import { PhotoCamera } from "./PhotoCamera";
import { StillRoom } from "./StillRoom";
import { useLitRoom } from "./useLitRoom";

interface RoomViewProps {
  readonly design: Design;
  /** The room stands still while another view is in front of it. */
  readonly isShown: boolean;
}

/** The room as a photo from one fixed place. One unit in the scene is one centimetre. */
export default function RoomView({ design, isShown }: RoomViewProps) {
  const [isLit, setLit] = useState(false);
  const [restarts, setRestarts] = useState(0);
  const showLight = useCallback(() => setLit(true), []);

  /** The painted textures only exist on the graphics card, so they are gone when the browser takes it away. */
  const startAgain = () => {
    setLit(false);
    setRestarts((count) => count + 1);
  };

  return (
    <>
      <Canvas
        key={restarts}
        className="room-view"
        data-lit={isLit || undefined}
        frameloop={isShown ? "demand" : "never"}
        shadows={{ type: PCFShadowMap }}
        dpr={[1.5, 2]}
        camera={{ manual: true, position: [0, 0, 100], rotation: [0, 0, 0] }}
        gl={{ toneMapping: NeutralToneMapping }}
        onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextrestored", startAgain)}
        role="img"
        aria-label="De kamer met de muur voor je lijsten"
      >
        <Scene design={design} onLit={showLight} />
      </Canvas>
      {!isLit && <Loading />}
    </>
  );
}

interface SceneProps extends Omit<RoomViewProps, "isShown"> {
  readonly onLit: () => void;
}

function Scene({ design: { room: wanted, look }, onLit }: SceneProps) {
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
  return (
    <>
      <PhotoCamera room={room} />
      <Outdoors room={room} surroundings={surroundings} />
      <StillRoom model={model} look={look} textures={textures} surroundings={surroundings} />
    </>
  );
}
