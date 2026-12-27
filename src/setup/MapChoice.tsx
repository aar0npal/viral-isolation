import type { MapId } from "../board/board";
import { MAP_IDS, MAPS } from "../board/board";

const ABOUT: Record<MapId, string> = {
  village: "Cliffs, a river and a wall to the gate",
  pier: "An empty fair where the rides are the way out",
};

/** Which board to play on. */
export const MapChoice = ({ map, onChange }: { map: MapId; onChange: (map: MapId) => void }) => (
  <fieldset className="grid grid-cols-2 gap-2">
    <legend className="text-bone/75 mb-1 text-lg leading-none">Map</legend>
    {MAP_IDS.map((id) => (
      <label
        key={id}
        className="has-checked:border-gate hover:border-fog has-focus-visible:outline-gate relative isolate grid h-24 cursor-pointer content-end overflow-hidden rounded-md border-2 border-black p-2 leading-tight has-focus-visible:outline-3"
      >
        <input type="radio" name="map" className="sr-only" checked={map === id} onChange={() => onChange(id)} />
        <img src={`/maps/${id}.webp`} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
        <span className="absolute inset-0 -z-10 bg-linear-to-t from-black via-black/60 to-transparent to-85%" />
        <strong className="text-xl leading-none">{MAPS[id].name}</strong>
        <span className="text-bone/80 text-base leading-tight max-sm:sr-only">{ABOUT[id]}</span>
      </label>
    ))}
  </fieldset>
);
