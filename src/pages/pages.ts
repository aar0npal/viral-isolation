import type { ComponentType } from "react";
import { lazy } from "react";

type Load = () => Promise<{ default: ComponentType }>;

/** Home loads at once. Each other page, including the 3D engine, waits until it is needed. */
const LOADERS = {
  new: () => import("./NewGame"),
  play: () => import("./Play"),
  companion: () => import("./Companion"),
  daily: () => import("./Daily"),
  games: () => import("./Games"),
  replay: () => import("./Replay"),
  watch: () => import("./Watch"),
  challenge: () => import("./Challenge"),
  print: () => import("./Print"),
  rules: () => import("./Rules"),
} satisfies Record<string, Load>;

export const NewGame = lazy(LOADERS.new);
export const Play = lazy(LOADERS.play);
export const Companion = lazy(LOADERS.companion);
export const Daily = lazy(LOADERS.daily);
export const Games = lazy(LOADERS.games);
export const Replay = lazy(LOADERS.replay);
export const Watch = lazy(LOADERS.watch);
export const Challenge = lazy(LOADERS.challenge);
export const Print = lazy(LOADERS.print);
export const Rules = lazy(LOADERS.rules);
export const NotFound = lazy(() => import("./NotFound"));

/** The first part of a path, which picks the page. Home is "". */
export const pageOf = (path: string) => path.split("/")[1] ?? "";
