import type * as z from "zod";

/** Reads a value kept in this browser. Null when it is missing, damaged, or from an older version. */
export function readStored<T>(key: string, schema: z.ZodType<T>): T | null {
  try {
    const result = schema.safeParse(JSON.parse(localStorage.getItem(key) ?? "null"));
    return result.success ? result.data : null;
  } catch {
    // Damaged JSON, or a private window that refuses storage.
    return null;
  }
}

/** False when the browser would not keep it. */
export function writeStored(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Storage may be full or blocked.
    return false;
  }
}
