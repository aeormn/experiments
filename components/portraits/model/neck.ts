/** The neck, which grows out of the open rim of the head, and what is worn around it. */

import { noise } from '../rng';
import type { Face } from './face';
import type { Head, Name } from './head';
import { tone, type Mesh, type Part } from './mesh';
import { add, clamp, lerp, mix, type V3 } from './vec';

/** Half the width of the neck. */
export const widthOf = (face: Face): number => (face.male ? 0.455 : 0.32) * (1 + 0.1 * face.m('neck') + 0.05 * face.m('fat'));

const SIDES = 14;
type Ring = readonly [y: number, z: number, width: number, depth: number];
/** The edge of the collar. The skin ends inside it. */
const collarOf = (width: number): Ring => [-1.56, -0.2, width * 1.42, width * 1.2];

/** Points around the body, from the front. The front dips by `dip`. */
const ring = ([y, z, w, d]: Ring, grow = 0, dip = 0): V3[] =>
  Array.from({ length: SIDES }, (_, k) => {
    const angle = ((k + 0.5) / SIDES) * Math.PI * 2;
    const front = Math.cos(angle);
    return [Math.sin(angle) * (w + grow), y - dip * Math.max(0, front) ** 3, z + front * (d + grow)];
  });

/** How far the Adam's apple stands out. Women have one too, but it hardly shows. */
function appleOf(face: Face): number {
  const size = face.male ? 0.105 * (1 + 0.12 * clamp(face.m('shoulders'), -2, 2) + 0.3 * face.quirk(90)) : 0.012;
  return size * (1 - 0.8 * clamp(face.m('fat') / 1.4)) * (1 + 0.15 * clamp(-face.m('fat')));
}

/**
 * A few large planes. Two cords run from behind the ears to the notch between the
 * collarbones, and split the neck into a wedge in front, two sides and a back.
 */
export function neck(mesh: Mesh, head: Head): void {
  const { face } = head;
  const w = widthOf(face);
  const full = clamp(head.full / 1.6);
  const lean = clamp(-face.m('fat'));
  const cord = (face.male ? 0.03 : 0.012) * (1 - full) + 0.02 * lean;
  const [throat, nape] = [head.at('throat'), head.at('nape')];

  // Down the front. The base sits further back than the head.
  const notch: V3 = [0, Math.min(-1.66, throat[1] - 0.16), -0.2 + w * 0.8];
  const front = (t: number, out = 0): V3 => add(mix(throat, notch, t), [0, 0, out]);
  const loose = 0.035 * clamp(face.m('age')) * (1 - full);
  // A windpipe shows on men, and is nearly smooth on women.
  const groove = face.male ? 0.03 : 0.006;
  const [above, apple, below] = [front(0.16, loose - groove * 0.4), front(0.36, appleOf(face)), front(0.64, -groove * 0.4)];

  // Down the back, which widens into the shoulders.
  const spread = face.male ? 1.32 : 1.12;
  const back: V3 = [0, lerp(nape[1], -1.6, 0.5), -0.14 - w * 0.92];
  const backLow: V3 = [0, -1.58, -0.2 - w * 1.06];

  // Just under the inner edge of the collar, so that nothing shows between skin and cloth.
  const [y, ...rest] = collarOf(w);
  const right = ring([y - 0.07, ...rest], 0.02, 0.2).slice(0, SIDES / 2);
  const center = ([, y, z]: V3): V3 => [0, y, z];
  const hem = [center(right[0]), ...right, center(right[right.length - 1])];

  const planes = (side: 1 | -1) => {
    const h = hem.map(([x, y, z]): V3 => [side * x, y, z]);
    const at = (name: Name) => head.at(name, side);
    const p = (x: number, y: number, z: number): V3 => [side * x, y, z];
    const [j5, j6, a2, s8] = [at('j5'), at('j6'), at('a2'), at('s8')];
    const high = lerp(j6[1], notch[1], 0.3);
    const ear = p(Math.min(w, Math.abs(j5[0]) * 0.86), lerp(a2[1], j5[1], 0.55), lerp(a2[2], j5[2], 0.3) - 0.06);
    const flank = add(front(0.38, -groove), [side * w * 0.26, 0, 0]);
    const strap = p(w * 0.72 + cord, high, -0.12 + w * 0.6 + cord);
    const strapLow = p(w * 0.2, notch[1] - 0.01, notch[2] + 0.01 + cord * 0.5);
    const bone = p(w * 0.86, -1.66, -0.2 + w * 0.42);
    const wide = p(w * 1.0, lerp(s8[1], -1.55, 0.5), -0.15 - w * 0.2);
    const wideLow = p(w * spread, -1.56, -0.24 - w * 0.1);
    const rear = p(w * 0.62, lerp(s8[1], -1.55, 0.5), -0.14 - w * 0.78);
    const rearLow = p(w * spread * 0.72, -1.57, -0.22 - w * 0.86);
    const floor = 'jaw', skin = 'build';
    const list: [Part, open: number, V3[]][] = [
      // Under the jaw and the ear, where the head used to be open
      [floor, lerp(0.62, 0.88, full), [j6, ear, j5]], [floor, 0.62, [j5, ear, a2]], [skin, 0.62, [a2, ear, s8]],
      // The wedge in front
      [skin, 0.66, [throat, above, flank, j6]], [skin, 0.66, [j6, flank, strap]], [skin, 0.8, [above, apple, flank]], [skin, 0.8, [apple, below, flank]],
      [skin, 0.97, [below, notch, strapLow, flank]], [skin, 0.97, [flank, strapLow, strap]],
      // The side, behind the cord. The jaw covers its top, which keeps the jawline clear.
      [skin, 0.6, [j6, strap, ear]], [skin, 0.6, [ear, strap, wide]], [skin, 0.6, [ear, wide, s8]],
      [skin, 0.97, [strap, strapLow, bone]], [skin, 0.97, [strap, bone, wideLow, wide]],
      // The back
      [skin, 0.7, [s8, wide, rear]], [skin, 0.82, [s8, rear, back, nape]], [skin, 0.97, [wide, wideLow, rearLow, rear]], [skin, 0.97, [rear, rearLow, backLow, back]],
      // Inside the collar
      [skin, 1, [notch, h[0], h[1], strapLow]], [skin, 1, [strapLow, h[1], h[2], bone]], [skin, 1, [bone, h[2], h[3], h[4], wideLow]],
      [skin, 1, [wideLow, h[4], h[5], rearLow]], [skin, 1, [rearLow, h[5], h[6], h[7]]], [skin, 1, [rearLow, h[7], h[8], backLow]],
    ];
    list.forEach(([part, open, corners], i) => {
      mesh.polygon(side === 1 ? corners : [corners[0], ...corners.slice(1).reverse()], { color: face.skin, part, open, vary: face.quirk(700 + i * 2 + (side > 0 ? 0 : 1)) });
    });
  };
  planes(1);
  planes(-1);
}

/** Shoulders in a linen tunic with a folded, open collar. */
export function tunic(mesh: Mesh, head: Head): void {
  const { face } = head;
  const width = widthOf(face);
  const wide = (face.male ? 1.38 : 1.13) * (1 + 0.08 * face.m('shoulders') + 0.04 * face.m('fat'));
  // Rings go down, so the order is turned around to face outward.
  const outside = (rings: V3[][]) => rings.map((r) => [...r].reverse());

  const collar = collarOf(width);
  const cloth: Ring[] = [collar, [-1.7, -0.22, lerp(width * 1.6, wide, 0.52), 0.53], [-1.92, -0.2, wide * 0.94, 0.62], [-2.25, -0.17, wide * 1.02, 0.7], [-3, -0.15, wide * 1.0, 0.76]];
  const seed = 800;
  mesh.loft(outside(cloth.map((r, i) => ring(r, 0.04, i === 0 ? 0.2 : i === 1 ? 0.12 : 0))), (r, k) => ({
    color: tone(face.cloth, 1 + 0.05 * noise(seed, r * 20 + k)), part: 'build', vary: noise(seed, r * 20 + k), shade: r === 0 ? 0.92 : 1,
  }));
  const [y, z, w, d] = collar;
  const fold = [ring([y - 0.05, z, w, d], -0.05, 0.2), ring([y + 0.08, z, w, d], -0.01, 0.2), ring([y + 0.085, z, w, d], 0.06, 0.2), ring([y - 0.05, z, w, d], 0.14, 0.2)];
  // The last ring is the first again, or the fold would be open from below.
  mesh.loft(outside([...fold, fold[0]]), (r, k) => ({ color: face.trimColor, part: 'build', vary: noise(9, r * 20 + k), shade: r === 0 || r === 3 ? 0.6 : 1 }));
}
