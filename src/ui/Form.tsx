import type { GameRecord } from "../session/record";

/** Taller than this and every bar looks the same. */
const TALLEST = 24;

/** One bar per game, oldest first. Its height is how many rounds the game lasted. */
export function Form({ games }: { games: GameRecord }) {
  const won = games.filter((game) => game.won).length;
  return (
    <figure className="bg-night grid gap-3 rounded-md border-2 border-black p-4">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
        <span className="text-xl font-bold">
          {won} of your last {games.length} games won
        </span>
        <span className="text-bone/75 flex items-center gap-2 text-base">
          <span aria-hidden className="bg-gate size-3.5 rounded-sm border-2 border-black" /> Won
          <span aria-hidden className="ml-2 size-3.5 rounded-sm border-2 border-black bg-[#6d6680]" /> Lost
        </span>
      </figcaption>
      <ol className="flex h-28 items-end gap-0.5">
        {games.map(({ role, rounds, won: victory }, i) => {
          const text = `${victory ? "Won" : "Lost"} as ${role === "viral" ? "the Viral" : "a survivor"}, ${rounds} rounds`;
          return (
            <li
              // Games are never reordered.
              // oxlint-disable-next-line react/no-array-index-key
              key={i}
              title={text}
              className={`animate-grow max-w-6 min-w-1 grow origin-bottom rounded-t-sm border-2 border-b-0 border-black ${victory ? "bg-gate" : "bg-[#6d6680]"}`}
              style={{ height: `${(Math.min(rounds, TALLEST) / TALLEST) * 100}%`, animationDelay: `${i * 18}ms` }}
            >
              <span className="sr-only">{text}</span>
            </li>
          );
        })}
      </ol>
      <p className="text-bone/75 text-base">Each bar is a game. Taller bars lasted more rounds.</p>
    </figure>
  );
}
