import type { BufferGeometry } from "three";
import type { Vehicle } from "./hops";
import { model } from "./kit";
import { car, GOLD, swan, wheelCabin } from "./pier/vehicles";
import type { Prop } from "./props";
import { boat, gondola } from "./props";
import { Inked } from "./toon";

const MODELS: Record<Vehicle, Prop> = {
  boat: (kit) => kit.group({ size: 0.95, turn: [0, Math.PI / 2, 0] }, boat),
  gondola: (kit) => kit.group({ turn: [0, Math.PI / 2, 0] }, gondola),
  cabin: wheelCabin(GOLD),
  car,
  swan,
};
const models = new Map<Vehicle, BufferGeometry>();
function rideModel(vehicle: Vehicle) {
  const known = models.get(vehicle) ?? model(MODELS[vehicle]);
  models.set(vehicle, known);
  return known;
}

/** What a piece sits in while it crosses the water or the gorge. It points the way they face. */
export const Ride = ({ vehicle }: { vehicle: Vehicle }) => <Inked geometry={rideModel(vehicle)} fine />;
