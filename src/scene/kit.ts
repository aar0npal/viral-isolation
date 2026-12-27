import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  TorusGeometry,
  Vector3,
} from "three";

export type Triple = readonly [number, number, number];

export interface Place {
  at?: Triple;
  /** Radians. */
  turn?: Triple;
  size?: number | Triple;
  /** Pushes vertices around for a rough, hand-cut look. */
  rough?: number;
}

const matrixFrom = ({ at = [0, 0, 0], turn = [0, 0, 0], size = 1 }: Place) =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...turn)),
    typeof size === "number" ? new Vector3(size, size, size) : new Vector3(...size),
  );

/** Same input, same wobble, so shared corners never split apart. */
const wobble = (x: number, y: number, z: number, salt: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + salt * 53.3) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
};

/** One number for each spot on a millimetre grid, up to 32 units from the origin. Far cheaper than text. */
const spotAt = (x: number, y: number, z: number) =>
  ((Math.round(x * 1e3) + 32768) * 65536 + Math.round(y * 1e3) + 32768) * 65536 + Math.round(z * 1e3) + 32768;

/**
 * Builds a low-poly model out of coloured primitives and merges it into one geometry.
 * All the game's models are made this way, so a whole village costs two draw calls.
 */
export class Kit {
  #positions: number[] = [];
  #normals: number[] = [];
  #colors: number[] = [];
  #outlines: number[] = [];
  #sways: number[] = [];
  #sway: { strength: number; foot: number } | null = null;
  #matrix = new Matrix4();
  #paint: (color: Color) => Color;

  constructor(paint: (color: Color) => Color = (color) => color) {
    this.#paint = paint;
  }

  /** Everything added inside `build` is moved, turned and scaled together. */
  group(place: Place, build: (kit: this) => void) {
    const before = this.#matrix.clone();
    this.#matrix.multiply(matrixFrom(place));
    build(this);
    this.#matrix = before;
    return this;
  }

  /** Everything added inside `build` bends in the wind, more so further from its foot. */
  sway(strength: number, build: (kit: this) => void) {
    this.#sway = { strength, foot: this.#matrix.elements[13]! };
    build(this);
    this.#sway = null;
    return this;
  }

  box(width: number, height: number, depth: number, color: string, place: Place = {}) {
    return this.#add(new BoxGeometry(width, height, depth), color, place);
  }

  tube(top: number, bottom: number, height: number, color: string, place: Place = {}, sides = 7) {
    return this.#add(new CylinderGeometry(top, bottom, height, sides), color, place);
  }

  cone(radius: number, height: number, color: string, place: Place = {}, sides = 6) {
    return this.#add(new ConeGeometry(radius, height, sides), color, place);
  }

  ball(radius: number, color: string, place: Place = {}, detail = 1) {
    return this.#add(new IcosahedronGeometry(radius, detail), color, place);
  }

  ring(radius: number, thickness: number, color: string, place: Place = {}, sides = 12) {
    return this.#add(new TorusGeometry(radius, thickness, 5, sides), color, place);
  }

  /** A beam between two points: ropes, planks, branches. */
  beam(from: Triple, to: Triple, radius: number, color: string, sides = 5, taper = 1) {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const axis = b.clone().sub(a);
    const turn = new Euler().setFromQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.clone().normalize()),
    );
    const middle = a.add(b).multiplyScalar(0.5);
    return this.tube(
      radius * taper,
      radius,
      axis.length(),
      color,
      {
        at: [middle.x, middle.y, middle.z],
        turn: [turn.x, turn.y, turn.z],
      },
      sides,
    );
  }

  /** Stack elliptical sections from the feet up. Each row gives y, radii, then optional z and x offsets. */
  profile(color: string, rows: readonly (readonly [number, number, number, number?, number?])[], sides = 12) {
    const vertices: number[] = [];
    const faces: number[] = [];
    for (const [row, [y, w, d, z = 0, x = 0]] of rows.entries()) {
      for (let i = 0; i < sides; i++) {
        const angle = (i * 2 * Math.PI) / sides;
        vertices.push(x + w * Math.sin(angle), y, z + d * Math.cos(angle));
        const a = row * sides + i,
          b = row * sides + ((i + 1) % sides);
        if (row) faces.push(a - sides, b - sides, a, a, b - sides, b);
        if (i > 0 && i < sides - 1) {
          if (!row) faces.push(0, b, a);
          if (row === rows.length - 1) faces.push(row * sides, a, b);
        }
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(vertices), 3));
    geometry.setIndex(faces);
    return this.#add(geometry, color, {});
  }

  /** A tent roof or a drum in stripes. A radius of 0 makes a point. */
  stripes(top: number, bottom: number, height: number, colors: readonly string[], place: Place = {}, sides = 12) {
    return this.group(place, () => {
      const slice = (Math.PI * 2) / sides;
      for (let i = 0; i < sides; i++) {
        this.#add(
          new CylinderGeometry(top, bottom, height, 1, 1, true, i * slice, slice),
          colors[i % colors.length]!,
          {},
        );
      }
    });
  }

  /** Scale the ink on small details without splitting them into another mesh. */
  ink(width: number, draw: () => void) {
    const start = this.#outlines.length;
    draw();
    for (let i = start; i < this.#outlines.length; i++) this.#outlines[i] = this.#outlines[i]! * width;
  }

  #add(source: BufferGeometry, hex: string, place: Place) {
    const geometry = source.index ? source.toNonIndexed() : source;
    const position = geometry.getAttribute("position");
    const { rough = 0 } = place;
    const point = new Vector3();

    if (rough > 0) {
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i);
        const { x, y, z } = point;
        const [rx, ry, rz] = [Math.round(x * 1e3) / 1e3, Math.round(y * 1e3) / 1e3, Math.round(z * 1e3) / 1e3];
        position.setXYZ(
          i,
          x + wobble(rx, ry, rz, 1) * rough,
          y + wobble(rx, ry, rz, 2) * rough,
          z + wobble(rx, ry, rz, 3) * rough,
        );
      }
    }
    geometry.applyMatrix4(this.#matrix.clone().multiply(matrixFrom(place)));
    geometry.computeVertexNormals();

    // Outlines need normals averaged across faces, or the black hull cracks open at corners.
    const normal = geometry.getAttribute("normal");
    const sums = new Map<number, Vector3>();
    const corners = Array.from({ length: position.count }, (_, i) => {
      const spot = spotAt(position.getX(i), position.getY(i), position.getZ(i));
      let sum = sums.get(spot);
      if (!sum) sums.set(spot, (sum = new Vector3()));
      return sum.add(point.fromBufferAttribute(normal, i));
    });
    for (const sum of sums.values()) sum.normalize();

    const color = this.#paint(new Color(hex));
    for (let i = 0; i < position.count; i++) {
      const smooth = corners[i]!;
      this.#positions.push(position.getX(i), position.getY(i), position.getZ(i));
      this.#normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      this.#colors.push(color.r, color.g, color.b);
      this.#outlines.push(smooth.x, smooth.y, smooth.z);
      const height = this.#sway ? Math.max(0, position.getY(i) - this.#sway.foot) : 0;
      this.#sways.push(height ** 1.6 * (this.#sway?.strength ?? 0));
    }
    source.dispose();
    geometry.dispose();
    return this;
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.#positions), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(this.#normals), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(this.#colors), 3));
    geometry.setAttribute("outline", new BufferAttribute(new Float32Array(this.#outlines), 3));
    if (this.#sways.some((sway) => sway > 0)) {
      geometry.setAttribute("sway", new BufferAttribute(new Float32Array(this.#sways), 1));
    }
    geometry.computeBoundingSphere();
    return geometry;
  }
}

/** Small helper for one-off models. */
export const model = (build: (kit: Kit) => void, paint?: (color: Color) => Color) => {
  const kit = new Kit(paint);
  build(kit);
  return kit.build();
};
