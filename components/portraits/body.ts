/**
 * How genes show in a body of a certain sex and age. Each feature has its own time:
 * a nose fills out in the teens, a beard comes later, and grey hair later still.
 *
 * Ages below 18 are described here, but children also need a head of their own.
 */

import { amountOf, eyeColorOf, hairColors, redsOf, shapeOf } from './genes';
import { isMale, type Genome } from './genetics';
import { clamp, lerp, smooth } from './model/vec';
import { noise } from './rng';
import { FACE_TRAITS, FRAME, type FaceTrait, type Measure, type Measures, type Rgb } from './traits';

/** A person as their genes made them by now, before what life did. */
export interface Body {
  male: boolean;
  /** How each feature differs from the plain head. */
  shapes: Record<FaceTrait, Measures>;
  /** What the years do to any face, and the frame. */
  years: Measures;
  /** From 0 to 1. */
  tone: number;
  undertone: number;
  frame: number;
  /** How many freckles, where 0 is none, and how clearly the skin lets them show. */
  freckles: { amount: number; contrast: number };
  eyeColor: Rgb;
  hair: {
    color: Rgb;
    /** 0 is straight, 1 wavy, 2 curly and 3 coily. */
    texture: number;
    /** From 0 to 1. */
    thickness: number;
    /** From low to high, -1 to 1. */
    line: number;
    /** From straight to a widow's peak, 0 to 1. */
    peak: number;
    /** How much is lost or grey, 0 to 1. */
    loss: number;
    grey: number;
  };
  /** How dense it is, and how far it spreads from the chin to the cheeks, 0 to 1. */
  beard: { color: Rgb; density: number; reach: number };
}

type Window = readonly [from: number, to: number];

/** The years in which a feature grows from a hint into its full shape. What isn't here shows from birth. */
const RIPENS: readonly { measures: readonly Measure[]; men: Window; women: Window }[] = [
  { measures: ['noseLength', 'noseOut', 'noseWidth', 'bridgeHigh', 'bridgeWidth', 'noseHump', 'tipDroop', 'tipSize'], men: [8, 20], women: [8, 18] },
  { measures: ['jawWidth', 'jawDrop', 'chinWidth', 'chinLength', 'chinForward', 'cleft'], men: [10, 24], women: [9, 19] },
  { measures: ['browRidge', 'browThick'], men: [11, 25], women: [10, 19] },
  { measures: ['boneWidth', 'boneForward', 'faceLength', 'foreheadSlope'], men: [9, 21], women: [8, 18] },
];
/** How much of a feature a small child shows. */
const HINT = 0.25;

/** Women read genes for a heavy brow or jaw more softly. */
const SOFTER: Measures = { browRidge: 0.5, browThick: 0.65, jawWidth: 0.7, jawDrop: 0.7, chinWidth: 0.75, cleft: 0.7, tipSize: 0.75 };

/** What age does, whatever the genes: how far, and in which years. */
const AGES: readonly (readonly [Measure, number, ...Window])[] = [
  ['age', 1, 32, 82], ['cheekFull', -0.7, 44, 82], ['eyeHood', 0.75, 38, 80], ['eyeDepth', 0.5, 45, 82],
  ['upperLip', -0.8, 36, 78], ['lowerLip', -0.5, 36, 78], ['mouthCurve', -0.3, 42, 80],
  // Ears and noses never stop.
  ['noseLength', 0.5, 35, 85], ['tipDroop', 0.45, 40, 85], ['earSize', 0.85, 30, 85], ['earLobe', 0.85, 35, 85],
];
/** What is left of childhood in the late teens. */
const YOUTH: Measures = { cheekFull: 0.7, jawWidth: -0.35, browRidge: -0.3, eyeOpen: 0.25, browThick: -0.1 };

/** The amount at which freckles begin to show. Red hair genes lower it. */
export const frecklesFrom = (genome: Genome): number => 0.75 - 0.25 * redsOf(genome);

/** `seed` adds the chance of life, so that brothers with the same genes don't go grey in the same year. */
export function grow(genome: Genome, { age, seed }: { age: number; seed: number }): Body {
  const male = isMale(genome);
  const luck = (i: number) => noise(seed, 8000 + i);
  const shapes = {} as Record<FaceTrait, Measures>;
  for (const feature of FACE_TRAITS) {
    const shape = shapeOf(genome, feature);
    // Features that only stand out in one direction.
    for (const measure of ['cleft', 'eyeFold', 'earPoint'] as const) if (shape[measure] !== undefined) shape[measure] = Math.max(0, shape[measure] - 0.25);
    for (const { measures, men, women } of RIPENS) {
      const ripe = lerp(HINT, 1, smooth(...(male ? men : women), age));
      for (const measure of measures) if (shape[measure] !== undefined) shape[measure] *= ripe;
    }
    if (!male) for (const [measure, by] of Object.entries(SOFTER) as [Measure, number][]) if ((shape[measure] ?? 0) > 0) shape[measure]! *= by;
    shapes[feature] = shape;
  }

  const years: Measures = {};
  const add = (shape: Measures, by: number) => {
    for (const [measure, value] of Object.entries(shape) as [Measure, number][]) years[measure] = (years[measure] ?? 0) + value * by;
  };
  add(YOUTH, 1 - (male ? smooth(17, 27, age) : smooth(15, 25, age)));
  for (const [measure, by, from, to] of AGES) add({ [measure]: by }, smooth(from, to, age));
  const frame = amountOf(genome, 'frame');
  add(FRAME[frame < 0.5 ? 0 : 1], Math.abs(frame * 2 - 1));

  // Red hair comes with fairer skin and more freckles. One hidden copy still helps freckles.
  const reds = redsOf(genome);
  const tone = clamp(amountOf(genome, 'tone') - (reds === 2 ? 0.05 : 0));
  const freckles = clamp((0.8 * (amountOf(genome, 'freckles') - frecklesFrom(genome))) / 0.3, 0, 1.3);

  const curl = amountOf(genome, 'curl');
  const color = hairColors(genome);
  const early = amountOf(genome, 'hairLoss');
  const thins = lerp(62, 20, early) + 4 * luck(0);
  const greys = lerp(56, 32, amountOf(genome, 'greying')) + 3 * luck(1);
  const beardStarts = lerp(14, 21, amountOf(genome, 'beardStart'));
  return {
    male, shapes, years, tone, undertone: amountOf(genome, 'undertone'), frame,
    // Dark skin hides freckles without removing them.
    freckles: { amount: freckles, contrast: Math.min(1, 0.35 + freckles) * Math.exp(-3 * tone ** 1.65) },
    eyeColor: eyeColorOf(genome),
    hair: {
      color: color.hair,
      texture: curl < 0.28 ? 0 : curl < 0.52 ? 1 : curl < 0.76 ? 2 : 3,
      thickness: amountOf(genome, 'thickness'),
      line: amountOf(genome, 'hairline') * 2 - 1,
      peak: amountOf(genome, 'peak'),
      loss: clamp((male ? lerp(0.1, 1.15, early) : lerp(0.05, 0.3, early)) * smooth(thins, thins + 32, age)),
      grey: smooth(greys, greys + 30, age),
    },
    beard: {
      color: color.beard,
      // Steeper than the genes, so that some men hardly grow a beard and others grow a dense one.
      density: male ? smooth(0.1, 0.9, amountOf(genome, 'beardDensity')) * smooth(beardStarts, beardStarts + 9, age) : 0,
      reach: amountOf(genome, 'beardReach'),
    },
  };
}
