import * as z from "zod";
import { BOT_LEVELS } from "../engine";
import { readStored, writeStored } from "../ui/storage";
import type { Move } from "./local";
import { actionSchema } from "./protocol";

const KEY = "viral-isolation:game";

export const setupSchema = z.object({
  seed: z.number(),
  level: z.enum(BOT_LEVELS),
  /** What this table plays differently. */
  rules: z
    .object({
      known: z.boolean().optional(),
      calm: z.boolean().optional(),
      dark: z.boolean().optional(),
      scarce: z.boolean().optional(),
      fierce: z.boolean().optional(),
    })
    .optional(),
  /** The part of the story this game tells. */
  chapter: z.string().optional(),
  /** The day, if this is a daily game. */
  daily: z.string().optional(),
  seats: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      role: z.enum(["survivor", "viral"]),
      look: z.number(),
      hat: z.string().optional(),
      bot: z.boolean(),
    }),
  ),
});
export type Setup = z.infer<typeof setupSchema>;

export const savedSchema = setupSchema.extend({ moves: z.array(z.object({ by: z.string(), action: actionSchema })) });
export type SavedGame = z.infer<typeof savedSchema>;

const currentSchema = savedSchema.extend({ round: z.number().default(1) });

export const loadGame = () => readStored(KEY, currentSchema);

/** Keeps one game. It stores the moves, not the board, so a save can never hold an impossible position. */
export const saveGame = (setup: Setup, moves: readonly Move[], round: number) =>
  writeStored(KEY, { ...setup, moves, round });

export const forgetGame = () => writeStored(KEY, null);
