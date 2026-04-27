/** The nodes as they look on the board, with the shapes that tell them apart without colour. */
const DISCS = {
  regular: { fill: "#d3c3bc", mark: null },
  event: { fill: "#7a3fd6", mark: <path d="M12 6l6 6-6 6-6-6z" fill="none" stroke="#b58cf5" strokeWidth="2.2" /> },
  "survivor-spawn": { fill: "#3b82d6", mark: <path d="M12 6v12M6 12h12" stroke="#a9cdf5" strokeWidth="3" /> },
  "viral-spawn": { fill: "#37a34a", mark: <path d="M6.500 8.500h11L12 17.500z" fill="#a4e0ab" /> },
  exit: { fill: "#d8cf3a", mark: null },
  house: {
    fill: "#8d2f2b",
    mark: <path d="M6 12l6-5 6 5M8 11.500V17h8v-5.500" fill="none" stroke="#e8e0d0" strokeWidth="2" />,
  },
} as const;

export type DiscKind = keyof typeof DISCS;

export function NodeDisc({ kind, className = "size-6" }: { kind: DiscKind; className?: string }) {
  const { fill, mark } = DISCS[kind];
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden>
      <circle cx="12" cy="12" r="10.500" fill={fill} stroke="#000" strokeWidth="2.500" />
      {mark}
    </svg>
  );
}
