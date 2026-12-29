/** What a person looks like: traits turned into measurements and colors. */

import type { Person } from '../person';
import { noise } from '../rng';
import { FACE_TRAITS, trait, type Measure, type Measures, type Rgb, type TraitId } from '../traits';
import { blend, tone } from './mesh';
import { clamp, smooth } from './vec';

export interface Face {
  male: boolean;
  years: number;
  /** How old the lines on the face look. Weather adds to the years. */
  lined: number;
  skin: Rgb;
  lips: Rgb;
  hairColor: Rgb;
  browColor: Rgb;
  eyeColor: Rgb;
  cloth: Rgb;
  trim: Rgb;
  blush: number;
  freckles: number;
  /** 0 is straight, 1 wavy, 2 curly and 3 coily. */
  texture: number;
  hair: string;
  beard: string;
  /** How far the hairline has moved back, 0 to 1. */
  receding: number;
  scar: { kind: string; severity: number };
  m(measure: Measure): number;
  /** A small personal irregularity, -1 to 1. */
  quirk(i: number): number;
}

/**
 * Skin is a pale base seen through pigment, which takes away blue first and red
 * last. Working with light and not with a list of skin colors leaves room for other
 * pigments later.
 */
const BASE: Rgb = [0.755, 0.462, 0.342];
const MELANIN: Rgb = [2.55, 3.7, 4.9];
/** Light that returns from the surface, however dark the skin is. */
const SURFACE: Rgb = [0.001, 0.012, 0.007];

/** The melanin at a place on the scale from fair to dark, whose steps look even. */
const melaninAt = (tone: number) => clamp(tone) ** 1.65;

/** The color of skin. Undertone runs from -1, rosy, to 1, golden. */
function skinOf(melanin: number, undertone: number): Rgb {
  const [r, g, b] = BASE.map((base, i) => (SURFACE[i] + (base - SURFACE[i]) * Math.exp(-MELANIN[i] * melanin)) ** (1 / 2.2));
  const golden = undertone * 0.028;
  return [r * (1 - golden * 0.3), g * (1 + golden * 0.8), b * (1 - golden * (golden > 0 ? 2 : 0.6))];
}

/** The skin at a place on the scale, before life changes it. */
export const skinTone = (tone: number, undertone: number): Rgb => skinOf(melaninAt(tone), undertone * 2 - 1);

const CLOTHS: readonly (readonly [Rgb, Rgb])[] = [
  [[0.45, 0.41, 0.35], [0.63, 0.58, 0.49]],
  [[0.3, 0.36, 0.4], [0.55, 0.55, 0.5]],
  [[0.42, 0.27, 0.22], [0.62, 0.52, 0.41]],
  [[0.33, 0.36, 0.26], [0.58, 0.55, 0.43]],
  [[0.5, 0.39, 0.23], [0.4, 0.29, 0.2]],
  [[0.27, 0.25, 0.27], [0.5, 0.45, 0.4]],
];

/** The face at rest. Slight, so that it reads as temper and not as acting. */
const EXPRESSIONS: Record<Person['expression'], Measures> = {
  calm: {},
  wary: { eyeOpen: -0.5, browTilt: 0.45, browHeight: -0.2, mouthCurve: -0.2 },
  stern: { browTilt: 0.7, browHeight: -0.35, mouthCurve: -0.5, upperLip: -0.2 },
  tired: { eyeHood: 0.7, eyeOpen: -0.35, browTilt: -0.35, mouthCurve: -0.25 },
  amused: { mouthCurve: 0.8, eyeOpen: -0.25, browArch: 0.35, cheekFull: 0.2 },
  open: { eyeOpen: 0.45, browHeight: 0.45, browArch: 0.3, mouthCurve: 0.15 },
  sad: { browTilt: -0.85, eyeHood: 0.3, mouthCurve: -0.5 },
};

export function faceOf(person: Person): Face {
  const { traits, born, seed, male } = person;
  const quirk = (i: number) => noise(seed, i);
  const name = (id: TraitId) => trait(id).variants[traits[id].v].name;
  const color = (id: 'eyeColor' | 'hairColor') => (traits[id].v === 0 ? born[id] : trait(id).variants[traits[id].v].color!);

  const measures: Measures = {};
  const apply = (shape: Measures, strength: number) => {
    for (const [key, value] of Object.entries(shape) as [Measure, number][]) {
      measures[key] = (measures[key] ?? 0) + value * strength;
    }
  };
  for (const id of FACE_TRAITS) apply(traits[id].v === 0 ? born.shapes[id] : trait(id).variants[traits[id].v].shape, traits[id].s);
  apply(trait('brokenNose').variants[traits.brokenNose.v].shape, traits.brokenNose.s);
  for (const id of ['frame', 'weight'] as const) {
    const [low, high] = trait(id).ends!;
    const along = traits[id].s * 2 - 1;
    apply(along < 0 ? low : high, Math.abs(along));
  }
  apply(EXPRESSIONS[person.expression], 1);

  const years = traits.age.s;
  const old = smooth(32, 82, years);
  const young = 1 - smooth(17, 27, years);
  apply({ cheekFull: 0.7, jawWidth: -0.35, browRidge: -0.3, eyeOpen: 0.25, browThick: -0.1 }, young);
  apply(
    { age: 1, eyeHood: 0.75, upperLip: -0.8, lowerLip: -0.5, noseLength: 0.4, tipDroop: 0.35, earSize: 0.7, earLobe: 0.7, cheekFull: -0.7, eyeDepth: 0.5, mouthCurve: -0.3 },
    old,
  );

  // Skin
  const condition = name('condition');
  const amount = traits.condition.s;
  const weathered = condition === 'weathered' ? amount : 0;
  // Years outdoors tan the skin, which shows most when it is fair.
  const melanin = melaninAt(traits.skinTone.s) + 0.075 * weathered;
  let skin = skinOf(melanin, traits.undertone.s * 2 - 1);
  if (condition === 'sallow') {
    const grey = (skin[0] + skin[1] + skin[2]) / 3;
    skin = blend(skin, [grey * 1.08, grey * 1.03, grey * 0.78], 0.32 * amount);
  }
  const lips = tone(blend(skin, [0.62, 0.2, 0.18], (male ? 0.24 : 0.38) * (1 - 0.45 * old)), 0.93);

  // Hair turns grey from the late thirties, sooner for some.
  const start = 44 + 12 * born.greying;
  const grey = smooth(start, start + 30, years);
  const base = color('hairColor');
  const white: Rgb = [0.74, 0.72, 0.69];
  const hairColor = blend(base, white, grey * 0.92);

  const [cloth, trim] = CLOTHS[Math.floor((quirk(31) * 0.5 + 0.5) * 0.999 * CLOTHS.length)];
  return {
    male, years, lined: years + 14 * weathered, skin, lips, hairColor, cloth, trim, quirk,
    browColor: blend(tone(blend(base, white, grey * 0.6), 0.74), [0.12, 0.08, 0.07], 0.25 * (1 - grey)),
    eyeColor: color('eyeColor'),
    // Melanin lies above the blood and hides it.
    blush: (condition === 'flushed' ? 0.8 + 1.1 * amount : condition === 'sallow' ? 0.15 : 0.35 + 0.15 * young + 0.35 * weathered) * Math.exp(-1.5 * melanin),
    freckles: name('freckles') === 'freckled' ? traits.freckles.s : 0,
    texture: traits.hairTexture.v,
    hair: name('hair'),
    beard: male ? name('beard') : 'none',
    receding: clamp((male ? 0.9 : 0.25) * smooth(28, 72, years) * (0.62 + 0.6 * born.balding)),
    scar: { kind: name('scar'), severity: traits.scar.s },
    // Cheeks sink only so far before the jaw folds in on itself, and full cheeks
    // leave less room for fat before they come to a point.
    m: (measure) => clamp(measures[measure] ?? 0, measure === 'cheekFull' ? -1.5 : -2.6, measure === 'cheekFull' ? 1.9 - Math.max(0, measures.fat ?? 0) : 2.6),
  };
}
