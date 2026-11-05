import type { BufferGeometry } from "three";
import type { Vehicle } from "./hops";
import { model } from "./kit";
import { boat, gondola } from "./props";
import { Inked } from "./toon";

const models = new Map<Vehicle, BufferGeometry>();
function rideModel(vehicle: Vehicle) {
  const known =
    models.get(vehicle) ??
    model((kit) =>
      kit.group(
        { size: vehicle === "boat" ? 0.95 : 1, turn: [0, Math.PI / 2, 0] },
        vehicle === "boat" ? boat : gondola,
      ),
    );
  models.set(vehicle, known);
  return known;
}

/** What a piece sits in while it crosses the water or the gorge. It points the way they face. */
export const Ride = ({ vehicle }: { vehicle: Vehicle }) => <Inked geometry={rideModel(vehicle)} fine />;
