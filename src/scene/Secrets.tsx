import { useFrame } from "@react-three/fiber";
import type { BufferGeometry } from "three";
import { useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { sfx } from "../audio/audio";
import { getSettings, changeSettings } from "../ui/settings";
import { model } from "./kit";
import type { Secret } from "./hidden";
import { SECRETS } from "./hidden";
import { Speech } from "./Speech";
import { onGround } from "./terrain";
import { Inked } from "./toon";

const SECONDS = 2.6;

/** Things hidden around the village. They cost nothing until somebody finds one. */
export const Secrets = () => SECRETS.map((secret) => <Hideout key={secret.id} secret={secret} />);

const built = new Map<string, BufferGeometry>();
function modelOf({ id, build }: Secret) {
  const known = built.get(id) ?? model(build);
  built.set(id, known);
  return known;
}

function Hideout({ secret }: { secret: Secret }) {
  const [visits, setVisits] = useState(0);
  const at = useMemo(() => onGround(secret.x, secret.y), [secret]);
  const find = () => {
    setVisits(visits + 1);
    sfx.play(secret.sound);
    const { secrets } = getSettings();
    if (!secrets.includes(secret.id)) changeSettings({ secrets: [...secrets, secret.id] });
  };
  return (
    <group position={at} dispose={null}>
      <mesh
        position={[0, 0.5, 0]}
        onClick={(event) => {
          event.stopPropagation();
          // A drag that ends here is no click.
          if (event.delta < 6) find();
        }}
        onPointerOver={() => void (document.body.style.cursor = "pointer")}
        onPointerOut={() => void (document.body.style.cursor = "")}
      >
        <cylinderGeometry args={[secret.reach, secret.reach, Math.max(1.2, secret.rise), 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {visits > 0 && <Surprise key={visits} secret={secret} />}
    </group>
  );
}

/** Climbs out, looks around and hides again. */
function Surprise({ secret }: { secret: Secret }) {
  const ref = useRef<Group>(null);
  const age = useRef(0);
  useFrame(({ camera }, delta) => {
    if (!ref.current || age.current >= 1) return;
    age.current = Math.min(1, age.current + Math.min(delta, 0.05) / SECONDS);
    const t = age.current;
    const out = Math.min(1, t * 6, (1 - t) * 6);
    const eased = out * (2 - out);
    ref.current.visible = t < 1;
    ref.current.position.y = secret.rise * eased + Math.sin(t * 22) * 0.04;
    ref.current.scale.setScalar(0.2 + eased * 1.3);
    // It faces whoever found it, and shakes its head a little.
    const turn = Math.atan2(camera.matrixWorld.elements[8]!, camera.matrixWorld.elements[10]!);
    ref.current.rotation.set(0, turn + Math.sin(t * 16) * 0.3, Math.sin(t * 11) * 0.1);
  });
  return (
    <>
      <group ref={ref} visible={false}>
        <Inked geometry={modelOf(secret)} fine />
      </group>
      <group position={[0, secret.rise - 0.5, 0]}>
        <Speech text={secret.says} />
      </group>
    </>
  );
}
