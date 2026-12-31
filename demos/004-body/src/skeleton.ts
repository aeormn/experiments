/**
 * The bones of a figure: their lengths, and where they are in a pose. It knows nothing about
 * what covers them. The floor is at a height of 0, and he faces +z. Lengths are in the units of
 * the head, which is about 2.3 high.
 */

import { Matrix4, Quaternion, Vector3 } from 'three';

/** How each part compares with the usual figure, where 1 is the same. */
export const PARTS = ['head', 'shoulders', 'torso', 'arms', 'hands', 'legs'] as const;
export type Proportions = Record<(typeof PARTS)[number], number>;

export interface Skeleton {
  proportions: Proportions;
  /** Half the distance between the hips. */
  hip: number;
  thigh: number;
  shin: number;
  /** From the hips to the waist, from there to the chest, and from there to the base of the neck. */
  waist: number;
  chest: number;
  neck: number;
  /** Half the distance between the shoulders, and their height above the chest. */
  shoulder: number;
  shoulderHigh: number;
  arm: number;
  fore: number;
}

/** The ankle stands this high. The heel is behind it, and the ball of the foot in front. */
export const ANKLE = 0.62;
export const HEEL = -0.5;
export const BALL = 0.98;
/** How high the joint in the ball of the foot is. */
export const BALL_HIGH = 0.14;
/** The point of the head that sits on the neck, seen from the eyes. */
export const NAPE = [0, -1.6, -0.2] as const;

export function skeletonOf(p: Proportions): Skeleton {
  return {
    proportions: p, hip: 0.62, thigh: 3.2 * p.legs, shin: 3.05 * p.legs, waist: 1.15 * p.torso, chest: 1.15 * p.torso, neck: 1.96 * p.torso,
    shoulder: 1.66 * p.shoulders, shoulderHigh: 1.4 * p.torso, arm: 2.4 * p.arms, fore: 2.1 * p.arms,
  };
}

/** From the floor to the eyes, standing straight. The head reaches further up. */
export const eyesOf = (s: Skeleton): number => ANKLE + s.shin + s.thigh + s.waist + s.chest + s.neck - NAPE[1] * s.proportions.head;

/** Everything that moves, as plain numbers, so that two poses can be mixed. Angles are in radians. */
export const JOINTS = [
  'x', 'y', 'z', 'yaw', 'pitch', 'roll', 'waistYaw', 'waistPitch', 'waistRoll', 'chestYaw', 'chestPitch', 'chestRoll', 'headYaw', 'headPitch', 'headRoll', 'breath',
] as const;
/** For each side. `foot` is the place of the ankle, `heel` how far the heel is lifted, and `toe` how far the toes bend. */
export const SIDED = ['armPitch', 'armOut', 'armTwist', 'elbow', 'wrist', 'footX', 'footY', 'footZ', 'footYaw', 'heel', 'toe'] as const;
export type Side = 1 | -1;
export type Pose = Record<(typeof JOINTS)[number], number> & { sides: readonly [Record<(typeof SIDED)[number], number>, Record<(typeof SIDED)[number], number>] };

export function mixPoses(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const between = <K extends string>(keys: readonly K[], p: Record<K, number>, q: Record<K, number>) => Object.fromEntries(keys.map((k) => [k, p[k] + (q[k] - p[k]) * t])) as Record<K, number>;
  return { ...between(JOINTS, a, b), sides: [between(SIDED, a.sides[0], b.sides[0]), between(SIDED, a.sides[1], b.sides[1])] };
}

/** What a point of the body can be fixed to. Those in the second row are halfway between two bones, so that a bend keeps its width. */
export const FRAMES = [
  'pelvis', 'waist', 'chest', 'head',
  'arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe',
  'shoulder', 'elbow', 'wrist', 'knee', 'ankle', 'ball',
] as const;
export type Frame = (typeof FRAMES)[number];
const CENTRAL = new Set<Frame>(['pelvis', 'waist', 'chest', 'head']);
export const frameIndex = (frame: Frame, side: Side = 1): number => FRAMES.indexOf(frame) + (side < 0 && !CENTRAL.has(frame) ? FRAMES.length : 0);

const [X, Y, Z] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
/** Turns sideways first, then forward, then around the upright axis. */
const turned = (yaw: number, pitch: number, roll: number) =>
  new Quaternion().setFromAxisAngle(Y, yaw).multiply(new Quaternion().setFromAxisAngle(X, pitch)).multiply(new Quaternion().setFromAxisAngle(Z, roll));

interface Joint {
  at: Vector3;
  turn: Quaternion;
}
const child = (parent: Joint, [x, y, z]: readonly [number, number, number], turn: Quaternion): Joint => ({
  at: new Vector3(x, y, z).applyQuaternion(parent.turn).add(parent.at), turn: parent.turn.clone().multiply(turn),
});
const halfway = (at: Vector3, a: Joint, b: Joint): Joint => ({ at, turn: a.turn.clone().slerp(b.turn, 0.5) });
/** The rotation whose upright axis points along `up`, and whose sideways axis is `across`. */
const along = (up: Vector3, across: Vector3) => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across, up, new Vector3().crossVectors(across, up)));

export interface Placed {
  frames: Matrix4[];
  /** How far a foot falls short of where it should be, because the leg can't reach. */
  short: number;
}

/** Where every frame is. Feet are placed first, and the knees follow. */
export function place(s: Skeleton, pose: Pose): Placed {
  const frames: Matrix4[] = Array.from({ length: 2 * FRAMES.length }, () => new Matrix4());
  const ONE = new Vector3(1, 1, 1);
  const put = (frame: Frame, { at, turn }: Joint, side: Side = 1) => frames[frameIndex(frame, side)].compose(at, turn, ONE);
  let short = 0;

  const pelvis: Joint = { at: new Vector3(pose.x, pose.y, pose.z), turn: turned(pose.yaw, pose.pitch, pose.roll) };
  const waist = child(pelvis, [0, s.waist, 0], turned(pose.waistYaw, pose.waistPitch, pose.waistRoll));
  const chest = child(waist, [0, s.chest, 0], turned(pose.chestYaw, pose.chestPitch, pose.chestRoll));
  put('pelvis', pelvis);
  put('waist', waist);
  put('chest', chest);
  put('head', child(chest, [0, s.neck, 0], turned(pose.headYaw, pose.headPitch, pose.headRoll)));

  for (const side of [1, -1] as const) {
    const p = pose.sides[side === 1 ? 0 : 1];
    const arm = child(chest, [side * s.shoulder, s.shoulderHigh, -0.12], turned(side * p.armTwist, p.armPitch, side * p.armOut));
    const fore = child(arm, [0, -s.arm, 0], turned(0, p.elbow, 0));
    const hand = child(fore, [0, -s.fore, 0], turned(0, p.wrist, 0));
    put('arm', arm, side);
    put('fore', fore, side);
    put('hand', hand, side);
    put('shoulder', halfway(arm.at, chest, arm), side);
    put('elbow', halfway(fore.at, arm, fore), side);
    put('wrist', halfway(hand.at, fore, hand), side);

    const hip = new Vector3(side * s.hip, 0, 0).applyQuaternion(pelvis.turn).add(pelvis.at);
    const foot: Joint = { at: new Vector3(p.footX, p.footY, p.footZ), turn: turned(side * p.footYaw, p.heel, 0) };
    const down = foot.at.clone().sub(hip);
    const wanted = down.length();
    const reach = Math.min(wanted, (s.thigh + s.shin) * 0.9995);
    short = Math.max(short, wanted - reach);
    down.normalize();
    // The knee bends forward, a little outward like the foot.
    const forward = Z.clone().applyQuaternion(turned(side * p.footYaw * 0.8, 0, 0));
    const bend = forward.addScaledVector(down, -forward.dot(down)).normalize();
    const share = (s.thigh ** 2 + reach ** 2 - s.shin ** 2) / (2 * reach);
    const knee = hip.clone().addScaledVector(down, share).addScaledVector(bend, Math.sqrt(Math.max(0, s.thigh ** 2 - share ** 2)));
    const end = hip.clone().addScaledVector(down, reach);
    const across = new Vector3().crossVectors(bend, down).normalize();
    const thigh: Joint = { at: hip, turn: along(hip.clone().sub(knee).normalize(), across) };
    const shin: Joint = { at: knee, turn: along(knee.clone().sub(end).normalize(), across) };
    foot.at = end;
    const toe = child(foot, [0, BALL_HIGH - ANKLE, BALL], turned(0, p.toe, 0));
    put('thigh', thigh, side);
    put('shin', shin, side);
    put('foot', foot, side);
    put('toe', toe, side);
    put('knee', halfway(knee, thigh, shin), side);
    put('ankle', halfway(end, shin, foot), side);
    put('ball', halfway(toe.at, foot, toe), side);
  }
  return { frames, short };
}
