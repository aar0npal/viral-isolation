import { useFrame } from "@react-three/fiber";
import type { ReactNode } from "react";
import { useMemo, useRef } from "react";
import type { Group, Object3D } from "three";
import { AdditiveBlending, DoubleSide, Quaternion, Vector3 } from "three";
import { sfx } from "../../audio/audio";
import { toWorld } from "../../board/board";
import { Copies } from "../Copies";
import { model } from "../kit";
import { once } from "../once";
import { plate } from "../signs";
import { Inked } from "../toon";
import { Bulbs, ringed } from "./Bulbs";
import { LAKE, onGround } from "./island";
import {
  buildCarousel,
  buildFerry,
  buildPirateShip,
  buildTeacup,
  buildWheel,
  CAROUSEL,
  horse,
  LAMP_HEIGHT,
  PIRATE,
} from "./models";
import { CAROUSEL_AT, FERRY_AT, LIGHTHOUSE, PIRATE_AT, SIGN_HEIGHT, SIGNS, TEACUPS_AT } from "./park";
import { CABIN_DROP, onTrack, trainAt, WHEEL } from "./lines";
import { car, swan, TEAL, wheelCabin } from "./vehicles";

const FULL = Math.PI * 2;
const SIGN_SIZE = 0.62;

/** The rides that never stop. Nobody has sat in them for years. */
export const Rides = () => (
  <>
    {SIGNS.map(({ text, at }) => (
      <SignPlate key={at.join()} text={text} at={at} />
    ))}
    <Wheel />
    <Train />
    <Carousel />
    <PirateShip />
    <Teacups />
    <Swans />
    <Lighthouse />
    <Ferry />
  </>
);

/** Turns to whoever looks, but hides behind things like any other board. */
function SignPlate({ text, at: [x, y, z] }: (typeof SIGNS)[number]) {
  const { map, aspect } = plate(text, { fill: "#e2d940", ink: "#050407" });
  return (
    <sprite position={[x, y + SIGN_HEIGHT, z]} scale={[SIGN_SIZE * aspect, SIGN_SIZE, 1]} raycast={() => null}>
      <spriteMaterial map={map} alphaTest={0.5} />
    </sprite>
  );
}

/** Moves a group by hand on every frame. */
function Moving({ move, children }: { move: (group: Group, time: number) => void; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) move(ref.current, clock.elapsedTime);
  });
  return (
    <group ref={ref} dispose={null}>
      {children}
    </group>
  );
}

const WHEEL_SPEED = 0.16;
const buildCabin = once(() => model((kit) => kit.group({ at: [0, -CABIN_DROP, 0] }, () => wheelCabin(TEAL)(kit))));

function Wheel() {
  const { hub, radius, cabins } = WHEEL;
  const rim = useMemo(
    () => [-0.36, 0.36].flatMap((z) => ringed([0, 0, 0], radius, 40).map(([x, , y]) => [x, y, z] as const)),
    [radius],
  );
  return (
    <>
      <group position={hub}>
        <Moving move={(group, time) => void (group.rotation.z = -time * WHEEL_SPEED)}>
          <Inked geometry={buildWheel()} fine />
          <Bulbs at={rim} />
        </Moving>
      </group>
      <Copies
        geometry={buildCabin()}
        count={cabins}
        place={(cabin, i, time) => {
          const angle = (i / cabins) * FULL - time * WHEEL_SPEED;
          cabin.position.set(hub.x + Math.cos(angle) * radius, hub.y + Math.sin(angle) * radius, hub.z);
          cabin.rotation.set(0, 0, Math.sin(time * 1.3 + i) * 0.05);
        }}
      />
    </>
  );
}

const CARS = 4;
const buildCar = once(() => model(car));
const spot = new Vector3();
const seat = new Quaternion();
const onRails = (vehicle: Object3D, way: number) => {
  onTrack(way, spot, seat);
  vehicle.position.set(0, 0.2, 0).applyQuaternion(seat).add(spot);
  vehicle.quaternion.copy(seat);
};

/** An empty train that stops at the upper station, in case somebody dares. */
const Train = () => (
  <Copies geometry={buildCar()} count={CARS} place={(vehicle, i, time) => onRails(vehicle, trainAt(time) - i * 0.86)} />
);

const buildHorse = once(() => model(horse));

/** Seconds the organ plays. */
const TUNE = 4;

/** Tap it, and somebody winds the organ. */
function Carousel() {
  const { radius, roof, horses } = CAROUSEL;
  const rim = useMemo(() => ringed([0, roof + 0.1, 0], radius + 0.2, 26), [roof, radius]);
  const reach = radius - 0.38;
  const [x, y, z] = CAROUSEL_AT;
  // `turned` is how far it has come. A tap makes it hurry for as long as the tune lasts.
  const motor = useRef({ turned: 0, hurry: 0 });
  useFrame((_, delta) => {
    motor.current.hurry = Math.max(0, motor.current.hurry - delta / TUNE);
    motor.current.turned += Math.min(delta, 0.1) * (0.45 + Math.min(1, motor.current.hurry * 3) * 1.6);
  });
  return (
    <>
      <group
        position={CAROUSEL_AT}
        onClick={(event) => {
          event.stopPropagation();
          // The end of a drag is no click, and the organ plays one tune at a time.
          if (event.delta > 6 || motor.current.hurry > 0) return;
          motor.current.hurry = 1;
          sfx.play("waltz");
        }}
        onPointerOver={() => void (document.body.style.cursor = "pointer")}
        onPointerOut={() => void (document.body.style.cursor = "")}
      >
        <Moving move={(group) => void (group.rotation.y = -motor.current.turned)}>
          <Inked geometry={buildCarousel()} fine />
          <Bulbs at={rim} />
        </Moving>
      </group>
      <Copies
        geometry={buildHorse()}
        count={horses}
        place={(mount, i, time) => {
          const angle = (i / horses) * FULL + motor.current.turned;
          mount.position.set(
            x + Math.cos(angle) * reach,
            y + 0.74 + Math.sin(time * 2.2 + i * 2.4) * 0.13,
            z + Math.sin(angle) * reach,
          );
          mount.rotation.set(0, -angle, 0);
          mount.scale.setScalar(0.95);
        }}
      />
    </>
  );
}

const PirateShip = () => (
  <group position={[PIRATE_AT[0], PIRATE_AT[1] + PIRATE.height, PIRATE_AT[2]]}>
    <Moving move={(group, time) => void (group.rotation.z = Math.sin(time * 1.25) * 0.85)}>
      <Inked geometry={buildPirateShip()} fine />
    </Moving>
  </group>
);

const Teacups = () => (
  <Copies
    geometry={buildTeacup()}
    count={3}
    place={(cup, i, time) => {
      const angle = (i / 3) * FULL + time * 0.7;
      cup.position.set(
        TEACUPS_AT[0] + Math.cos(angle) * 0.68,
        TEACUPS_AT[1] + 0.09,
        TEACUPS_AT[2] + Math.sin(angle) * 0.68,
      );
      cup.rotation.set(0, time * (i % 2 ? 2.6 : -2.1), 0);
    }}
  />
);

const buildSwan = once(() => model(swan));
const [lakeX, lakeY, lakeZ] = toWorld({ x: LAKE.x, y: LAKE.y, z: LAKE.level });

/** They keep to the edge, so the boat between the two shores never meets them. */
const Swans = () => (
  <Copies
    geometry={buildSwan()}
    count={3}
    place={(bird, i, time) => {
      const angle = [0.9, 2.2, 4.75][i]! + Math.sin(time * 0.1 + i) * 0.3;
      bird.position.set(
        lakeX + Math.cos(angle) * (LAKE.rx / 50) * 0.72,
        lakeY - 0.02 + Math.sin(time * 1.4 + i * 2) * 0.03,
        lakeZ + Math.sin(angle) * (LAKE.ry / 50) * 0.66,
      );
      bird.rotation.set(0, -angle + (Math.cos(time * 0.1 + i) > 0 ? 0 : Math.PI), Math.sin(time * 1.1 + i) * 0.03);
      bird.scale.setScalar(0.72);
    }}
  />
);

const LAMP_AT = onGround(LIGHTHOUSE.x, LIGHTHOUSE.y, LAMP_HEIGHT);

/** Two arms of light that sweep over the sea and the park. */
function Lighthouse() {
  return (
    <group position={LAMP_AT}>
      <Moving move={(group, time) => void (group.rotation.y = -time * 0.5)}>
        <mesh position={[8, -0.5, 0]} rotation={[0, 0, Math.PI / 2 - 0.06]}>
          <cylinderGeometry args={[0.16, 1.7, 16, 14, 1, true]} />
          <meshBasicMaterial
            color="#ffe9a8"
            transparent
            opacity={0.1}
            side={DoubleSide}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </Moving>
      <mesh>
        <sphereGeometry args={[0.36, 12, 10]} />
        <meshBasicMaterial color="#fff3c4" />
      </mesh>
    </group>
  );
}

const Ferry = () => (
  <group position={FERRY_AT}>
    <Moving
      move={(group, time) => {
        group.position.y = Math.sin(time * 1.1) * 0.05;
        group.rotation.set(Math.sin(time * 0.8) * 0.02, 0, Math.sin(time * 0.95) * 0.035);
      }}
    >
      <Inked geometry={buildFerry()} fine />
    </Moving>
  </group>
);
