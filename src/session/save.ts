import * as z from "zod";
import { readStored, writeStored } from "../ui/storage";
import type { Move, Setup } from "./setup";
import { savedSchema } from "./setup";

const KEY = "viral-isolation:game";

const currentSchema = savedSchema.extend({ round: z.number().default(1) });

export const loadGame = () => readStored(KEY, currentSchema);

/** Keeps one game. It stores the moves, not the board, so a save can never hold an impossible position. */
export const saveGame = (setup: Setup, moves: readonly Move[], round: number) =>
  writeStored(KEY, { ...setup, moves, round });

export const forgetGame = () => writeStored(KEY, null);
