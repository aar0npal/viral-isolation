import { bands, Inked, toon } from "../toon";
import { Snow } from "../Atmosphere";
import { weather } from "../Ground";
import { Pumpkins } from "../Pumpkins";
import type { Dress } from "../useSeason";
import { useSeason } from "../useSeason";
import { Base } from "../Village";
import { Bulbs } from "./Bulbs";
import { buildIsland, buildSeaBed, onGround } from "./island";
import { paintGround } from "./paint";
import { buildBulbs, buildDecks, buildDiscs, buildRides, buildScenery, buildStalls } from "./park";
import { Rides } from "./Rides";
import { Sea } from "./Sea";

/** Luna Pier. Loads only when somebody plays there. */
export default function Pier(dress: Dress) {
  const { season, party } = useSeason(dress);
  return (
    <>
      {season === "winter" && <Snow />}
      {season === "pumpkins" && <Pumpkins map="pier" ground={onGround} />}
      {party}
      <mesh geometry={buildIsland()} receiveShadow>
        <meshToonMaterial map={paintGround()} gradientMap={bands} onBeforeCompile={weather} />
      </mesh>
      <Base skirt={buildSeaBed()} />
      <Sea />
      <mesh geometry={buildDiscs()} material={toon} receiveShadow />
      <Inked geometry={buildStalls()} outside />
      <Inked geometry={buildScenery()} outside />
      <Inked geometry={buildDecks()} fine outside />
      <Inked geometry={buildRides()} fine />
      <Bulbs at={buildBulbs()} />
      <Rides />
    </>
  );
}
