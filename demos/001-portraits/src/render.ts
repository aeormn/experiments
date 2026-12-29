/** Draws busts: one clean tone per facet, a hard warm light and a cool rim. */

import * as THREE from 'three';
import type { Person } from './person';
import { build, buildEyes, type Bust } from './model/build';
import { PARTS, type Mesh, type Part } from './model/mesh';

/** Turned toward the light, which shows the nose and jaw. */
export const DEFAULT_YAW = -0.42;
const LIGHT = new THREE.Vector3(-0.62, 0.62, 0.72).normalize();
const DISTANCE = 10;

const vertexShader = /* glsl */ `
  attribute vec3 tint;
  attribute vec4 paint;
  attribute float part;
  uniform mat4 toLight;
  varying vec3 vNormal, vTint, vWorld, vLight;
  varying vec4 vPaint;
  varying float vPart;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vTint = tint;
    vPaint = paint;
    vPart = part;
    vLight = (toLight * world).xyz * 0.5 + 0.5;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const fragmentShader = /* glsl */ `
  uniform sampler2D shadowMap;
  uniform vec3 light;
  uniform float hovered;
  varying vec3 vNormal, vTint, vWorld, vLight;
  varying vec4 vPaint;
  varying float vPart;

  float lit(vec3 n) {
    // Facets lean away from the light by a little more bias, so they don't shadow themselves.
    float bias = 0.0025 + 0.006 * (1.0 - max(dot(n, light), 0.0));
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
    float key = max(dot(n, light), 0.0) * lit(n);
    vec3 sky = mix(vec3(0.10, 0.10, 0.13), vec3(0.25, 0.28, 0.36), n.y * 0.5 + 0.5);
    float fill = max(dot(n, normalize(vec3(0.7, 0.0, 0.7))), 0.0);
    vec3 color = albedo * (sky + vec3(1.38, 1.29, 1.15) * key + vec3(0.13, 0.14, 0.18) * fill) * mix(1.0, shade, 0.85);
    float edge = pow(1.0 - max(dot(n, toEye), 0.0), 2.5) * max(dot(n, normalize(vec3(0.85, 0.30, -0.45))), 0.0);
    color += vec3(0.42, 0.56, 0.78) * edge * 0.5 * (0.25 + albedo);
    color = mix(color, base * 0.95, glow);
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
  private size = [0, 0];

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.autoClear = false;
    this.shadow = new THREE.WebGLRenderTarget(1536, 1536, { depthTexture: new THREE.DepthTexture(1536, 1536, THREE.FloatType) });
    this.lamp.position.copy(LIGHT).multiplyScalar(7).add(new THREE.Vector3(0, -0.4, 0));
    this.lamp.lookAt(0, -0.4, 0);
    this.lamp.updateMatrixWorld(true);
    const toLight = new THREE.Matrix4().multiplyMatrices(this.lamp.projectionMatrix, this.lamp.matrixWorldInverse);
    this.material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: { shadowMap: { value: this.shadow.depthTexture }, light: { value: LIGHT }, toLight: { value: toLight }, hovered: { value: -1 } },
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

  /** Draws a person to a page canvas, which must already have its size. */
  draw(sitter: Sitter, view: View, target: HTMLCanvasElement, hovered: Part | null = null): void {
    const { width, height } = target;
    if (!width || !height) return;
    const { renderer } = this;
    // One canvas serves every size, since resizing it is slow.
    if (width > this.size[0] || height > this.size[1]) {
      this.size = [Math.max(width, this.size[0]), Math.max(height, this.size[1])];
      renderer.setSize(this.size[0], this.size[1], false);
    }
    this.aim(sitter, view, width / height);
    this.scene.add(sitter.group);
    this.material.uniforms.hovered.value = hovered ? PARTS.indexOf(hovered) : -1;
    this.wall.uniforms.aspect.value = width / height;

    this.scene.overrideMaterial = this.depth;
    renderer.setRenderTarget(this.shadow);
    renderer.clear();
    renderer.render(this.scene, this.lamp);
    this.scene.overrideMaterial = null;

    renderer.setRenderTarget(null);
    renderer.setViewport(0, 0, width, height);
    renderer.setScissor(0, 0, width, height);
    renderer.setScissorTest(true);
    renderer.clear();
    renderer.render(this.backdrop, this.camera);
    renderer.render(this.scene, this.camera);
    renderer.setScissorTest(false);
    this.scene.remove(sitter.group);
    target.getContext('2d')!.drawImage(renderer.domElement, 0, this.size[1] - height, width, height, 0, 0, width, height);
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
