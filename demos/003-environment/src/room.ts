/** A dark room: a plaster wall, a candle, and the light it gives. */

import * as THREE from 'three';
import type { Light } from '../../../components/portraits/light';
import { faceOf } from '../../../components/portraits/model/face';
import { Mesh, tone } from '../../../components/portraits/model/mesh';
import { lerp, type V3 } from '../../../components/portraits/model/vec';
import type { Person } from '../../../components/portraits/person';
import type { Studio } from '../../../components/portraits/render';
import { noise } from '../../../components/portraits/rng';
import type { Rgb } from '../../../components/portraits/traits';
import type { Burning } from './flicker';

const WALL = -1.65;
const PLASTER: Rgb = [0.54, 0.485, 0.415];
const FLAME: V3 = [1.72, 1.16, 0.66];
/** Where the candle is measured from: just in front of the mouth. */
const FACE: V3 = [0, -0.3, 0.55];
/** The candle's distance from there, and the side it stands on. */
const DISTANCE = [1.85, 5.2] as const;
const SIDE = [-0.86, -0.66] as const;
/** In a tall picture it stands more in front, or it would be outside. */
const SIDE_TALL = -0.62;
/** The distance at which a picture is as bright as the colors say. */
const USUAL = 2.4;

/** Things that shine don't cast shadows here. */
const SHINING = 1;

/** Plaster smoothed by hand: large planes, nearly flat, that never quite line up. */
function wall(): Mesh {
  const mesh = new Mesh();
  const [columns, rows, size] = [22, 13, 0.95];
  const at = (c: number, r: number): V3 => {
    const seed = r * 40 + c;
    return [(c - columns / 2 + 0.36 * noise(3, seed)) * size, (r - rows / 2 + 0.36 * noise(4, seed)) * size, WALL + 0.045 * noise(5, seed)];
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const [a, b, d, e] = [at(c, r), at(c + 1, r), at(c + 1, r + 1), at(c, r + 1)];
      const seed = r * 40 + c;
      const paint = (k: number) => ({ color: tone(PLASTER, 1 + 0.035 * noise(6, seed * 2 + k)), part: 'build' as const, vary: noise(7, seed * 2 + k) });
      // Which way a plane folds is chance too.
      const [first, second] = noise(8, seed) > 0 ? [[a, b, d], [a, d, e]] : [[a, b, e], [b, d, e]];
      mesh.polygon(first, paint(0));
      mesh.polygon(second, paint(1));
    }
  }
  return mesh;
}

/** Facets that shine by themselves, each in one color. */
function shining(rings: readonly V3[][], color: (row: number, column: number) => V3): THREE.BufferGeometry {
  const [positions, colors]: [number[], number[]] = [[], []];
  for (let r = 0; r < rings.length - 1; r++) {
    const n = rings[r].length;
    for (let k = 0; k < n; k++) {
      const [a, b, c, d] = [rings[r][k], rings[r][(k + 1) % n], rings[r + 1][(k + 1) % n], rings[r + 1][k]];
      for (const p of [a, b, c, a, c, d]) {
        positions.push(...p);
        colors.push(...color(r, k));
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(colors), 3));
  return geometry;
}
const ring = (y: number, radius: number, sides: number, uneven = 0): V3[] =>
  Array.from({ length: sides }, (_, k) => {
    const angle = (k / sides) * Math.PI * 2;
    const r = radius * (1 + uneven * noise(11, k));
    return [Math.sin(angle) * r, y + uneven * 0.1 * noise(12, k), Math.cos(angle) * r];
  });

const shine = () => new THREE.ShaderMaterial({
  uniforms: { glow: { value: 1 }, lean: { value: new THREE.Vector2() }, height: { value: 1 } },
  vertexShader: /* glsl */ `
    attribute vec3 tint;
    varying vec3 vTint;
    uniform vec2 lean;
    uniform float height;
    void main() {
      vTint = tint;
      vec3 p = position;
      // A flame is held at the wick and bends toward its tip.
      float up = max(p.y, 0.0);
      p.y = p.y > 0.0 ? p.y * height : p.y;
      p.xz += lean * up * up;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vTint;
    uniform float glow;
    void main() { gl_FragColor = vec4(vTint * glow, 1.0); }`,
  side: THREE.DoubleSide,
});

/** The air around a flame. */
const HALO = /* glsl */ `
  varying vec2 vUv;
  uniform float glow;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float light = 0.34 * pow(max(1.0 - r, 0.0), 2.6) + 0.3 * exp(-r * r * 90.0);
    float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(39.3468, 11.135))) * 43758.5453) - 0.5) / 255.0;
    gl_FragColor = vec4(vec3(1.0, 0.62, 0.27) * light * glow + (light > 0.002 ? grain : 0.0), 1.0);
  }`;

/** How bright a skin is, from 0 to 1. */
const brightness = ([r, g, b]: Rgb): number => 0.3 * r ** 2.2 + 0.59 * g ** 2.2 + 0.11 * b ** 2.2;

export class Room {
  private readonly candle = new THREE.Group();
  private readonly flame: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly wax: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly halo: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private adapted = 1;

  constructor(private readonly studio: Studio) {
    const plaster = studio.carve(wall());
    plaster.layers.set(SHINING);

    // Wax lets light through near the flame, and is dark further down.
    const wax = [ring(-6, 0.13, 7), ...[-1.5, -0.8, -0.42, -0.2, -0.09].map((y) => ring(y, 0.125, 7, 0.09)), ring(-0.12, 0.05, 7), ring(-0.12, 0.001, 7)];
    const through = [0.13, 0.17, 0.24, 0.38, 0.62, 0.9, 1];
    this.wax = new THREE.Mesh(shining(wax, (r, k) => {
      const s = through[r] * (1 + 0.14 * noise(13, r * 9 + k));
      return [Math.min(1, 1.02 * s), 0.74 * s, 0.43 * s];
    }), shine());

    const body = [ring(-0.06, 0.012, 6), ring(0.02, 0.05, 6), ring(0.1, 0.066, 6), ring(0.2, 0.048, 6), ring(0.31, 0.02, 6), ring(0.4, 0.001, 6)];
    const heat: V3[] = [[0.6, 0.34, 0.2], [0.98, 0.62, 0.28], [1, 0.9, 0.7], [1, 0.82, 0.5], [0.98, 0.6, 0.22]];
    this.flame = new THREE.Mesh(shining(body, (r, k) => heat[r].map((c) => c * (1 - 0.05 * (k % 2))) as unknown as V3), shine());

    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.ShaderMaterial({
      uniforms: { glow: { value: 1 } }, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: HALO,
    }));
    this.halo.position.set(0, 0.12, 0.08);
    for (const mesh of [this.wax, this.flame, this.halo]) mesh.layers.set(SHINING);
    this.candle.add(this.wax, this.flame, this.halo);
    studio.place.add(plaster, this.candle);
  }

  /** Eyes adapt to who is there, so that dark and pale faces lose about as much to shadow. */
  welcome(person: Person): void {
    this.adapted = Math.min(1.7, Math.max(0.8, (0.3 / brightness(faceOf(person).skin)) ** 0.3));
  }

  /** `far` is the distance of the candle, and `tall` how narrow the picture is, both from 0 to 1. */
  light(far: number, tall: number, { glow, lean, height }: Burning): void {
    const distance = DISTANCE[0] * (DISTANCE[1] / DISTANCE[0]) ** far;
    const side = lerp(lerp(SIDE[0], SIDE[1], far), SIDE_TALL, tall);
    this.candle.position.set(FACE[0] + Math.sin(side) * distance, FACE[1] - 0.12, FACE[2] + Math.cos(side) * distance);
    const { x, y, z } = this.candle.position;

    // Eyes adapt to a weaker light, but not completely: a candle far away still leaves a darker room.
    const open = this.adapted * (distance / USUAL) ** -0.75;
    const strength = open * distance ** 2 * glow;
    // What walls and wood send back. It reaches everywhere, so it matters more when the candle is far away.
    const back = 0.034 * open * (distance / USUAL) ** 1.1 * glow;
    const room: Light = {
      key: { at: [x + 0.05 * lean[0], y + 0.16 * height, z + 0.05 * lean[1]], color: [FLAME[0] * strength, FLAME[1] * strength, FLAME[2] * strength] },
      sky: [0.42 * back, 0.32 * back, 0.26 * back], ground: [1.3 * back, 0.82 * back, 0.48 * back],
      fill: { from: [0, 0, 1], color: [0, 0, 0] }, rim: { from: [0, 0, 1], color: [0, 0, 0] },
      overhead: 0, eyes: 0.2 * open, gaze: 0.3,
    };
    this.studio.shine(room);

    for (const { material: { uniforms } } of [this.flame, this.wax]) uniforms.glow.value = 0.35 + 0.65 * glow;
    this.flame.material.uniforms.lean.value.set(lean[0] * 0.55, lean[1] * 0.55);
    this.flame.material.uniforms.height.value = height;
    this.halo.material.uniforms.glow.value = glow;
  }
}
