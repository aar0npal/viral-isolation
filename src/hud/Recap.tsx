import type { GameView } from "../engine";
import { describe } from "../ui/describe";
import { recap } from "./news";

/** A short note at the start of a turn. It fades by itself. Restart it with a new key. */
export function Recap({ view, me }: { view: GameView; me: string }) {
  const news = recap(view, me);
  if (news.length === 0) return null;
  return (
    <aside className="animate-note bg-night/90 pointer-events-none max-w-72 rounded-md border-2 border-black px-3 py-2 text-base leading-tight">
      <h2 className="text-bone/75 font-semibold">While you waited</h2>
      <ul className="mt-1 grid gap-1">
        {news.map((entry) => (
          <li
            key={entry.id}
            className={entry.type === "infect" || entry.type === "kill" ? "text-[#ff8a86]" : undefined}
          >
            {describe(entry, view)}
          </li>
        ))}
      </ul>
    </aside>
  );
}
