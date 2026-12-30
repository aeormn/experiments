/** Collects flat facets for a portrait. */

import type { Rgb } from '../traits';
import { add, cross, dot, length, scale, sub, unit, type V3 } from './vec';

/** What a facet belongs to, so that clicking the face can select a feature. */
export const PARTS = ['head', 'jaw', 'cheeks', 'brow', 'eyes', 'nose', 'mouth', 'ears', 'build', 'skin', 'hair', 'beard', 'age', 'scar'] as const;
export type Part = (typeof PARTS)[number];

export interface Paint {
  /** sRGB. */
  color: Rgb;
  part: Part;
  /** How much blood shows in the skin. */
  blush?: number;
  /** Lower is a crease, which is darker in any light. */
  shade?: number;
  /** How open it is to light from above. The jaw covers the neck, but not from a candle on a table. */
  open?: number;
  /** Personal variation between facets, -1 to 1. */
  vary?: number;
  /** How much a facet ignores the light. Eyes use this to keep their gaze. */
  glow?: number;
}

export const blend = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const tone = (a: Rgb, s: number): Rgb => [Math.min(1, a[0] * s), Math.min(1, a[1] * s), Math.min(1, a[2] * s)];

/** A point of a lock: center, half width and half thickness. */
export type Knot = readonly [center: V3, width: number, thickness: number];

export class Mesh {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly colors: number[] = [];
  readonly paints: number[] = [];
  readonly opens: number[] = [];
  readonly parts: number[] = [];

  /** Corners run counterclockwise, seen from outside. */
  polygon(corners: readonly V3[], paint: Paint): void {
    for (let i = 1; i < corners.length - 1; i++) {
      const triangle = [corners[0], corners[i], corners[i + 1]];
      const normal = cross(sub(triangle[1], triangle[0]), sub(triangle[2], triangle[0]));
      if (length(normal) < 1e-8) continue;
      const n = unit(normal);
      for (const p of triangle) {
        this.positions.push(...p);
        this.normals.push(...n);
        this.colors.push(...paint.color);
        this.paints.push(paint.blush ?? 0, paint.shade ?? 1, paint.vary ?? 0, paint.glow ?? 0);
        this.opens.push(paint.open ?? 1);
        this.parts.push(PARTS.indexOf(paint.part));
      }
    }
  }

  /** Joins rings of points into a skin. Rings run counterclockwise, seen from the end. */
  loft(rings: readonly (readonly V3[])[], paint: (row: number, column: number) => Paint, closed = true): void {
    for (let r = 0; r < rings.length - 1; r++) {
      const n = rings[r].length;
      for (let k = 0; k < (closed ? n : n - 1); k++) {
        const next = (k + 1) % n;
        this.polygon([rings[r][k], rings[r][next], rings[r + 1][next], rings[r + 1][k]], paint(r, k));
      }
    }
  }

  /**
   * A tapered strand with a ridge along its outer side, so that light splits it
   * into two clean planes. `outward` says which way is out at each point.
   */
  lock(knots: readonly Knot[], outward: (p: V3) => V3, paint: (row: number, column: number) => Paint): void {
    const rings = knots.map(([center, width, thickness], i) => {
      const along = unit(sub(knots[Math.min(i + 1, knots.length - 1)][0], knots[Math.max(i - 1, 0)][0]));
      const raw = outward(center);
      const out = unit(add(raw, along, -dot(raw, along)));
      const side = cross(out, along);
      return [
        add(center, side, width),
        add(add(center, out, thickness), side, width * 0.12),
        add(center, side, -width),
        add(center, out, -thickness * 0.6),
      ];
    });
    this.loft(rings, (r, k) => paint(r, k));
    this.polygon([...rings[0]].reverse(), paint(0, 0));
    this.polygon(rings[rings.length - 1], paint(knots.length - 1, 0));
  }

  /** A faceted lump, for curls, knots and beads. */
  lump(center: V3, radius: V3, paint: (i: number) => Paint, wobble: (i: number) => number = () => 0): void {
    const f = (1 + Math.sqrt(5)) / 2;
    const corners = ICO_POINTS.map(([a, b, c], i): V3 => {
      const p = scale(unit([a === 2 ? f : a === -2 ? -f : a, b === 2 ? f : b === -2 ? -f : b, c === 2 ? f : c === -2 ? -f : c]), 1 + wobble(i));
      return [center[0] + p[0] * radius[0], center[1] + p[1] * radius[1], center[2] + p[2] * radius[2]];
    });
    ICO_FACES.forEach((face, i) => this.polygon(face.map((k) => corners[k]), paint(i)));
  }
}

/** An icosahedron, where 2 stands for the golden ratio. */
const ICO_POINTS: readonly V3[] = [
  [-1, 2, 0], [1, 2, 0], [-1, -2, 0], [1, -2, 0], [0, -1, 2], [0, 1, 2],
  [0, -1, -2], [0, 1, -2], [2, 0, -1], [2, 0, 1], [-2, 0, -1], [-2, 0, 1],
];
const ICO_FACES: readonly V3[] = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];
