/**
 * What the genes of a person do. Strong genes hold the designed shapes, and many
 * weak ones adjust single measurements, so that no two noses are quite the same.
 */

import { CHROMOSOME, GENES, VERSIONS, type Genome, type Strand } from './genetics';
import { clamp } from './model/vec';
import { noise, Rng } from './rng';
import { FACE_TRAITS, trait, type Ancestry, type FaceTrait, type Measure, type Measures, type Rgb, type TraitId } from './traits';

/** The measurements that weak genes adjust, by feature. */
const WEAK: Record<FaceTrait, readonly Measure[]> = {
  head: ['headWidth', 'headHeight', 'headDepth', 'faceLength', 'foreheadWidth', 'foreheadSlope'],
  jaw: ['jawWidth', 'jawDrop', 'chinWidth', 'chinLength', 'chinForward', 'cleft'],
  cheeks: ['boneWidth', 'boneForward', 'cheekFull'],
  brow: ['browRidge', 'browHeight', 'browArch', 'browTilt', 'browThick', 'browGap'],
  eyes: ['eyeOpen', 'eyeWidth', 'eyeSpacing', 'eyeTilt', 'eyeDepth', 'eyeHood', 'eyeFold'],
  nose: ['noseLength', 'noseOut', 'noseWidth', 'bridgeHigh', 'bridgeWidth', 'noseHump', 'tipDroop', 'tipSize'],
  mouth: ['mouthWidth', 'upperLip', 'lowerLip', 'mouthOut', 'mouthCurve'],
  ears: ['earSize', 'earOut', 'earLobe', 'earPoint'],
};
const WEAK_EACH = 3;
const WEAK_SIZE = 0.2;

/** Amounts that several genes add up to. The first gene of each is the strongest. */
const AMOUNTS = {
  tone: 8, undertone: 2, frame: 4, freckles: 2, hairDark: 3, hairWarm: 1, eyeDark: 3, eyeGold: 1, curl: 3, balding: 2, greying: 1,
} as const;
type Amount = keyof typeof AMOUNTS;

/** How many places at the end of each chromosome belong to amounts. */
const SCATTERED = 4;

/**
 * Where everything sits. The genes of a face feature are neighbors, so a nose often
 * passes on whole. The genes of an amount are on different chromosomes, so a child
 * of dark and fair parents gets some of each, and rarely all of one.
 */
const PLACES = (() => {
  const places = Array.from({ length: GENES }, (_, i) => i);
  const near = places.filter((i) => i % CHROMOSOME < CHROMOSOME - SCATTERED);
  const apart = places.filter((i) => i % CHROMOSOME >= CHROMOSOME - SCATTERED).sort((a, b) => (a % CHROMOSOME) - (b % CHROMOSOME) || a - b);
  // What stays in either list is spare, for whatever comes later.
  const take = (count: number, from = near) => {
    if (from.length < count) throw new Error('More genes are described than fit in a genome');
    return from.splice(0, count);
  };
  const shape = {} as Record<FaceTrait, number>;
  const weak: { feature: FaceTrait; measure: Measure; places: number[] }[] = [];
  for (const feature of FACE_TRAITS) {
    [shape[feature]] = take(1);
    for (const measure of WEAK[feature]) weak.push({ feature, measure, places: take(WEAK_EACH) });
  }
  const [red] = take(1, apart);
  const amounts = {} as Record<Amount, number[]>;
  for (const key of Object.keys(AMOUNTS) as Amount[]) amounts[key] = take(AMOUNTS[key], apart);
  return { shape, weak, red, amounts };
})();

/** Versions of the red hair gene from here up are red. It takes two of them. */
const RED = 12;

const LABELS: Partial<Record<Measure, string>> = {
  headWidth: 'Width', headHeight: 'Height', headDepth: 'Depth', faceLength: 'Face length', foreheadWidth: 'Forehead width', foreheadSlope: 'Forehead slope',
  jawWidth: 'Width', jawDrop: 'Corner drop', chinWidth: 'Chin width', chinLength: 'Chin length', chinForward: 'Chin reach', cleft: 'Cleft',
  boneWidth: 'Bone width', boneForward: 'Bone reach', cheekFull: 'Fullness',
  browRidge: 'Ridge', browHeight: 'Height', browArch: 'Arch', browTilt: 'Tilt', browThick: 'Thickness', browGap: 'Gap',
  eyeOpen: 'Opening', eyeWidth: 'Width', eyeSpacing: 'Spacing', eyeTilt: 'Tilt', eyeDepth: 'Depth', eyeHood: 'Hood', eyeFold: 'Fold',
  noseLength: 'Length', noseOut: 'Reach', noseWidth: 'Width', bridgeHigh: 'Bridge height', bridgeWidth: 'Bridge width', noseHump: 'Hump', tipDroop: 'Droop', tipSize: 'Tip size',
  mouthWidth: 'Width', upperLip: 'Upper lip', lowerLip: 'Lower lip', mouthOut: 'Reach', mouthCurve: 'Curve',
  earSize: 'Size', earOut: 'Angle', earLobe: 'Lobe', earPoint: 'Point',
};

/** Genes that are shown and changed together: one strong gene, or several weak ones that do the same. */
export interface Block {
  /** The feature it is listed under. */
  trait: TraitId;
  label: string;
  places: readonly number[];
  kind: 'shape' | 'red' | 'amount';
  /** The age at which it shows best, for genes that the years hide or bring out. */
  age?: number;
}

/** Every gene that does something, by feature, with the strongest first. */
export const BLOCKS: readonly Block[] = (() => {
  const { shape, weak, red, amounts } = PLACES;
  const blocks: Block[] = [];
  for (const feature of FACE_TRAITS) {
    blocks.push({ trait: feature, label: 'Shape', places: [shape[feature]], kind: 'shape' });
    for (const w of weak) if (w.feature === feature) blocks.push({ trait: feature, label: LABELS[w.measure] ?? w.measure, places: w.places, kind: 'amount' });
  }
  const add = (trait: TraitId, key: Amount, label: string, age?: number) => {
    const [first, ...rest] = amounts[key];
    blocks.push({ trait, label, places: [first], kind: 'amount', age });
    if (rest.length) blocks.push({ trait, label: `${label}, small genes`, places: rest, kind: 'amount', age });
  };
  add('frame', 'frame', 'Sturdiness');
  add('skinTone', 'tone', 'Melanin');
  add('undertone', 'undertone', 'Gold');
  add('freckles', 'freckles', 'Freckles');
  blocks.push({ trait: 'hairColor', label: 'Red', places: [red], kind: 'red', age: 30 });
  add('hairColor', 'hairDark', 'Darkness', 30);
  add('hairColor', 'hairWarm', 'Warmth', 30);
  add('hairColor', 'greying', 'Early grey', 54);
  add('hairTexture', 'curl', 'Curl', 30);
  add('hairTexture', 'balding', 'Hair loss', 60);
  add('eyeColor', 'eyeDark', 'Darkness');
  add('eyeColor', 'eyeGold', 'Gold');
  return blocks;
})();

/** The block at each place, or nothing for a spare gene. */
export const BLOCK_AT: readonly (Block | undefined)[] = Array.from({ length: GENES }, (_, i) => BLOCKS.find(({ places }) => places.includes(i)));

/** The traits that a gene can change. Red hair and melanin reach beyond their own. */
export const reaches = ({ trait, kind }: Block): readonly TraitId[] =>
  kind === 'red' ? ['hairColor', 'skinTone', 'freckles'] : trait === 'skinTone' ? ['skinTone', 'freckles'] : [trait];

export const isRed = (version: number) => version >= RED;

/** How much of a feature's shape comes from the mother's copy, 0 to 1. */
export function motherShows({ mother, father }: Genome, place: number): number {
  const [a, b] = [dominance(place, mother[place]), dominance(place, father[place])];
  return a / (a + b);
}

/** The genes behind a trait. Things that life decides have none. */
const placesOf = (id: TraitId): readonly number[] => BLOCKS.filter(({ trait }) => trait === id).flatMap(({ places }) => places);

/** A genome with the genes for one trait taken from another. */
export function graft(genome: Genome, donor: Genome, id: TraitId): Genome {
  const [mother, father] = [Uint8Array.from(genome.mother), Uint8Array.from(genome.father)];
  for (const i of placesOf(id)) [mother[i], father[i]] = [donor.mother[i], donor.father[i]];
  return { mother, father };
}

/** Everything a person is born with, before life and the editor. */
export interface Born {
  shapes: Record<FaceTrait, Measures>;
  /** From 0 to 1, as on the scales of the editor. */
  tone: number;
  undertone: number;
  frame: number;
  /** 0 is none. */
  freckles: number;
  hairColor: Rgb;
  eyeColor: Rgb;
  /** The variant of the hair texture. */
  curl: number;
  /** Early or late, -1 to 1. */
  balding: number;
  greying: number;
}

/**
 * Some versions show more than others when a person carries two kinds. A weak one
 * can stay almost hidden for a generation, and return when it meets its own kind.
 */
const dominance = (place: number, version: number) => 1 + 0.6 * noise(4099 + place, version);

/** The same genes build men and women a little differently. */
const SOFTER: Partial<Record<Measure, number>> = { browRidge: 0.5, browThick: 0.65, jawWidth: 0.7, jawDrop: 0.7, chinWidth: 0.75, cleft: 0.7, tipSize: 0.75 };

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function ramp(stops: readonly (readonly [number, Rgb])[], at: number): Rgb {
  const i = Math.max(1, stops.findIndex(([end]) => at <= end));
  const [[from, a], [to, b]] = [stops[i - 1], stops[i]];
  return mixRgb(a, b, clamp((at - from) / (to - from)));
}
const HAIR: readonly (readonly [number, Rgb])[] = [[0, [0.84, 0.67, 0.42]], [0.35, [0.62, 0.45, 0.27]], [0.6, [0.42, 0.27, 0.165]], [0.8, [0.24, 0.165, 0.125]], [1, [0.155, 0.135, 0.13]]];
const EYES: readonly (readonly [number, Rgb])[] = [
  [0, [0.31, 0.56, 0.82]], [0.22, [0.53, 0.64, 0.69]], [0.38, [0.4, 0.59, 0.36]], [0.52, [0.55, 0.48, 0.2]], [0.72, [0.48, 0.28, 0.14]], [1, [0.27, 0.155, 0.08]],
];

/** Reads a genome into a body. */
export function express({ mother, father }: Genome, male: boolean): Born {
  const shapes = {} as Record<FaceTrait, Measures>;
  for (const feature of FACE_TRAITS) {
    const place = PLACES.shape[feature];
    const [a, b] = [mother[place], father[place]];
    const [da, db] = [dominance(place, a), dominance(place, b)];
    const sum: Measures = {};
    for (const [version, share] of [[a, da / (da + db)], [b, db / (da + db)]] as const) {
      // Versions without a design of their own are plain.
      const design = trait(feature).variants[version + 1]?.shape ?? {};
      for (const [key, value] of Object.entries(design) as [Measure, number][]) sum[key] = (sum[key] ?? 0) + value * share * 1.1;
    }
    shapes[feature] = sum;
  }
  for (const { feature, measure, places } of PLACES.weak) {
    const total = places.reduce((sum, i) => sum + mother[i] + father[i] - (VERSIONS - 1), 0) / ((VERSIONS - 1) / 2);
    shapes[feature][measure] = (shapes[feature][measure] ?? 0) + total * WEAK_SIZE;
  }
  // Features that only stand out in one direction.
  for (const [feature, measure] of [['jaw', 'cleft'], ['eyes', 'eyeFold'], ['ears', 'earPoint']] as const) {
    shapes[feature][measure] = Math.max(0, (shapes[feature][measure] ?? 0) - 0.25);
  }
  if (!male) {
    for (const shape of Object.values(shapes)) {
      for (const [measure, by] of Object.entries(SOFTER) as [Measure, number][]) if ((shape[measure] ?? 0) > 0) shape[measure]! *= by;
    }
  }

  /** From 0 to 1. The strongest gene counts as much as three others. */
  const amount = (key: Amount): number => {
    const places = PLACES.amounts[key];
    const weights = places.map((_, i) => (i === 0 ? 3 : 1));
    const total = places.reduce((sum, place, i) => sum + weights[i] * (mother[place] + father[place]), 0);
    return total / (2 * (VERSIONS - 1) * weights.reduce((a, b) => a + b, 0));
  };
  const reds = Number(mother[PLACES.red] >= RED) + Number(father[PLACES.red] >= RED);
  // Red hair comes with fairer skin. One hidden copy still helps freckles.
  const tone = clamp(amount('tone') - (reds === 2 ? 0.05 : 0));
  const freckles = (0.65 * amount('freckles') + 0.3 * reds) * (1 - tone) ** 2 * 1.5;

  const dark = amount('hairDark');
  let hairColor = ramp(HAIR, dark);
  const warm = amount('hairWarm') * 2 - 1;
  const grey = (hairColor[0] + hairColor[1] + hairColor[2]) / 3;
  hairColor = warm > 0 ? mixRgb(hairColor, [0.49, 0.24, 0.13], 0.4 * warm * (1 - dark)) : mixRgb(hairColor, [grey * 1.06, grey, grey * 0.88], -0.55 * warm);
  if (reds === 2) hairColor = mixRgb(hairColor, mixRgb([0.72, 0.34, 0.14], [0.45, 0.17, 0.08], dark), 0.85);

  // For eyes, dark wins over light in the strongest gene.
  const [strong, ...rest] = PLACES.amounts.eyeDark;
  const [high, low] = [Math.max(mother[strong], father[strong]), Math.min(mother[strong], father[strong])];
  const others = rest.reduce((sum, i) => sum + mother[i] + father[i], 0) / (2 * rest.length);
  const eyeDark = (0.7 * (0.8 * high + 0.2 * low) + 0.3 * others) / (VERSIONS - 1);
  const gold = clamp(amount('eyeGold') * 2 - 1.1) * clamp(1 - Math.abs(eyeDark - 0.6) / 0.3);
  const eyeColor = mixRgb(ramp(EYES, eyeDark), [0.75, 0.52, 0.16], gold);

  const curl = amount('curl');
  return {
    shapes, tone, undertone: amount('undertone'), frame: amount('frame'),
    freckles: freckles > 0.6 ? clamp(0.4 + (freckles - 0.6) * 1.8, 0.4, 1.3) : 0,
    hairColor, eyeColor, curl: curl < 0.28 ? 0 : curl < 0.52 ? 1 : curl < 0.76 ? 2 : 3,
    balding: amount('balding') * 2 - 1, greying: amount('greying') * 2 - 1,
  };
}

/** The genome of a stranger. An ancestry is how common each version is among its people. */
export function founder(rng: Rng, ancestry: Ancestry): Genome {
  const strand = (): Strand => {
    const genes = Uint8Array.from({ length: GENES }, () => Math.floor(rng.next() * VERSIONS));
    for (const feature of FACE_TRAITS) {
      const common = ancestry.common[feature] ?? {};
      genes[PLACES.shape[feature]] = rng.weighted(trait(feature).variants.slice(1).map((v) => ((v.weight[0] + v.weight[1]) / 2) * (common[v.name] ?? 1)));
    }
    genes[PLACES.red] = rng.next() < ancestry.red ? rng.range(RED, VERSIONS) : rng.range(0, RED);
    const around = (key: Amount, average: number) => {
      // Near the ends of a scale, a people is more alike.
      const spread = Math.min(0.27, 0.05 + 1.1 * Math.min(average, 1 - average));
      for (const place of PLACES.amounts[key]) {
        const x = average + spread * (rng.next() + rng.next() + rng.next() - 1.5) * 2;
        genes[place] = Math.round(clamp(x) * (VERSIONS - 1));
      }
    };
    around('tone', ancestry.tone);
    around('undertone', ancestry.undertone);
    around('frame', ancestry.frame ?? 0.5);
    around('hairDark', ancestry.hairDark);
    around('eyeDark', ancestry.eyeDark);
    around('curl', ancestry.curl);
    return genes;
  };
  return { mother: strand(), father: strand() };
}
