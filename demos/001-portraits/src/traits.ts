/**
 * The designed parts that faces are made of. Edit this file when a shape is dull,
 * ugly or missing.
 *
 * A shape is a short list of measurements, where 0 is the plain head and 1 is a
 * clear but believable version. `model/head.ts` turns measurements into geometry.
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

export interface Variant {
  name: string;
  /** How common it is for men and women, before ancestry. */
  weight: readonly [men: number, women: number];
  shape: Measures;
  color?: Rgb;
}

type Weight = number | readonly [number, number];
const both = (w: Weight): readonly [number, number] => (typeof w === 'number' ? [w, w] : w);
const shape = (name: string, weight: Weight, shape: Measures = {}): Variant => ({ name, weight: both(weight), shape });
const color = (name: string, weight: Weight, rgb: number): Variant => ({
  name,
  weight: both(weight),
  shape: {},
  color: [((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255],
});

/**
 * Traits come in three layers. What people are born with is stored as a named
 * variant and a strength, so that it can be inherited later. What life did to them
 * and what they chose to wear never will be.
 */
export type Layer = 'born' | 'lived' | 'worn';

export interface Trait {
  title: string;
  layer: Layer;
  /** What the strength means, or nothing if it has no effect. */
  strength?: { label: string; min: number; max: number };
  variants: readonly Variant[];
  /**
   * Named places along the strength, for a feature that has no kinds, only more or
   * less of one thing. People can fall anywhere between them.
   */
  stops?: readonly { name: string; at: number }[];
  /** What the two ends of such a scale do to the face. The middle changes nothing. */
  ends?: readonly [low: Measures, high: Measures];
}

const bold = { label: 'Strength', min: 0, max: 1.6 };

/** The order is part of shared links. After changing it, raise the version in link.ts. */
export const TRAITS = {
  head: {
    title: 'Head shape', layer: 'born', strength: bold,
    variants: [
      shape('oval', 1.2, { headWidth: -0.3, faceLength: 0.2 }),
      shape('round', [0.8, 1], { headWidth: 1.0, faceLength: -0.9, headHeight: -0.3 }),
      shape('long', 1, { headWidth: -0.9, faceLength: 1.3, headHeight: 0.4 }),
      shape('broad', [1, 0.7], { headWidth: 1.4, foreheadWidth: 0.3, headHeight: -0.6 }),
      shape('high-domed', 0.7, { headHeight: 1.5, foreheadWidth: 0.8, foreheadSlope: -0.6, faceLength: -0.2 }),
      shape('sloping', [0.8, 0.4], { foreheadSlope: 1.6, headHeight: -0.6, headDepth: 0.9 }),
      shape('heart', [0.5, 1.1], { foreheadWidth: 1.3, headWidth: 0.2, jawWidth: -0.9, chinWidth: -0.6 }),
      shape('pear', [0.6, 0.4], { foreheadWidth: -1.3, headHeight: 0.2, jawWidth: 0.9, cheekFull: 0.5 }),
      shape('narrow', 0.8, { headWidth: -1.4, headDepth: 0.9, foreheadWidth: -0.2 }),
    ],
  },
  jaw: {
    title: 'Jaw and chin', layer: 'born', strength: bold,
    variants: [
      shape('soft', 1.3, { jawWidth: -0.3, chinWidth: 0.2 }),
      shape('lantern', [0.8, 0.3], { jawWidth: 0.9, chinLength: 1.3, chinWidth: 0.9, jawDrop: 0.8 }),
      shape('square', [1.1, 0.5], { jawWidth: 1.4, jawDrop: 0.9, chinWidth: 1.0 }),
      shape('pointed', [0.8, 1.2], { jawWidth: -0.9, chinWidth: -1.2, chinLength: 0.7, chinForward: 0.2 }),
      shape('receding', 0.6, { chinForward: -1.5, chinLength: -0.7, jawWidth: -0.3 }),
      shape('jutting', [0.7, 0.4], { chinForward: 1.5, chinLength: 0.6, lowerLip: 0.3 }),
      shape('cleft', [0.7, 0.3], { cleft: 1.4, chinWidth: 0.9, jawWidth: 0.4 }),
      shape('round', 1, { jawWidth: 0.6, jawDrop: -0.5, chinWidth: 0.6, chinLength: -0.7 }),
      shape('tapered', [0.7, 1.2], { jawWidth: -1.3, jawDrop: -0.7, chinWidth: -0.4 }),
    ],
  },
  cheeks: {
    title: 'Cheeks', layer: 'born', strength: bold,
    variants: [
      shape('plain', 1.2),
      shape('high', 1.1, { boneWidth: 1.0, boneForward: 1.1, cheekFull: -0.5 }),
      shape('hollow', [0.9, 0.5], { cheekFull: -1.6, boneWidth: 0.5 }),
      shape('apple', [0.6, 1.1], { cheekFull: 1.1, boneForward: 0.7 }),
      shape('broad', 0.9, { boneWidth: 1.7, boneForward: 0.2 }),
      shape('flat', 0.6, { boneForward: -1.2, boneWidth: -0.6 }),
    ],
  },
  brow: {
    title: 'Brow', layer: 'born', strength: bold,
    variants: [
      shape('level', 1.2, { browArch: -0.5 }),
      shape('heavy', [1.1, 0.3], { browRidge: 1.5, browHeight: -0.7, browThick: 0.9 }),
      shape('arched', [0.6, 1.3], { browArch: 1.5, browHeight: 0.4, browThick: -0.2 }),
      shape('stern', [0.9, 0.6], { browTilt: 1.4, browRidge: 0.5, browHeight: -0.4, browThick: 0.3 }),
      shape('worried', 0.5, { browTilt: -1.5, browHeight: 0.5 }),
      shape('joined', [0.6, 0.3], { browGap: -1.5, browThick: 0.9, browRidge: 0.4 }),
      shape('high', [0.6, 1], { browHeight: 1.4, browRidge: -0.7, browThick: -0.4 }),
      shape('sparse', 0.7, { browThick: -1.1, browRidge: 0.3, browGap: 0.6 }),
    ],
  },
  eyes: {
    title: 'Eye shape', layer: 'born', strength: bold,
    variants: [
      shape('almond', 1.2, { eyeTilt: 0.5, eyeWidth: 0.4 }),
      shape('round', [0.8, 1.1], { eyeOpen: 1.2, eyeWidth: -0.3 }),
      shape('deep-set', [1, 0.6], { eyeDepth: 1.4, eyeOpen: -0.3, browRidge: 0.5 }),
      shape('narrow', 0.8, { eyeOpen: -1.1, eyeWidth: 0.7 }),
      shape('hooded', 0.8, { eyeHood: 1.4, eyeOpen: -0.2 }),
      shape('folded', 0.4, { eyeFold: 1.1, eyeTilt: 0.6, eyeDepth: -0.9, eyeOpen: -0.4 }),
      shape('upturned', [0.5, 1], { eyeTilt: 1.5, eyeWidth: 0.3 }),
      shape('drooping', 0.7, { eyeTilt: -1.4, eyeHood: 0.6, eyeOpen: 0.2 }),
      shape('wide-set', 0.7, { eyeSpacing: 1.4, eyeOpen: 0.2 }),
      shape('close-set', 0.6, { eyeSpacing: -1.2, eyeWidth: -0.3 }),
    ],
  },
  nose: {
    title: 'Nose', layer: 'born', strength: bold,
    variants: [
      shape('straight', 1.2, { bridgeHigh: 0.5 }),
      shape('hooked', [0.8, 0.5], { noseHump: 1.2, tipDroop: 1.2, noseOut: 0.7, bridgeHigh: 0.6, noseLength: 0.4 }),
      shape('snub', [0.6, 1.1], { tipDroop: -0.6, noseLength: -0.7, noseHump: -0.5, bridgeHigh: -0.3 }),
      shape('broad', 0.8, { noseWidth: 1.4, tipSize: 0.7, bridgeWidth: 0.6, bridgeHigh: -0.4 }),
      shape('aquiline', 0.8, { noseHump: 1.0, bridgeHigh: 1.3, noseOut: 0.6, noseLength: 0.4 }),
      shape('bulbous', [0.7, 0.3], { tipSize: 1.8, noseWidth: 0.7, noseOut: 0.3 }),
      shape('long', 0.8, { noseLength: 1.4, tipDroop: 0.4, noseWidth: -0.3 }),
      shape('pointed', [0.7, 0.9], { noseOut: 1.4, tipSize: -0.8, noseWidth: -0.6, bridgeWidth: -0.4 }),
      shape('flat', 0.6, { bridgeHigh: -1.3, noseOut: -0.9, noseWidth: 0.7 }),
      shape('thin', 0.8, { bridgeWidth: -1.0, noseWidth: -1.0, bridgeHigh: 0.7, tipSize: -0.5 }),
    ],
  },
  mouth: {
    title: 'Mouth', layer: 'born', strength: bold,
    variants: [
      shape('even', 1.2),
      shape('full', [0.7, 1.2], { upperLip: 1.2, lowerLip: 1.2, mouthOut: 0.4 }),
      shape('thin', [1, 0.6], { upperLip: -1.2, lowerLip: -1.0, mouthWidth: 0.3 }),
      shape('wide', 0.9, { mouthWidth: 1.5, mouthCurve: 0.3 }),
      shape('small', [0.6, 0.9], { mouthWidth: -1.3, upperLip: 0.4, lowerLip: 0.3 }),
      shape('downturned', 0.8, { mouthCurve: -1.4, mouthWidth: 0.4 }),
      shape('pouting', [0.5, 0.8], { lowerLip: 1.6, upperLip: -0.2, mouthWidth: -0.3 }),
      shape('prominent', 0.6, { mouthOut: 1.5, upperLip: 0.4, lowerLip: 0.4 }),
      shape('upturned', 0.6, { mouthCurve: 1.3, upperLip: -0.2 }),
    ],
  },
  ears: {
    title: 'Ears', layer: 'born', strength: bold,
    variants: [
      shape('plain', 2),
      shape('small', 0.9, { earSize: -1.1 }),
      shape('jug', [0.7, 0.4], { earOut: 1.7, earSize: 0.5 }),
      shape('large', [0.7, 0.4], { earSize: 1.5 }),
      shape('long-lobed', 0.7, { earLobe: 1.6, earSize: 0.3 }),
      shape('peaked', 0.3, { earPoint: 1.4 }),
    ],
  },
  frame: {
    title: 'Frame', layer: 'born', strength: { label: 'Slight to sturdy', min: 0, max: 1 },
    variants: [shape('frame', 1)],
    stops: [{ name: 'slight', at: 0 }, { name: 'light', at: 0.25 }, { name: 'medium', at: 0.5 }, { name: 'solid', at: 0.75 }, { name: 'sturdy', at: 1 }],
    ends: [{ neck: -1.7, shoulders: -2, jawWidth: -0.3 }, { neck: 2, shoulders: 2.2, jawWidth: 0.4 }],
  },
  eyeColor: {
    title: 'Eye color', layer: 'born',
    variants: [
      color('dark brown', 1, 0x4a2a16), color('brown', 1, 0x7a4824), color('amber', 0.3, 0xc08428),
      color('hazel', 0.5, 0x8c7a34), color('green', 0.3, 0x5e9a52), color('grey', 0.4, 0x8fa3ae),
      color('blue', 0.6, 0x4e8fd0),
    ],
  },
  skinTone: {
    title: 'Skin tone', layer: 'born', strength: { label: 'Fair to dark', min: 0, max: 1 },
    variants: [shape('tone', 1)],
    stops: [
      { name: 'very fair', at: 0 }, { name: 'fair', at: 0.17 }, { name: 'light', at: 0.33 }, { name: 'medium', at: 0.5 },
      { name: 'brown', at: 0.67 }, { name: 'dark', at: 0.83 }, { name: 'very dark', at: 1 },
    ],
  },
  undertone: {
    title: 'Undertone', layer: 'born',
    variants: [shape('rosy', 1), shape('neutral', 1), shape('golden', 1)],
  },
  freckles: {
    title: 'Freckles', layer: 'born', strength: { ...bold, label: 'Amount' },
    // Fair skin and red hair make them more common. See `generate`.
    variants: [shape('none', 2), shape('freckled', 0.7)],
  },
  hairTexture: {
    title: 'Texture', layer: 'born',
    variants: [shape('straight', 1), shape('wavy', 1), shape('curly', 0.6), shape('coily', 0.3)],
  },
  hairColor: {
    title: 'Color', layer: 'born',
    variants: [
      color('black', 1, 0x282322), color('dark brown', 1, 0x452e21), color('brown', 0.8, 0x6b452a),
      color('chestnut', 0.5, 0x7c3e22), color('blond', 0.5, 0xc79a55), color('ash', 0.3, 0x988468),
      color('red', 0.4, 0xa5481f),
    ],
  },
  hair: {
    title: 'Style', layer: 'worn',
    variants: [
      shape('shaved', [0.7, 0.08]), shape('cropped', [1.3, 0.35]), shape('swept back', [1, 0.5]),
      shape('side part', [1, 0.7]), shape('fringe', [0.6, 0.8]), shape('tousled', [1, 0.6]),
      shape('long', [0.7, 1.4]), shape('braids', [0.2, 1.1]), shape('knot', [0.5, 1.1]),
    ],
  },
  beard: {
    title: 'Beard', layer: 'worn',
    variants: [
      shape('none', 1.3), shape('stubble', 1), shape('moustache', 0.6), shape('chin beard', 0.6),
      shape('short', 1), shape('full', 1), shape('long', 0.5),
    ],
  },
  age: {
    title: 'Age', layer: 'lived', strength: { label: 'Years', min: 18, max: 85 },
    variants: [shape('years', 1)],
  },
  weight: {
    title: 'Weight', layer: 'lived', strength: { label: 'Gaunt to heavy', min: 0, max: 1 },
    variants: [shape('weight', 1)],
    stops: [{ name: 'gaunt', at: 0 }, { name: 'lean', at: 0.25 }, { name: 'average', at: 0.5 }, { name: 'full', at: 0.75 }, { name: 'heavy', at: 1 }],
    ends: [{ fat: -1.4, neck: -0.7, shoulders: -0.3, cheekFull: -0.8 }, { fat: 1.9, neck: 1.1, shoulders: 0.5 }],
  },
  condition: {
    title: 'Condition', layer: 'lived', strength: bold,
    variants: [shape('healthy', 4), shape('weathered', 1.4), shape('flushed', 0.5), shape('sallow', 0.4)],
  },
  brokenNose: {
    title: 'Broken nose', layer: 'lived', strength: { label: 'Severity', min: 0.3, max: 1.3 },
    // Left and right as the viewer sees them.
    variants: [
      shape('none', 14),
      shape('bent left', [0.5, 0.12], { noseBend: -1.3, noseHump: 0.6, bridgeWidth: 0.8 }),
      shape('bent right', [0.5, 0.12], { noseBend: 1.3, noseHump: 0.6, bridgeWidth: 0.8 }),
      shape('flattened', [0.4, 0.1], { noseOut: -0.9, bridgeHigh: -2, bridgeWidth: 1.8, noseWidth: 0.6 }),
    ],
  },
  scar: {
    title: 'Scar', layer: 'lived', strength: { label: 'Severity', min: 0.3, max: 1.3 },
    variants: [
      shape('none', 12), shape('through the brow', [1, 0.7]), shape('across the cheek', [1, 0.7]),
      shape('at the lip', [0.8, 0.5]), shape('over the nose', [0.6, 0.3]),
    ],
  },
} as const satisfies Record<string, Trait>;

export type TraitId = keyof typeof TRAITS;
export const TRAIT_IDS = Object.keys(TRAITS) as TraitId[];
export const trait = (id: TraitId): Trait => TRAITS[id];

/** These shape the face, and only one or two of them stand out on each person. */
export const FACE_TRAITS = ['head', 'jaw', 'cheeks', 'brow', 'eyes', 'nose', 'mouth', 'ears'] as const satisfies TraitId[];

/**
 * Tendencies, not presets. Each multiplies the usual weights, so that features and
 * coloring go together often without becoming fixed types. The peoples are invented.
 */
export interface Ancestry {
  name: string;
  /** Averages and spreads. */
  tone: readonly [number, number];
  frame?: readonly [number, number];
  common: Partial<Record<TraitId, Record<string, number>>>;
}

export const ANCESTRIES: readonly Ancestry[] = [
  {
    name: 'northern coast', tone: [0.07, 0.07],
    common: {
      undertone: { rosy: 4, golden: 0.3 },
      eyeColor: { blue: 6, grey: 4, green: 2, 'dark brown': 0.1 },
      hairColor: { blond: 5, red: 3, ash: 3, black: 0.1 },
      hairTexture: { curly: 0.4, coily: 0 },
      nose: { pointed: 2, flat: 0.1, broad: 0.3 },
      eyes: { folded: 0.1, 'deep-set': 2 },
      head: { long: 1.8 },
    },
  },
  {
    name: 'inner sea', tone: [0.27, 0.1],
    common: {
      undertone: { golden: 2, rosy: 0.5 },
      eyeColor: { blue: 0.4, hazel: 2, green: 2 },
      hairColor: { blond: 0.2, red: 0.4, ash: 0.2, 'dark brown': 2, black: 1.6 },
      hairTexture: { curly: 2.5, wavy: 1.6, coily: 0.2 },
      nose: { aquiline: 3, hooked: 2.5, flat: 0.1, snub: 0.4 },
      brow: { joined: 2.5, heavy: 1.5 }, eyes: { folded: 0.1 }, jaw: { cleft: 2 },
    },
  },
  {
    name: 'high steppe', tone: [0.27, 0.1],
    common: {
      undertone: { golden: 2.5 },
      eyeColor: { 'dark brown': 4, blue: 0.1, green: 0.4 },
      hairColor: { black: 6, blond: 0.04, ash: 0.04, red: 0.3 },
      hairTexture: { straight: 5, curly: 0.1, coily: 0 },
      cheeks: { broad: 3.5, high: 2.5, hollow: 0.5 }, eyes: { folded: 14, narrow: 1.5, 'deep-set': 0.2 },
      head: { round: 2, broad: 2 }, brow: { heavy: 0.4 },
    },
  },
  {
    name: 'river plains', tone: [0.58, 0.12],
    common: {
      undertone: { golden: 2, rosy: 0.3 },
      eyeColor: { 'dark brown': 4, amber: 2, blue: 0.05, grey: 0.1 },
      hairColor: { black: 7, blond: 0, ash: 0, red: 0.05 },
      hairTexture: { wavy: 3, coily: 0.2 },
      eyes: { round: 2.5, almond: 2, folded: 0.4 }, brow: { arched: 2, joined: 1.6 }, mouth: { full: 1.8 },
      nose: { hooked: 1.5, bulbous: 1.5 },
    },
  },
  {
    name: 'red savanna', tone: [0.85, 0.1],
    common: {
      eyeColor: { 'dark brown': 6, amber: 1.2, blue: 0.02, grey: 0.03, green: 0.05 },
      hairColor: { black: 9, blond: 0, ash: 0, red: 0.05, chestnut: 0.2 },
      hairTexture: { coily: 16, straight: 0.02, wavy: 0.1, curly: 1.2 },
      nose: { broad: 2.5, flat: 1.6, pointed: 0.4 }, mouth: { full: 3, thin: 0.2 }, eyes: { folded: 0.5 },
      head: { long: 1.6, narrow: 1.6 }, cheeks: { high: 2 },
    },
  },
  {
    name: 'terrace mountains', tone: [0.46, 0.1],
    common: {
      eyeColor: { 'dark brown': 6, blue: 0.02, grey: 0.04, green: 0.1 },
      hairColor: { black: 9, blond: 0, ash: 0, red: 0 },
      hairTexture: { straight: 6, curly: 0.1, coily: 0 },
      nose: { hooked: 4, aquiline: 2.5, snub: 0.4 }, cheeks: { high: 3, broad: 1.6 },
      eyes: { folded: 3, almond: 2 }, head: { broad: 1.8, sloping: 1.6 }, mouth: { downturned: 1.8 },
    },
  },
  {
    name: 'outer isles', tone: [0.6, 0.12], frame: [0.72, 0.17],
    common: {
      eyeColor: { 'dark brown': 4, blue: 0.1, grey: 0.1 },
      hairColor: { black: 5, ash: 0.05, red: 0.3, blond: 0.4 },
      hairTexture: { wavy: 3, curly: 3.5, straight: 0.4 },
      jaw: { square: 2.5, pointed: 0.5 },
      nose: { broad: 3 }, mouth: { full: 2, wide: 2 }, head: { broad: 1.5 },
    },
  },
];
