/** Three hand-cut stars. Missing ones show their outline. */
export function Stars({ earned, className = "size-6" }: { earned: readonly boolean[]; className?: string }) {
  return (
    <span className="flex gap-0.5">
      {earned.map((on, i) => (
        // The three never change places.
        // oxlint-disable-next-line react/no-array-index-key
        <svg key={i} viewBox="0 0 24 24" className={className} aria-hidden>
          <path
            d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6-5.900-3.300-5.900 3.300 1.300-6.600L2.500 9.500l6.600-.8z"
            className={on ? "fill-gate stroke-black" : "stroke-fog/60 fill-transparent"}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      ))}
      <span className="sr-only">
        {earned.filter(Boolean).length} of {earned.length} stars
      </span>
    </span>
  );
}
