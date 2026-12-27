import { CHANGELOG } from "../changes/changelog";
import type { Group } from "../changes/changelog";
import { FeedbackForm } from "../changes/FeedbackForm";
import { buttonClass } from "../ui/Button";
import { PageHeader } from "../ui/PageHeader";

const [differences, additions, history] = CHANGELOG.chapters;

/** Stamps for the groups of the first chapter, in the order of the file. */
const STAMPS = ["bg-blood text-white", "bg-gate text-black", "bg-slate text-bone", "bg-ink text-bone/75"];

/** For everybody who knows the box: what is different, what was added, and how it came about. */
export default function Changes() {
  return (
    <main className="mx-auto grid max-w-4xl gap-10 px-4 py-6">
      <div className="grid gap-5">
        <PageHeader title="Since the box">
          <a href="#feedback" className={buttonClass("primary")}>
            Tell us what you think
          </a>
        </PageHeader>
        <p className="max-w-prose text-xl leading-snug">{CHANGELOG.intro}</p>
      </div>

      {differences && (
        <section aria-labelledby="different" className="grid gap-6">
          <h2 id="different" className="text-3xl font-bold">
            {differences.title}
          </h2>
          {differences.groups.map((group, i) => (
            <section key={group.title} className="bg-night rounded-md border-2 border-black p-4 sm:p-5">
              <h3
                className={`shadow-ink -mt-7 mb-3 w-fit rounded-md border-2 border-black px-3 py-0.5 text-xl font-bold sm:-mt-8 ${STAMPS[i] ?? STAMPS[0]}`}
              >
                {group.title}
              </h3>
              <Names group={group} />
            </section>
          ))}
        </section>
      )}

      {additions && (
        <section aria-labelledby="added" className="grid gap-6">
          <h2 id="added" className="text-3xl font-bold">
            {additions.title}
          </h2>
          {additions.groups.map((group) => (
            <section key={group.title}>
              <h3 className="mb-2 text-2xl font-bold">{group.title}</h3>
              <Names group={group} />
            </section>
          ))}
        </section>
      )}

      {history && (
        <section aria-labelledby="history" className="grid gap-4">
          <h2 id="history" className="text-3xl font-bold">
            {history.title}
          </h2>
          <ol className="border-slate ml-2 grid gap-7 border-l-3 pl-6">
            {history.groups.map((group) => (
              <li key={group.title} className="relative">
                <span
                  aria-hidden
                  className="bg-gate absolute top-1.5 -left-8.5 size-4.5 rounded-full border-2 border-black"
                />
                <h3 className="text-2xl leading-tight font-bold">{group.title}</h3>
                <ul className="marker:text-blood mt-1 grid max-w-prose list-disc gap-1 pl-5 text-lg leading-snug">
                  {group.points.map(({ text }) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}

      <FeedbackForm />
    </main>
  );
}

const Names = ({ group }: { group: Group }) => (
  <dl className="grid gap-3 text-lg leading-snug sm:grid-cols-[11rem_1fr] sm:gap-x-5">
    {group.points.map(({ name, text }) => (
      <div key={text} className="sm:col-span-2 sm:grid sm:grid-cols-subgrid">
        <dt className="text-xl leading-snug font-bold">{name}</dt>
        <dd className="max-w-prose">{text}</dd>
      </div>
    ))}
  </dl>
);
