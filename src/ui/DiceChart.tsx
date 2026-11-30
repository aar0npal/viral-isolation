/** How often each number came up, against a line for perfectly fair dice. */
export function DiceChart({ faces }: { faces: readonly number[] }) {
  const total = faces.reduce((sum, count) => sum + count, 0);
  const sum = faces.reduce((all, count, i) => all + count * (i + 1), 0);
  const tallest = Math.max(...faces);
  return (
    <figure className="bg-night grid gap-3 rounded-md border-2 border-black p-4">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-5">
        <span className="text-xl font-bold">Your last {total} dice</span>
        <span className="text-bone/75 text-base">{(sum / total).toFixed(2)} on average, 3.50 is fair</span>
      </figcaption>
      <ol className="relative grid grid-cols-6 items-end gap-2">
        {faces.map((count, i) => (
          <li key={`face-${i + 1}`} className="grid gap-1 text-center">
            <span className="flex h-28 flex-col justify-end">
              <span
                className="animate-grow bg-blood flex origin-bottom items-end justify-center rounded-t-sm border-2 border-b-0 border-black text-base text-white tabular-nums"
                style={{ height: `${(count / tallest) * 100}%`, animationDelay: `${i * 40}ms` }}
              >
                {count}
              </span>
            </span>
            <span className="bg-bone mx-auto grid size-8 place-items-center rounded-md border-2 border-black text-lg leading-none font-bold text-black">
              {i + 1}
            </span>
          </li>
        ))}
        <li
          aria-hidden
          className="border-gate absolute inset-x-0 border-t-2 border-dashed"
          style={{ bottom: `calc(2.25rem + 7rem * ${total / 6 / tallest})` }}
        />
      </ol>
    </figure>
  );
}
