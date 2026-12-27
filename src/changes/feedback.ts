import * as z from "zod";
import { NAME_LENGTH } from "../session/protocol";
import { complaint } from "./manners";

/** What feedback can be about, with the words on the form. */
export const TOPICS = { rules: "Rules", bug: "Bug", idea: "Idea", other: "Other" } as const;
export type Topic = keyof typeof TOPICS;

export const SHORTEST = 10;
export const LONGEST = 1000;

/** What Turnstile puts into its tokens, so one from another form is worth nothing here. */
export const TURNSTILE_ACTION = "feedback";

/** Line breaks are welcome, a wall of them is not. */
const tidy = (text: string) =>
  text
    .replaceAll("\r", "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const polite = (text: string, ctx: z.RefinementCtx) => {
  const message = complaint(text);
  if (message) ctx.addIssue({ code: "custom", message });
};

export const feedbackSchema = z.object({
  topic: z.enum(Object.keys(TOPICS) as [Topic, ...Topic[]]),
  text: z
    .string()
    .transform(tidy)
    .pipe(
      z
        .string()
        .min(SHORTEST, "Write a little more, so we know what you mean.")
        .max(LONGEST, `Keep it under ${LONGEST} letters.`)
        .superRefine(polite),
    ),
  name: z.string().trim().max(NAME_LENGTH).superRefine(polite).default(""),
  /** Somebody who says that they helped to make the box. */
  maker: z.boolean().default(false),
});
export type Feedback = z.infer<typeof feedbackSchema>;

export const letterSchema = feedbackSchema.extend({
  /** Proof from Turnstile that a person sends this. */
  token: z.string().min(1).max(2048),
  /** A box that people cannot see. Only a script fills it in. */
  website: z.string().max(200).default(""),
});
export type Letter = z.input<typeof letterSchema>;

/** The first thing wrong with what somebody wrote, or null when it can go. */
export function problemWith(draft: z.input<typeof feedbackSchema>): string | null {
  const read = feedbackSchema.safeParse(draft);
  return read.success ? null : read.error.issues[0]!.message;
}
