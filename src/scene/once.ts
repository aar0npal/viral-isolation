/**
 * Builds something on first use and keeps it. The menu, the character stage and the game
 * all show the same village, so only the first of them has to wait for it.
 */
export function once<T>(build: () => T): () => T {
  let kept: { value: T } | undefined;
  return () => (kept ??= { value: build() }).value;
}
