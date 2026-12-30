/** Draws busts: one clean tone per facet, in any light. */

import * as THREE from 'three';
import { STUDIO, type Light } from './light';
import type { Person } from './person';
import { build, buildEyes, type Bust } from './model/build';
import { PARTS, type Mesh, type Part } from './model/mesh';
import type { V3 } from './model/vec';

/** Turned toward the light, which shows the nose and jaw. */
export const DEFAULT_YAW = -0.42;
const DISTANCE = 10;

const vertexShader = /* glsl */ `
  attribute vec3 tint;
  attribute vec4 paint;
  attribute float open;
  attribute float part;
  uniform mat4 toLight;
  varying vec3 vNormal, vTint, vWorld, vLight;
  varying vec4 vPaint;
  varying float vOpen, vPart;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vTint = tint;
    vPaint = paint;
    vOpen = open;
    vPart = part;
    vLight = (toLight * world).xyz * 0.5 + 0.5;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const fragmentShader = /* glsl */ `
  uniform sampler2D shadowMap;
  uniform vec3 keyFrom, keyColor, skyColor, groundColor, fillFrom, fillColor, rimFrom, rimColor;
  uniform float overhead, eyes;
  uniform float hovered;
  varying vec3 vNormal, vTint, vWorld, vLight;
  varying vec4 vPaint;
  varying float vOpen, vPart;

  float lit(vec3 n) {
    // Facets lean away from the light by a little more bias, so they don't shadow themselves.
    float bias = 0.0025 + 0.006 * (1.0 - max(dot(n, keyFrom), 0.0));
    float sum = 0.0;
    for (int x = -2; x <= 2; x++)
      for (int y = -2; y <= 2; y++)
        sum += step(vLight.z - bias, texture2D(shadowMap, vLight.xy + vec2(x, y) * 0.0009).r);
    return sum / 25.0;
  }

  void main() {
    vec3 n = normalize(vNormal);
    vec3 toEye = normalize(cameraPosition - vWorld);
    vec3 base = pow(vTint, vec3(2.2));
    float blush = vPaint.x, shade = vPaint.y, vary = vPaint.z, glow = vPaint.w;

    vec3 albedo = base * (1.0 + 0.05 * vary);
    albedo = mix(albedo, albedo * vec3(1.10, 0.86, 0.82), blush * 0.55);
    float key = max(dot(n, keyFrom), 0.0) * lit(n);
    vec3 sky = mix(groundColor, skyColor, n.y * 0.5 + 0.5);
    float fill = max(dot(n, fillFrom), 0.0);
    vec3 color = albedo * (sky + keyColor * key + fillColor * fill) * mix(1.0, shade, 0.85) * mix(1.0, vOpen, overhead);
    float edge = pow(1.0 - max(dot(n, toEye), 0.0), 2.5) * max(dot(n, rimFrom), 0.0);
    color += rimColor * edge * 0.5 * (0.25 + albedo);
    color = mix(color, base * eyes, glow);
    if (abs(vPart - hovered) < 0.5) color = color * 1.16 + vec3(0.022, 0.017, 0.010);
    color /= 1.0 + max(color - 0.65, 0.0);
    gl_FragColor = vec4(pow(color, vec3(1.0 / 2.2)), 1.0);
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
}

export const PORTRAIT: Omit<View, 'yaw'> = { center: [0, -0.13, 0], reach: 1.76 };

/** A built person, ready to draw from any side. */
export class Sitter {
  private readonly bust: Bust;
  readonly body: THREE.Mesh;
  readonly eyes: THREE.Mesh;
  readonly group = new THREE.Group();
  private gaze = NaN;

  constructor(person: Person, material: THREE.Material) {
    this.bust = build(person);
    this.body = new THREE.Mesh(geometryOf(this.bust.body), material);
    this.eyes = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.group.add(this.body, this.eyes);
  }

  turn(yaw: number): void {
    this.group.rotation.y = yaw;
    if (yaw !== this.gaze) {
      this.eyes.geometry.dispose();
      this.eyes.geometry = geometryOf(buildEyes(this.bust.head, yaw));
      this.gaze = yaw;
    }
    this.group.updateMatrixWorld(true);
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
  private readonly backdrop = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(20, 1, 1, 30);
  private readonly lamp = new THREE.OrthographicCamera(-2.7, 2.7, 2.7, -2.7, 1, 14);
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
    const direction = (v: V3) => new THREE.Vector3(...v).normalize();
    const keyFrom = direction(light.key.from);
    this.lamp.position.copy(keyFrom).multiplyScalar(7).add(new THREE.Vector3(0, -0.4, 0));
    this.lamp.lookAt(0, -0.4, 0);
    this.lamp.updateMatrixWorld(true);
    const toLight = new THREE.Matrix4().multiplyMatrices(this.lamp.projectionMatrix, this.lamp.matrixWorldInverse);
    this.material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: {
        shadowMap: { value: this.shadow.depthTexture }, toLight: { value: toLight }, hovered: { value: -1 },
        keyFrom: { value: keyFrom }, keyColor: { value: light.key.color },
        skyColor: { value: light.sky }, groundColor: { value: light.ground },
        fillFrom: { value: direction(light.fill.from) }, fillColor: { value: light.fill.color },
        rimFrom: { value: direction(light.rim.from) }, rimColor: { value: light.rim.color },
        overhead: { value: light.overhead }, eyes: { value: light.eyes },
      },
    });
    this.wall = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: backdropShader, depthTest: false, depthWrite: false, uniforms: { aspect: { value: 1 } },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.wall);
    quad.frustumCulled = false;
    this.backdrop.add(quad);
  }

  sitter(person: Person): Sitter {
    return new Sitter(person, this.material);
  }

  private aim(sitter: Sitter, view: View, aspect: number): void {
    sitter.turn(view.yaw);
    const center = new THREE.Vector3(...view.center).applyAxisAngle(new THREE.Vector3(0, 1, 0), view.yaw);
    // Narrow frames step back, so that the shoulders still fit.
    const reach = view.reach * Math.max(1, 0.8 / aspect);
    this.camera.aspect = aspect;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(reach / DISTANCE));
    this.camera.position.set(center.x, center.y, DISTANCE);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
  }

  private paint(sitter: Sitter, view: View, width: number, height: number, target: THREE.WebGLRenderTarget | null, hovered: Part | null): void {
    const { renderer } = this;
    this.aim(sitter, view, width / height);
    this.scene.add(sitter.group);
    this.material.uniforms.hovered.value = hovered ? PARTS.indexOf(hovered) : -1;
    this.wall.uniforms.aspect.value = width / height;

    this.scene.overrideMaterial = this.depth;
    renderer.setRenderTarget(this.shadow);
    renderer.clear();
    renderer.render(this.scene, this.lamp);
    this.scene.overrideMaterial = null;

    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(this.backdrop, this.camera);
    renderer.render(this.scene, this.camera);
    this.scene.remove(sitter.group);
  }

  /** Draws a person on the visible canvas, at the given size in pixels. */
  show(sitter: Sitter, view: View, width: number, height: number, hovered: Part | null = null): void {
    if (!width || !height) return;
    if (this.canvas.width !== width || this.canvas.height !== height) this.renderer.setSize(width, height, false);
    this.paint(sitter, view, width, height, null, hovered);
  }

  /**
   * Draws a person to another canvas. The pixels are read from memory, because
   * copying from a WebGL canvas gives the previous picture in Firefox on Android.
   */
  picture(sitter: Sitter, view: View, output: HTMLCanvasElement): void {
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
