import type { DailyStats } from "../session/protocol";

interface DailyChartProps {
  stats: DailyStats;
  /** The rounds you needed. Null if you lost. */
  mine: number | null;
}

/** How many people won today's game, and how fast. */
export function DailyChart({ stats: { played, wins }, mine }: DailyChartProps) {
  const won = wins.reduce((sum, { games }) => sum + games, 0);
  const most = Math.max(...wins.map(({ games }) => games));
  const [first, last] = [wins[0]?.rounds ?? 0, wins.at(-1)?.rounds ?? -1];
  const counts = new Map(wins.map(({ rounds, games }) => [rounds, games]));
  const bars = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  return (
    <figure className="bg-night shadow-ink grid min-w-0 grid-cols-1 gap-4 rounded-lg border-2 border-black p-4 sm:p-6">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-5">
        <span className="text-2xl font-bold">
          {played === 1 ? "You are the first today" : `${Math.round((won / played) * 100)}% won today`}
        </span>
        {played > 1 && <span className="text-bone/75 tabular-nums">{played.toLocaleString()} people played</span>}
      </figcaption>
      {played > 1 && won > 0 && (
        <div>
          <ol
            className="flex items-end [justify-content:safe_center] gap-1 overflow-x-auto"
            aria-label="Wins by number of rounds"
          >
            {bars.map((rounds, i) => {
              const games = counts.get(rounds) ?? 0;
              const isMine = rounds === mine;
              return (
                <li key={rounds} className="grid max-w-16 min-w-6 grow gap-1 text-center leading-none tabular-nums">
                  <span className="sr-only">{`${rounds} rounds: ${games}${isMine ? ", you too" : ""}`}</span>
                  <span aria-hidden className="flex h-24 flex-col justify-end gap-1 text-base">
                    {games > 0 && games}
                    <span
                      className={`animate-grow origin-bottom rounded-t-sm border-2 border-b-0 border-black ${isMine ? "bg-gate" : "bg-fog"}`}
                      style={{ height: `${(games / most) * 75}%`, animationDelay: `${i * 40}ms` }}
                    />
                  </span>
                  <span aria-hidden className={`text-lg ${isMine ? "text-gate font-bold" : ""}`}>
                    {rounds}
                  </span>
                </li>
              );
            })}
          </ol>
          <p aria-hidden className="text-bone/75 mt-1 text-center text-base">
            Rounds they needed{mine !== null && ". Yours is yellow"}
          </p>
        </div>
      )}
    </figure>
  );
}
