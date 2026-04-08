/** Stroked 24×24 paths, drawn with the same heavy line as the board art. */
const PATHS = {
  pause: "M7.5 4.5v15M16.5 4.5v15",
  previous: "M18 5v14l-10-7zM5.5 5v14",
  next: "M6 5v14l10-7zM18.5 5v14",
  film: "M3.5 5h17v14h-17zM8 5v14M16 5v14M3.5 9.7H8M3.5 14.3H8M16 9.7h4.5M16 14.3h4.5",
  play: "M7 4.5v15l12-7.5z",
  board: "M4 5l5-1.5 6 2 5-1.5v15l-5 1.5-6-2L4 20zM9 3.5v15M15 5.5v15",
  book: "M12 6.5C10 5 7 4.5 4 4.5v14c3 0 6 .5 8 2 2-1.5 5-2 8-2v-14c-3 0-6 .5-8 2zm0 0v14",
  sound: "M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4.5 4.5 0 010 6M18 6.5a8 8 0 010 11",
  back: "M15 5l-7 7 7 7",
  close: "M5 5l14 14M19 5L5 19",
  person: "M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c.6-4 3.6-6 7.5-6s6.9 2 7.5 6",
  bot: "M5 9h14v10H5zM12 9V5M9 14h.01M15 14h.01M2.5 13v3M21.5 13v3",
  plus: "M12 5v14M5 12h14",
  target: "M12 3v4M12 17v4M3 12h4M17 12h4M12 16a4 4 0 100-8 4 4 0 000 8z",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  menu: "M4 6.5h16M4 12h16M4 17.5h16",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
} as const;

export type IconName = keyof typeof PATHS;

/** Always decorative: the control around it carries the name. */
export function Icon({ name, className = "size-6" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
