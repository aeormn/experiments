/** A round stand of planks. When he walks, the planks pass under him. */

import { Mesh, tone } from '../../../components/portraits/model/mesh';
import type { V3 } from '../../../components/portraits/model/vec';
import { noise } from '../../../components/portraits/rng';
import type { Rgb } from '../../../components/portraits/traits';

const RADIUS = 4.3;
const SIDES = 36;
const PLANK = 1.05;
const GAP = 0.035;
const WOOD: Rgb = [0.4, 0.35, 0.3];
const THICK = 0.42;

const rim = Array.from({ length: SIDES }, (_, k) => {
  const angle = (k / SIDES) * Math.PI * 2;
  return [Math.sin(angle) * RADIUS, Math.cos(angle) * RADIUS] as const;
});

/** The part of the stand between two lines across it. */
function strip(from: number, to: number, high: number): V3[] {
  let shape: (readonly [number, number])[] = [...rim];
  for (const [edge, sign] of [[from, 1], [to, -1]] as const) {
    shape = shape.flatMap((p, i) => {
      const q = shape[(i + 1) % shape.length];
      const [a, b] = [sign * (p[1] - edge), sign * (q[1] - edge)];
      const cut = [p[0] + ((q[0] - p[0]) * a) / (a - b), edge] as const;
      return [...(a >= 0 ? [p] : []), ...(a >= 0 !== b >= 0 ? [cut] : [])];
    });
  }
  return shape.map(([x, z]): V3 => [x, high, z]);
}

/** `travelled` is how far he has walked. */
export function stand(travelled: number): Mesh {
  const mesh = new Mesh();
  const first = Math.floor((travelled - RADIUS) / PLANK);
  for (let i = first; i * PLANK - travelled < RADIUS; i++) {
    const at = i * PLANK - travelled;
    const shape = strip(at + GAP, at + PLANK - GAP, 0);
    if (shape.length > 2) mesh.polygon(shape, { color: tone(WOOD, 1 + 0.12 * noise(3, i)), part: 'build', vary: noise(4, i) });
  }
  mesh.polygon(rim.map(([x, z]): V3 => [x, -0.05, z]), { color: tone(WOOD, 0.35), part: 'build', shade: 0.5 });
  const ring = (y: number, grow: number) => rim.map(([x, z]): V3 => [x * grow, y, z * grow]);
  mesh.loft([ring(-THICK, 1.03), ring(-0.1, 1.03), ring(0, 1.005), ring(-0.05, 0.985)], (r, k) => ({ color: tone(WOOD, 0.8 + 0.06 * noise(5, k)), part: 'build', vary: noise(6, r * 40 + k) }));
  return mesh;
}
