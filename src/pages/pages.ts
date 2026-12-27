import type { ComponentType } from "react";
import { lazy } from "react";

type Load = () => Promise<{ default: ComponentType }>;

/** Home loads at once. Each other page, including the 3D engine, waits until it is needed. */
const LOADERS = {
  new: () => import("./NewGame"),
  play: () => import("./Play"),
  companion: () => import("./Companion"),
  daily: () => import("./Daily"),
  story: () => import("./Story"),
  online: () => import("./Online"),
  room: () => import("./Room"),
  near: () => import("./Near"),
  games: () => import("./Games"),
  replay: () => import("./Replay"),
  watch: () => import("./Watch"),
  challenge: () => import("./Challenge"),
  print: () => import("./Print"),
  rules: () => import("./Rules"),
  changes: () => import("./Changes"),
} satisfies Record<string, Load>;

export const NewGame = lazy(LOADERS.new);
export const Play = lazy(LOADERS.play);
export const Companion = lazy(LOADERS.companion);
export const Daily = lazy(LOADERS.daily);
export const Story = lazy(LOADERS.story);
export const Online = lazy(LOADERS.online);
export const Room = lazy(LOADERS.room);
export const Near = lazy(LOADERS.near);
export const Games = lazy(LOADERS.games);
export const Replay = lazy(LOADERS.replay);
export const Watch = lazy(LOADERS.watch);
export const Challenge = lazy(LOADERS.challenge);
export const Print = lazy(LOADERS.print);
export const Rules = lazy(LOADERS.rules);
export const Changes = lazy(LOADERS.changes);
export const NotFound = lazy(() => import("./NotFound"));

/** The first part of a path, which picks the page. Home is "". */
export const pageOf = (path: string) => path.split("/")[1] ?? "";

/** Fetches a page as soon as somebody reaches for its link, so it opens at once. */
export function loadPagesEarly() {
  for (const event of ["pointerover", "pointerdown", "focusin"])
    document.addEventListener(event, reach, { passive: true });
}

function reach({ target }: Event) {
  const link = target instanceof Element ? target.closest("a") : null;
  if (!link || link.origin !== location.origin) return;
  const page = pageOf(link.pathname);
  // A failure shows when the page opens, with a way out.
  if (page in LOADERS) LOADERS[page as keyof typeof LOADERS]().catch(() => {});
}
