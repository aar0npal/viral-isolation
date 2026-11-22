import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { loadRecord } from "../session/record";
import { CHAPTERS, chapterSetup, findChapter, starsFor } from "../session/story";
import { Button, buttonClass } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { Stars } from "../ui/Stars";

/** What a chapter earned, and the way to the next one. */
export function ChapterResult({ id }: { id: string }) {
  const navigate = useNavigate();
  const [record] = useState(loadRecord);
  const chapter = findChapter(id);
  if (!chapter) return null;
  const next = CHAPTERS[CHAPTERS.indexOf(chapter) + 1];
  return (
    <section aria-label={chapter.title} className="bg-ink grid gap-3 rounded-md border-2 border-black p-4">
      <ul className="grid gap-2">
        {starsFor(chapter, record).map(({ goal, earned }, i) => (
          <li
            key={goal}
            className={`animate-stamp flex items-center gap-3 text-lg leading-tight ${earned ? "" : "text-bone/75"}`}
            style={{ animationDelay: `${400 + i * 220}ms` }}
          >
            <Stars earned={[earned]} className="size-9" />
            {goal}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        {next && (
          <Button
            variant="primary"
            className="grow"
            onClick={() => void navigate("/play", { state: chapterSetup(next) })}
          >
            <Icon name="next" />
            {next.title}
          </Button>
        )}
        <Link to="/story" className={buttonClass("ghost", next ? "" : "grow")}>
          <Icon name="book" />
          Chapters
        </Link>
      </div>
    </section>
  );
}
