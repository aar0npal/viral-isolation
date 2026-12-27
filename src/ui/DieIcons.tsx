/** Pips on a 3×3 grid. Each die shows another face, so two never look like a copy. */
const FACES = [
  [0, 2, 4, 6, 8],
  [0, 4, 8],
  [0, 2, 3, 5, 6, 8],
  [0, 8],
];

/** As many dice as you are about to throw. */
export const DieIcons = ({ count }: { count: number }) => (
  <span aria-hidden className="flex items-center gap-1">
    {Array.from({ length: count }, (_, i) => (
      <svg
        // Dice never reorder.
        // oxlint-disable-next-line react/no-array-index-key
        key={i}
        viewBox="0 0 24 24"
        className={`size-8 ${i % 2 ? "rotate-6" : "-rotate-6"}`}
      >
        <rect x="1.5" y="1.5" width="21" height="21" rx="5" className="fill-bone stroke-black" strokeWidth="2.2" />
        {FACES[i % FACES.length]!.map((cell) => (
          <circle key={cell} cx={6.6 + (cell % 3) * 5.4} cy={6.6 + Math.floor(cell / 3) * 5.4} r="1.9" />
        ))}
      </svg>
    ))}
  </span>
);
