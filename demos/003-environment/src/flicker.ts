/** How a candle burns. It knows nothing about the room or how it is drawn. */

export interface Burning {
  /** Brightness, where 1 is a calm flame. */
  glow: number;
  /** Where the flame leans, sideways and toward the viewer. */
  lean: readonly [number, number];
  /** Height, where 1 is a calm flame. */
  height: number;
}

export const CALM: Burning = { glow: 1, lean: [0, 0], height: 1 };

/** Several waves whose lengths don't fit together, so that they never seem to repeat. From -1 to 1. */
const wave = (t: number, shift: number): number =>
  0.42 * Math.sin(1.9 * t + shift) + 0.3 * Math.sin(4.7 * t + 2.7 * shift) + 0.18 * Math.sin(10.3 * t + 5.1 * shift) + 0.1 * Math.sin(17.9 * t + shift);

export function burn(seconds: number): Burning {
  // Now and then a draft passes. Between them the flame is nearly still.
  const draft = Math.max(0, wave(0.31 * seconds, 4) - 0.3) / 0.7;
  const restless = 0.35 + 1.3 * draft;
  return {
    glow: 1 + 0.1 * restless * wave(seconds, 0) - 0.16 * draft,
    lean: [restless * wave(seconds, 1), restless * wave(seconds, 3)],
    height: 1 + 0.16 * restless * wave(seconds, 2) - 0.12 * draft,
  };
}
