/** What life leaves on a face: scars and lines. They follow the skin of any head. */

import type { Head, Name } from './head';
import { blend, tone, type Mesh, type Paint } from './mesh';
import { add, clamp, cross, curve, lerp, mix, smooth, sub, unit, type V3 } from './vec';

/** A tapered line on the skin, optionally with a raised middle. */
function stroke(mesh: Mesh, head: Head, path: V3[], width: number, ridge: number, paint: Paint, edge = paint, uneven = 0): void {
  const samples = Math.max(7, path.length * 5);
  const points = curve(path, samples).map((p) => head.onFace(p));
  const rows = points.map((p, i): V3[] => {
    const along = unit(sub(points[Math.min(i + 1, samples - 1)], points[Math.max(i - 1, 0)]));
    const out = unit([p[0], 0, p[2]]);
    const side = unit(cross(out, along));
    const t = i / (samples - 1);
    const w = width * Math.max(0.06, Math.sin(Math.PI * clamp(t * 0.96 + 0.02)) ** 0.7) * (1 + uneven * head.face.quirk(950 + i));
    return [head.onFace(add(p, side, w), 0.007), add(p, out, 0.009 + ridge), head.onFace(add(p, side, -w), 0.007)];
  });
  for (let i = 0; i < samples - 1; i++) {
    for (const k of [0, 1]) {
      const quad = [rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]];
      const facing = cross(sub(quad[1], quad[0]), sub(quad[2], quad[0]));
      const outward = facing[0] * quad[0][0] + facing[2] * quad[0][2] > 0;
      mesh.polygon(outward ? quad : quad.reverse(), k ? edge : paint);
    }
  }
}

export function scar(mesh: Mesh, head: Head): void {
  const { face } = head;
  const { kind, severity } = face.scar;
  if (kind === 'none') return;
  const at = (name: Name, side: 1 | -1 = 1) => head.at(name, side);
  const paths: Record<string, V3[][]> = {
    'through the brow': [
      [mix(at('f1'), at('g2'), 0.45), mix(at('g1'), at('g2'), 0.62), mix(at('b2'), at('c2'), 0.35), mix(at('c2'), at('c3'), 0.35)],
      [mix(at('e5'), at('u2'), 0.55), mix(at('u2'), at('k1'), 0.35), mix(at('k1'), at('k5'), 0.22 * severity)],
    ],
    'across the cheek': [[mix(at('k2'), at('k3'), 0.35), mix(at('k2'), at('k1'), 0.4), mix(at('k1'), at('k4'), 0.6), mix(at('k4'), at('m3'), 0.35 * severity)]],
    'at the lip': [[mix(at('n6'), at('k4'), 0.55), mix(at('m1'), at('m3'), 0.42), mix(at('m2'), at('m4'), 0.5), mix(at('m5'), at('j1'), 0.6 * severity)]],
    'over the nose': [[mix(at('k1', -1), at('u2', -1), 0.5), mix(at('n5', -1), at('u1', -1), 0.4), mix(at('bridge'), at('supratip'), 0.45), mix(at('n5'), at('u1'), 0.6), mix(at('u2'), at('k1'), 0.45)]],
  };
  // Healed tissue is paler and pinker than fair skin, and lighter than dark skin.
  const pale = blend(tone(face.skin, 1.16), [0.86, 0.56, 0.5], 0.36);
  const dark = blend(tone(face.skin, 0.72), [0.5, 0.2, 0.18], 0.3);
  // The lip has little room, so its scar is broader to stay visible.
  const broad = kind === 'at the lip' ? 1.3 : 1;
  for (const path of paths[kind]) {
    stroke(mesh, head, path, (0.017 + 0.016 * severity) * broad, 0.004 + 0.006 * severity, { color: pale, part: 'scar' }, { color: dark, part: 'scar' }, 0.35);
  }
}

/** Lines of age, drawn as a few deliberate cuts. */
export function lines(mesh: Mesh, head: Head): void {
  const { face } = head;
  const cut = (from: number, to: number) => smooth(from, to, face.lined);
  // Folds come from sagging, which weather doesn't hurry.
  const fold = (from: number, to: number) => smooth(from, to, face.years);
  const paint = (depth: number): Paint => ({ color: blend(tone(face.skin, lerp(0.9, 0.72, depth)), [0.4, 0.16, 0.12], 0.1), part: 'age' });
  const line = (path: V3[], width: number, depth: number) => {
    if (depth > 0.05) stroke(mesh, head, path, width * lerp(0.6, 1, depth), -0.004, paint(depth));
  };
  for (const side of [1, -1] as const) {
    const at = (name: Name) => head.at(name, side);
    line([mix(at('n6'), at('k4'), 0.35), mix(at('k4'), at('k5'), 0.04), mix(mix(at('k4'), at('m3'), 0.7), at('k5'), 0.12)], 0.011, fold(34, 66));
    line([mix(at('u1'), at('e6'), 0.35), mix(at('u2'), at('e5'), 0.3), mix(at('u3'), at('e4'), 0.35)], 0.012, cut(40, 68));
    line([mix(at('m3'), at('j0'), 0.3), mix(at('m5'), at('j0'), 0.8), mix(at('j1'), at('j0'), 0.62)], 0.009, fold(56, 82));
    line([mix(at('b3'), at('u3'), 0.5), mix(at('t'), at('u3'), 0.4)], 0.009, cut(42, 66));
    line([mix(at('b3'), at('u3'), 0.85), mix(at('k2'), mix(at('t'), at('u3'), 0.5), 0.5)], 0.009, cut(46, 70));
    line([mix(at('b1'), at('glab'), 0.55), mix(at('g1'), at('glabTop'), 0.5)], 0.01, cut(40, 66));
    line([at('k2'), mix(at('k5'), at('k2'), 0.45), mix(at('k5'), at('k6'), 0.25)], 0.012, fold(58, 82) * (face.m('fat') < 0.4 ? 1 : 0));
  }
  [0.3, 0.68].forEach((t, i) => {
    const across = (['g2', 'g1'] as const).map((name) => mix(head.at(name), head.at('f1'), t));
    const back = (['g1', 'g2'] as const).map((name) => mix(head.at(name, -1), head.at('f1', -1), t));
    line([...across, mix(head.at('glabTop'), head.at('foreC'), t), ...back], 0.013, cut(38 + i * 6, 66 + i * 6));
  });
}
