import type { VillageLook } from "../session/villages";
import { Canvas } from "@react-three/fiber";
import type { Ref } from "react";
import { lazy, Suspense, useCallback, useState } from "react";
import type { NodeId } from "../board/board";
import type { GameView, Player, PlayerId, Routes } from "../engine";
import { actors, isActive, isSurvivor, mapOf, scentSteps, survivors, viral } from "../engine";
import { useSettings } from "../ui/settings";
import { actsFor } from "./acts";
import { Lights, Motes, Rain } from "./Atmosphere";

import { AutoQuality } from "./AutoQuality";
import type { BadgeKind } from "./Badge";
import { Bats } from "./Bats";
import { Bursts } from "./Bursts";
import { Doors } from "./Doors";
import { Ears, STREAM } from "./Ears";
import { Leaves } from "./Leaves";
import { Puddles } from "./Ground";
import { Lanterns } from "./Lanterns";
import { Fireworks } from "./Fireworks";
import { Grave } from "./Grave";
import { Fox } from "./Fox";
import { Gifts } from "./Gift";
import { Goals } from "./Goals";
import { Birds } from "./Birds";
import { Cat } from "./Cat";
import type { CameraMoves } from "./CameraRig";
import { CameraRig } from "./CameraRig";
import { Forbidden } from "./Forbidden";
import { Mist } from "./Mist";
import { ObstaclePiece } from "./Obstacle";
import { onGround as onIsland, PIER_LAMPS, SHORE } from "./pier/island";
import { Piece, standingSpot } from "./Piece";
import { Quake } from "./Quake";
import { Rats } from "./Rat";
import { Ready } from "./Ready";
import { Rolls } from "./Rolls";
import { RouteTargets } from "./Route";
import { Scarecrow } from "./Scarecrow";
import { Scent } from "./Scent";
import { Secrets } from "./Secrets";
import { Sighting } from "./Sighting";
import type { Shutter } from "./Shutter";
import { CameraShutter } from "./Shutter";
import { onGround } from "./terrain";
import { SnowPrints } from "./SnowPrints";
import { Splashes } from "./Splashes";
import { Targets } from "./Targets";
import { Trail } from "./Trail";
import { WindClock } from "./WindClock";
import { Windows } from "./Windows";
import { Gate, HouseNumbers, Shutters, Village } from "./Village";
import { CALM_FPS, Pace } from "./Pace";
import { Release } from "./Release";

export interface Choice {
  from: NodeId;
  nodes: readonly NodeId[];
  /** Ways to nodes further on, when a whole walk can be picked at once. */
  routes?: Routes;
  color: string;
}

interface GameSceneProps {
  state: GameView;
  /** Nodes the player may click right now. */
  choice: Choice | null;
  /** Somebody clicked a character. */
  onInspect: (player: Player) => void;
  onPick: (node: NodeId) => void;
  /** Somebody tapped a node they may not pick. Null while nobody has a choice to make. */
  onForbidden: ((node: NodeId) => void) | null;
  /** The far node somebody wants to walk to, once they confirm it. */
  aim: NodeId | null;
  onAim: (node: NodeId) => void;
  focus: NodeId | null;
  /** The player's own turn, so the camera follows them. */
  mine: boolean;
  recenter: number;
  overview: boolean;
  /** The village is on screen, so the camera may fly in. */
  begun: boolean;
  jolt: number;
  activeId: string | null;
  /** What is being said right now, at most one line each. */
  speech: readonly { id: number; who: string; text: string }[];
  onReady: () => void;
  shutter: Ref<Shutter>;
  moves: Ref<CameraMoves>;
  /** Where everybody has walked, for a replay. */
  paths?: ReadonlyMap<PlayerId, readonly NodeId[]> | undefined;
  /** Dresses the village for another day than today. */
  day?: string | undefined;
  /** What the village wears, instead of what the settings say. */
  look?: VillageLook | undefined;
}

/** The park and its rides come along only when somebody plays there. */
const Pier = lazy(() => import("./pier/Pier"));

/** One for each survivor. The Viral leaves green. */
const PATH_COLORS = ["#ffe27a", "#7ac8ff", "#ff9ad5", "#ffa45e"];

const byNode = (players: readonly Player[]) => Map.groupBy(players, (player) => player.pos);

export function GameScene({
  state,
  choice,
  onPick,
  onForbidden,
  onInspect,
  aim,
  onAim,
  focus,
  mine,
  recenter,
  overview,
  begun,
  jolt,
  activeId,
  speech,
  onReady,
  shutter,
  moves,
  paths,
  day,
  look,
}: GameSceneProps) {
  const players = state.order
    .map((id) => state.players[id]!)
    .filter((player) => isActive(player) && !(state.viralHidden && player.role === "viral"));
  const { id: viralId, pos: lastSeen } = viral(state);
  const night = state.rules.dark ? 1.3 : (state.round - 1) / 11;
  const acts = state.log
    .slice(-6)
    .flatMap((entry) => actsFor(entry, viralId).map(({ who, act }) => ({ id: entry.id, who, act })));
  const awaited = actors(state);
  const simple = useSettings().graphics === "simple";
  const [warm, setWarm] = useState(false);
  const wake = useCallback(() => setWarm(true), []);
  const { phase } = state;
  const next = scentSteps(state);
  const badgeOf = (id: PlayerId): BadgeKind | null => {
    if (next !== null && id === viral(state).id) return { steps: next };
    if (phase.kind === "moving") return id === activeId ? { steps: phase.steps } : null;
    if (!awaited.includes(id)) return null;
    if (id !== state.viewer) return "dots";
    return phase.kind === "ready" ? "arrow" : null;
  };
  const map = mapOf(state).id;
  const pier = map === "pier";
  const crowds = byNode(players);
  const spotOf = (id: PlayerId) => {
    const { pos } = state.players[id]!;
    const crowd = crowds.get(pos) ?? [];
    return standingSpot(
      pos,
      Math.max(
        0,
        crowd.findIndex((other) => other.id === id),
      ),
      crowd.length,
    );
  };
  // A trap is too flat to hide the marks.
  const blocked = new Set(state.obstacles.flatMap(({ node, kind }) => (kind === "trap" ? [] : [node])));
  const viewed = state.players[activeId ?? ""];
  const searched = viewed && isSurvivor(viewed) ? viewed.visited : [];

  return (
    <Canvas
      // Shadows are baked into the materials, so a change needs a new canvas.
      key={String(simple)}
      frameloop={!warm ? "never" : simple ? "demand" : "always"}
      gl={{ stencil: true }}
      shadows={simple ? false : "percentage"}
      dpr={simple ? 1 : [1, 1.75]}
      camera={{ position: [0, 17, 15], fov: 38, near: 0.5, far: 200 }}
    >
      <Release />
      <color attach="background" args={["#0b0a0f"]} />
      <fog attach="fog" args={["#0b0a0f", 34, 80]} />
      <WindClock />
      <Lights rain={state.rain !== null} night={night} />
      <Suspense fallback={null}>
        <Quake state={state}>
          {pier ? <Pier day={day} look={look} /> : <Village day={day} look={look} />}
          <HouseNumbers map={map} searched={searched} />
          {searched.map((house) => (
            <Shutters key={house} map={map} house={house} />
          ))}
        </Quake>
        <Ready onWarm={wake} onReady={onReady} />
      </Suspense>
      <Gate map={map} open={state.gateOpen} />
      {players.map((player) => {
        const crowd = crowds.get(player.pos)!;
        return (
          <Piece
            key={player.id}
            player={player}
            slot={crowd.indexOf(player)}
            crowd={crowd.length}
            active={player.id === activeId}
            night={night}
            onInspect={choice ? null : () => onInspect(player)}
            badge={badgeOf(player.id)}
            acts={acts.findLast((other) => other.who === player.id) ?? null}
            says={speech.find((line) => line.who === player.id) ?? null}
          />
        );
      })}
      <SnowPrints players={players} />
      {state.viralHidden && <Sighting node={lastSeen} />}
      {survivors(state)
        .filter((survivor) => survivor.dead)
        .map((survivor) => (
          <Grave key={survivor.id} survivor={survivor} />
        ))}
      {state.log.slice(-6).map((entry) => entry.type === "escape" && <Fireworks key={entry.id} />)}
      {state.obstacles.map((obstacle) => (
        <ObstaclePiece key={`${obstacle.node}-${obstacle.kind}`} {...obstacle} fresh={begun} />
      ))}
      {onForbidden && <Forbidden map={map} onTap={onForbidden} />}
      {choice && (
        <Targets from={choice.from} nodes={choice.nodes} color={choice.color} blocked={blocked} onPick={onPick} />
      )}
      {choice?.routes && (
        <RouteTargets
          routes={choice.routes}
          steps={phase.kind === "moving" ? phase.steps : 0}
          color={choice.color}
          blocked={blocked}
          aim={aim}
          onAim={onAim}
          onPick={onPick}
        />
      )}
      {"trail" in state.phase && (
        <Trail trail={state.phase.trail} color={viewed?.role === "viral" ? "#6fe04f" : "#f3ead8"} />
      )}
      {paths &&
        [...paths].map(([id, path], i) => (
          <Trail
            key={id}
            trail={path}
            color={state.players[id]!.role === "viral" ? "#6fe04f" : PATH_COLORS[i]!}
            lane={i - 2}
          />
        ))}
      <Rolls view={state} />
      <Goals view={state} />
      {state.viewer === viralId && <Scent view={state} />}
      {!simple && <Motes />}
      {!simple && !pier && <Leaves />}
      {!simple && night > 0.4 && <Mist night={night - 0.3} />}
      {!simple && night > 0.4 && !pier && <Bats />}
      <Lanterns night={night} lamps={pier ? PIER_LAMPS : undefined} />
      <Windows map={map} dark={searched} night={night} />
      {!pier && viewed && !(state.viralHidden && viewed.role === "viral") && <Scarecrow watches={viewed.pos} />}
      <Birds />
      {!pier && (
        <>
          {night > 0.25 && <Fox />}
          <Cat />
          <Secrets />
        </>
      )}
      <Ears night={state.rain === null ? night : 0} water={pier ? SHORE : STREAM} />
      <Bursts state={state} />
      <Gifts log={state.log} spotOf={spotOf} />
      <Doors state={state} />
      <Rats state={state} />
      {simple ? <AutoQuality best={1} fps={CALM_FPS} /> : <AutoQuality best={1.75} />}
      {simple && <Pace fps={CALM_FPS} />}
      <Puddles rain={state.rain !== null} />
      {state.rain !== null && <Rain />}
      {state.rain !== null && !simple && <Splashes ground={pier ? onIsland : onGround} />}
      <CameraShutter ref={shutter} />
      <CameraRig
        ref={moves}
        focus={focus}
        mine={mine}
        recenter={recenter}
        overview={overview}
        begun={begun}
        jolt={jolt}
      />
    </Canvas>
  );
}
