/**
 * The sculpted head. Every face shares these landmarks, so that hair, scars and
 * later tattoos can hold on to the same places on anyone. Edges sit where the
 * planes of a face turn, which is what makes few facets read as carved.
 *
 * The eyes are at a height of 0, the chin near -1.15 and the crown near 1.17.
 */

import { noise } from '../rng';
import type { Measure, Rgb } from '../traits';
import type { Face } from './face';
import { blend, tone, type Mesh, type Paint, type Part } from './mesh';
import { add, clamp, cross, dot, length, lerp, mix, sub, unit, type V3 } from './vec';

/** Points on the center line. */
const CENTER = {
  hairC: [0, 0.8, 0.66], foreC: [0, 0.5, 0.845], glabTop: [0, 0.29, 0.885], glab: [0, 0.16, 0.88], nasion: [0, 0.03, 0.805],
  bridge: [0, -0.12, 0.905], supratip: [0, -0.27, 1.025], tip: [0, -0.4, 1.135], under: [0, -0.485, 1.06], sub: [0, -0.53, 0.925],
  lipT: [0, -0.655, 0.965], lipM: [0, -0.73, 0.94], lipL: [0, -0.79, 0.965], lipB: [0, -0.865, 0.895],
  chinT: [0, -1.02, 0.945], chinB: [0, -1.15, 0.855], throat: [0, -1.09, 0.34],
  // Below the chin, where weight gathers. Without it, this lies flat between its neighbors.
  roll: [0, 0, 0],
  crown: [0, 1.17, 0], back1: [0, 0.98, -0.6], back2: [0, 0.42, -0.96], back3: [0, -0.12, -0.88], nape: [0, -0.6, -0.6],
  // Between the others, and only used on a shaved head.
  top: [0, 0, 0], rear: [0, 0, 0], upper: [0, 0, 0], lower: [0, 0, 0],
} satisfies Record<string, V3>;

/** Points on the right half, which are mirrored to the left. */
const SIDE = {
  // Forehead, the two edges of the brow, and the temple
  h1: [0.29, 0.79, 0.61], h2: [0.53, 0.68, 0.44], h3: [0.69, 0.5, 0.17], f1: [0.3, 0.51, 0.79], f2: [0.54, 0.45, 0.6],
  g1: [0.13, 0.28, 0.875], g2: [0.345, 0.335, 0.83], g3: [0.575, 0.27, 0.64],
  b1: [0.11, 0.15, 0.87], b2: [0.335, 0.225, 0.845], b3: [0.575, 0.155, 0.655], t: [0.68, 0.27, 0.35],
  // The crease above the eye, the opening, and the ring below
  c1: [0.17, 0.065, 0.74], c2: [0.285, 0.13, 0.785], c3: [0.42, 0.125, 0.755], c4: [0.54, 0.035, 0.635],
  e1: [0.168, -0.02, 0.7], e2: [0.262, 0.066, 0.762], e3: [0.395, 0.064, 0.742], e4: [0.503, 0, 0.635], e5: [0.41, -0.058, 0.708], e6: [0.275, -0.06, 0.732],
  u1: [0.195, -0.165, 0.745], u2: [0.37, -0.19, 0.76], u3: [0.565, -0.105, 0.615],
  // Nose
  n1: [0.056, 0.03, 0.785], n2: [0.064, -0.125, 0.885], n8: [0.076, -0.275, 0.995], n3: [0.098, -0.42, 1.07],
  n4: [0.122, 0.03, 0.715], n5: [0.15, -0.24, 0.768], n6: [0.18, -0.44, 0.86], n7: [0.138, -0.525, 0.88],
  // Cheek
  k1: [0.36, -0.34, 0.795], k2: [0.635, -0.215, 0.54], k3: [0.735, -0.09, 0.25], k4: [0.28, -0.565, 0.84], k5: [0.5, -0.6, 0.64], k6: [0.7, -0.42, 0.16],
  // Mouth
  m1: [0.075, -0.637, 0.957], m2: [0.125, -0.732, 0.915], m3: [0.24, -0.735, 0.83], m4: [0.115, -0.786, 0.93], m5: [0.125, -0.855, 0.87],
  // Jaw
  j0: [0.385, -0.83, 0.725], j1: [0.17, -1.02, 0.895], j2: [0.15, -1.14, 0.805], j3: [0.415, -0.985, 0.62], j4: [0.365, -1.08, 0.525], j5: [0.63, -0.77, 0.13], j6: [0.3, -1.05, 0.24], rollSide: [0, 0, 0],
  // Where the ear sits, and the skull behind it
  a1: [0.74, 0.12, 0.03], a2: [0.71, -0.36, 0.01],
  s1: [0.42, 1.07, 0.04], s2: [0.665, 0.77, -0.08], s3: [0.47, 0.86, -0.58], s4: [0.765, 0.34, -0.34], s5: [0.52, 0.4, -0.83],
  s6: [0.69, -0.18, -0.34], s7: [0.46, -0.14, -0.73], s8: [0.44, -0.62, -0.42],
  top1: [0, 0, 0], top2: [0, 0, 0], side: [0, 0, 0], rear1: [0, 0, 0], upper1: [0, 0, 0], lower1: [0, 0, 0],
} satisfies Record<string, V3>;

type CenterName = keyof typeof CENTER;
type SideName = keyof typeof SIDE;
export type Name = CenterName | SideName;

/** Women have their own head, and not only a softened version of the men's. */
const WOMAN: Partial<Record<Name, V3>> = {
  hairC: [0, 0.79, 0.67], foreC: [0, 0.5, 0.86], glabTop: [0, 0.3, 0.87], glab: [0, 0.17, 0.85], nasion: [0, 0.03, 0.795],
  f1: [0.29, 0.51, 0.8], f2: [0.52, 0.45, 0.6], h1: [0.28, 0.77, 0.62], h2: [0.51, 0.66, 0.45], h3: [0.67, 0.49, 0.17],
  g1: [0.13, 0.31, 0.85], g2: [0.34, 0.37, 0.805], g3: [0.555, 0.31, 0.62],
  b1: [0.115, 0.17, 0.845], b2: [0.335, 0.262, 0.815], b3: [0.56, 0.195, 0.635], t: [0.66, 0.28, 0.35],
  c1: [0.17, 0.075, 0.74], c2: [0.285, 0.152, 0.785], c3: [0.42, 0.148, 0.755], c4: [0.545, 0.055, 0.63],
  e1: [0.162, -0.025, 0.7], e2: [0.262, 0.084, 0.765], e3: [0.4, 0.084, 0.742], e4: [0.512, 0.012, 0.63], e5: [0.415, -0.062, 0.71], e6: [0.272, -0.066, 0.735],
  u2: [0.37, -0.185, 0.77],
  bridge: [0, -0.12, 0.882], supratip: [0, -0.255, 0.985], tip: [0, -0.375, 1.085], under: [0, -0.455, 1.02], sub: [0, -0.505, 0.915],
  n1: [0.05, 0.03, 0.775], n2: [0.055, -0.125, 0.865], n8: [0.064, -0.26, 0.96], n3: [0.08, -0.39, 1.025], n5: [0.135, -0.23, 0.77], n6: [0.155, -0.415, 0.86], n7: [0.115, -0.5, 0.88],
  k1: [0.355, -0.32, 0.81], k2: [0.615, -0.2, 0.545], k3: [0.7, -0.09, 0.25], k4: [0.265, -0.55, 0.845], k5: [0.462, -0.58, 0.66], k6: [0.655, -0.41, 0.16],
  lipT: [0, -0.632, 0.96], m1: [0.07, -0.61, 0.952], lipM: [0, -0.715, 0.94], m2: [0.115, -0.715, 0.915], m3: [0.215, -0.712, 0.835],
  lipL: [0, -0.785, 0.965], m4: [0.105, -0.78, 0.93], lipB: [0, -0.86, 0.89], m5: [0.115, -0.848, 0.868],
  chinT: [0, -0.995, 0.925], chinB: [0, -1.105, 0.84], throat: [0, -1.03, 0.32], j0: [0.34, -0.8, 0.735], j1: [0.125, -0.99, 0.885], j2: [0.105, -1.09, 0.8],
  j3: [0.335, -0.935, 0.635], j4: [0.29, -1.01, 0.54], j5: [0.565, -0.7, 0.13], j6: [0.25, -0.99, 0.23],
  a1: [0.705, 0.11, 0.03], a2: [0.665, -0.34, 0.01],
  s1: [0.41, 1.07, 0.02], s2: [0.645, 0.77, -0.08], s4: [0.735, 0.34, -0.34], s6: [0.655, -0.18, -0.34], s8: [0.38, -0.62, -0.42],
};

/** How each measurement moves the landmarks, for a strength of 1. */
const MORPHS: Partial<Record<Measure, Partial<Record<Name, V3>>>> = {
  jawWidth: { j5: [0.08, 0, 0], j3: [0.055, 0, 0], j4: [0.05, 0, 0], k6: [0.04, 0, 0], j0: [0.035, 0, 0], j6: [0.035, 0, 0], k5: [0.02, 0, 0] },
  jawDrop: { j5: [0, -0.095, 0], j3: [0, -0.035, 0], j4: [0, -0.04, 0], k6: [0, -0.03, 0], j6: [0, -0.03, 0] },
  chinWidth: { j1: [0.055, 0, 0], j2: [0.055, 0, 0], j3: [0.02, 0, 0], j4: [0.02, 0, 0] },
  chinLength: { chinT: [0, -0.07, 0], j1: [0, -0.07, 0], chinB: [0, -0.105, 0], j2: [0, -0.1, 0], j3: [0, -0.045, 0], j4: [0, -0.05, 0] },
  chinForward: { chinT: [0, 0, 0.085], chinB: [0, 0, 0.085], j1: [0, 0, 0.08], j2: [0, 0, 0.075], j3: [0, 0, 0.045], j4: [0, 0, 0.04], lipB: [0, 0, 0.02] },
  cleft: { chinT: [0, 0, -0.05], chinB: [0, 0.035, 0], j1: [0, 0, 0.02] },
  boneWidth: { k2: [0.055, 0, 0], k3: [0.04, 0, 0], u3: [0.02, 0, 0], t: [0.01, 0, 0] },
  boneForward: { k2: [0, 0.02, 0.05], k1: [0, 0.01, 0.035], u3: [0, 0, 0.02] },
  cheekFull: { k5: [0.06, 0, 0.055], k1: [0.01, -0.01, 0.03], j0: [0.03, 0, 0.025], k6: [0.025, 0, 0], k4: [0, 0, 0.012] },
  fat: { k5: [0.055, 0, 0.03], j0: [0.05, -0.01, 0.025], k6: [0.07, 0, 0.01], k2: [0.02, 0, 0.012], j1: [0.02, 0, 0], j2: [0.03, -0.01, 0], j3: [0.075, -0.01, 0], j4: [0.07, -0.04, 0], j5: [0.075, -0.02, 0], throat: [0, -0.1, 0.03], j6: [0.02, -0.07, 0.03], k1: [0, 0, 0.02] },
  browRidge: { glab: [0, 0, 0.045], b1: [0, 0, 0.06], b2: [0, 0, 0.055], b3: [0.005, 0, 0.035], g1: [0, 0, 0.03], g2: [0, 0, 0.03], glabTop: [0, 0, 0.02] },
  browHeight: { b1: [0, 0.045, 0], b2: [0, 0.05, 0], b3: [0, 0.045, 0], g1: [0, 0.045, 0], g2: [0, 0.05, 0], g3: [0, 0.045, 0], glab: [0, 0.03, 0], glabTop: [0, 0.03, 0], c2: [0, 0.016, 0], c3: [0, 0.016, 0] },
  browArch: { b2: [0.01, 0.045, 0], g2: [0.01, 0.045, 0], b3: [0, -0.015, 0] },
  browTilt: { b1: [0, -0.045, 0], g1: [0, -0.045, 0], glab: [0, -0.015, 0], b2: [0, 0.005, 0], b3: [0, 0.045, 0], g3: [0, 0.045, 0] },
  eyeOpen: { e2: [0, 0.021, 0], e3: [0, 0.021, 0], e5: [0, -0.016, 0], e6: [0, -0.016, 0], c2: [0, 0.012, 0], c3: [0, 0.012, 0] },
  eyeWidth: { e1: [-0.014, 0, 0], e4: [0.02, 0, -0.012], e3: [0.006, 0, 0], e5: [0.006, 0, 0], c4: [0.012, 0, 0] },
  eyeSpacing: {
    e1: [0.034, 0, 0], e2: [0.034, 0, 0], e3: [0.034, 0, 0], e4: [0.03, 0, 0], e5: [0.034, 0, 0], e6: [0.034, 0, 0],
    c1: [0.034, 0, 0], c2: [0.034, 0, 0], c3: [0.034, 0, 0], c4: [0.024, 0, 0], u1: [0.014, 0, 0], u2: [0.02, 0, 0], u3: [0.01, 0, 0], n4: [0.014, 0, 0], b1: [0.012, 0, 0], g1: [0.012, 0, 0],
  },
  eyeTilt: { e1: [0, -0.02, 0], e2: [0, -0.006, 0], e3: [0, 0.012, 0], e4: [0, 0.03, 0], e5: [0, 0.01, 0], c1: [0, -0.012, 0], c3: [0, 0.012, 0], c4: [0, 0.03, 0] },
  eyeDepth: {
    e1: [0, 0, -0.03], e2: [0, 0, -0.045], e3: [0, 0, -0.045], e4: [0, 0, -0.035], e5: [0, 0, -0.04], e6: [0, 0, -0.04],
    c1: [0, 0, -0.03], c2: [0, 0, -0.05], c3: [0, 0, -0.05], c4: [0, 0, -0.03], u1: [0, 0, -0.015], u2: [0, 0, -0.01],
  },
  eyeHood: { c2: [0, -0.03, 0.022], c3: [0, -0.045, 0.028], c4: [0, -0.034, 0.018], e3: [0, -0.012, 0], e4: [0, -0.006, 0] },
  eyeFold: { c1: [-0.012, -0.045, 0.03], c2: [0, -0.045, 0.03], c3: [0, -0.034, 0.022], e1: [-0.012, -0.008, 0.01], e2: [0, -0.008, 0], n4: [0, 0, 0.012] },
  noseLength: { bridge: [0, -0.03, 0], supratip: [0, -0.06, 0], tip: [0, -0.095, 0], under: [0, -0.09, 0], sub: [0, -0.05, 0], n2: [0, -0.03, 0], n8: [0, -0.06, 0], n3: [0, -0.095, 0], n5: [0, -0.04, 0], n6: [0, -0.08, 0], n7: [0, -0.055, 0] },
  noseOut: { tip: [0, 0, 0.075], under: [0, 0, 0.06], n3: [0, 0, 0.062], supratip: [0, 0, 0.048], n8: [0, 0, 0.044], bridge: [0, 0, 0.02], n2: [0, 0, 0.02], n6: [0, 0, 0.012] },
  noseWidth: { n6: [0.052, 0, 0], n7: [0.045, 0, 0], n3: [0.02, 0, 0], n5: [0.014, 0, 0], n8: [0.01, 0, 0] },
  bridgeHigh: { nasion: [0, 0, 0.048], n1: [0, 0, 0.044], bridge: [0, 0, 0.045], n2: [0, 0, 0.042], supratip: [0, 0, 0.022], n8: [0, 0, 0.02], n4: [0, 0, 0.01] },
  bridgeWidth: { n1: [0.02, 0, 0], n2: [0.028, 0, 0], n8: [0.026, 0, 0], n5: [0.016, 0, 0], n4: [0.008, 0, 0] },
  noseHump: { bridge: [0, -0.02, 0.055], n2: [0, -0.02, 0.05], supratip: [0, 0, 0.022], n8: [0, 0, 0.018], nasion: [0, 0, -0.005] },
  tipDroop: { tip: [0, -0.06, -0.012], under: [0, -0.06, -0.01], n3: [0, -0.052, -0.008], supratip: [0, -0.01, 0] },
  tipSize: { tip: [0, 0.008, 0.025], n3: [0.034, 0, 0.012], under: [0, -0.022, 0.005], n6: [0.012, 0, 0.012], n8: [0.012, 0, 0], supratip: [0, 0, 0.008] },
  mouthWidth: { m3: [0.045, 0, -0.012], m1: [0.012, 0, 0], m2: [0.018, 0, 0], m4: [0.018, 0, 0], m5: [0.018, 0, 0] },
  upperLip: { lipT: [0, 0.026, 0.014], m1: [0, 0.028, 0.014] },
  lowerLip: { lipL: [0, -0.012, 0.02], m4: [0, -0.01, 0.018], lipB: [0, -0.03, 0.006], m5: [0, -0.026, 0.006] },
  mouthOut: { sub: [0, 0, 0.015], lipT: [0, 0, 0.045], m1: [0, 0, 0.045], lipM: [0, 0, 0.042], m2: [0, 0, 0.04], lipL: [0, 0, 0.045], m4: [0, 0, 0.042], lipB: [0, 0, 0.03], m5: [0, 0, 0.028], m3: [0, 0, 0.018] },
  mouthCurve: { m3: [0.006, 0.034, -0.004], m2: [0, 0.006, 0] },
  age: {
    j0: [0.035, -0.055, 0.02], j3: [0.03, -0.03, 0], j4: [0.02, -0.035, 0], k5: [-0.03, 0, -0.035], k1: [0, -0.045, -0.005], k4: [0.012, -0.03, 0.012],
    u1: [0, -0.012, 0.016], u2: [0, -0.02, 0.018], throat: [0, -0.07, 0.05], t: [-0.02, 0, -0.01], b3: [0, -0.025, 0], g3: [0, -0.02, 0], sub: [0, 0, -0.012], lipT: [0, 0, -0.02], m1: [0, 0, -0.02],
  },
};

/**
 * What weight does on top of the measurement `fat`, which mostly widens the jaw. It fills the hollow
 * under the cheekbone, covers the step below the bone, rounds the corner of the jaw, and hangs below the chin.
 */
const FULL: Partial<Record<Name, V3>> = {
  k5: [0.05, 0.035, 0.052], k1: [0.02, -0.02, 0.018], k2: [-0.015, -0.02, 0.05], u3: [0.02, 0, 0.012], t: [0.02, 0, 0.01], k3: [0.01, 0, 0], k4: [0.005, 0, 0.028], k6: [0.015, 0.02, 0.05], j0: [0.035, 0.01, 0.03],
  j3: [0.005, 0, 0.02], j4: [-0.01, -0.015, 0.02], j5: [-0.035, 0.02, 0.01], j6: [0.02, -0.02, 0.04],
  roll: [0, -0.06, 0.055], rollSide: [0.045, -0.05, 0.045],
};
/** With age, the cheek sags over a fold that runs from the nose to the corner of the mouth. */
const SAG: Partial<Record<Name, V3>> = { k4: [-0.012, 0.01, -0.03], k1: [0.01, 0, 0.012] };

/** Flesh without bone right under it. Its quads fold along whichever diagonal bulges, so a full cheek has no dent. */
const SOFT = new Set(['k4 k5 k2 k1', 'm3 j0 k5 k4', 'j3 j5 k6 k5']);

type Kind = 'plain' | 'forehead' | 'cheek' | 'nose' | 'socket' | 'lid' | 'nostril' | 'under' | 'chin' | 'upperLip' | 'lowerLip' | 'scalp';

/** Facets of the right half, counterclockwise from outside. */
const FACETS: readonly (readonly [Kind, Part, string])[] = [
  ['forehead', 'head', 'foreC f1 h1 hairC | f1 f2 h2 h1 | f2 t h3 h2 | glabTop g1 f1 foreC | g1 g2 f1 | g2 g3 f2 f1 | g3 t f2'],
  ['forehead', 'brow', 'glab b1 g1 glabTop | b1 b2 g2 g1 | b2 b3 g3 g2 | b3 t g3'],
  ['plain', 'nose', 'nasion n1 b1 glab'],
  ['socket', 'eyes', 'n1 n4 b1 | n4 e1 c1 | n4 c1 b1'],
  ['lid', 'eyes', 'c1 c2 b1 | c2 b2 b1 | c2 c3 b2 | c3 b3 b2 | c3 c4 b3'],
  ['socket', 'eyes', 'e1 e2 c2 c1 | e2 e3 c3 c2 | e3 e4 c4 c3 | e4 u3 c4 | c4 u3 b3'],
  ['plain', 'cheeks', 'u3 t b3 | k2 k3 t u3'],
  ['nose', 'nose', 'bridge n2 n1 nasion | supratip n8 n2 bridge | tip n3 n8 supratip | n3 n6 n5 n8 | under n3 tip | n7 n6 n3'],
  ['plain', 'nose', 'n2 n5 n4 n1 | n8 n5 n2'],
  ['nostril', 'nose', 'sub n7 n3 under'],
  ['socket', 'eyes', 'n5 u1 e1 n4 | u1 e6 e1 | u1 u2 e5 e6 | u2 u3 e4 e5'],
  ['cheek', 'cheeks', 'n6 k1 u1 n5 | k1 u2 u1 | k1 k2 u3 u2 | k4 k1 n6 | k4 k5 k2 k1'],
  ['plain', 'cheeks', 'n7 k4 n6 | k5 k6 k2 | k6 k3 k2'],
  ['plain', 'mouth', 'lipT m1 n7 sub | m1 m3 k4 n7'],
  ['upperLip', 'mouth', 'lipM m2 m1 lipT | m2 m3 m1'],
  ['lowerLip', 'mouth', 'lipL m4 m2 lipM | m4 m3 m2 | lipB m5 m4 lipL | m5 m3 m4'],
  ['chin', 'jaw', 'chinT j1 m5 lipB | chinB j2 j1 chinT'],
  ['plain', 'jaw', 'j1 j0 m3 m5 | m3 j0 k5 k4 | j1 j3 j0 | j0 j3 k5 | j3 j5 k6 k5 | j2 j4 j3 j1 | j4 j5 j3 | j5 a2 k6'],
  ['under', 'jaw', 'roll rollSide j2 chinB | throat j6 rollSide roll | rollSide j4 j2 | j6 j4 rollSide | j6 j5 j4'],
  ['plain', 'cheeks', 'k6 a2 a1 k3 | k3 a1 t'],
  ['plain', 'head', 't a1 h3'],
  ['scalp', 'hair', 'hairC h1 s1 crown | h1 h2 s2 s1 | h2 h3 s2 | h3 s4 s2 | h3 a1 s4 | s1 s2 s3 | crown s1 s3 back1 | s2 s4 s5 s3 | s3 s5 back2 back1'],
  ['scalp', 'hair', 'a1 a2 s6 | a1 s6 s4 | s4 s6 s7 s5 | s5 s7 back3 back2 | a2 s8 s6 | s6 s8 s7 | s7 s8 nape back3'],
];

/** Hair hides how few planes the skull has. Without hair, its outline needs a few more. */
const SHAVED: Readonly<Record<string, string>> = {
  'hairC h1 s1 crown': 'hairC h1 top1 top | top top1 s1 crown',
  'h1 h2 s2 s1': 'h1 h2 top2 top1 | top1 top2 s2 side | top1 side s1',
  'h2 h3 s2': 'h2 h3 top2 | h3 s2 top2',
  's1 s2 s3': 's1 side rear1 | side s2 s3 rear1',
  'crown s1 s3 back1': 'crown s1 rear1 rear | rear rear1 s3 back1',
  's2 s4 s5 s3': 's2 s4 s5 upper1 | s2 upper1 s3',
  's3 s5 back2 back1': 's3 upper1 upper back1 | upper1 s5 back2 upper',
  's4 s6 s7 s5': 's4 s6 s7 lower1 | s4 lower1 s5',
  's5 s7 back3 back2': 's5 lower1 lower back2 | lower1 s7 back3 lower',
};

interface Polygon {
  kind: Kind;
  part: Part;
  points: readonly Name[];
}
const polygonsOf = (changes: Readonly<Record<string, string>>): readonly Polygon[] => FACETS.flatMap(([kind, part, list]) =>
  list.split(' | ').flatMap((polygon) => (changes[polygon] ?? polygon).split(' | ')).map((polygon) => ({ kind, part, points: polygon.split(' ') as Name[] })),
);
const POLYGONS = { usual: polygonsOf({}), shaved: polygonsOf(SHAVED) };

export const isCenter = (name: Name): name is CenterName => name in CENTER;

/** The landmarks of one face, and ways to find places between them. */
export class Head {
  private readonly right = {} as Record<Name, V3>;
  private readonly left = {} as Record<Name, V3>;
  private readonly triangles: (readonly [V3, V3, V3])[] = [];
  /** The middle of the skull, from which hair grows outward. */
  readonly middle: V3;
  /** How far weight fills the face, from 0 to 1.8. */
  readonly full: number;
  readonly polygons: readonly Polygon[];
  /** Soft quads that fold the other way than they are written. */
  private readonly turned = new Set<readonly Name[]>();

  constructor(readonly face: Face) {
    const place = { ...CENTER, ...SIDE } as Record<Name, V3>;
    if (!face.male) Object.assign(place, WOMAN);
    for (const [measure, moves] of Object.entries(MORPHS) as [Measure, Partial<Record<Name, V3>>][]) {
      const amount = face.m(measure);
      if (amount === 0) continue;
      for (const [name, move] of Object.entries(moves) as [Name, V3][]) place[name] = add(place[name], move, amount);
    }
    this.full = clamp(face.m('fat'), 0, 1.8);
    [place.roll, place.rollSide] = [mix(place.chinB, place.throat, 0.4), mix(place.j2, place.j6, 0.42)];
    for (const [moves, amount] of [[FULL, this.full], [SAG, clamp(face.m('age'))]] as const) {
      for (const [name, move] of Object.entries(moves) as [Name, V3][]) place[name] = add(place[name], move, amount);
    }
    // Weight also covers a cheekbone that sits deep, which would leave a dark crease in a full cheek.
    const cheek = unit(cross(sub(place.k5, place.k1), sub(place.u3, place.k1)));
    place.k2 = add(place.k2, cheek, Math.min(1, this.full) * Math.max(0, dot(cheek, sub(place.u3, place.k2))));
    // The bone beside the eye comes out as far as brow, temple and cheekbone, or the temple would fold inward.
    const temple = unit(cross(sub(place.t, place.k2), sub(place.b3, place.k2)));
    const sunk = Math.max(0, dot(temple, sub(place.k2, place.u3)));
    place.u3 = add(place.u3, temple, sunk);
    // The cheek below follows, or it would dent instead.
    place.k1 = add(place.k1, temple, 0.8 * sunk);
    this.polygons = face.cut === 'shaved' ? POLYGONS.shaved : POLYGONS.usual;
    // Between two points of the skull, and pushed out to where a round one would be.
    const between = (a: Name, b: Name, t = 0.5): V3 => {
      const middle: V3 = [0, 0.18, -0.05];
      const [p, q] = [sub(place[a], middle), sub(place[b], middle)];
      return add(middle, unit(mix(p, q, t)), lerp(length(p), length(q), t));
    };
    Object.assign(place, {
      top: between('hairC', 'crown'), top1: between('h1', 's1'), top2: between('h2', 's2'), side: between('s1', 's2'), rear: between('crown', 'back1'), rear1: between('s1', 's3'),
      upper: between('back1', 'back2'), upper1: between('s3', 's5'), lower: between('back2', 'back3'), lower1: between('s5', 's7'),
    });
    // The mouth makes room for a long or drooping nose.
    const room = -0.045 * Math.max(0, face.m('noseLength')) - 0.035 * Math.max(0, face.m('tipDroop'));
    for (const name of ['lipT', 'lipM', 'lipL', 'lipB', 'm1', 'm2', 'm3', 'm4', 'm5'] as const) place[name] = add(place[name], [0, room, 0]);

    for (const name of Object.keys(place) as Name[]) {
      const [x, y, z] = place[name];
      this.right[name] = this.warp(this.uneven(name, [x, y, z], 1));
      this.left[name] = isCenter(name) ? this.right[name] : this.warp(this.uneven(name, [-x, y, z], -1));
    }
    for (const { points } of this.polygons) {
      if (!SOFT.has(points.join(' '))) continue;
      const dent = ([1, -1] as const).reduce((sum, side) => {
        const [a, b, c, d] = points.map((name) => this.at(name, side));
        return sum + side * dot(cross(sub(b, a), sub(c, a)), sub(d, a));
      }, 0);
      // Both halves turn together, when the quad is flat or nearly so. A crooked mouth keeps it from being flat on both sides.
      if (dent > 0) this.turned.add(points);
    }
    for (const { points } of this.polygons) {
      for (const side of [1, -1] as const) {
        const p = this.corners(points, side);
        for (let i = 1; i < p.length - 1; i++) this.triangles.push([p[0], p[i], p[i + 1]]);
      }
    }
    this.middle = this.warp([0, 0.18, -0.05]);
  }

  /** Nobody is symmetrical: the nose leans, and one brow and mouth corner sit higher. */
  private uneven(name: Name, p: V3, side: 1 | -1): V3 {
    const { face } = this;
    const lean = { bridge: 0.7, supratip: 1, tip: 0.9, under: 0.8, n2: 0.7, n8: 1, n3: 0.9 }[name as string];
    // A break pushes the bridge aside, and the tip mostly stays in place.
    const bend = { nasion: 0.15, bridge: 1, supratip: 0.85, tip: 0.35, under: 0.2, n1: 0.15, n2: 1, n8: 0.85, n3: 0.35 }[name as string];
    if (lean || bend) return add(p, [(lean ?? 0) * 0.022 * face.quirk(1) + (bend ?? 0) * 0.075 * face.m('noseBend'), 0, 0]);
    if (name === 'm3') return add(p, [0, side * 0.018 * face.quirk(2), 0]);
    if (['b2', 'b3', 'g2', 'g3'].includes(name)) return add(p, [0, side * 0.016 * face.quirk(3), 0]);
    return p;
  }

  /** Changes to the proportions of the whole head. */
  private warp(p: V3): V3 {
    const { face } = this;
    let [x, y, z] = p;
    const upper = Math.max(0, y - 0.15);
    x *= 1 + 0.095 * face.m('headWidth');
    x *= 1 + 0.13 * face.m('foreheadWidth') * Math.min(1, upper / 0.45);
    if (z < 0) z *= 1 + 0.1 * face.m('headDepth');
    z -= 0.2 * face.m('foreheadSlope') * upper * clamp((z + 0.2) / 0.8);
    y += upper * 0.16 * face.m('headHeight');
    if (y < 0) y *= 1 + 0.095 * face.m('faceLength');
    return [x, y, z];
  }

  at(name: Name, side: 1 | -1 = 1): V3 {
    return side === 1 ? this.right[name] : this.left[name];
  }

  /** The corners of a polygon, counterclockwise from outside. A quad folds at the first, so both halves fold alike. */
  corners(points: readonly Name[], side: 1 | -1): V3[] {
    const [first, ...rest] = this.turned.has(points) ? [...points.slice(1), points[0]] : points;
    return [first, ...(side === 1 ? rest : rest.reverse())].map((name) => this.at(name, side));
  }

  /** Where a ray from inside leaves the head, or null if it misses. */
  cast(from: V3, direction: V3): V3 | null {
    let far = -1;
    for (const [a, b, c] of this.triangles) {
      const [ab, ac] = [sub(b, a), sub(c, a)];
      const h = cross(direction, ac);
      const det = dot(ab, h);
      if (Math.abs(det) < 1e-9) continue;
      const s = sub(from, a);
      const u = dot(s, h) / det;
      if (u < -1e-4 || u > 1.0001) continue;
      const q = cross(s, ab);
      const v = dot(direction, q) / det;
      if (v < -1e-4 || u + v > 1.0001) continue;
      far = Math.max(far, dot(ac, q) / det);
    }
    return far > 0 ? add(from, direction, far) : null;
  }

  /** The skin nearest to a point, straight out from the axis of the head. */
  onFace(p: V3, lift = 0): V3 {
    const axis: V3 = [0, p[1], 0.05];
    const direction = unit(sub(p, axis));
    return add(this.cast(axis, direction) ?? p, direction, lift);
  }
}

const TONES: Record<Kind, readonly [blush: number, shade: number]> = {
  plain: [0.1, 1], forehead: [0.05, 1.03], cheek: [0.75, 1], nose: [0.8, 1.02], socket: [0.25, 0.9], lid: [0.2, 1], nostril: [0.4, 0.42],
  under: [0, 1], chin: [0.3, 1], upperLip: [0, 1], lowerLip: [0, 1.05], scalp: [0, 0.97],
};

/** What the brow, the jaw and the nose cover from above. */
const OPEN: Partial<Record<Kind, number>> = { lid: 0.76, under: 0.62, upperLip: 0.82 };

/** Adds the skin. `grown` says how much hair shadows a landmark, 0 to 1. */
export function skin(mesh: Mesh, head: Head, grown: (name: Name) => number): void {
  const { face } = head;
  head.polygons.forEach(({ kind, part, points }, i) => {
    for (const side of [1, -1] as const) {
      const corners = head.corners(points, side);
      const [blush, shade] = TONES[kind];
      let open = OPEN[kind] ?? 1;
      // A full throat hangs out from under the jaw.
      if (kind === 'under') open = lerp(open, 0.88, Math.min(1, head.full / 1.6));
      const lip = kind === 'upperLip' || kind === 'lowerLip';
      let color = lip ? face.lips : face.skin;
      if (['cheek', 'nose', 'forehead'].includes(kind)) color = darken(color, [0.985, 0.965, 0.95], face.freckles.amount * face.freckles.contrast);
      if (kind === 'scalp') color = blend(color, face.hairColor, face.cut === 'shaved' ? 0.2 * (1 - face.receding * 0.6) : 0.75);
      if (!lip) color = blend(color, face.beardColor, 0.55 * (points.reduce((sum, name) => sum + grown(name), 0) / points.length));
      const paint: Paint = { color, part: kind === 'scalp' && face.cut === 'shaved' ? 'head' : part, blush: blush * face.blush, shade, open, vary: face.quirk(100 + i * 2 + (side > 0 ? 0 : 1)) };
      mesh.polygon(corners, paint);
    }
  });
  freckles(mesh, head);
}

/** Takes light away, so that freckles stay darker than any skin. */
const darken = (c: Rgb, by: Rgb, amount: number): Rgb => [c[0] * by[0] ** amount, c[1] * by[1] ** amount, c[2] * by[2] ** amount];

/** Small diamonds over the cheeks and nose, larger and fewer than real ones. */
function freckles(mesh: Mesh, head: Head): void {
  const { face } = head;
  const { amount, contrast } = face.freckles;
  if (!amount) return;
  const areas: Name[][] = [['n6', 'k1', 'u1'], ['k1', 'u2', 'u1'], ['k1', 'k2', 'u2'], ['k4', 'k5', 'k1'], ['n5', 'n6', 'u1'], ['n8', 'n5', 'n2']];
  const count = Math.round(1 + 3 * amount);
  areas.forEach((area, i) => {
    for (const side of [1, -1] as const) {
      const [a, b, c] = area.map((name) => head.at(name, side));
      const normal = unit(cross(sub(b, a), sub(c, a)));
      const out = normal[2] < 0 ? ([-normal[0], -normal[1], -normal[2]] as V3) : normal;
      for (let j = 0; j < count; j++) {
        const seed = 400 + i * 40 + j * 4 + (side > 0 ? 0 : 2);
        let [s, t] = [face.quirk(seed) * 0.45 + 0.5, face.quirk(seed + 1) * 0.45 + 0.5];
        if (s + t > 0.95) [s, t] = [0.97 - s, 0.97 - t];
        const center = add(add(add(a, sub(b, a), s), sub(c, a), t), out, 0.006);
        const size = 0.011 + 0.005 * face.quirk(seed + 1);
        const u = unit(cross([0, 1, 0], out));
        const w = cross(out, u);
        mesh.polygon([add(center, u, -size), add(center, w, -size), add(center, u, size), add(center, w, size)], {
          color: darken(face.skin, [0.74, 0.62, 0.55], contrast), part: 'skin',
        });
      }
    }
  });
}

export function ears(mesh: Mesh, head: Head): void {
  const { face } = head;
  const size = 1 + 0.2 * face.m('earSize');
  const angle = clamp(0.5 + 0.36 * face.m('earOut'), 0.12, 1.3);
  const lobe = 0.1 * Math.max(0, face.m('earLobe'));
  const point = Math.max(0, face.m('earPoint'));
  // Distance from the head, and height.
  const outline: [number, number][] = [
    [0, 0.19], [0.07, 0.28 + 0.02 * point], [0.2 + 0.03 * point, 0.275 + 0.13 * point], [0.275, 0.14], [0.235, -0.05],
    [0.15, -0.19], [0.1, -0.29 - lobe], [0, -0.25 - 0.7 * lobe],
  ];
  for (const side of [1, -1] as const) {
    const root = add(mix(head.at('a1', side), head.at('a2', side), 0.5), [0, 0.03, 0.03]);
    const out: V3 = [side * Math.sin(angle), 0, -Math.cos(angle)];
    const lift: V3 = [side * Math.cos(angle), 0, Math.sin(angle)];
    const place = (u: number, v: number, push: number): V3 => add(add(add(root, out, u * size), [0, v * size, 0]), lift, push);
    const rim = outline.map(([u, v]) => place(u, v, 0.025));
    const inner = outline.map(([u, v]) => place(0.09 + (u - 0.09) * 0.6, (v - 0.02) * 0.62 + 0.02, 0.005));
    const back = outline.map(([u, v]) => place(u * 0.82, v * 0.9, -0.07));
    const bowl = place(0.085, 0, -0.05);
    const add3 = (corners: V3[], shade: number, k: number) =>
      mesh.polygon(side === 1 ? corners : [...corners].reverse(), { color: face.skin, part: 'ears', blush: 0.7 * face.blush, shade, vary: face.quirk(60 + k) });
    for (let i = 0; i < outline.length; i++) {
      const n = (i + 1) % outline.length;
      add3([rim[i], inner[i], inner[n], rim[n]], 1, i);
      add3([inner[i], bowl, inner[n]], 0.64, i + 10);
      add3([rim[i], rim[n], back[n], back[i]], 0.85, i + 20);
    }
  }
}

/** Cuts a convex shape to the inside of another. Both run counterclockwise. */
function clip(shape: [number, number][], window: [number, number][]): [number, number][] {
  let result = shape;
  window.forEach((a, i) => {
    const b = window[(i + 1) % window.length];
    const side = (q: [number, number]) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
    const input = result;
    result = [];
    input.forEach((q, j) => {
      const before = input[(j + input.length - 1) % input.length];
      const [s, t] = [side(before), side(q)];
      if (s >= 0 !== t >= 0) result.push([lerp(before[0], q[0], s / (s - t)), lerp(before[1], q[1], s / (s - t))]);
      if (t >= 0) result.push(q);
    });
  });
  return result;
}

/** The eyes. They turn against `yaw` to look at the viewer, as far as eyes can. */
export function eyes(mesh: Mesh, head: Head, yaw: number): void {
  const { face } = head;
  const years = clamp(face.m('age'));
  for (const side of [1, -1] as const) {
    const at = (name: Name) => head.at(name, side);
    const ring = (['e1', 'e6', 'e5', 'e4', 'e3', 'e2'] as const).map(at);
    if (side === -1) ring.reverse();
    const window = ring.map((p): [number, number] => [p[0], p[1]]);
    const [inner, outer] = [at('e1'), at('e4')];
    const left = Math.min(inner[0], outer[0]);
    const width = Math.abs(outer[0] - inner[0]);
    // The surface of the eye, a little behind the lids.
    const ball = ([x, y]: [number, number], lift: number): V3 => {
      const t = (x - inner[0]) / (outer[0] - inner[0]);
      return [x, y, lerp(inner[2], outer[2], t) + 0.066 * (1 - (2 * t - 1) ** 2) - 0.012 + lift];
    };
    const layer = (shape: [number, number][], lift: number, paint: Omit<Paint, 'part'>) => {
      for (let k = 0; k < 6; k++) {
        const [a, b] = [left + (k * width) / 6, left + ((k + 1) * width) / 6];
        const piece = clip(shape, [[a, -9], [b, -9], [b, 9], [a, 9]]);
        if (piece.length > 2) mesh.polygon(piece.map((q) => ball(q, lift)), { ...paint, part: 'eyes' });
      }
    };
    layer(window, 0, { color: blend([0.93, 0.9, 0.85], [0.86, 0.78, 0.66], years * 0.6), glow: 0.62 });

    const middle = left + width / 2;
    const height = (at('e2')[1] + at('e3')[1] + at('e5')[1] + at('e6')[1]) / 4;
    const look: [number, number] = [middle + side * 0.006 + clamp(-yaw * 0.115, -0.064, 0.064), height + 0.008];
    const disc = (radius: number, dx = 0, dy = 0) =>
      clip(Array.from({ length: 8 }, (_, k): [number, number] => {
        const angle = ((k + 0.5) / 8) * Math.PI * 2;
        return [look[0] + dx + Math.cos(angle) * radius, look[1] + dy + Math.sin(angle) * radius];
      }), window);
    // A deep cut through the brow leaves the eye behind it blind.
    const blind = side === 1 && face.scar.kind === 'through the brow' && face.scar.severity > 1;
    const iris = blind ? blend(face.eyeColor, [0.76, 0.79, 0.79], 0.8) : face.eyeColor;
    layer(disc(0.071), 0.003, { color: tone(iris, blind ? 0.72 : 0.42), glow: 0.4 });
    layer(disc(0.058), 0.006, { color: tone(iris, blind ? 1 : 1.18), glow: 0.7 });
    layer(disc(0.029), 0.009, { color: blind ? [0.6, 0.64, 0.65] : [0.03, 0.02, 0.02], glow: 0.3 });
    layer(disc(0.013, -0.022, 0.026), 0.012, { color: [1, 1, 1], glow: 1 });

    const band = (points: V3[], low: number[], high: number[], color: Paint['color'], forward: number) => {
      for (let k = 0; k < points.length - 1; k++) {
        const quad = [
          add(points[k], [0, -low[k], forward]), add(points[k + 1], [0, -low[k + 1], forward]),
          add(points[k + 1], [0, high[k + 1], forward]), add(points[k], [0, high[k], forward]),
        ];
        mesh.polygon(side === 1 ? quad : quad.reverse(), { color, part: 'eyes' });
      }
    };
    const lash = blend(tone(face.browColor, 0.5), [0.08, 0.05, 0.05], 0.6);
    const heavy = face.male ? 0.021 : 0.031;
    const wing = face.male ? 0 : 0.02;
    band([at('e1'), at('e2'), at('e3'), add(at('e4'), [side * wing, wing * 0.8, 0])], [0.004, 0.007, 0.008, 0.006], [0.004, heavy, heavy, heavy * 0.6], lash, 0.013);
    band([at('e1'), at('e6'), at('e5'), at('e4')], [0.01, 0.012, 0.012, 0.008], [0.002, 0.004, 0.004, 0.002], tone(blend(face.skin, [0.45, 0.15, 0.12], 0.35), 0.72), 0.007);
  }
}

export function eyebrows(mesh: Mesh, head: Head): void {
  const { face } = head;
  const thick = 0.034 * Math.max(0.3, 1 + 0.5 * face.m('browThick')) * (face.male ? 1.08 : 0.82);
  for (const side of [1, -1] as const) {
    const at = (name: Name) => head.at(name, side);
    const start = mix(mix(at('glab'), at('glabTop'), 0.35), mix(at('b1'), at('g1'), 0.35), clamp(1 + 0.45 * face.m('browGap'), 0.15, 1.15));
    const middle = mix(at('b2'), at('g2'), 0.38);
    const path = [start, mix(mix(at('b1'), at('g1'), 0.36), middle, 0.55), middle, mix(at('b3'), at('g3'), 0.35)].map((p) => add(p, [0, 0, 0.004]));
    const sizes = [0.75, 1.1, 1, 0.22];
    const point = (t: number): [V3, number] => {
      const i = Math.min(2, Math.floor(t));
      return [mix(path[i], path[i + 1], t - i), lerp(sizes[i], sizes[i + 1], t - i) * thick];
    };
    // A scar leaves a gap where the hair no longer grows.
    const cut = side === 1 && face.scar.kind === 'through the brow' ? 0.13 + 0.12 * face.scar.severity : 0;
    const runs = cut ? [[0, 1.35 - cut], [1.35 + cut, 3]] : [[0, 3]];
    runs.forEach(([from, to], r) => {
      const steps = [from, ...[1, 2].filter((k) => k > from && k < to), to].map(point);
      const rings = steps.map(([p, w]): V3[] => [add(p, [0, -w, 0.004]), add(p, [0, -w * 0.2, 0.034]), add(p, [0, w * 0.9, 0.016]), add(p, [0, 0, -0.05])]);
      const ordered = side === -1 ? rings : rings.map((ring) => [...ring].reverse());
      const paint = (k: number): Paint => ({ color: face.browColor, part: 'brow', vary: face.quirk(40 + r * 5 + k) });
      mesh.loft(ordered, paint);
      mesh.polygon([...ordered[0]].reverse(), paint(0));
      mesh.polygon(ordered[ordered.length - 1], paint(3));
    });
  }
}

/** Neck, shoulders and a linen tunic with a folded, open collar. */
export function bust(mesh: Mesh, head: Head): void {
  const { face } = head;
  const base = face.male ? 0.435 : 0.335;
  const neck = base * (1 + 0.1 * face.m('neck') + 0.05 * face.m('fat'));
  const wide = (face.male ? 1.38 : 1.13) * (1 + 0.08 * face.m('shoulders') + 0.04 * face.m('fat'));
  const sides = 14;
  type Ring = [y: number, z: number, w: number, d: number];
  const ring = ([y, z, w, d]: Ring, grow = 0, dip = 0): V3[] =>
    Array.from({ length: sides }, (_, k) => {
      const angle = ((k + 0.5) / sides) * Math.PI * 2;
      const front = Math.cos(angle);
      return [Math.sin(angle) * (w + grow), y - dip * Math.max(0, front) ** 3, z + front * (d + grow)];
    });
  const throat: Ring[] = [
    [-0.35, -0.2, neck * 1.1, neck * 1.05], [-1.08, -0.12, neck, neck * 1.0], [-1.42, -0.17, neck * 1.1, neck * 1.05],
    [-1.6, -0.2, neck * 1.55, neck * 1.2], [-1.78, -0.2, neck * 1.7, neck * 1.2],
  ];
  // The jaw covers the top of the neck.
  const open = [0.6, 0.82, 0.97, 1];
  // Rings go down, so the order is turned around to face outward.
  const outside = (rings: V3[][]) => rings.map((r) => [...r].reverse());
  mesh.loft(outside(throat.map((r) => ring(r, 0, 0.05))), (r, k) => ({ color: face.skin, part: 'build', open: open[r], vary: face.quirk(700 + r * 20 + k) }));

  const collar: Ring = [-1.56, -0.2, neck * 1.42, neck * 1.2];
  const cloth: Ring[] = [collar, [-1.7, -0.22, lerp(neck * 1.6, wide, 0.52), 0.53], [-1.92, -0.2, wide * 0.94, 0.62], [-2.25, -0.17, wide * 1.02, 0.7], [-3, -0.15, wide * 1.0, 0.76]];
  const seed = 800;
  mesh.loft(outside(cloth.map((r, i) => ring(r, 0.04, i === 0 ? 0.2 : i === 1 ? 0.12 : 0))), (r, k) => ({
    color: tone(face.cloth, 1 + 0.05 * noise(seed, r * 20 + k)), part: 'build', vary: noise(seed, r * 20 + k), shade: r === 0 ? 0.92 : 1,
  }));
  const [y, z, w, d] = collar;
  const fold = [ring([y - 0.05, z, w, d], -0.05, 0.2), ring([y + 0.08, z, w, d], -0.01, 0.2), ring([y + 0.085, z, w, d], 0.06, 0.2), ring([y - 0.05, z, w, d], 0.14, 0.2)];
  mesh.loft(outside(fold), (r, k) => ({ color: face.trimColor, part: 'build', vary: noise(9, r * 20 + k), shade: r === 0 ? 0.6 : 1 }));
}
