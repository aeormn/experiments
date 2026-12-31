/**
 * The carved body: large flat planes, fixed to the bones. Points move with the bones and every
 * plane stays flat, so it bends only along its edges.
 */

import { Matrix4, Vector3 } from 'three';
import type { Face } from '../../../components/portraits/model/face';
import { blend, Mesh, tone, type Paint } from '../../../components/portraits/model/mesh';
import { widthOf } from '../../../components/portraits/model/neck';
import { clamp, lerp, smooth, type V3 } from '../../../components/portraits/model/vec';
import { noise } from '../../../components/portraits/rng';
import type { Rgb } from '../../../components/portraits/traits';
import { ANKLE, BALL_HIGH, frameIndex, NAPE, type Frame, type Placed, type Pose, type Side, type Skeleton } from './skeleton';

const TAU = Math.PI * 2;
const LEATHER: Rgb = [0.3, 0.205, 0.14];
const STRAP: Rgb = [0.25, 0.165, 0.11];
const BRASS: Rgb = [0.66, 0.5, 0.27];
/** Planes around the trunk, and around a limb. */
const AROUND = 12;
const LIMB = 8;

/** A point fixed to a frame, or to the skirt, which hangs over both legs. */
interface Point {
  frame: number;
  at: V3;
  skirt?: { across: number; front: number; inside: boolean };
  /** How far breathing moves it outward. */
  breath?: number;
}
type Painter = (row: number, column: number) => Omit<Paint, 'part'>;

/** How much each leg pulls at a part of the skirt that faces some way. */
function pulls(right: number, left: number): [number, number] {
  const share = 1 / (1 + Math.exp(-2.6 * (right - left)));
  return [share, 1 - share];
}

export class Figure {
  private readonly points: Point[] = [];
  private readonly corners: number[] = [];
  /** The still attributes, in the pose in which he is carved. */
  readonly mesh = new Mesh();
  private readonly world: Float32Array;

  constructor(private readonly skeleton: Skeleton, private readonly face: Face) {
    this.trunk();
    for (const side of [1, -1] as const) {
      this.sleeve(side);
      this.hand(side);
      this.leg(side);
      this.boot(side);
    }
    this.belt();
    this.world = new Float32Array(this.points.length * 3);
  }

  // Making

  private point(frame: Frame, side: Side, at: V3, more: Partial<Point> = {}): number {
    return this.points.push({ frame: frameIndex(frame, side), at, ...more }) - 1;
  }

  /** Corners run counterclockwise from outside. Attributes don't depend on the pose, so any shape will do for them here. */
  private plane(corners: readonly number[], paint: Omit<Paint, 'part'>): void {
    for (let i = 1; i < corners.length - 1; i++) {
      this.corners.push(corners[0], corners[i], corners[i + 1]);
      this.mesh.polygon([[0, 0, 0], [1, 0, 0], [0, 1, 0]], { ...paint, part: 'build' });
    }
  }

  /** Joins rings into a skin. `inward` turns it around, for rings that go down, or for the mirrored side. */
  private loft(rings: readonly (readonly number[])[], inward: boolean, seed: number, paint: Painter): void {
    for (let r = 0; r < rings.length - 1; r++) {
      const n = rings[r].length;
      for (let k = 0; k < n; k++) {
        const next = (k + 1) % n;
        const [a, b, c, d] = [rings[r][k], rings[r][next], rings[r + 1][next], rings[r + 1][k]];
        // Which way a plane folds is chance, but the same on both sides of the body.
        const halves = noise(seed, r * 37 + k) > 0 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
        for (const half of halves) this.plane(inward ? half.reverse() : half, { vary: noise(seed + 1, r * 37 + k), ...paint(r, k) });
      }
    }
  }

  private cap(ring: readonly number[], inward: boolean, paint: Omit<Paint, 'part'>): void {
    this.plane(inward ? [...ring].reverse() : ring, paint);
  }

  /** Points around an upright axis, from the front. Between 0 and 1, `square` makes the corners fuller. */
  private around(frame: Frame, side: Side, n: number, [y, z, width, depth]: readonly [number, number, number, number], { square = 0, rough = 0, lift = 0, seed = 0, dip = 0, breath = 0, x = 0 } = {}): number[] {
    return Array.from({ length: n }, (_, k) => {
      const angle = ((k + 0.5) / n) * TAU;
      const full = (v: number) => Math.sign(v) * Math.abs(v) ** (1 - 0.45 * square);
      // Both halves of the trunk are cut alike.
      const mirrored = n === AROUND ? Math.min(k, n - 1 - k) : k;
      const r = 1 + rough * noise(seed, mirrored);
      const [across, front] = [full(Math.sin(angle)) * r, full(Math.cos(angle)) * r];
      return this.point(frame, side, [side * (x + across * width), y - dip * Math.max(0, Math.cos(angle)) ** 3 + lift * noise(seed + 200, mirrored), z + front * depth], { breath: breath * Math.max(0, 0.3 + front) });
    });
  }

  /** What weight and frame add to the trunk. */
  private readonly build = () => {
    const { face } = this;
    const fat = clamp(face.m('fat'), -1.5, 2);
    return { wide: 1 + 0.05 * fat, deep: 1 + 0.07 * fat, belly: 0.16 * Math.max(0, fat), chest: 1 + 0.025 * face.m('shoulders') };
  };

  private trunk(): void {
    const { face, skeleton: s } = this;
    const { wide, deep, belly, chest } = this.build();
    const head = s.proportions.head;
    const [w, neck] = [widthOf(face) * head, s.neck];
    const across = s.shoulder;
    const torso = s.neck / 1.96;
    const cloth: Painter = (r, k) => ({ color: tone(face.cloth, 1 + 0.05 * noise(41, r * 20 + k)) });

    // From the top down.
    const collar = [neck + 0.04 * head, 0, w * 1.42 + 0.03, w * 1.2 + 0.03] as const;
    const rings = [
      this.around('chest', 1, AROUND, collar, { dip: 0.2 * head }),
      this.around('chest', 1, AROUND, [neck - 0.2 * torso, -0.08, lerp(collar[2], across, 0.5), 0.66 * chest], { dip: 0.16, rough: 0.05, lift: 0.04, seed: 1 }),
      this.around('chest', 1, AROUND, [s.shoulderHigh + 0.02 * torso, -0.06, across * 1.05, 0.84 * chest], { square: 0.3, rough: 0.05, lift: 0.07, seed: 2, breath: 0.012 }),
      this.around('chest', 1, AROUND, [0.78 * torso, 0.02, across * 0.98, 0.98 * chest], { square: 0.6, rough: 0.045, lift: 0.13, seed: 3, breath: 0.035 }),
      this.around('chest', 1, AROUND, [-0.12 * torso, 0.01, lerp(across, 1.36, 0.45) * wide, 0.99 * deep], { square: 0.4, rough: 0.06, lift: 0.14, seed: 4, breath: 0.03 }),
      // Loose cloth gathers over the belt, which pulls it in.
      this.around('waist', 1, AROUND, [-0.02 * torso, 0.03 + belly * 0.7, 1.33 * wide, 0.98 * deep + belly], { square: 0.3, rough: 0.055, lift: 0.07, seed: 5, breath: 0.012 }),
      this.around('pelvis', 1, AROUND, [s.waist * 0.68, 0.02 + belly * 0.5, 1.17 * wide, 0.82 * deep + belly * 0.8], { square: 0.3 }),
    ];
    this.loft(rings, true, 40, (r, k) => ({ ...cloth(r, k), shade: r === 0 ? 0.92 : 1 }));

    // Below the belt it hangs in folds over the legs.
    const hang = (drop: number, width: number, depth: number, fold: number, inside = false) => Array.from({ length: AROUND }, (_, k) => {
      const angle = ((k + 0.5) / AROUND) * TAU;
      const deepness = 1 + fold * (k % 2 ? -1 : 1) + 0.03 * noise(9, k);
      const at: V3 = [Math.sin(angle) * width * deepness, -drop - 2.2 * fold * noise(10 + Math.round(drop * 9), k), Math.cos(angle) * depth * deepness + belly * 0.3];
      return this.point('pelvis', 1, at, { skirt: { across: Math.sin(angle), front: Math.cos(angle), inside } });
    });
    const long = s.thigh / 3.2;
    const top = rings[rings.length - 1];
    const skirt = [top, hang(-0.3 * torso, 1.36 * wide, 1.0 * deep, 0.03), hang(0.55 * long, 1.5 * wide, 1.12 * deep, 0.05), hang(1.15 * long, 1.58 * wide, 1.18 * deep, 0.06), hang(1.72 * long, 1.64 * wide, 1.24 * deep, 0.075)];
    this.loft(skirt, true, 50, (r, k) => ({ color: tone(face.cloth, (r === 3 ? 0.96 : 1) + 0.05 * noise(51, r * 20 + k)) }));
    const under = hang(1.66 * long, 1.5 * wide, 1.1 * deep, 0.075, true);
    const inside = hang(0.45 * long, 1.36 * wide, 0.98 * deep, 0.03, true);
    this.loft([skirt[4], under, inside], true, 60, (r) => ({ color: r ? tone(face.cloth, 0.6) : face.trimColor, shade: r ? 0.45 : 0.85, open: r ? 0.4 : 1 }));

    // The same folded collar as on the bust.
    const fold = ([y, z, width, depth]: readonly [number, number, number, number], up: number, out: number) =>
      this.around('chest', 1, AROUND, [y + up * head, z, width + out * head, depth + out * head], { dip: 0.2 * head });
    const edge = [neck + 0.04 * head, 0, w * 1.42, w * 1.2] as const;
    const folds = [fold(edge, -0.05, -0.05), fold(edge, 0.08, -0.01), fold(edge, 0.085, 0.07), fold(edge, -0.07, 0.16)];
    this.loft([...folds, folds[0]], true, 70, (r) => ({ color: face.trimColor, shade: r === 0 || r === 3 ? 0.6 : 1 }));
  }

  private belt(): void {
    const { skeleton: s } = this;
    const { wide, deep, belly } = this.build();
    const high = s.waist * 0.68;
    const [w, d] = [1.17 * wide, 0.82 * deep + belly * 0.8];
    const z = 0.02 + belly * 0.5;
    const ring = (y: number, out: number) => this.around('pelvis', 1, AROUND, [high + y, z, w + out, d + out], { square: 0.3 });
    const rings = [ring(0.17, 0), ring(0.15, 0.09), ring(-0.17, 0.12), ring(-0.19, 0)];
    this.loft(rings, true, 80, (r) => ({ color: STRAP, shade: r === 1 ? 1 : 0.7 }));

    const front = z + d + 0.1;
    const box = (x: number, y: number, half: readonly [number, number], thick: number, lean: number, color: Rgb) => {
      const at = (sx: number, sy: number, out: number) => this.point('pelvis', 1, [x + sx * half[0] + lean * (1 - sy), y + sy * half[1], front + out - (sy < 0 ? 0 : 0.02)]);
      const near = [at(-1, -1, thick), at(1, -1, thick), at(1, 1, thick), at(-1, 1, thick)];
      const far = [at(-1, -1, -0.12), at(1, -1, -0.12), at(1, 1, -0.12), at(-1, 1, -0.12)];
      this.plane(near, { color });
      for (let k = 0; k < 4; k++) this.plane([far[k], far[(k + 1) % 4], near[(k + 1) % 4], near[k]], { color, shade: 0.8 });
    };
    box(0, high - 0.01, [0.2, 0.23], 0.06, 0, BRASS);
    box(0, high - 0.01, [0.1, 0.12], 0.075, 0, STRAP);
  }

  private sleeve(side: Side): void {
    const { face, skeleton: s } = this;
    const { chest } = this.build();
    const long = s.arm / 2.4;
    const ring = (frame: Frame, y: number, width: number, depth: number, seed: number, z = 0, x = 0) => this.around(frame, side, LIMB, [y, z, width, depth], { rough: 0.07, lift: 0.07, seed, x });
    const rings = [
      ring('shoulder', 0.2, 0.2, 0.26, 11, 0, -0.3), ring('shoulder', 0.06, 0.45 * chest, 0.54 * chest, 12, 0, -0.08), ring('arm', -0.42, 0.55 * chest, 0.64 * chest, 13),
      ring('arm', -1.05 * long, 0.5, 0.54, 14), ring('arm', -1.85 * long, 0.42, 0.45, 15), ring('elbow', 0, 0.4, 0.42, 16, -0.03),
      ring('fore', -0.55 * long, 0.4, 0.43, 17), ring('fore', -1.35 * long, 0.33, 0.36, 18), ring('fore', -1.62 * long, 0.32, 0.35, 19),
    ];
    const inward = side > 0;
    this.cap(rings[0], !inward, { color: face.cloth });
    this.loft(rings, inward, 90, (r, k) => ({ color: tone(face.cloth, 1 + 0.05 * noise(91, r * 20 + k)) }));
    // A cuff, folded back.
    const cuff = [ring('fore', -1.58 * long, 0.32, 0.35, 20), ring('fore', -1.54 * long, 0.39, 0.42, 20), ring('fore', -1.88 * long, 0.37, 0.4, 20), ring('fore', -1.86 * long, 0.22, 0.24, 20)];
    this.loft(cuff, inward, 95, (r) => ({ color: face.trimColor, shade: r === 2 ? 0.5 : 1 }));
  }

  /** A mitt: the fingers are one block with a bend, and the thumb is apart. The palm faces the thigh. */
  private hand(side: Side): void {
    const { face: { skin, blush }, skeleton: s } = this;
    const size = 1.1 * s.proportions.hands;
    const inward = side > 0;
    /** `x` is away from the body, and `z` to the front. */
    const ring = (frame: Frame, y: number, x: number, z: number, thick: number, wide: number, lean = 0) =>
      [[0.55, 1], [1, 0.45], [1, -0.55], [0.5, -1], [-0.7, -0.9], [-1, 0], [-0.7, 0.9]].map(([a, b]) => this.point(frame, side, [side * (x + a * thick) * size, (y + lean * b) * size, (z + b * wide) * size]));
    const flesh: Painter = (r, k) => ({ color: tone(skin, 1 + 0.03 * noise(101, r * 9 + k)), blush: blush * (r > 1 ? 0.6 : 0.25) });
    const rings = [
      ring('fore', -s.fore / size + 0.3 / size, 0, 0, 0.17, 0.21), ring('wrist', 0, 0, 0, 0.165, 0.22), ring('hand', -0.36, 0.02, 0.03, 0.2, 0.36), ring('hand', -0.8, 0.03, 0.02, 0.19, 0.4, 0.03),
      ring('hand', -1.16, -0.05, 0.01, 0.155, 0.36, 0.04), ring('hand', -1.46, -0.21, 0, 0.115, 0.26, 0.04),
    ];
    this.loft(rings, inward, 100, flesh);
    this.cap(rings[5], inward, { color: skin, blush: blush * 0.8 });
    const thumb = (y: number, x: number, z: number, r: number) => [[1, 0], [0.3, -1], [-0.9, -0.6], [-0.9, 0.6], [0.3, 1]].map(([a, b]) => this.point('hand', side, [side * (x + a * r) * size, y * size, (z + b * r * 1.1) * size]));
    const joints = [thumb(-0.16, -0.02, 0.2, 0.13), thumb(-0.48, -0.09, 0.44, 0.135), thumb(-0.76, -0.14, 0.52, 0.115), thumb(-0.98, -0.18, 0.51, 0.07)];
    this.loft(joints, inward, 105, flesh);
    this.cap(joints[3], inward, { color: skin, blush: blush * 0.8 });
  }

  private leg(side: Side): void {
    const { face, skeleton: s } = this;
    const long = s.thigh / 3.2;
    const cloth = blend(tone(face.cloth, 0.62), [0.2, 0.17, 0.15], 0.45);
    const ring = (frame: Frame, y: number, width: number, depth: number, seed: number, z = 0) => this.around(frame, side, LIMB, [y, z, width, depth], { rough: 0.07, lift: 0.08, seed });
    const rings = [
      ring('thigh', 0.1, 0.52, 0.58, 21), ring('thigh', -1.1 * long, 0.58, 0.63, 22), ring('thigh', -2.2 * long, 0.56, 0.6, 23), ring('knee', 0.05, 0.5, 0.53, 24, 0.04),
      ring('shin', -0.7 * long, 0.5, 0.54, 25, -0.05), ring('shin', -1.35 * long, 0.46, 0.5, 26, -0.04),
    ];
    this.loft(rings, side > 0, 110, (r, k) => ({ color: tone(cloth, 1 + 0.06 * noise(111, r * 20 + k)), open: r < 1 ? 0.5 : r < 2 ? 0.75 : 1 }));
  }

  private boot(side: Side): void {
    const { skeleton: s } = this;
    const long = s.shin / 3.05;
    const ring = (frame: Frame, y: number, width: number, depth: number, seed: number, z = 0) => this.around(frame, side, LIMB, [y, z, width, depth], { rough: 0.04, seed });
    const leather: Painter = (r, k) => ({ color: tone(LEATHER, 1 + 0.07 * noise(121, r * 20 + k)) });
    // The folded top is wider than the trousers inside it.
    const top = [ring('shin', -1.02 * long, 0.38, 0.42, 31, -0.04), ring('shin', -0.92 * long, 0.62, 0.67, 31, -0.04), ring('shin', -1.38 * long, 0.6, 0.64, 32, -0.04), ring('shin', -1.38 * long, 0.5, 0.54, 32, -0.04)];
    this.loft(top, side > 0, 120, (r) => ({ color: tone(LEATHER, 1.3), shade: r === 1 ? 1 : 0.55 }));
    const shaft = [ring('shin', -1.3 * long, 0.52, 0.56, 33, -0.05), ring('shin', -2 * long, 0.47, 0.52, 34, -0.07), ring('shin', -2.65 * long, 0.4, 0.45, 35, -0.03), ring('ankle', -0.08, 0.4, 0.5, 36, -0.02)];
    this.loft(shaft, side > 0, 122, leather);

    /** A slice across the foot, flat at the bottom. `z` is measured from the ankle, or from the ball for the toes. */
    const slice = (frame: Frame, z: number, high: number, width: number, inset = 0) => {
      const [bottom, back] = frame === 'foot' ? [-ANKLE, 0] : [-BALL_HIGH, 0];
      const shift = 0.05 + 0.03 * z;
      return [[0.92, 0], [1, 0.16], [1, 0.5 * high], [0.55, high], [-0.55, high], [-0.95, 0.5 * high], [-0.95, 0.16], [-0.87, 0]]
        .map(([a, y]) => this.point(frame, side, [side * (a * (width - inset) + shift), bottom + y, z + back]));
    };
    const foot = [slice('foot', -0.52, 0.42, 0.32), slice('foot', -0.4, 0.72, 0.4), slice('foot', 0.12, 0.8, 0.42), slice('foot', 0.55, 0.62, 0.46), slice('ball', 0, 0.44, 0.52), slice('toe', 0.42, 0.36, 0.47), slice('toe', 0.7, 0.24, 0.3)];
    // The lowest ring of planes is the sole.
    const sole: Painter = (r, k) => ({ color: tone(k === 0 || k >= 6 ? STRAP : LEATHER, (k === 0 || k === 6 ? 0.62 : 1) * (1 + 0.07 * noise(131, r * 20 + k))) });
    this.loft(foot, side < 0, 130, sole);
    this.cap(foot[0], side > 0, { color: LEATHER });
    this.cap(foot[6], side < 0, { color: LEATHER });
  }

  // Moving

  /** Writes the corners of every plane and which way it faces. */
  pose({ frames }: Placed, { breath }: Pose, positions: Float32Array, normals: Float32Array): void {
    const { points, corners, world, skeleton: s } = this;
    const [p, legs] = [new Vector3(), [new Vector3(), new Vector3()]];
    const pelvis = frames[frameIndex('pelvis')];
    const back = new Matrix4().copy(pelvis).invert();
    const thighs = ([1, -1] as const).map((side) => new Matrix4().multiplyMatrices(back, frames[frameIndex('thigh', side)]));
    points.forEach(({ frame, at: [x, y, z], skirt, breath: chest = 0 }, i) => {
      const grown = chest * breath;
      p.set(x, y, z + grown);
      if (skirt) {
        // Cloth lies on whichever leg is further out on its side, and hangs from the belt.
        const drop = Math.max(0, -y);
        legs.forEach((leg, l) => leg.set(0, -drop, 0).applyMatrix4(thighs[l]));
        const rest = pulls(skirt.across * s.hip, -skirt.across * s.hip);
        const [a, b] = legs.map((leg) => leg.x * skirt.across + leg.z * skirt.front);
        const now = pulls(a, b);
        const loose = smooth(-0.1, 1, drop);
        p.x += loose * (legs[0].x * now[0] + legs[1].x * now[1] - s.hip * (rest[0] - rest[1]));
        p.y += loose * 0.6 * (legs[0].y * now[0] + legs[1].y * now[1] + drop);
        p.z += loose * (legs[0].z * now[0] + legs[1].z * now[1]);
        // No thigh comes through. The planes between the points cut in a little, so they stay further away.
        legs.forEach((leg, l) => {
          const [hip, down] = [l ? -s.hip : s.hip, clamp(p.y / Math.min(-0.01, leg.y), 0, 1.5)];
          const [x, z] = [p.x - lerp(hip, leg.x, down), p.z - leg.z * down];
          const away = Math.hypot(x, z) || 1;
          const push = loose * Math.max(0, (skirt.inside ? 0.8 : 1) - away);
          p.x += (x / away) * push;
          p.z += (z / away) * push;
        });
      }
      p.applyMatrix4(frames[frame]);
      world.set([p.x, p.y, p.z], i * 3);
    });
    for (let i = 0; i < corners.length; i += 3) {
      const [a, b, c] = [corners[i] * 3, corners[i + 1] * 3, corners[i + 2] * 3];
      const [ux, uy, uz] = [world[b] - world[a], world[b + 1] - world[a + 1], world[b + 2] - world[a + 2]];
      const [vx, vy, vz] = [world[c] - world[a], world[c + 1] - world[a + 1], world[c + 2] - world[a + 2]];
      const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const size = Math.hypot(nx, ny, nz) || 1;
      for (let k = 0; k < 3; k++) {
        const from = corners[i + k] * 3;
        const to = (i + k) * 3;
        for (let n = 0; n < 3; n++) positions[to + n] = world[from + n];
        normals[to] = nx / size;
        normals[to + 1] = ny / size;
        normals[to + 2] = nz / size;
      }
    }
  }
}

/** Puts the head, which is measured from the eyes, on the end of the neck. */
export const headOn = (frames: readonly Matrix4[], size: number): Matrix4 =>
  frames[frameIndex('head')].clone().scale(new Vector3(size, size, size)).multiply(new Matrix4().makeTranslation(-NAPE[0], -NAPE[1], -NAPE[2]));
