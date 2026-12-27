/** Stroked 24×24 paths, drawn with the same heavy line as the board art. */
const PATHS = {
  pause: "M7.5 4.5v15M16.5 4.5v15",
  previous: "M18 5v14l-10-7zM5.5 5v14",
  next: "M6 5v14l10-7zM18.5 5v14",
  film: "M3.5 5h17v14h-17zM8 5v14M16 5v14M3.5 9.7H8M3.5 14.3H8M16 9.7h4.5M16 14.3h4.5",
  pin: "M12 3.5l2.6 5.500 6 .8-4.400 4.200 1.100 6-5.300-2.900L6.700 20l1.100-6-4.400-4.200 6-.8z",
  check: "M4.5 12.5l5 5L19.5 7",
  share: "M12 15V4M7.5 8L12 3.5 16.5 8M5 13v7h14v-7",
  download: "M12 3.500V15M7.5 10.500L12 15l4.500-4.500M5 15v5h14v-5",
  keyboard: "M2.500 6h19v12h-19zM6.500 10h.01M10 10h.01M14 10h.01M17.500 10h.01M8 14.500h8",
  print: "M7 9V3.500h10V9M7 17H3.500V9h17v8H17M7 14h10v6.500H7z",
  search: "M10.500 17a6.500 6.500 0 100-13 6.500 6.500 0 000 13zM15.500 15.500L20.500 20.500",
  shuffle:
    "M3.500 7H7c5 0 5 10 10 10h3.500M3.500 17H7c1.600 0 2.700-1 3.500-2.300M13.500 9.300C14.300 8 15.400 7 17 7h3.500M17.500 4l3 3-3 3M17.500 14l3 3-3 3",
  calendar: "M4 6h16v14H4zM4 10.5h16M8.5 3v5M15.5 3v5M9 15h.01M12 15h.01M15 15h.01",
  shield: "M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.5-8-9V6z",
  heart: "M12 20C6 15.8 3.5 12.6 3.5 9.2A4.6 4.6 0 0112 6.8a4.6 4.6 0 018.5 2.400C20.5 12.6 18 15.8 12 20z",
  bolt: "M13 3L5.5 13.500H11L10 21l8-11h-5.500z",
  door: "M6 21V3.500h12V21M3.5 21h17M14.5 12h.01",
  cross: "M9 3.500h6V9h5.500v6H15v5.500H9V15H3.500V9H9z",
  bat: "M4 20l3-3M6 15.500L16.5 5a2.5 2.5 0 013.5 3.500L9 18.500z",
  card: "M3.5 6h17v12h-17zM3.5 10h17M7 14.500h4",
  house: "M3.5 11.500L12 4l8.5 7.500M6 9.500V20h12V9.500M10 20v-5.500h4V20",
  offline:
    "M3 3l18 18M5 12.500a10 10 0 014-2.400M14.500 10.300a10 10 0 014.500 2.200M8.500 16a5 5 0 017 0M12 19.500h.01",
  people:
    "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.4-4 2.9-5.8 6.5-5.800s6.1 1.8 6.5 5.800M16 4.500a3.5 3.5 0 010 6.500M18 14.500c2.2.7 3.3 2.6 3.5 5.5",
  skull:
    "M12 3.500a7.5 7.5 0 00-7.5 7.500c0 2.7 1.3 4.3 3 5.500V20h9v-3.500c1.7-1.2 3-2.8 3-5.500A7.5 7.5 0 0012 3.500zM9 11.500h.01M15 11.500h.01M12 17v3",
  dna: "M7 3c0 6 10 6 10 12v6M17 3c0 6-10 6-10 12v6M8 6h8M8 18h8",
  rain: "M7 14.5a4 4 0 01.3-8 5.500 5.500 0 0110.500 1.200A3.500 3.500 0 0117.500 14.500M9 17l-1.500 3.500M13 14l-2.500 6.500M17 17l-1.500 3.500",
  chevron: "M9 5l7 7-7 7",
  camera: "M3.5 7.5h4L9 5h6l1.5 2.5h4v12h-17zM12 17a4 4 0 100-8 4 4 0 000 8z",
  lock: "M5 11h14v9.5H5zM8 11V7.5a4 4 0 018 0V11",
  play: "M7 4.5v15l12-7.5z",
  board: "M4 5l5-1.5 6 2 5-1.5v15l-5 1.5-6-2L4 20zM9 3.5v15M15 5.5v15",
  book: "M12 6.5C10 5 7 4.5 4 4.5v14c3 0 6 .5 8 2 2-1.5 5-2 8-2v-14c-3 0-6 .5-8 2zm0 0v14",
  sound: "M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4.5 4.5 0 010 6M18 6.5a8 8 0 010 11",
  back: "M15 5l-7 7 7 7",
  close: "M5 5l14 14M19 5L5 19",
  hat: "M2.5 17.5h19M6 17.500V11a6 6 0 0112 0v6.500M6 13.500h12",
  person: "M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c.6-4 3.6-6 7.5-6s6.9 2 7.5 6",
  bot: "M5 9h14v10H5zM12 9V5M9 14h.01M15 14h.01M2.5 13v3M21.5 13v3",
  route: "M6 20a2 2 0 100-4 2 2 0 000 4zM18 8a2 2 0 100-4 2 2 0 000 4zM8 18h7a3 3 0 000-6H9a3 3 0 010-6h7",
  moon: "M19.500 14.500A8 8 0 0110 4.500a8 8 0 109.500 10z",
  turnLeft: "M4 4.500v5h5M4.500 9.500A8 8 0 1112 20",
  turnRight: "M20 4.500v5h-5M19.500 9.500A8 8 0 1012 20",
  die: "M4.500 4.500h15v15h-15zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01",
  minus: "M5 12h14",
  undo: "M8.500 4.500L4 9l4.500 4.500M4 9h9.500a5.500 5.500 0 010 11H8",
  chat: "M4 5h16v11h-8l-5 4v-4H4zM8 9h8M8 12h5",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM20 14v2.500M17 20h3v-1",
  bulb: "M9 18h6M10 21h4M8.500 15.500C6.500 14 5.500 12 5.500 9.800a6.500 6.500 0 0113 0c0 2.200-1 4.200-3 5.700z",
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
