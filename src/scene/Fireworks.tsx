import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { InstancedMesh } from "three";
import { Color, Object3D, Plane, Vector2, Vector3 } from "three";
import { useReducedMotion } from "../ui/useMedia";
import { GATE_AT } from "./layout";

const ROCKETS = 5;
const SPARKS = 26;
const COLORS = ["#ffe27a", "#ff6a5e", "#7fe3ff", "#b58cf5", "#8df07a"].map((color) => new Color(color));
/** Seconds for one rocket to climb, burst and fade. */
const SECONDS = 2.6;
const CLIMB = 0.35;
/** How far above its start the lowest rocket bursts. */
const CLEAR = 2.2;
const spark = new Object3D();
const AIM = new Vector2(0, 0.05);

const PAUSE_MS = 5500;

/** The height at which New Year rockets start, above most roofs. */
const ROOFS = new Plane(new Vector3(0, 1, 0), -1);

/** One salvo after another, to see the new year in. Each goes up where the camera looks. */
export function NewYear() {
  const [salvo, setSalvo] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSalvo((n) => n + 1), PAUSE_MS);
    return () => clearInterval(timer);
  }, []);
  return <Fireworks key={salvo} inView />;
}

/** Rockets over the gate for every survivor who gets out. Runs once, then hides. */
export function Fireworks({ inView = false }: { inView?: boolean }) {
  const from = useRef(new Vector3(GATE_AT[0] - 2.2, GATE_AT[1], GATE_AT[2]));
  const ref = useRef<InstancedMesh>(null);
  const age = useRef(0);
  const calm = useReducedMotion();
  useFrame(({ camera, raycaster }, delta) => {
    const mesh = ref.current;
    if (!mesh || calm) return;
    if (inView && age.current === 0) {
      raycaster.setFromCamera(AIM, camera);
      raycaster.ray.intersectPlane(ROOFS, from.current);
    }
    const { x: middle, y: ground, z } = from.current;
    age.current += Math.min(delta, 0.05);
    mesh.visible = age.current < SECONDS + ROCKETS * 0.45;
    if (!mesh.visible) return;
    for (let rocket = 0; rocket < ROCKETS; rocket++) {
      const t = (age.current - rocket * 0.45) / SECONDS;
      const x = middle + (rocket - 2) * (inView ? 2.4 : 1.1);
      const top = ground + CLEAR + ((rocket * 7) % 4) * 0.45;
      const burst = Math.max(0, (t - CLIMB) / (1 - CLIMB));
      for (let i = 0; i < SPARKS; i++) {
        // Golden-angle steps spread the sparks evenly over a ball.
        const up = 1 - (2 * (i + 0.5)) / SPARKS;
        const flat = Math.sqrt(1 - up * up);
        const reach = 2.1 * (1 - (1 - burst) ** 3);
        spark.position.set(
          x + Math.cos(i * 2.4) * flat * reach,
          Math.min(1, t / CLIMB) * (top - ground) + ground + up * reach - burst * burst * 1.4,
          z + Math.sin(i * 2.4) * flat * reach,
        );
        spark.scale.setScalar(t <= 0 || t >= 1 ? 0 : burst > 0 ? 1 - burst : 0.5);
        spark.updateMatrix();
        mesh.setMatrixAt(rocket * SPARKS + i, spark.matrix);
        mesh.setColorAt(rocket * SPARKS + i, COLORS[rocket]!);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, ROCKETS * SPARKS]} visible={false} frustumCulled={false}>
      <octahedronGeometry args={[inView ? 0.19 : 0.1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}
