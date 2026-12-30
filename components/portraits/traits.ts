/**
 * What people can look like. Edit this file when a shape is dull, ugly or missing.
 *
 * SHAPES and SCALES are inherited, and LIFE is not. A shape is a short list of
 * measurements, where 0 is the plain head and 1 is a clear but believable version.
 * `model/head.ts` turns measurements into geometry.
 */

export type Measure =
  | 'headWidth' | 'headHeight' | 'headDepth' | 'faceLength' | 'foreheadWidth' | 'foreheadSlope'
  | 'jawWidth' | 'jawDrop' | 'chinWidth' | 'chinLength' | 'chinForward' | 'cleft'
  | 'boneWidth' | 'boneForward' | 'cheekFull'
  | 'browRidge' | 'browHeight' | 'browArch' | 'browTilt' | 'browThick' | 'browGap'
  | 'eyeOpen' | 'eyeWidth' | 'eyeSpacing' | 'eyeTilt' | 'eyeDepth' | 'eyeHood' | 'eyeFold'
  | 'noseLength' | 'noseOut' | 'noseWidth' | 'bridgeHigh' | 'bridgeWidth' | 'noseHump' | 'noseBend' | 'tipDroop' | 'tipSize'
  | 'mouthWidth' | 'upperLip' | 'lowerLip' | 'mouthOut' | 'mouthCurve'
  | 'earSize' | 'earOut' | 'earLobe' | 'earPoint'
  | 'fat' | 'neck' | 'shoulders'
  | 'age';

export type Measures = Partial<Record<Measure, number>>;
export type Rgb = readonly [number, number, number];

/** A shape that a gene can hold. */
export interface Design {
  name: string;
  /** How common it is, before ancestry. */
  weight: number;
  shape: Measures;
}
const design = (name: string, weight: number, shape: Measures = {}): Design => ({ name, weight, shape });

/**
 * The designed shapes of the face. Each list runs from the shape that wins over all
 * others to the one that hides behind them. Bold shapes usually win. A few striking
 * ones are near the end, so that they can skip a generation.
 *
 * The order is part of every genome. After changing it, raise the version in the
 * links of the demos.
 */
export const SHAPES = {
  head: [
    design('broad', 0.85, { headWidth: 1.4, foreheadWidth: 0.3, headHeight: -0.6 }),
    design('long', 1, { headWidth: -0.9, faceLength: 1.3, headHeight: 0.4 }),
    design('sloping', 0.6, { foreheadSlope: 1.6, headHeight: -0.6, headDepth: 0.9 }),
    design('round', 0.9, { headWidth: 1.0, faceLength: -0.9, headHeight: -0.3 }),
    design('pear', 0.5, { foreheadWidth: -1.3, headHeight: 0.2, jawWidth: 0.9, cheekFull: 0.5 }),
    design('oval', 1.2, { headWidth: -0.3, faceLength: 0.2 }),
    design('heart', 0.8, { foreheadWidth: 1.3, headWidth: 0.2, jawWidth: -0.9, chinWidth: -0.6 }),
    design('narrow', 0.8, { headWidth: -1.4, headDepth: 0.9, foreheadWidth: -0.2 }),
    design('high-domed', 0.7, { headHeight: 1.5, foreheadWidth: 0.8, foreheadSlope: -0.6, faceLength: -0.2 }),
  ],
  jaw: [
    design('square', 0.8, { jawWidth: 1.4, jawDrop: 0.9, chinWidth: 1.0 }),
    design('cleft', 0.5, { cleft: 1.4, chinWidth: 0.9, jawWidth: 0.4 }),
    design('pointed', 1, { jawWidth: -0.9, chinWidth: -1.2, chinLength: 0.7, chinForward: 0.2 }),
    design('lantern', 0.55, { jawWidth: 0.9, chinLength: 1.3, chinWidth: 0.9, jawDrop: 0.8 }),
    design('round', 1, { jawWidth: 0.6, jawDrop: -0.5, chinWidth: 0.6, chinLength: -0.7 }),
    design('tapered', 0.95, { jawWidth: -1.3, jawDrop: -0.7, chinWidth: -0.4 }),
    design('soft', 1.3, { jawWidth: -0.3, chinWidth: 0.2 }),
    design('receding', 0.6, { chinForward: -1.5, chinLength: -0.7, jawWidth: -0.3 }),
    design('jutting', 0.55, { chinForward: 1.5, chinLength: 0.6, lowerLip: 0.3 }),
  ],
  cheeks: [
    design('high', 1.1, { boneWidth: 1.0, boneForward: 1.1, cheekFull: -0.5 }),
    design('broad', 0.9, { boneWidth: 1.7, boneForward: 0.2 }),
    design('apple', 0.85, { cheekFull: 1.1, boneForward: 0.7 }),
    design('plain', 1.2),
    design('hollow', 0.7, { cheekFull: -1.6, boneWidth: 0.5 }),
    design('flat', 0.6, { boneForward: -1.2, boneWidth: -0.6 }),
  ],
  brow: [
    design('heavy', 0.7, { browRidge: 1.5, browHeight: -0.7, browThick: 0.9 }),
    design('arched', 0.95, { browArch: 1.5, browHeight: 0.4, browThick: -0.2 }),
    design('stern', 0.75, { browTilt: 1.4, browRidge: 0.5, browHeight: -0.4, browThick: 0.3 }),
    design('level', 1.2, { browArch: -0.5 }),
    design('high', 0.8, { browHeight: 1.4, browRidge: -0.7, browThick: -0.4 }),
    design('worried', 0.5, { browTilt: -1.5, browHeight: 0.5 }),
    design('sparse', 0.7, { browThick: -1.1, browRidge: 0.3, browGap: 0.6 }),
    design('joined', 0.45, { browGap: -1.5, browThick: 0.9, browRidge: 0.4 }),
  ],
  eyes: [
    design('deep-set', 0.8, { eyeDepth: 1.4, eyeOpen: -0.3, browRidge: 0.5 }),
    design('round', 0.95, { eyeOpen: 1.2, eyeWidth: -0.3 }),
    design('folded', 0.4, { eyeFold: 1.1, eyeTilt: 0.6, eyeDepth: -0.9, eyeOpen: -0.4 }),
    design('drooping', 0.7, { eyeTilt: -1.4, eyeHood: 0.6, eyeOpen: 0.2 }),
    design('almond', 1.2, { eyeTilt: 0.5, eyeWidth: 0.4 }),
    design('hooded', 0.8, { eyeHood: 1.4, eyeOpen: -0.2 }),
    design('narrow', 0.8, { eyeOpen: -1.1, eyeWidth: 0.7 }),
    design('wide-set', 0.7, { eyeSpacing: 1.4, eyeOpen: 0.2 }),
    design('close-set', 0.6, { eyeSpacing: -1.2, eyeWidth: -0.3 }),
    design('upturned', 0.75, { eyeTilt: 1.5, eyeWidth: 0.3 }),
  ],
  nose: [
    design('aquiline', 0.8, { noseHump: 1.0, bridgeHigh: 1.3, noseOut: 0.6, noseLength: 0.4 }),
    design('broad', 0.8, { noseWidth: 1.4, tipSize: 0.7, bridgeWidth: 0.6, bridgeHigh: -0.4 }),
    design('long', 0.8, { noseLength: 1.4, tipDroop: 0.4, noseWidth: -0.3 }),
    design('pointed', 0.8, { noseOut: 1.4, tipSize: -0.8, noseWidth: -0.6, bridgeWidth: -0.4 }),
    design('straight', 1.2, { bridgeHigh: 0.5 }),
    design('bulbous', 0.5, { tipSize: 1.8, noseWidth: 0.7, noseOut: 0.3 }),
    design('flat', 0.6, { bridgeHigh: -1.3, noseOut: -0.9, noseWidth: 0.7 }),
    design('thin', 0.8, { bridgeWidth: -1.0, noseWidth: -1.0, bridgeHigh: 0.7, tipSize: -0.5 }),
    design('snub', 0.85, { tipDroop: -0.6, noseLength: -0.7, noseHump: -0.5, bridgeHigh: -0.3 }),
    design('hooked', 0.65, { noseHump: 1.2, tipDroop: 1.2, noseOut: 0.7, bridgeHigh: 0.6, noseLength: 0.4 }),
  ],
  mouth: [
    design('full', 0.95, { upperLip: 1.2, lowerLip: 1.2, mouthOut: 0.4 }),
    design('wide', 0.9, { mouthWidth: 1.5, mouthCurve: 0.3 }),
    design('prominent', 0.6, { mouthOut: 1.5, upperLip: 0.4, lowerLip: 0.4 }),
    design('downturned', 0.8, { mouthCurve: -1.4, mouthWidth: 0.4 }),
    design('even', 1.2),
    design('upturned', 0.6, { mouthCurve: 1.3, upperLip: -0.2 }),
    design('thin', 0.8, { upperLip: -1.2, lowerLip: -1.0, mouthWidth: 0.3 }),
    design('small', 0.75, { mouthWidth: -1.3, upperLip: 0.4, lowerLip: 0.3 }),
    design('pouting', 0.65, { lowerLip: 1.6, upperLip: -0.2, mouthWidth: -0.3 }),
  ],
  ears: [
    design('jug', 0.55, { earOut: 1.7, earSize: 0.5 }),
    design('large', 0.55, { earSize: 1.5 }),
    design('plain', 2),
    design('long-lobed', 0.7, { earLobe: 1.6, earSize: 0.3 }),
    design('small', 0.9, { earSize: -1.1 }),
    design('peaked', 0.3, { earPoint: 1.4 }),
  ],
} as const satisfies Record<string, readonly Design[]>;

/** The measurements worth a slider of their own, for each feature. Chance varies the others too. */
export const SLIDERS: Record<keyof typeof SHAPES, readonly { measure: Measure; label: string }[]> = {
  head: [{ measure: 'headWidth', label: 'Width' }, { measure: 'faceLength', label: 'Length' }, { measure: 'foreheadWidth', label: 'Forehead' }],
  jaw: [{ measure: 'jawWidth', label: 'Jaw width' }, { measure: 'chinWidth', label: 'Chin width' }, { measure: 'chinLength', label: 'Chin length' }, { measure: 'chinForward', label: 'Chin forward' }],
  cheeks: [{ measure: 'boneWidth', label: 'Cheekbones' }, { measure: 'cheekFull', label: 'Fullness' }],
  brow: [{ measure: 'browHeight', label: 'Height' }, { measure: 'browArch', label: 'Arch' }, { measure: 'browTilt', label: 'Tilt' }, { measure: 'browThick', label: 'Thickness' }],
  eyes: [{ measure: 'eyeOpen', label: 'Openness' }, { measure: 'eyeTilt', label: 'Tilt' }, { measure: 'eyeSpacing', label: 'Spacing' }, { measure: 'eyeDepth', label: 'Depth' }],
  nose: [{ measure: 'noseLength', label: 'Length' }, { measure: 'noseWidth', label: 'Width' }, { measure: 'bridgeHigh', label: 'Bridge' }, { measure: 'tipDroop', label: 'Tip' }],
  mouth: [{ measure: 'mouthWidth', label: 'Width' }, { measure: 'upperLip', label: 'Upper lip' }, { measure: 'lowerLip', label: 'Lower lip' }, { measure: 'mouthCurve', label: 'Corners' }],
  ears: [{ measure: 'earSize', label: 'Size' }, { measure: 'earOut', label: 'Stick out' }],
};
/** How far these sliders go, in each direction. Few designed shapes go further. */
export const SLIDER_END = 1.5;

export type FaceTrait = keyof typeof SHAPES;
export const FACE_TRAITS = Object.keys(SHAPES) as FaceTrait[];
export const designs = (id: FaceTrait): readonly Design[] => SHAPES[id];
/** What a version of a shape gene is called. Versions without a design of their own are plain. */
export const shapeName = (id: FaceTrait, version: number): string =>
  (designs(id)[version] ?? designs(id).find(({ shape }) => !Object.keys(shape).length))?.name ?? 'plain';

/** Inherited amounts, from 0 to 1. Several genes add up to each. */
export type Amount =
  | 'tone' | 'undertone' | 'frame' | 'freckles'
  | 'hairDark' | 'hairWarm' | 'curl' | 'thickness' | 'hairline' | 'peak' | 'hairLoss' | 'greying'
  | 'beardDensity' | 'beardReach' | 'beardStart'
  | 'eyeDark' | 'eyeGold';

/** A named place on one or more amounts. */
export interface Look {
  name: string;
  at: Partial<Record<Amount, number>>;
  red?: boolean;
}

/** An inherited feature that has no shapes, only more or less of something. */
export interface Scale {
  looks: readonly Look[];
  sliders: readonly { amount: Amount; label: string }[];
  /** Some genes wait. This is the age at which they show well. */
  age?: number;
}

const along = (amount: Amount, places: Record<string, number>): Look[] => Object.entries(places).map(([name, at]) => ({ name, at: { [amount]: at } }));

export const SCALES = {
  frame: {
    looks: along('frame', { slight: 0, light: 0.25, medium: 0.5, solid: 0.75, sturdy: 1 }),
    sliders: [{ amount: 'frame', label: 'Sturdiness' }],
  },
  eyeColor: {
    looks: [
      { name: 'dark brown', at: { eyeDark: 1, eyeGold: 0 } }, { name: 'brown', at: { eyeDark: 0.76, eyeGold: 0 } },
      { name: 'amber', at: { eyeDark: 0.62, eyeGold: 1 } }, { name: 'hazel', at: { eyeDark: 0.53, eyeGold: 0 } },
      { name: 'green', at: { eyeDark: 0.38, eyeGold: 0 } }, { name: 'grey', at: { eyeDark: 0.21, eyeGold: 0 } },
      { name: 'blue', at: { eyeDark: 0, eyeGold: 0 } },
    ],
    sliders: [{ amount: 'eyeDark', label: 'Darkness' }, { amount: 'eyeGold', label: 'Gold' }],
  },
  skinTone: {
    looks: along('tone', { 'very fair': 0, fair: 0.17, light: 0.33, medium: 0.5, brown: 0.67, dark: 0.83, 'very dark': 1 }),
    sliders: [{ amount: 'tone', label: 'Tone' }],
  },
  undertone: {
    looks: along('undertone', { rosy: 0, neutral: 0.5, golden: 1 }),
    sliders: [{ amount: 'undertone', label: 'Undertone' }],
  },
  freckles: {
    looks: along('freckles', { none: 0.3, 'a few': 0.83, freckled: 0.91, 'heavily freckled': 1 }),
    sliders: [{ amount: 'freckles', label: 'Amount' }],
  },
  hairColor: {
    looks: [
      { name: 'black', at: { hairDark: 1, hairWarm: 0.5 }, red: false }, { name: 'dark brown', at: { hairDark: 0.8, hairWarm: 0.5 }, red: false },
      { name: 'brown', at: { hairDark: 0.6, hairWarm: 0.5 }, red: false }, { name: 'chestnut', at: { hairDark: 0.55, hairWarm: 1 }, red: false },
      { name: 'blond', at: { hairDark: 0.12, hairWarm: 0.6 }, red: false }, { name: 'ash', at: { hairDark: 0.35, hairWarm: 0 }, red: false },
      { name: 'copper', at: { hairDark: 0.2, hairWarm: 0.5 }, red: true }, { name: 'auburn', at: { hairDark: 0.8, hairWarm: 0.5 }, red: true },
    ],
    sliders: [{ amount: 'hairDark', label: 'Darkness' }, { amount: 'hairWarm', label: 'Warmth' }],
    age: 30,
  },
  hairTexture: {
    looks: along('curl', { straight: 0.1, wavy: 0.4, curly: 0.64, coily: 0.95 }),
    sliders: [{ amount: 'curl', label: 'Curl' }, { amount: 'thickness', label: 'Thickness' }],
    age: 30,
  },
  hairline: {
    looks: along('hairline', { low: 0, medium: 0.5, high: 1 }),
    sliders: [{ amount: 'hairline', label: 'Height' }, { amount: 'peak', label: 'Peak' }],
    age: 30,
  },
  hairLoss: {
    looks: along('hairLoss', { none: 0, late: 0.33, early: 0.67, 'very early': 1 }),
    sliders: [{ amount: 'hairLoss', label: 'Loss' }],
    age: 60,
  },
  greying: {
    looks: along('greying', { late: 0, usual: 0.5, early: 1 }),
    sliders: [{ amount: 'greying', label: 'Greying' }],
    age: 54,
  },
  beardGrowth: {
    looks: along('beardDensity', { sparse: 0, thin: 0.33, thick: 0.67, dense: 1 }),
    sliders: [{ amount: 'beardDensity', label: 'Density' }, { amount: 'beardReach', label: 'Reach' }],
    age: 35,
  },
} as const satisfies Record<string, Scale>;

export type ScaleTrait = keyof typeof SCALES;
export type GeneTrait = FaceTrait | ScaleTrait;
export const GENE_TRAITS: readonly GeneTrait[] = [...FACE_TRAITS, ...(Object.keys(SCALES) as ScaleTrait[])];
export const scale = (id: ScaleTrait): Scale => SCALES[id];
export const isShape = (id: TraitId): id is FaceTrait => id in SHAPES;
export const isInherited = (id: TraitId): id is GeneTrait => id in SHAPES || id in SCALES;

/** Something that life or a person's own taste decides. */
export interface Trait {
  /** What the strength means, or nothing if it has no effect. */
  strength?: { label: string; min: number; max: number };
  variants: readonly Variant[];
  /** For a feature that is only more or less of one thing: what its two ends do to the face. The middle changes nothing. */
  ends?: readonly [low: Measures, high: Measures];
}
export interface Variant {
  name: string;
  /** How common it is for men and women. */
  weight: readonly [men: number, women: number];
  shape: Measures;
}
type Weight = number | readonly [number, number];
const kind = (name: string, weight: Weight, shape: Measures = {}): Variant => ({ name, weight: typeof weight === 'number' ? [weight, weight] : weight, shape });

/** How a slight and a sturdy frame build a person. */
export const FRAME: readonly [Measures, Measures] = [{ neck: -1.7, shoulders: -2, jawWidth: -0.3 }, { neck: 2, shoulders: 2.2, jawWidth: 0.4 }];

const severity = { label: 'Severity', min: 0.3, max: 1.3 };

/** The order is part of shared links. After changing it, raise the version in the links of the demos. */
export const LIFE = {
  age: { strength: { label: 'Years', min: 18, max: 85 }, variants: [kind('years', 1)] },
  weight: {
    strength: { label: 'Weight', min: 0, max: 1 },
    variants: [kind('weight', 1)],
    ends: [{ fat: -1.4, neck: -0.7, shoulders: -0.3, cheekFull: -0.8 }, { fat: 1.9, neck: 1.1, shoulders: 0.5 }],
  },
  condition: {
    strength: { label: 'Strength', min: 0, max: 1.6 },
    variants: [kind('healthy', 4), kind('weathered', 1.4), kind('flushed', 0.5), kind('sallow', 0.4)],
  },
  brokenNose: {
    strength: severity,
    // Left and right as the viewer sees them.
    variants: [
      kind('none', 14),
      kind('bent left', [0.5, 0.12], { noseBend: -1.3, noseHump: 0.6, bridgeWidth: 0.8 }),
      kind('bent right', [0.5, 0.12], { noseBend: 1.3, noseHump: 0.6, bridgeWidth: 0.8 }),
      kind('flattened', [0.4, 0.1], { noseOut: -0.9, bridgeHigh: -2, bridgeWidth: 1.8, noseWidth: 0.6 }),
    ],
  },
  scar: {
    strength: severity,
    variants: [kind('none', 12), kind('through the brow', [1, 0.7]), kind('across the cheek', [1, 0.7]), kind('at the lip', [0.8, 0.5]), kind('over the nose', [0.6, 0.3])],
  },
  cut: {
    variants: [
      kind('shaved', [0.7, 0.08]), kind('cropped', [1.3, 0.35]), kind('swept back', [1, 0.5]),
      kind('side part', [1, 0.7]), kind('fringe', [0.6, 0.8]), kind('tousled', [1, 0.6]),
      kind('long', [0.7, 1.4]), kind('braids', [0.2, 1.1]), kind('knot', [0.5, 1.1]),
    ],
  },
  trim: {
    variants: [kind('none', 1.3), kind('stubble', 1), kind('moustache', 0.6), kind('chin beard', 0.6), kind('short', 1), kind('full', 1), kind('long', 0.5)],
  },
  // Strangers never dye their hair, or a family would be hard to read.
  dye: { variants: [kind('none', 1), kind('black', 1), kind('henna', 1), kind('straw', 1), kind('blue', 1), kind('green', 1)] },
} as const satisfies Record<string, Trait>;

export type LifeTrait = keyof typeof LIFE;
export const LIFE_TRAITS = Object.keys(LIFE) as LifeTrait[];
export const trait = (id: LifeTrait): Trait => LIFE[id];

export type TraitId = GeneTrait | LifeTrait;

/** The colors of dyes, by name. */
export const DYES: Record<string, Rgb> = {
  black: [0.12, 0.115, 0.13], henna: [0.6, 0.23, 0.1], straw: [0.84, 0.72, 0.46], blue: [0.2, 0.33, 0.52], green: [0.3, 0.42, 0.22],
};

/**
 * Tendencies, not presets: how common each version of a gene is among a people. The
 * peoples are invented.
 */
export interface Ancestry {
  name: string;
  /** Averages, from 0 to 1. */
  tone: number;
  undertone: number;
  frame?: number;
  hairDark: number;
  eyeDark: number;
  curl: number;
  beard?: number;
  /** How common the gene for red hair is. The hair itself is rarer, since it takes two. */
  red: number;
  /** Multiplies the usual weights of the shapes. */
  common: Partial<Record<FaceTrait, Record<string, number>>>;
}

export const ANCESTRIES: readonly Ancestry[] = [
  {
    name: 'northern coast', tone: 0.06, undertone: 0.28, hairDark: 0.33, eyeDark: 0.14, curl: 0.24, red: 0.38,
    common: { nose: { pointed: 2, flat: 0.1, broad: 0.3 }, eyes: { folded: 0.05, 'deep-set': 2 }, head: { long: 1.8 } },
  },
  {
    name: 'inner sea', tone: 0.27, undertone: 0.62, hairDark: 0.82, eyeDark: 0.62, curl: 0.46, beard: 0.75, red: 0.12,
    common: { nose: { aquiline: 3, hooked: 2.5, flat: 0.1, snub: 0.4 }, brow: { joined: 2.5, heavy: 1.5 }, eyes: { folded: 0.05 }, jaw: { cleft: 2 } },
  },
  {
    name: 'high steppe', tone: 0.27, undertone: 0.7, hairDark: 0.94, eyeDark: 0.86, curl: 0.06, beard: 0.34, red: 0.05,
    common: {
      cheeks: { broad: 3.5, high: 2.5, hollow: 0.5 }, eyes: { folded: 14, narrow: 1.5, 'deep-set': 0.2 },
      head: { round: 2, broad: 2 }, brow: { heavy: 0.4 },
    },
  },
  {
    name: 'river plains', tone: 0.58, undertone: 0.68, hairDark: 0.96, eyeDark: 0.86, curl: 0.36, red: 0.02,
    common: {
      eyes: { round: 2.5, almond: 2, folded: 0.2 }, brow: { arched: 2, joined: 1.6 }, mouth: { full: 1.8 },
      nose: { hooked: 1.5, bulbous: 1.5 },
    },
  },
  {
    name: 'red savanna', tone: 0.86, undertone: 0.5, hairDark: 0.98, eyeDark: 0.94, curl: 0.94, red: 0.02,
    common: {
      nose: { broad: 2.5, flat: 1.6, pointed: 0.4 }, mouth: { full: 3, thin: 0.2 }, eyes: { folded: 0.5 },
      head: { long: 1.6, narrow: 1.6 }, cheeks: { high: 2 },
    },
  },
  {
    name: 'terrace mountains', tone: 0.46, undertone: 0.5, hairDark: 0.97, eyeDark: 0.93, curl: 0.06, beard: 0.26, red: 0.01,
    common: {
      nose: { hooked: 4, aquiline: 2.5, snub: 0.4 }, cheeks: { high: 3, broad: 1.6 },
      eyes: { folded: 3, almond: 2 }, head: { broad: 1.8, sloping: 1.6 }, mouth: { downturned: 1.8 },
    },
  },
  {
    name: 'outer isles', tone: 0.6, undertone: 0.5, frame: 0.74, hairDark: 0.84, eyeDark: 0.88, curl: 0.52, red: 0.06,
    common: { jaw: { square: 2.5, pointed: 0.5 }, nose: { broad: 3 }, mouth: { full: 2, wide: 2 }, head: { broad: 1.5 } },
  },
];
