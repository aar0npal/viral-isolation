import { getNode } from "../board/board";
import type { NodeId } from "../board/board";

/** The board with a glow on every node you stood on. The warmer, the more often. */
export function HeatMap({ visits }: { visits: ReadonlyMap<NodeId, number> }) {
  const most = Math.max(...visits.values());
  const [favourite] = [...visits].toSorted((a, b) => b[1] - a[1]).find(([id]) => getNode(id).kind === "house") ?? [];
  return (
    <figure className="bg-night grid gap-3 rounded-md border-2 border-black p-3">
      <svg viewBox="0 0 1600 1600" className="w-full rounded-sm" aria-hidden>
        <image href="/board-small.webp" width="1600" height="1600" opacity="0.35" />
        <g className="mix-blend-screen">
          {[...visits]
            .toSorted((a, b) => a[1] - b[1])
            .map(([id, count]) => {
              const { x, y } = getNode(id);
              const heat = Math.sqrt(count / most);
              return (
                <circle
                  key={id}
                  cx={x}
                  cy={y}
                  r={26 + heat * 38}
                  fill={`hsl(${52 - heat * 50} 95% ${62 - heat * 12}%)`}
                  opacity={0.35 + heat * 0.55}
                />
              );
            })}
        </g>
      </svg>
      <figcaption className="text-bone/75">
        Your last games on one board. Warmer nodes saw you more often
        {favourite ? `, and you know house ${getNode(favourite).house} best.` : "."}
      </figcaption>
    </figure>
  );
}
