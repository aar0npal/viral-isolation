import * as z from "zod";
import type { Action, PlayerId } from "../engine";
import { BOT_LEVELS } from "../engine";
import { actionSchema, rulesSchema } from "./protocol";

/** One action and who took it. A seed and a list of these rebuild any game exactly. */
export interface Move {
  by: PlayerId;
  action: Action;
}

export const moveSchema: z.ZodType<Move> = z.object({ by: z.string(), action: actionSchema });

export const setupSchema = z.object({
  seed: z.number(),
  level: z.enum(BOT_LEVELS),
  /** What this table plays differently. */
  rules: rulesSchema.optional(),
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

export const savedSchema = setupSchema.extend({ moves: z.array(moveSchema) });
export type SavedGame = z.infer<typeof savedSchema>;
