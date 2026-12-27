import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { playLog, say, sfx, setAmbience, setDanger, setRain } from "../audio/audio";
import { getNode } from "../board/board";
import type { GameView, LogEntry } from "../engine";
import { survivors, viral } from "../engine";
import type { Session } from "../session/session";
import { describe } from "../ui/describe";
import { buzz, getSettings } from "../ui/settings";
import { useDialogOpen } from "../ui/useDialogOpen";
import { pulseFor } from "./pulse";
import { readingTime } from "./reading";

export const useSnapshot = (session: Session) => useSyncExternalStore(session.subscribe, session.getSnapshot);

/** Entries worth a banner in the middle of the screen. */
const isBig = (entry: LogEntry, view: GameView) =>
  entry.type === "event" ||
  entry.type === "infect" ||
  entry.type === "kill" ||
  entry.type === "escape" ||
  entry.type === "announce" ||
  entry.type === "block" ||
  entry.type === "blocked" ||
  entry.type === "skill" ||
  entry.type === "sniff" ||
  // Somebody who gets a card wants to see it, and a keycard on the move matters to everybody.
  (entry.type === "give" && (entry.target === view.viewer || entry.what === "keycard")) ||
  (entry.type === "house" && (entry.player === view.viewer || entry.found === "keycard" || entry.found === "cure"));

/** The most entries a new game starts with. */
const OPENING = 3;
/** More new entries than one move can cause. */
const LEAP = 12;

/** Turns new log entries into sound and banners, exactly once each. */
export function useStory(session: Session) {
  const lastId = useRef(session.getSnapshot().view?.log.at(-1)?.id ?? 0);
  const [banners, setBanners] = useState<{ entry: LogEntry; time: number }[]>([]);
  const close = () => setBanners((queue) => queue.slice(1));

  const onChange = useEffectEvent(() => {
    const { view } = session.getSnapshot();
    if (!view) return;
    const newest = view.log.at(-1)?.id ?? 0;
    // A rematch starts counting again from one. A replay that jumps should not tell the whole story at once.
    const rematch = newest < lastId.current && view.log.length <= OPENING;
    if (rematch) lastId.current = 0;
    if (newest < lastId.current || newest > lastId.current + LEAP) lastId.current = newest;
    const fresh = view.log.filter((entry) => entry.id > lastId.current);
    if (fresh.length > 0) lastId.current = fresh.at(-1)!.id;
    for (const entry of fresh) {
      playLog(entry, view);
      const pulse = pulseFor(entry, view.viewer);
      if (pulse) buzz(pulse);
    }
    const { speed, narrate } = getSettings();
    const big = fresh
      .filter((entry) => isBig(entry, view))
      .map((entry) => ({ entry, time: readingTime(entry, view, speed) }));
    if (narrate) for (const { entry } of big) if (entry.type !== "announce") say(describe(entry, view));
    if (big.length > 0) setBanners((queue) => [...queue, ...big].slice(-4));
    setRain(view.rain !== null);
    setDanger(dangerLevel(view));
  });

  useEffect(() => {
    onChange();
    setAmbience(true);
    const stop = session.subscribe(() => onChange());
    return () => {
      stop();
      setAmbience(false);
      setRain(false);
      setDanger(0);
    };
  }, [session]);

  const { shout } = useSnapshot(session);
  useEffect(() => {
    if (shout) sfx.play("pop");
  }, [shout]);

  const current = banners[0];
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setBanners((queue) => queue.slice(1)), current.time);
    return () => clearTimeout(timer);
  }, [current]);

  // Nobody can read two things at once, so the bots wait for the reader, and for whoever is in a menu.
  const covered = useDialogOpen();
  const reading = current !== undefined || covered;
  useEffect(() => {
    session.hold?.(reading);
  }, [session, reading]);

  return current && { ...current, close };
}

/** 0 when the Viral is far from every healthy survivor this screen cares about, 1 when it is on top of them. */
export function dangerLevel(view: GameView) {
  if (view.phase.kind === "over" || view.viralHidden) return 0;
  const hunter = getNode(viral(view).pos);
  const mine = survivors(view).filter(
    (s) => !s.infected && !s.escaped && !s.dead && (!view.viewer || s.id === view.viewer),
  );
  const nearest = Math.min(
    Infinity,
    ...mine.map((s) => Math.hypot(getNode(s.pos).x - hunter.x, getNode(s.pos).y - hunter.y)),
  );
  return Math.max(0, Math.min(1, 1 - (nearest - 90) / 330));
}
