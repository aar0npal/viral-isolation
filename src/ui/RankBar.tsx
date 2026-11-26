import type { Standing } from "../session/rank";

/** A rank and the way to the next one. */
export function RankBar({ standing, before }: { standing: Standing; before?: Standing }) {
  const { name, level, points, next, progress } = standing;
  const climbed = before !== undefined && before.level < level;
  // The bar grows from where it stood, unless it started over.
  const from = climbed ? 0 : (before?.progress ?? progress);
  return (
    <div className="bg-ink flex items-center gap-4 rounded-md border-2 border-black p-3">
      <span
        aria-hidden
        className={`bg-event font-title grid size-14 shrink-0 -rotate-3 place-items-center rounded-lg border-2 border-black text-3xl text-white ${climbed ? "animate-stamp" : ""}`}
      >
        {level}
      </span>
      <div className="grow">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 leading-tight">
          <strong className="text-2xl leading-tight">{name}</strong>
          <span className="text-bone/75 text-base tabular-nums">
            {climbed ? "New rank" : next ? `${next.from - points} points to ${next.name}` : "Nobody ranks higher"}
          </span>
        </p>
        <div aria-hidden className="bg-slate mt-2 h-3 overflow-hidden rounded-full border-2 border-black">
          <div
            className="animate-fill bg-gate h-full origin-left"
            style={{ transform: `scaleX(${progress})`, ["--from" as string]: from }}
          />
        </div>
      </div>
    </div>
  );
}
