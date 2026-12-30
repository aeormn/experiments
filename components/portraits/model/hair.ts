/**
 * Hair is built from large locks that follow the direction it is combed, over a
 * thin cap that hides the scalp. The hairline belongs to the person, and the
 * style decides what grows from it.
 */

import type { Head, Name } from './head';
import type { Face } from './face';
import { blend, tone, type Knot, type Mesh, type Paint } from './mesh';
import { add, clamp, curve, dot, lerp, mix, smooth, sub, unit, type V3 } from './vec';

const RAD = Math.PI / 180;

class Hair {
  readonly face;
  /** Pairs of azimuth and elevation, from the front to the back. */
  private readonly line: [number, number][];
  private count = 0;
  readonly wave: number;

  constructor(readonly mesh: Mesh, readonly head: Head) {
    const { face } = head;
    this.face = face;
    this.wave = [0, 0.5, 1, 1][face.texture];
    const angles = (p: V3): [number, number] => {
      const d = unit(sub(p, head.middle));
      return [Math.atan2(d[0], d[2]) / RAD, Math.asin(d[1]) / RAD];
    };
    const { receding: r, peak } = face;
    const high = 1.5 + 2.5 * face.hairline;
    const up = ([a, e]: [number, number], by: number): [number, number] => [a, e + by];
    this.line = [
      up([0, angles(head.at('hairC'))[1]], high + 14 * r + 2 - 7 * peak),
      up(angles(head.at('h1')), high + 26 * r - 1 + 4 * peak),
      up(angles(head.at('h2')), high + 20 * r + 3 * peak),
      up(angles(head.at('h3')), -4 + 5 * r),
      angles(mix(head.at('k3'), head.at('a1'), 0.55)),
      angles(add(head.at('a1'), [0.02, 0.1, 0.02])),
      angles(add(head.at('a1'), [0, 0.06, -0.2])),
      angles(mix(head.at('s6'), head.at('a2'), 0.35)),
      angles(head.at('s8')),
      [180, angles(head.at('nape'))[1]],
    ];
    for (let i = 1; i < this.line.length; i++) this.line[i][0] = Math.max(this.line[i][0], this.line[i - 1][0] + 2);
  }

  /** The lowest elevation where hair grows. */
  hem(azimuth: number): number {
    const a = Math.abs(((azimuth + 540) % 360) - 180);
    for (let i = 1; i < this.line.length; i++) {
      const [[a0, e0], [a1, e1]] = [this.line[i - 1], this.line[i]];
      if (a <= a1) return lerp(e0, e1, (a - a0) / (a1 - a0));
    }
    return this.line[this.line.length - 1][1];
  }

  private lift(direction: V3, height: number): V3 {
    const hit = this.head.cast(this.head.middle, direction) ?? add(this.head.middle, direction, 0.8);
    return add(hit, direction, height);
  }

  /** A point over the scalp, by azimuth from the front and elevation. */
  polar(azimuth: number, elevation: number, height: number): V3 {
    const [a, e] = [azimuth * RAD, elevation * RAD];
    return this.lift([Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], height);
  }

  /** A point on an arc from the brow over the crown to the nape, `side` degrees off center. */
  arc(over: number, side: number, height: number): V3 {
    const [o, s] = [over * RAD, side * RAD];
    return this.lift([Math.sin(s), Math.cos(s) * Math.sin(o), Math.cos(s) * Math.cos(o)], height);
  }

  /** Where such an arc crosses the hairline at the front. */
  arcStart(side: number): number {
    for (let over = 5; over < 90; over += 2) {
      const [o, s] = [over * RAD, side * RAD];
      const d: V3 = [Math.sin(s), Math.cos(s) * Math.sin(o), Math.cos(s) * Math.cos(o)];
      if (Math.asin(d[1]) / RAD > this.hem(Math.atan2(d[0], d[2]) / RAD)) return over;
    }
    return 90;
  }

  paint(seed: number, shade = 1): Paint {
    const { face } = this;
    return { color: tone(face.hairColor, 1 + 0.11 * face.quirk(1200 + seed)), part: 'hair', vary: face.quirk(1500 + seed), shade };
  }

  outward = (p: V3): V3 => {
    const d = sub(p, this.head.middle);
    return unit([d[0], Math.max(d[1], 0) * 1.0, d[2]]);
  };

  /** One lock along a path. Sizes are its half width and thickness at the thickest. */
  lock(path: V3[], width: number, thickness: number, { root = 0.7, tip = 0.12, samples = 6, wave = this.wave, outward = this.outward } = {}): void {
    const seed = this.count++;
    const points = curve(path, samples);
    const knots = points.map((p, i): Knot => {
      const t = i / (samples - 1);
      const size = t < 0.35 ? lerp(root, 1, t / 0.35) : lerp(1, tip, ((t - 0.35) / 0.65) ** 1.6);
      const swing = wave * 0.05 * Math.sin(i * 2.1 + seed * 1.3) * Math.min(1, t * 2);
      const bulge = 1 + wave * 0.15 * (i % 2 ? 1 : -0.6);
      return [add(p, [swing, 0, swing * 0.5]), width * size * bulge, thickness * size * bulge];
    });
    this.mesh.lock(knots, outward, (r, k) => this.paint(seed * 7 + (k === 0 || k === 3 ? 0 : 3) + Math.floor(r / 3), k > 1 ? 0.8 : 1));
  }

  /** The layer that hides the scalp. `height` gives its thickness, by elevation 0 to 1. */
  cap(height: (azimuth: number, up: number) => number, rough: number, raise = 0): void {
    const [columns, rows] = [26, 6];
    const rings: V3[][] = [];
    for (let row = 0; row <= rows + 1; row++) {
      rings.push(Array.from({ length: columns }, (_, c) => {
        const azimuth = (c / columns) * 360;
        const front = clamp(1 - Math.abs(((azimuth + 540) % 360) - 180) / 80);
        const hem = this.hem(azimuth) + raise + 3.2 * this.face.quirk(1700 + c) * (0.4 + front);
        const t = Math.min(row, rows) / rows;
        const elevation = lerp(86, hem, t ** 0.9);
        const comb = (c % 2 ? 0.5 : -0.5) * (1 - this.wave * 0.5) + this.face.quirk(1800 + row * columns + c) * this.wave;
        // Thin at the hairline, so that hair grows out of the skin instead of sitting on it.
        const edge = 1 - 0.8 * smooth(0.62, 1, t);
        const h = height(azimuth, 1 - t) * edge + rough * comb * edge * Math.min(1, t * 3);
        return this.polar(azimuth, elevation, row > rows ? -0.04 : Math.max(0.022, h));
      }).reverse());
    }
    const paint = (r: number, c: number) => this.paint(3000 + (c >> 1) + r * 40);
    this.mesh.loft(rings, paint);
    this.mesh.polygon([...rings[0]].reverse(), this.paint(3999));
  }

  /** Evenly spread curls over everything that grows above `raise`. */
  curls(size: number, height: number, amount: number, raise = 4): void {
    for (let i = 0; i < amount; i++) {
      const y = 1 - (i / amount) * 1.75;
      const angle = i * 137.508;
      const elevation = Math.asin(clamp(y, -1, 1)) / RAD;
      const azimuth = (angle % 360) - 180;
      if (elevation < this.hem(azimuth) + raise) continue;
      const seed = this.count++;
      const grow = size * (1 + 0.22 * this.face.quirk(2100 + i));
      const low = smooth(-40, 45, elevation);
      this.mesh.lump(this.polar(azimuth, elevation, height * lerp(0.55, 1, low)), [grow, grow * 0.92, grow], (k) => this.paint(4000 + seed * 5 + (k % 3)), (k) => 0.12 * this.face.quirk(2300 + seed * 12 + k));
    }
  }

  /** A plait: links that lean left and right in turn. */
  plait(path: V3[], width: number, links: number, tie = true): void {
    const points = curve(path, links * 2 + 1);
    const forward = (): V3 => [0, 0.05, 1];
    for (let i = 0; i < links; i++) {
      const [a, b, c] = [points[i * 2], points[i * 2 + 1], points[Math.min(points.length - 1, i * 2 + 3)]];
      const size = width * (1 - (0.35 * i) / links);
      const lean = (i % 2 ? 1 : -1) * size * 0.3;
      this.lock([add(a, [lean, 0, 0]), add(b, [-lean * 0.4, 0, 0.01]), add(c, [-lean, 0, 0])], size, size * 0.85, { samples: 4, root: 0.35, tip: 0.3, wave: 0, outward: forward });
    }
    if (!tie) return;
    const end = points[points.length - 1];
    this.mesh.lump(end, [width * 0.5, width * 0.4, width * 0.5], () => ({ color: this.face.trimColor, part: 'hair' }));
    this.lock([end, add(end, [0, -0.2, 0.01])], width * 0.45, width * 0.4, { samples: 3, root: 1, wave: 0, outward: forward });
  }
}

export function hair(mesh: Mesh, head: Head): void {
  const { face } = head;
  if (face.cut === 'shaved') return;
  const h = new Hair(mesh, head);
  const { wave } = h;
  const tight = face.texture === 3;
  const thin = face.volume;
  const flat = (top: number, side: number) => (_: number, up: number) => lerp(side, top, smooth(0, 0.75, up)) * thin;
  const partSide = face.quirk(34) > 0 ? 1 : -1;
  const jitter = (i: number) => face.quirk(2600 + i);

  switch (face.cut) {
    case 'cropped':
      h.cap(flat(tight ? 0.09 : 0.055, tight ? 0.055 : 0.03), 0.016 + 0.02 * wave);
      break;

    case 'swept back': {
      if (tight) { h.cap(flat(0.12, 0.07), 0.04); h.curls(0.15, 0.09, 85); break; }
      h.cap(flat(0.07, 0.035), 0.02);
      const high = 0.15 * thin;
      for (let i = -5; i <= 5; i++) {
        const side = i * 13;
        const layer = i % 2 ? 0.028 : 0;
        const start = h.arcStart(side) + 3;
        const center = Math.cos(side * RAD * 1.1);
        const s = side + 3 * jitter(side + 70);
        h.lock([h.arc(start, s, 0.012), h.arc(start + 9, s, 0.05 + layer + high * center), h.arc(lerp(start, 180, 0.3), s * 0.98, 0.04 + layer + high * center), h.arc(118, s * 0.92, 0.07 + layer), h.arc(160, s * 0.8, 0.06), h.arc(196, s * 0.62, 0.05)],
          0.175, 0.05 + 0.02 * center, { samples: 7, root: 0.8, tip: 0.35 });
      }
      break;
    }

    case 'side part': {
      if (tight) { h.cap(flat(0.13, 0.05), 0.035); h.curls(0.13, 0.11, 100, 18); break; }
      h.cap(flat(0.05, 0.035), 0.02);
      const part = 27 * partSide;
      const start = h.arcStart(part) + 4;
      for (let i = 0; i < 8; i++) {
        const over = lerp(start, 150, i / 7);
        const lead = clamp(1 - i / 3);
        // Over the top to the far side, with the front lock dipping to the brow.
        h.lock([h.arc(over, part, 0.03), h.arc(over - 3 * lead, part * 0.35, 0.16 * thin), h.arc(over - 5 * lead, -part * 0.7, 0.17 * thin), h.arc(over - 2 * lead, -part * 1.9, 0.12), h.arc(over + 6, -part * 2.75, 0.05)],
          0.13, 0.06, { samples: 8, root: 0.6, tip: 0.3 });
        h.lock([h.arc(over, part, 0.03), h.arc(over, part * 1.6, 0.085), h.arc(over + 4, part * 2.3, 0.065), h.arc(over + 8, part * 2.85, 0.035)], 0.125, 0.045, { samples: 5, root: 0.6, tip: 0.3 });
      }
      break;
    }

    case 'fringe': {
      if (tight) { h.cap(flat(0.14, 0.12), 0.04); h.curls(0.15, 0.12, 105, -6); break; }
      h.cap(flat(0.07, 0.07), 0.02);
      for (const [layer, turn] of [[0, 0], [1, 8]] as const) {
        for (let i = 0; i < 22; i++) {
          const azimuth = -180 + i * (360 / 22) + turn;
          const a = Math.abs(((azimuth + 540) % 360) - 180);
          const low = a < 62 ? lerp(19, 14, a / 62) - face.receding * 4 + 1.6 * jitter(i + layer * 30) : a < 112 ? lerp(-2, -22, (a - 62) / 50) : -38;
          const end = low + layer * (a < 62 ? 13 : 20);
          const sweep = partSide * (a < 62 ? 7 : 0);
          h.lock([h.polar(azimuth, 84, 0.06), h.polar(azimuth, 62, 0.1 + layer * 0.035), h.polar(azimuth + sweep * 0.4, lerp(62, end, 0.55), 0.105 + layer * 0.03), h.polar(azimuth + sweep, end, 0.055 + layer * 0.03)],
            0.17, 0.04, { samples: 6, root: 0.35, tip: 0.72 });
        }
      }
      break;
    }

    case 'tousled': {
      if (face.texture >= 2) {
        h.cap(flat(tight ? 0.2 : 0.14, tight ? 0.17 : 0.1), 0.05);
        h.curls(tight ? 0.17 : 0.15, (tight ? 0.25 : 0.17) * thin, 120, 3);
        break;
      }
      h.cap(flat(0.1, 0.055), 0.03);
      for (let i = 0; i < 64; i++) {
        const elevation = Math.asin(1 - (i / 64) * 1.12) / RAD;
        const azimuth = ((i * 137.508) % 360) - 180;
        if (elevation < h.hem(azimuth) + 6) continue;
        const twist = 26 * jitter(i) + 14 * partSide;
        const fall = 24 + 12 * jitter(i + 60);
        const end = Math.max(elevation - fall, h.hem(azimuth + twist) - 9);
        h.lock([h.polar(azimuth, elevation, 0.05), h.polar(azimuth + twist * 0.45, lerp(elevation, end, 0.4), 0.17 * thin), h.polar(azimuth + twist, end, 0.09 + 0.05 * jitter(i + 120))], 0.16, 0.06, { samples: 5, root: 0.7, tip: 0.12 });
      }
      break;
    }

    case 'long': {
      h.cap(flat(0.06, 0.04), 0.02 + 0.02 * wave);
      const [locks, width] = tight ? [15, 0.075] : [9, 0.19];
      const start = h.arcStart(0) + 3;
      const reach = lerp(-1.35, -2.2, face.quirk(35) * 0.5 + 0.5);
      for (const side of [1, -1] as const) {
        for (let i = 0; i < locks; i++) {
          const t = i / (locks - 1);
          const over = lerp(start, 158, t);
          const out = 0.07 + 0.05 * wave;
          // Falls beside the face, behind the shoulder, or down the back.
          const angle = lerp(78, 172, t ** 0.9) * RAD;
          const hang = (y: number, spread: number): V3 => [side * Math.sin(angle) * spread, y, Math.cos(angle) * spread * 1.08 - 0.06];
          const end = reach + 0.1 * jitter(i + (side > 0 ? 0 : 20));
          const rest = end < -1.5 ? smooth(0, 0.45, 0.45 - t) : 0;
          const path = [h.arc(over, side * 2, 0.02), h.arc(over + 2, side * 24, 0.07 + 0.03 * wave), h.arc(lerp(over, 92, 0.12), side * 52, out), h.arc(lerp(over, 92, 0.25), side * 74, out), hang(-0.42, 0.86 + 0.06 * wave), hang(-0.95, 0.84 + 0.1 * wave), hang(lerp(-0.95, end, 0.6), 0.8 + 0.12 * wave), hang(end, 0.74 + 0.1 * wave)];
          const last = path.length - 1;
          path[last] = add(path[last], [0, 0, 0.62 * rest]);
          path[last - 1] = add(path[last - 1], [0, 0, 0.3 * rest]);
          // Hanging locks turn their broad side to the front or back, like a curtain.
          const facing = 1 - smooth(0, 0.75, t);
          const outward = (p: V3): V3 => {
            const free = 1 - smooth(-0.6, 0.05, p[1]);
            return unit(mix(h.outward(p), [side * 0.45, 0, t < 0.45 ? 0.9 : -0.9], free * 0.95));
          };
          h.lock(path, width * lerp(0.85, 1, thin) * (1 + 0.15 * facing), tight ? 0.055 : 0.06, { samples: 13, root: 0.5, tip: tight ? 0.55 : 0.3, outward });
        }
      }
      break;
    }

    case 'braids': {
      h.cap(flat(0.045, 0.035), 0.014);
      const start = h.arcStart(0) + 3;
      for (const side of [1, -1] as const) {
        for (let i = 0; i < 7; i++) {
          const over = lerp(start, 160, i / 6);
          h.lock([h.arc(over, side * 2, 0.018), h.arc(over + 2, side * 28, 0.05), h.arc(lerp(over, 105, 0.3), side * 56, 0.05), h.polar(side * lerp(100, 116, i / 6), 0, 0.045), h.polar(side * 112, -22, 0.03)], 0.12, 0.035, { samples: 7, root: 0.5, tip: 0.4, wave: wave * 0.3 });
        }
        const width = face.male ? 0.66 : 0.6;
        h.plait([h.polar(side * 110, -20, 0.04), [side * 0.72, -0.75, 0.02], [side * width, -1.25, 0.34], [side * width * 0.94, -1.7, 0.56], [side * width * 0.9, -2.15, 0.64]], 0.165, 8);
      }
      break;
    }

    case 'knot': {
      h.cap(flat(0.04, 0.028), 0.012);
      const at: V3 = h.arc(114, 0, 0.1);
      const to = unit(sub(at, head.middle));
      for (let i = 0; i < 20; i++) {
        const azimuth = i * 18 + 9;
        const e = (h.hem(azimuth) + 3) * RAD;
        const from: V3 = [Math.sin(azimuth * RAD) * Math.cos(e), Math.sin(e), Math.cos(azimuth * RAD) * Math.cos(e)];
        const between = (t: number, height: number): V3 => {
          const d = unit(mix(from, to, t));
          return add(head.cast(head.middle, d) ?? add(head.middle, d, 0.8), d, height);
        };
        if (dot(from, to) < -0.92) continue;
        h.lock([between(0, 0.012), between(0.3, 0.05), between(0.65, 0.055), between(0.95, 0.06)], 0.125, 0.035, { samples: 6, root: 0.8, tip: 0.35, wave: wave * 0.3 });
      }
      const knot = add(at, to, 0.1);
      mesh.lump(add(at, to, -0.01), [0.15, 0.1, 0.15], () => ({ color: face.trimColor, part: 'hair' }));
      const size = face.male ? 0.2 : 0.29;
      mesh.lump(add(knot, to, size * 0.4), [size * 1.1, size, size * 1.05], (k) => h.paint(5000 + (k % 5)), (k) => 0.14 * face.quirk(2900 + k));
      break;
    }
  }
}

/** How far a beard stands out from each landmark, and how far it hangs. */
const GROWTH: Record<string, Partial<Record<Name, readonly [out: number, down: number]>>> = {
  moustache: { sub: [0.015, 0], n7: [0.012, 0], m1: [0.012, 0], lipT: [0.012, 0] },
  'chin beard': {
    sub: [0.02, 0], n7: [0.02, 0], m1: [0.04, 0.02], lipT: [0.04, 0.015], m3: [0.05, 0.01], m5: [0.03, 0], lipB: [0.035, 0], chinT: [0.08, 0.05], j1: [0.06, 0.05],
    chinB: [0.08, 0.16], j2: [0.05, 0.12], j0: [0.012, 0],
  },
  short: {
    sub: [0.02, 0], n7: [0.02, 0], m1: [0.04, 0.02], lipT: [0.036, 0.015], m3: [0.035, 0], k4: [0.012, 0], m5: [0.015, 0], lipB: [0.025, 0], chinT: [0.055, 0.02], j1: [0.055, 0.02],
    chinB: [0.055, 0.045], j2: [0.05, 0.045], j0: [0.045, 0], j3: [0.05, 0.02], j4: [0.045, 0.035], j5: [0.04, 0.015], k6: [0.022, 0], k5: [0.02, -0.03], a2: [0.008, 0], j6: [0.02, 0.02], throat: [0.02, 0.02],
  },
  full: {
    sub: [0.03, 0], n7: [0.03, 0], m1: [0.065, 0.035], lipT: [0.06, 0.028], m3: [0.06, 0], k4: [0.022, 0], m5: [0.03, 0], lipB: [0.045, 0], chinT: [0.12, 0.08], j1: [0.12, 0.08],
    chinB: [0.12, 0.2], j2: [0.11, 0.18], j0: [0.09, 0.02], j3: [0.12, 0.07], j4: [0.11, 0.14], j5: [0.08, 0.06], k6: [0.04, 0], k5: [0.04, -0.02], a2: [0.015, 0], j6: [0.04, 0.1], throat: [0.04, 0.14],
  },
};
for (const grown of [GROWTH['chin beard'], GROWTH.short, GROWTH.full]) {
  // Halfway between the chin and the throat.
  const [front, back] = [grown.chinB!, grown.throat ?? [0, 0]];
  grown.roll = [(front[0] + back[0]) / 2, (front[1] + back[1]) / 2];
  if (grown.j6) grown.rollSide = grown.roll;
}
GROWTH.stubble = GROWTH.short;
GROWTH.long = GROWTH.full;

const PATCHES = [
  'lipT m1 n7 sub', 'm1 m3 k4 n7', 'chinT j1 m5 lipB', 'chinB j2 j1 chinT', 'j1 j0 m3 m5', 'm3 j0 k5 k4', 'j1 j3 j0', 'j0 j3 k5', 'j3 j5 k6 k5',
  'j2 j4 j3 j1', 'j4 j5 j3', 'j5 a2 k6', 'roll rollSide j2 chinB', 'throat j6 rollSide roll', 'rollSide j4 j2', 'j6 j4 rollSide', 'j6 j5 j4',
].map((p) => p.split(' ') as Name[]);

/** How much facial hair shadows the skin at a landmark. */
export function stubble({ face }: Head): (name: Name) => number {
  // A close shave still leaves a shadow where much would grow.
  const growth = GROWTH[face.trim === 'none' ? 'stubble' : face.trim];
  const amount = { none: 0.16, stubble: 0.75 }[face.trim] ?? 1.1;
  return (name) => Math.min(1, (growth[name]?.[0] ?? 0) * 30) * Math.min(1, amount * (0.15 + face.growth.density)) * covers(face, name);
}

/** How much of a landmark the beard reaches, 0 to 1. The chin comes first, then the cheeks with the corner of the jaw. */
const LAST: Partial<Record<Name, number>> = { k4: 0.6, k5: 0.6, k6: 0.6, a2: 0.6, j5: 0.6, j6: 0.3, rollSide: 0.2, j0: 0.2, j3: 0.15, j4: 0.15 };
const covers = ({ growth: { density, reach } }: Face, name: Name): number => smooth(-0.25, 0.1, 0.6 * reach + 0.65 * density - (LAST[name] ?? 0));

export function beard(mesh: Mesh, head: Head): void {
  const { face } = head;
  // Too little growth leaves only stubble, whatever the trim.
  if (face.trim === 'none' || face.trim === 'stubble' || face.growth.density < 0.12) return;
  const paint = (seed: number, shade = 1): Paint => ({ color: tone(thin, 0.96 + 0.1 * face.quirk(5200 + seed)), part: 'beard', vary: face.quirk(5400 + seed), shade });
  // Skin shows through a sparse beard.
  const full = lerp(0.42, 1.18, face.growth.density);
  const thin = blend(face.skin, face.beardColor, smooth(0.05, 0.5, face.growth.density) * 0.45 + 0.55);
  const outward = (p: V3): V3 => unit([p[0], 0, p[2] - 0.1]);
  const wave = [0, 0.4, 0.8, 1][face.texture];
  const lock = (path: V3[], width: number, thickness: number, seed: number, tip = 0.1) => {
    const samples = 6;
    const knots = curve(path, samples).map((p, i): Knot => {
      const t = i / (samples - 1);
      const size = (t < 0.4 ? lerp(0.7, 1, t / 0.4) : lerp(1, tip, (t - 0.4) / 0.6)) * (1 + wave * 0.2 * (i % 2 ? 1 : -1));
      return [p, width * size, thickness * size];
    });
    mesh.lock(knots, outward, (r, k) => paint(seed * 5 + (k === 0 || k === 3 ? 0 : 2) + (r >> 2), k > 1 ? 0.82 : 1));
  };

  const growth = GROWTH[face.trim];
  const bushy = (1 + 0.12 * face.texture) * full;
  const grow = (name: Name, side: 1 | -1): V3 => {
    const p = head.at(name, side);
    const [out, down] = growth[name] ?? [0, 0];
    const away = unit([p[0], (p[1] + 0.75) * 0.35, p[2] - 0.25]);
    return add(add(p, away, out * bushy * covers(face, name)), [0, -down * bushy * covers(face, name), 0]);
  };
  if (face.trim !== 'moustache') {
    PATCHES.forEach((names, i) => {
      const grows = (name: Name) => growth[name] !== undefined && covers(face, name) > 0.5;
      // A triangle that stretched to a bare corner would stick out as a spike.
      if (names.length === 3 ? !names.every(grows) : names.filter(grows).length * 2 <= names.length) return;
      for (const side of [1, -1] as const) {
        const corners = names.map((name) => grow(name, side));
        if (side === -1) corners.reverse();
        // Splitting around a raised middle gives broken, hairy planes.
        const center = corners.reduce((sum, p) => add(sum, p, 1 / corners.length), [0, 0, 0] as V3);
        const top = add(center, outward(center), 0.014);
        corners.forEach((p, k) => mesh.polygon([p, corners[(k + 1) % corners.length], top], paint(i * 12 + k + (side > 0 ? 0 : 6))));
      }
    });
  }

  // The moustache is its own pair of locks, so that the mouth stays readable.
  const heavy = (face.trim === 'moustache' ? 1.35 : 1) * lerp(0.6, 1.15, face.growth.density);
  for (const side of [1, -1] as const) {
    const at = (name: Name) => head.at(name, side);
    const out = face.trim === 'moustache' ? 0.03 : 0.055;
    lock([
      add(mix(at('sub'), at('lipT'), 0.5), [side * 0.012, 0, out]), add(mix(at('n7'), at('m1'), 0.62), [side * 0.02, 0, out + 0.012]),
      add(at('m3'), [side * 0.02, 0.045, out]), add(at('m3'), [side * 0.07, face.trim === 'moustache' ? -0.12 : -0.05, out * 0.7]),
    ], 0.05 * heavy, 0.034 * heavy, 60 + side, 0.12);
  }

  const chin = head.at('chinB');
  if (face.trim === 'full' || face.trim === 'long') {
    // One solid mass hangs from the jaw and narrows to a ragged edge.
    const long = face.trim === 'long';
    // Where no beard grows on the jaw, the mass gathers under the chin.
    const jaw = (name: Name, side: 1 | -1) => mix(grow('j1', side), grow(name, side), covers(face, name));
    const under = (side: 1 | -1) => mix(grow('throat', 1), grow('j6', side), covers(face, 'j6'));
    const rim = [jaw('j4', -1), jaw('j3', -1), grow('j1', -1), grow('chinT', 1), grow('j1', 1), jaw('j3', 1), jaw('j4', 1)];
    const inner = [under(1), grow('throat', 1), under(-1)];
    const length = (long ? 0.86 + 0.12 * face.quirk(41) : 0.34) * bushy;
    const pivot: V3 = [0, 0, chin[2] - (long ? 0.12 : 0.2)];
    const row = (t: number, narrow: number, ragged: number): V3[] =>
      [...rim, ...inner].map((p, i) => {
        const front = i < rim.length ? 1 - Math.abs(i - 3) / 3 : 0;
        const target: V3 = [lerp(p[0], pivot[0], narrow), 0, lerp(p[2], pivot[2], narrow * 0.8)];
        const top = lerp(p[1], chin[1], Math.min(1, t * 1.6));
        const reach = length * t * lerp(long ? 0.35 : 0.5, 1, front);
        return [target[0] * (1 + 0.07 * (i % 2 ? 1 : -1) * t * (1 + wave)), top - reach - ragged * (i % 2 ? 0.09 : 0) * front, target[2] + 0.03 * (i % 2 ? 1 : -1) * front * (0.4 + t)];
      });
    const rows = long
      ? [row(0, 0, 0), row(0.3, 0.12, 0), row(0.62, 0.38, 0), row(0.86, 0.64, 0.6), row(1, 0.86, 1)]
      : [row(0, 0, 0), row(0.45, 0.12, 0), row(0.8, 0.36, 0.5), row(1, 0.7, 1)];
    mesh.loft(rows.map((r) => [...r].reverse()), (r, k) => paint(80 + r * 10 + k));
    mesh.polygon([...rows[rows.length - 1]].reverse(), { ...paint(79), open: 0.7 });
  }
  if (face.trim === 'chin beard') {
    lock([add(chin, [0, 0.02, 0.07]), add(chin, [0, -0.14, 0.06]), add(chin, [0, -0.36, 0.02])], 0.12 * full, 0.07 * full, 95);
  }
}
