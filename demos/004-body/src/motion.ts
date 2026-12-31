/** How a figure stands and walks. The movement follows from the length of the legs, not from a recording. */

import { ANKLE, BALL, BALL_HIGH, HEEL, type Pose, type Skeleton } from './skeleton';

const TAU = Math.PI * 2;
const ease = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const turn = (degrees: number) => (degrees * Math.PI) / 180;
const legOf = (s: Skeleton) => s.thigh + s.shin;

/** How much of a cycle a foot stays on the ground. */
const GROUNDED = 0.62;
/** How far the toes are up when the heel lands, and the heel when the toes leave. */
const LANDING = turn(-19);
const LEAVING = turn(47);

interface Step {
  y: number;
  z: number;
  heel: number;
  toe: number;
}

/** A whole cycle, which is two steps, and how long it takes. Longer legs swing more slowly, like a longer pendulum. */
export const strideOf = (s: Skeleton): number => 1.2 * legOf(s);
export const secondsOf = (s: Skeleton): number => 1.2 * Math.sqrt(legOf(s) / 6.25);

/** Where the ankle is while the foot stands. The floor moves back under him, and the foot goes with it exactly. */
function standing(phase: number, stride: number): Step {
  const z = stride * (GROUNDED / 2 - phase) + 0.02;
  const toes = LANDING * (1 - ease(0, 0.1, phase));
  if (toes < 0) {
    // It rolls over the heel.
    const [up, back] = [ANKLE, -HEEL];
    return { y: up * Math.cos(toes) - back * Math.sin(toes), z: z + HEEL + up * Math.sin(toes) + back * Math.cos(toes), heel: toes, toe: 0 };
  }
  // It rolls over the ball, while the toes stay flat.
  const heel = LEAVING * ease(0.3, GROUNDED + 0.06, phase) / ease(0.3, GROUNDED + 0.06, GROUNDED);
  const [up, back] = [ANKLE - BALL_HIGH, -BALL];
  return { y: BALL_HIGH + up * Math.cos(heel) - back * Math.sin(heel), z: z + BALL + up * Math.sin(heel) + back * Math.cos(heel), heel, toe: -heel };
}

/** A curve from one place to another that also keeps the speed at both ends. */
const glide = (a: number, b: number, from: number, to: number, t: number) => {
  const [t2, t3] = [t * t, t * t * t];
  return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * from + (3 * t2 - 2 * t3) * b + (t3 - t2) * to;
};

function step(phase: number, stride: number): Step {
  const p = phase - Math.floor(phase);
  if (p < GROUNDED) return standing(p, stride);
  const [from, to, t] = [standing(GROUNDED, stride), standing(0, stride), (p - GROUNDED) / (1 - GROUNDED)];
  const slip = -stride * (1 - GROUNDED);
  return {
    y: glide(from.y, to.y, 0.9, -0.55, t) + 0.12 * Math.sin(Math.PI * t), z: glide(from.z, to.z, slip * 0.4, slip * 0.5, t),
    heel: from.heel + (to.heel - from.heel) * ease(0.02, 0.82, t), toe: from.toe * (1 - ease(0, 0.4, t)),
  };
}

/** The pelvis turns and tips with the steps. At a phase of 0 the right heel lands. */
const hips = (phase: number) => ({
  yaw: turn(-5.5) * Math.cos(TAU * phase), roll: turn(2.6) * Math.sin(TAU * (phase - 0.02)), x: 0.2 * Math.sin(TAU * (phase - 0.03)), pitch: turn(2),
});

const SAMPLES = 48;
/** Heights are smoothed over this many samples to each side. */
const SMOOTH = 4;
export interface Gait {
  skeleton: Skeleton;
  stride: number;
  seconds: number;
  /** The height of the hips through a cycle, and how much lower that is on average than standing straight. */
  heights: readonly number[];
  lower: number;
}

/** The hips are as high as both legs allow, and then smoothed, so that no step comes with a jolt. */
export function gaitOf(skeleton: Skeleton): Gait {
  const stride = strideOf(skeleton);
  const longest = 0.997 * legOf(skeleton);
  const allowed = Array.from({ length: SAMPLES }, (_, i) => {
    const phase = i / SAMPLES;
    const { yaw, roll, x } = hips(phase);
    return Math.min(...([1, -1] as const).map((side) => {
      const { y, z } = step(phase + (side < 0 ? 0.5 : 0), stride);
      const across = x + side * skeleton.hip - side * WIDE;
      const ahead = z + side * skeleton.hip * Math.sin(yaw);
      return y + Math.sqrt(Math.max(0, longest ** 2 - across ** 2 - ahead ** 2)) - side * skeleton.hip * Math.sin(roll);
    }));
  });
  const near = (values: readonly number[], i: number) => Array.from({ length: 2 * SMOOTH + 1 }, (_, k) => values[(i + k - SMOOTH + SAMPLES) % SAMPLES]);
  // The lowest height nearby, and then the average of those, is never more than a leg allows.
  const lowest = allowed.map((_, i) => Math.min(...near(allowed, i)));
  const heights = lowest.map((_, i) => near(lowest, i).reduce((sum, h, k) => sum + h * (SMOOTH + 1 - Math.abs(k - SMOOTH)), 0) / (SMOOTH + 1) ** 2);
  return { skeleton, stride, seconds: secondsOf(skeleton), heights, lower: ANKLE + legOf(skeleton) - heights.reduce((sum, h) => sum + h, 0) / SAMPLES };
}
/** How far each foot lands from the middle. */
const WIDE = 0.4;

export function walking({ stride, heights }: Gait, phase: number): Pose {
  const at = (phase - Math.floor(phase)) * SAMPLES;
  const i = Math.floor(at);
  const y = heights[i % SAMPLES] + (heights[(i + 1) % SAMPLES] - heights[i % SAMPLES]) * (at - i);
  const { yaw, roll, x, pitch } = hips(phase);
  const twist = turn(6) * Math.cos(TAU * (phase - 0.03));
  const side = (s: 1 | -1) => {
    const own = phase + (s < 0 ? 0.5 : 0);
    const foot = step(own, stride);
    // An arm swings against the leg on its side, and the forearm follows a little later.
    const swing = Math.cos(TAU * (own - 0.03));
    const late = Math.cos(TAU * (own - 0.1));
    return {
      armPitch: turn(3) + turn(21) * swing, armOut: turn(11), armTwist: turn(-8), elbow: turn(-24) + turn(13) * late, wrist: turn(-4) + turn(5) * Math.cos(TAU * (own - 0.17)),
      footX: s * WIDE, footY: foot.y, footZ: foot.z, footYaw: turn(6), heel: foot.heel, toe: foot.toe,
    };
  };
  return {
    x, y, z: 0, yaw, pitch, roll,
    waistYaw: -yaw * 0.5 + twist * 0.4, waistPitch: turn(1), waistRoll: -roll * 0.6, chestYaw: -yaw * 0.5 + twist * 0.6, chestPitch: turn(1) + turn(0.8) * Math.cos(2 * TAU * (phase - 0.08)), chestRoll: -roll * 0.6,
    // The head stays nearly still while the shoulders turn.
    headYaw: -twist * 0.85, headPitch: turn(-2.5) - turn(1) * Math.cos(2 * TAU * (phase - 0.12)), headRoll: roll * 0.15, breath: 0, sides: [side(1), side(-1)],
  };
}

/** He rests on one leg, breathes, and shifts a little. `seconds` may be any time, and 0 is a still picture. */
export function resting(skeleton: Skeleton, seconds: number): Pose {
  const breath = Math.sin((TAU * seconds) / 4.2);
  const sway = Math.sin((TAU * seconds) / 7.3) * 0.6 + Math.sin((TAU * seconds) / 11.9) * 0.4;
  const roll = turn(1.8 + 0.5 * sway);
  const x = 0.17 + 0.05 * sway;
  const feet = [{ x: 0.7, z: -0.1, yaw: turn(12) }, { x: -0.86, z: 0.32, yaw: turn(20) }];
  const height = Math.min(...feet.map((foot, i) => {
    const s = i === 0 ? 1 : -1;
    return ANKLE + Math.sqrt(Math.max(0, (0.998 * legOf(skeleton)) ** 2 - (x + s * skeleton.hip - foot.x) ** 2 - foot.z ** 2)) - s * skeleton.hip * Math.sin(roll);
  }));
  const look = Math.sin((TAU * seconds) / 13) ** 3;
  const side = (s: 1 | -1) => {
    const foot = feet[s === 1 ? 0 : 1];
    return {
      armPitch: turn(2) + turn(0.8) * sway, armOut: turn(11) + turn(0.6) * breath, armTwist: turn(-10), elbow: turn(s === 1 ? -14 : -19) - turn(0.8) * breath, wrist: turn(-3),
      footX: foot.x, footY: ANKLE, footZ: foot.z, footYaw: foot.yaw, heel: 0, toe: 0,
    };
  };
  return {
    x, y: height, z: 0, yaw: turn(3), pitch: turn(-1), roll,
    waistYaw: 0, waistPitch: turn(0.5), waistRoll: -roll * 0.9, chestYaw: turn(-2), chestPitch: turn(1) - turn(0.7) * breath, chestRoll: -roll * 0.7,
    headYaw: turn(-1) + turn(7) * look, headPitch: turn(-0.5) + turn(0.6) * breath, headRoll: roll * 0.4, breath, sides: [side(1), side(-1)],
  };
}
