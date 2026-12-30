/** What shines on a person. It knows nothing about the sculpture or how it is drawn. */

import type { V3 } from './model/vec';

/** Colors are amounts of red, green and blue light, and may be above 1. Directions point toward the light. */
export interface Light {
  /** The main light, and the only one that casts shadows. */
  key: Beam;
  /** Soft light from above and below. */
  sky: V3;
  ground: V3;
  /** Lifts the shaded side. */
  fill: Beam;
  /** Catches the outline from behind. */
  rim: Beam;
  /** How much of this light comes from above, 0 to 1. It decides how dark the covered parts are, such as under the jaw. */
  overhead: number;
  /** How bright eyes are where they ignore the light. */
  eyes: number;
}

interface Beam {
  from: V3;
  color: V3;
}

/** Warm light, cool shadows and a cool rim. */
export const STUDIO: Light = {
  key: { from: [-0.62, 0.62, 0.72], color: [1.38, 1.29, 1.15] },
  sky: [0.25, 0.28, 0.36],
  ground: [0.1, 0.1, 0.13],
  fill: { from: [0.7, 0, 0.7], color: [0.13, 0.14, 0.18] },
  rim: { from: [0.85, 0.3, -0.45], color: [0.42, 0.56, 0.78] },
  overhead: 0.85,
  eyes: 0.95,
};
