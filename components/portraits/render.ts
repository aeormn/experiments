/** Draws busts: one clean tone per facet, in any light. */

import * as THREE from 'three';
import { STUDIO, type Light } from './light';
import type { Person } from './person';
import { build, buildEyes, type Bust } from './model/build';
import { PARTS, type Mesh, type Part } from './model/mesh';

/** Turned toward the light, which shows the nose and jaw. */
export const DEFAULT_YAW = -0.42;
const DISTANCE = 10;
/** The nearest and farthest that a flame casts shadows. */
const NEAR = 0.3;
const FAR = 14;
/** How far around the chest a flame casts shadows. */
const AROUND = 2.7;

const vertexShader = /* glsl */ `
  attribute vec3 tint;
  attribute vec4 paint;
  attribute float open;
  attribute float part;
  uniform mat4 toLight;
  varying vec3 vNormal, vTint, vWorld;
  varying vec4 vPaint, vLight;
  varying float vOpen, vPart;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vTint = tint;
    vPaint = paint;
    vOpen = open;
    vPart = part;
#ifdef FLAME
    vLight = toLight * world;
#else
    vLight = vec4((toLight * world).xyz * 0.5 + 0.5, 1.0);
#endif
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const fragmentShader = /* glsl */ `
  uniform sampler2D shadowMap;
  // The direction of a far light, or the place of a flame.
  uniform vec3 keyFrom, keyColor, skyColor, groundColor, fillFrom, fillColor, rimFrom, rimColor;
  uniform float overhead, eyes, gaze, grain;
  uniform float hovered;
  varying vec3 vNormal, vTint, vWorld;
  varying vec4 vPaint, vLight;
  varying float vOpen, vPart;

#ifdef FLAME
  // Depth in a flame's view is squeezed far away, and biases need real distances.
  float away(float depth) { return NEAR * FAR / (FAR - depth * (FAR - NEAR)); }
  float lit(vec3 n) {
    vec3 at = vLight.xyz / vLight.w * 0.5 + 0.5;
    if (vLight.w < NEAR || min(at.x, at.y) < 0.0 || max(at.x, at.y) > 1.0) return 1.0;
    // A slanted facet crosses more depth within one point of the map.
    float facing = max(dot(n, normalize(keyFrom - vWorld)), 0.08);
    float bias = 0.012 + 3.2 * grain * vLight.w * min(sqrt(1.0 - facing * facing) / facing, 5.0);
    float sum = 0.0;
    for (int x = -2; x <= 2; x++)
      for (int y = -2; y <= 2; y++)
        sum += step(away(at.z) - bias, away(texture2D(shadowMap, at.xy + vec2(x, y) * 0.0006).r));
    return sum / 25.0;
  }
  float reaching(vec3 n) {
    vec3 to = keyFrom - vWorld;
    return max(dot(n, normalize(to)), 0.0) / dot(to, to) * lit(n);
  }
#else
  float lit(vec3 n) {
    vec3 at = vLight.xyz;
    // Facets lean away from the light by a little more bias, so they don't shadow themselves.
    float bias = 0.0025 + 0.006 * (1.0 - max(dot(n, keyFrom), 0.0));
    float sum = 0.0;
    for (int x = -2; x <= 2; x++)
      for (int y = -2; y <= 2; y++)
        sum += step(at.z - bias, texture2D(shadowMap, at.xy + vec2(x, y) * 0.0009).r);
    return sum / 25.0;
  }
  float reaching(vec3 n) { return max(dot(n, keyFrom), 0.0) * lit(n); }
#endif

  void main() {
    vec3 n = normalize(vNormal);
    vec3 toEye = normalize(cameraPosition - vWorld);
    vec3 base = pow(vTint, vec3(2.2));
    float blush = vPaint.x, shade = vPaint.y, vary = vPaint.z, glow = vPaint.w;

    vec3 albedo = base * (1.0 + 0.05 * vary);
    albedo = mix(albedo, albedo * vec3(1.10, 0.86, 0.82), blush * 0.55);
    float key = reaching(n);
    vec3 sky = mix(groundColor, skyColor, n.y * 0.5 + 0.5);
    float fill = max(dot(n, fillFrom), 0.0);
    vec3 color = albedo * (sky + keyColor * key + fillColor * fill) * mix(1.0, shade, 0.85) * mix(1.0, vOpen, overhead);
    float edge = pow(1.0 - max(dot(n, toEye), 0.0), 2.5) * max(dot(n, rimFrom), 0.0);
    color += rimColor * edge * 0.5 * (0.25 + albedo);
    color = mix(color, base * eyes, glow * gaze);
    if (abs(vPart - hovered) < 0.5) color = color * 1.16 + vec3(0.022, 0.017, 0.010);
    color /= 1.0 + max(color - 0.65, 0.0);
    gl_FragColor = vec4(pow(color, vec3(1.0 / 2.2)), 1.0);
#ifdef FLAME
    // The glow on a dark wall would show steps.
    gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
#endif
  }`;

const backdropShader = /* glsl */ `
  varying vec2 vUv;
  uniform float aspect;
  void main() {
    // Lighter behind the shaded side of the face, to keep its outline clear.
    vec2 p = (vUv - vec2(0.5)) * vec2(aspect, 1.0) - vec2(0.16, 0.06);
    float glow = 1.0 - smoothstep(0.05, 0.85, length(p));
    vec3 color = mix(vec3(0.115, 0.125, 0.150), vec3(0.275, 0.295, 0.335), glow);
    float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) / 255.0;
    gl_FragColor = vec4(color + dither, 1.0);
  }`;

export interface View {
  /** What to center on, on the bust before it turns. */
  center: readonly [number, number, number];
  /** Half of the visible height. */
  reach: number;
  yaw: number;
  /** Moves the camera to the right, whichever way the bust faces. */
  shift?: number;
  /** How far away the camera stands. The picture shows as much, but a large subject needs more distance to look natural. */
  distance?: number;
}

/** Anything that can be drawn: a bust, or a whole figure. */
export interface Subject {
  readonly group: THREE.Group;
  turn(yaw: number): void;
}

export const PORTRAIT: Omit<View, 'yaw'> = { center: [0, -0.13, 0], reach: 1.76 };

/** A built person, ready to draw from any side. */
export class Sitter implements Subject {
  private readonly bust: Bust;
  readonly body: THREE.Mesh;
  readonly eyes: THREE.Mesh;
  readonly group = new THREE.Group();
  private gaze = NaN;

  constructor(person: Person, material: THREE.Material, dressed = true) {
    this.bust = build(person, dressed);
    this.body = new THREE.Mesh(geometryOf(this.bust.body), material);
    this.eyes = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.group.add(this.body, this.eyes);
  }

  turn(yaw: number): void {
    this.group.rotation.y = yaw;
    this.look(yaw);
    this.group.updateMatrixWorld(true);
  }

  /** Keeps the eyes on the viewer, for a head that is turned by `yaw`. */
  look(yaw: number): void {
    if (yaw !== this.gaze) {
      this.eyes.geometry.dispose();
      this.eyes.geometry = geometryOf(buildEyes(this.bust.head, yaw));
      this.gaze = yaw;
    }
  }

  dispose(): void {
    this.body.geometry.dispose();
    this.eyes.geometry.dispose();
  }
}

function geometryOf(mesh: Mesh): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const set = (name: string, data: number[], size: number) => geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(data), size));
  set('position', mesh.positions, 3);
  set('normal', mesh.normals, 3);
  set('tint', mesh.colors, 3);
  set('paint', mesh.paints, 4);
  set('open', mesh.opens, 1);
  set('part', mesh.parts, 1);
  return geometry;
}

export class Studio {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  /** What stands around the person, and doesn't turn with them. Only what is on layer 0 casts shadows. */
  readonly place = new THREE.Group();
  private readonly backdrop = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(20, 1, 1, 30);
  private lamp: THREE.Camera | null = null;
  private light: Light;
  /** What a far light casts shadows around, and how far from its middle. */
  private covered: { center: readonly [number, number, number]; half: number } = { center: [0, -0.4, 0], half: AROUND };
  private readonly shadow: THREE.WebGLRenderTarget;
  private readonly material: THREE.ShaderMaterial;
  private readonly wall: THREE.ShaderMaterial;
  private readonly depth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  private readonly caster = new THREE.Raycaster();
  /** Off-screen pictures, by size. */
  private readonly targets = new Map<string, THREE.WebGLRenderTarget>();

  /** Draws on `canvas` directly. Smaller pictures are read back from memory. */
  constructor(private readonly canvas: HTMLCanvasElement, light: Light = STUDIO) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.autoClear = false;
    this.shadow = new THREE.WebGLRenderTarget(1536, 1536, { depthTexture: new THREE.DepthTexture(1536, 1536, THREE.FloatType) });
    this.material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: {
        shadowMap: { value: this.shadow.depthTexture }, toLight: { value: new THREE.Matrix4() }, hovered: { value: -1 },
        keyFrom: { value: new THREE.Vector3() }, keyColor: { value: [0, 0, 0] },
        skyColor: { value: [0, 0, 0] }, groundColor: { value: [0, 0, 0] },
        fillFrom: { value: new THREE.Vector3() }, fillColor: { value: [0, 0, 0] },
        rimFrom: { value: new THREE.Vector3() }, rimColor: { value: [0, 0, 0] },
        overhead: { value: 0 }, eyes: { value: 0 }, gaze: { value: 0 }, grain: { value: 0 },
      },
    });
    this.wall = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: backdropShader, depthTest: false, depthWrite: false, uniforms: { aspect: { value: 1 } },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.wall);
    quad.frustumCulled = false;
    this.backdrop.add(quad);
    this.camera.layers.enable(1);
    this.scene.add(this.place);
    this.light = light;
    this.shine(light);
  }

  /** Changes the light. This is cheap enough for every frame, as long as a flame stays a flame. */
  shine(light: Light): void {
    this.light = light;
    const { key, fill, rim } = light;
    const { uniforms } = this.material;
    const flame = 'at' in key;
    let { lamp } = this;
    if (!lamp || flame !== lamp instanceof THREE.PerspectiveCamera) {
      lamp = this.lamp = flame ? new THREE.PerspectiveCamera(90, 1, NEAR, FAR) : new THREE.OrthographicCamera();
      this.material.defines = flame ? { FLAME: '', NEAR: NEAR.toFixed(2), FAR: FAR.toFixed(2) } : {};
      this.material.needsUpdate = true;
      // A flame's view is wider, so it needs more points.
      if (flame) this.shadow.setSize(2048, 2048);
    }
    if (flame) {
      uniforms.keyFrom.value.set(...key.at);
      lamp.position.set(...key.at);
      lamp.lookAt(0, -0.7, 0);
      // The view is only as wide as it has to be, which keeps shadows sharp when the flame is far away.
      if (lamp instanceof THREE.PerspectiveCamera) {
        const half = Math.asin(Math.min(0.87, AROUND / Math.hypot(key.at[0], key.at[1] + 0.7, key.at[2])));
        lamp.fov = THREE.MathUtils.radToDeg(2 * half);
        lamp.updateProjectionMatrix();
        uniforms.grain.value = (2 * Math.tan(half)) / this.shadow.width;
      }
    } else {
      uniforms.keyFrom.value.set(...key.from).normalize();
      const { center, half } = this.covered;
      const size = half / AROUND;
      lamp.position.copy(uniforms.keyFrom.value).multiplyScalar(7 * size).add(new THREE.Vector3(...center));
      lamp.lookAt(...center);
      if (lamp instanceof THREE.OrthographicCamera) {
        Object.assign(lamp, { left: -half, right: half, top: half, bottom: -half, near: size, far: 14 * size });
        lamp.updateProjectionMatrix();
      }
    }
    lamp.updateMatrixWorld(true);
    uniforms.toLight.value.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse);
    uniforms.fillFrom.value.set(...fill.from).normalize();
    uniforms.rimFrom.value.set(...rim.from).normalize();
    const values = { keyColor: key.color, skyColor: light.sky, groundColor: light.ground, fillColor: fill.color, rimColor: rim.color, overhead: light.overhead, eyes: light.eyes, gaze: light.gaze };
    for (const [name, value] of Object.entries(values)) uniforms[name].value = value;
  }

  /** Moves the shadows of a far light to something else than a bust. A smaller area has sharper ones. */
  cover(center: readonly [number, number, number], half: number): void {
    this.covered = { center, half };
    this.shine(this.light);
  }

  /** Something for the place, cut and lit like a person. */
  carve(mesh: Mesh): THREE.Mesh {
    return new THREE.Mesh(geometryOf(mesh), this.material);
  }

  sitter(person: Person, dressed = true): Sitter {
    return new Sitter(person, this.material, dressed);
  }

  private aim(sitter: Subject, view: View, aspect: number): void {
    sitter.turn(view.yaw);
    const center = new THREE.Vector3(...view.center).applyAxisAngle(new THREE.Vector3(0, 1, 0), view.yaw);
    // Narrow frames step back, so that the shoulders still fit.
    const reach = view.reach * Math.max(1, 0.8 / aspect);
    const distance = view.distance ?? DISTANCE;
    this.camera.aspect = aspect;
    this.camera.near = distance / 10;
    this.camera.far = distance * 3;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(reach / distance));
    this.camera.position.set(center.x + (view.shift ?? 0), center.y, distance);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
  }

  private paint(sitter: Subject, view: View, width: number, height: number, target: THREE.WebGLRenderTarget | null, hovered: Part | null): void {
    const { renderer } = this;
    this.aim(sitter, view, width / height);
    this.scene.add(sitter.group);
    this.material.uniforms.hovered.value = hovered ? PARTS.indexOf(hovered) : -1;
    this.wall.uniforms.aspect.value = width / height;

    this.scene.overrideMaterial = this.depth;
    renderer.setRenderTarget(this.shadow);
    renderer.clear();
    renderer.render(this.scene, this.lamp!);
    this.scene.overrideMaterial = null;

    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(this.backdrop, this.camera);
    renderer.render(this.scene, this.camera);
    this.scene.remove(sitter.group);
  }

  /** Draws a person on the visible canvas, at the given size in pixels. */
  show(sitter: Subject, view: View, width: number, height: number, hovered: Part | null = null): void {
    if (!width || !height) return;
    if (this.canvas.width !== width || this.canvas.height !== height) this.renderer.setSize(width, height, false);
    this.paint(sitter, view, width, height, null, hovered);
  }

  /**
   * Draws a person to another canvas. The pixels are read from memory, because
   * copying from a WebGL canvas gives the previous picture in Firefox on Android.
   */
  picture(sitter: Subject, view: View, output: HTMLCanvasElement): void {
    const { width, height } = output;
    if (!width || !height) return;
    const target = this.target(width, height);
    this.paint(sitter, view, width, height, target, null);
    const pixels = new Uint8Array(width * height * 4);
    this.renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    this.renderer.setRenderTarget(null);
    // WebGL counts rows from the bottom.
    const image = new ImageData(width, height);
    const row = width * 4;
    for (let y = 0; y < height; y++) image.data.set(pixels.subarray(y * row, (y + 1) * row), (height - 1 - y) * row);
    output.getContext('2d')!.putImageData(image, 0, 0);
  }

  private target(width: number, height: number): THREE.WebGLRenderTarget {
    const key = `${width} ${height}`;
    let target = this.targets.get(key);
    if (!target) {
      // Resizing the window leaves old sizes behind.
      if (this.targets.size >= 3) {
        const [oldest] = this.targets;
        oldest[1].dispose();
        this.targets.delete(oldest[0]);
      }
      target = new THREE.WebGLRenderTarget(width, height, { samples: 4 });
      this.targets.set(key, target);
    }
    return target;
  }

  /** The feature under a point, given from -1 to 1 across the picture. */
  pick(sitter: Sitter, view: View, aspect: number, x: number, y: number): Part | null {
    this.aim(sitter, view, aspect);
    this.caster.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const [hit] = this.caster.intersectObjects([sitter.body, sitter.eyes], false);
    if (!hit?.face) return null;
    const parts = (hit.object as THREE.Mesh).geometry.getAttribute('part');
    return PARTS[parts.getX(hit.face.a)];
  }
}
