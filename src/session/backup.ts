import * as z from "zod";

const PREFIX = "viral-isolation:";

const backupSchema = z.object({
  app: z.literal("viral-isolation"),
  /** Everything by its storage key. Each part is checked again when it is read. */
  stored: z.record(z.string().startsWith(PREFIX), z.string()),
});

/** Everything this browser remembers, as the text of a file. */
export function makeBackup(storage: Storage = localStorage): string {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)!).filter((key) =>
    key.startsWith(PREFIX),
  );
  const stored = Object.fromEntries(keys.map((key) => [key, storage.getItem(key)!]));
  return JSON.stringify({ app: "viral-isolation", stored } satisfies z.infer<typeof backupSchema>);
}

/** Replaces what is stored with the backup. False when the file is something else, and then nothing changes. */
export function restoreBackup(text: string, storage: Storage = localStorage): boolean {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return false;
  }
  const backup = backupSchema.safeParse(file);
  if (!backup.success) return false;
  for (const [key, value] of Object.entries(backup.data.stored)) storage.setItem(key, value);
  return true;
}
