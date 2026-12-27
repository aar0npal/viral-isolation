import { useState } from "react";
import { useNavigate } from "react-router";
import { loadRecord } from "../session/record";
import { CHAPTERS, chapterSetup, isOpen, starsFor } from "../session/story";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { portraitSrc } from "../ui/Portrait";
import { Stars } from "../ui/Stars";

/** The story, chapter by chapter. One is open at a time, like a book. */
export default function Story() {
  const navigate = useNavigate();
  const [record] = useState(loadRecord);
  const chapters = CHAPTERS.map((chapter, i) => ({
    chapter,
    stars: starsFor(chapter, record),
    open: isOpen(i, record),
  }));
  const next = chapters.findLast(({ open }) => open)!.chapter.id;
  const [reading, setReading] = useState(next);
  const total = chapters.flatMap(({ stars }) => stars).filter((star) => star.earned).length;

  return (
    <main className="mx-auto grid max-w-3xl content-start gap-5 px-4 py-6">
      <PageHeader title="Story">
        <span className="text-gate flex items-center gap-1.5 text-2xl font-bold tabular-nums">
          <Stars earned={[true]} />
          <span aria-hidden>
            {total} / {CHAPTERS.length * 3}
          </span>
        </span>
      </PageHeader>
      <ol className="grid gap-2.5">
        {chapters.map(({ chapter, stars, open }, i) => (
          <li
            key={chapter.id}
            className={`animate-slide shadow-ink overflow-hidden rounded-lg border-2 border-black ${chapter.role === "viral" ? "bg-moss" : "bg-slate"} ${open ? "" : "opacity-55"}`}
            style={{ animationDelay: `${i * 45}ms` }}
          >
            <h2>
              <button
                type="button"
                disabled={!open}
                aria-expanded={reading === chapter.id}
                onClick={() => setReading(chapter.id)}
                className="flex min-h-16 w-full items-center gap-3 px-3 text-left sm:px-4"
              >
                <span className="font-title w-8 text-center text-4xl leading-none text-white">{i + 1}</span>
                <span className="grow text-2xl leading-tight font-bold">{chapter.title}</span>
                {open ? <Stars earned={stars.map((star) => star.earned)} /> : <Icon name="lock" />}
              </button>
            </h2>
            <div
              inert={reading !== chapter.id}
              className={`grid transition-[grid-template-rows] duration-300 ease-out ${reading === chapter.id ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="grid gap-4 px-4 pb-4 sm:grid-cols-[auto_1fr] sm:gap-6">
                  <img
                    src={portraitSrc(chapter.role, chapter.role === "viral" ? 2 : 7)}
                    alt={chapter.role === "viral" ? "You play the Viral" : "You play Mara"}
                    className="size-28 justify-self-center max-sm:hidden"
                  />
                  <div className="grid gap-3">
                    <p className="max-w-prose text-xl">{chapter.text}</p>
                    <ul className="grid gap-1">
                      {stars.map(({ goal, earned }) => (
                        <li key={goal} className={`flex items-center gap-2 ${earned ? "" : "text-bone/80"}`}>
                          <Stars earned={[earned]} className="size-5" />
                          {goal}
                        </li>
                      ))}
                    </ul>
                    <Button
                      variant="primary"
                      className="min-h-14 justify-self-start px-8 text-2xl max-sm:justify-self-stretch"
                      onClick={() => void navigate("/play", { state: chapterSetup(chapter) })}
                    >
                      <Icon name="play" />
                      Play
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}
