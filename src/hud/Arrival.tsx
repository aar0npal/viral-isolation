import type { GameView } from "../engine";
import { CHAPTERS, findChapter } from "../session/story";
import { Portrait } from "../ui/Portrait";

/** Introduces everybody in turn order while the village loads. */
export function LineUp({ view }: { view: GameView }) {
  return (
    <ol className="flex justify-center gap-3 landscape:justify-start" aria-label="Players in turn order">
      {view.order.map((id, i) => (
        <li key={id} className="animate-deal w-14" style={{ animationDelay: `${300 + i * 130}ms` }}>
          <Portrait player={view.players[id]!} className="size-14" />
          <p className="truncate text-center text-base">{view.players[id]!.name}</p>
        </li>
      ))}
    </ol>
  );
}

/** Reminds you where the story stands while the village loads. */
export function ChapterCard({ id }: { id: string }) {
  const chapter = findChapter(id);
  return (
    chapter && (
      <div className="animate-rise">
        <h1 className="font-title text-gate text-4xl leading-none">
          {CHAPTERS.indexOf(chapter) + 1}. {chapter.title}
        </h1>
      </div>
    )
  );
}
