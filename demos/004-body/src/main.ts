import './style.css';
import * as THREE from 'three';
import { STUDIO, type Light } from '../../../components/portraits/light';
import { faceOf } from '../../../components/portraits/model/face';
import { describe, personOf, type Person } from '../../../components/portraits/person';
import { Studio, type Sitter, type Subject } from '../../../components/portraits/render';
import { readCharacter, writeCharacter } from '../../../components/portraits/text';
import { Figure, headOn } from './figure';
import { stand } from './floor';
import { gaitOf, resting, walking, type Gait } from './motion';
import { eyesOf, mixPoses, PARTS, place, skeletonOf, type Pose, type Proportions, type Skeleton } from './skeleton';

const OPENING = '2.OkuX04CBky8dl4fFB1hYHVvoePRBT5YHzz0YgqkfYw-cZwZLDFQSma9Hll5YS4a4h5TwGl4JVxNMwXgnSEFzgQsX2WoBt-KN6aM6jDT0AoFzLQCYvgNErj-cBlmq6RL_JJ6dpXfFOzN9DiGVuqCgwOwW7D-E7muMTf54N6pBwnma5hPbf1kqcBFEKrndASMNjXfuJ7rWQYdbd3D0gPh2b8zU86qMOUcDkisOKOi-HzqWbYtOZykuKcVBrU0MdvUHR2tPtR9vcfY.4082sfpl00y01e02s03402s22s42s02i';
const LABELS: Record<keyof Proportions, string> = { head: 'Head', shoulders: 'Shoulders', torso: 'Torso', arms: 'Arms', hands: 'Hands', legs: 'Legs' };
/** Sliders run from this much less than usual to this much more, in hundredths. */
const RANGE = 40;
const USUAL: Proportions = { head: 1, shoulders: 1, torso: 1, arms: 1, hands: 1, legs: 1 };
/** Turned toward the light, like the busts. */
const YAW = -0.5;
/** Seconds to start or stop walking, and to come closer. */
const STARTING = 0.7;
const CLOSER = 0.55;
/** From the eyes to the top of the skull, and to the chin, on a plain head. */
const CROWN = 1.17;
const HEAD = 2.32;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const density = () => Math.min(2, window.devicePixelRatio || 1);
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Nothing shines, so only the outline is left. */
const DARK: Light = {
  key: { from: [0, 0, 1], color: [0, 0, 0] }, sky: [0, 0, 0], ground: [0, 0, 0],
  fill: { from: [0, 0, 1], color: [0, 0, 0] }, rim: { from: [0, 0, 1], color: [0, 0, 0] }, overhead: 0, eyes: 0, gaze: 1,
};

/** A head, a body and the stand below them, which turn together. */
class Walker implements Subject {
  readonly group = new THREE.Group();
  private readonly head: Sitter;
  private readonly neck = new THREE.Group();
  private readonly figure: Figure;
  private readonly body: THREE.Mesh;
  private floor: THREE.Mesh | null = null;
  private floorAt = NaN;
  private headYaw = 0;

  constructor(private readonly studio: Studio, person: Person, readonly skeleton: Skeleton) {
    this.head = studio.sitter(person, false);
    this.figure = new Figure(skeleton, faceOf(person));
    this.body = studio.carve(this.figure.mesh);
    // It moves, so its size from before says nothing.
    this.body.frustumCulled = false;
    this.neck.matrixAutoUpdate = false;
    this.neck.add(this.head.group);
    this.group.add(this.body, this.neck);
  }

  move(pose: Pose, travelled: number, floor: boolean): void {
    const placed = place(this.skeleton, pose);
    const { position, normal } = this.body.geometry.attributes as Record<string, THREE.BufferAttribute>;
    this.figure.pose(placed, pose, position.array as Float32Array, normal.array as Float32Array);
    position.needsUpdate = normal.needsUpdate = true;
    this.neck.matrix.copy(headOn(placed.frames, this.skeleton.proportions.head));
    this.headYaw = pose.yaw + pose.waistYaw + pose.chestYaw + pose.headYaw;
    if (travelled !== this.floorAt) {
      this.dropFloor();
      this.floor = this.studio.carve(stand(travelled));
      this.floorAt = travelled;
      this.group.add(this.floor);
    }
    this.floor!.visible = floor;
  }

  turn(yaw: number): void {
    this.group.rotation.y = yaw;
    // Eyes are made anew for each angle, so small movements of the head don't count.
    this.head.look(Math.round((yaw + this.headYaw) * 50) / 50);
    this.group.updateMatrixWorld(true);
  }

  private dropFloor(): void {
    this.floor?.geometry.dispose();
    this.floor?.removeFromParent();
  }

  dispose(): void {
    this.head.dispose();
    this.body.geometry.dispose();
    this.dropFloor();
  }
}

interface State {
  person: Person;
  proportions: Proportions;
  moving: boolean;
}
const write = ({ person, proportions, moving }: State): string =>
  [writeCharacter(person), ...PARTS.map((part) => Math.round(proportions[part] * 100)), Number(moving)].join('~');
/** Also reads a person from Portrait, who comes without proportions. */
function read(text: string, moving: boolean): State | null {
  const [who, ...rest] = text.split('~');
  const character = readCharacter(who);
  if (!character) return null;
  const person = personOf(character);
  if (!rest.length) return { person, proportions: USUAL, moving };
  if (rest.length !== PARTS.length + 1 || !rest.every((n) => /^\d{1,3}$/.test(n))) return null;
  const numbers = rest.map(Number);
  const proportions = Object.fromEntries(PARTS.map((part, i) => [part, numbers[i] / 100])) as Proportions;
  if (Object.values(proportions).some((n) => Math.abs(n - 1) > RANGE / 100 + 1e-9) || numbers[PARTS.length] > 1) return null;
  return { person, proportions, moving: numbers[PARTS.length] === 1 };
}

function start(studio: Studio, canvas: HTMLCanvasElement): void {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const first = read(location.hash.slice(1), !still.matches);
  let { person, proportions, moving } = first ?? read(OPENING, !still.matches)!;
  let walker: Walker | null = null;
  let gait: Gait | null = null;
  let yaw = YAW;
  let near = false;

  // Time. A visitor who prefers less motion sees a still figure, until they ask him to walk.

  /** How far the walk has begun, and how close the camera is, 0 to 1. */
  let [pace, close] = [moving ? 1 : 0, 0];
  let [clock, phase, travelled] = [0, 0.12, 0];
  let last = 0;
  let frame = 0;
  const invalidate = () => (frame ||= requestAnimationFrame(draw));
  const toward = (value: number, to: number, by: number) => (value < to ? Math.min(to, value + by) : Math.max(to, value - by));

  function draw(now: number): void {
    frame = 0;
    // After a pause, such as in another tab, he goes on from where he was.
    const passed = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    pace = toward(pace, moving ? 1 : 0, passed / STARTING);
    close = still.matches ? Number(near) : toward(close, near ? 1 : 0, passed / CLOSER);
    if (walker && gait) {
      const going = ease(pace);
      if (!still.matches) clock += passed;
      phase = (phase + (passed * going) / gait.seconds) % 1;
      travelled += (passed * going * gait.stride) / gait.seconds;
      walker.move(mixPoses(resting(gait.skeleton, clock), walking(gait, phase), going), travelled, !outline.checked);
      show(walker, gait.lower * going);
    }
    if (!still.matches || pace > 0 || moving) invalidate();
  }

  /** `lower` is how far the walk lowers his head. */
  function show(subject: Walker, lower: number): void {
    const [width, height] = [Math.round(canvas.clientWidth * density()), Math.round(canvas.clientHeight * density())];
    if (!width || !height) return;
    const aspect = width / height;
    const { skeleton } = subject;
    const size = skeleton.proportions.head;
    const eyes = eyesOf(skeleton);
    const top = eyes + (CROWN + 0.55) * size;
    // The whole figure, with the stand and some air. A narrow picture has to fit his width too.
    const whole = Math.max((top + 1.9) / 2, 4.75 / aspect);
    const face = 1.9 * size * Math.max(1, 0.8 / aspect);
    const t = ease(close);
    const center = [0, lerp((top - 1.1) / 2, eyes - lower - 0.3 * size, t), 0] as const;
    // Going closer by equal shares looks steady.
    const reach = whole * (face / whole) ** t;
    // Shadows only have to cover what can be seen.
    studio.cover(center, Math.max(3 * size, reach * 1.12));
    // The studio leaves room for shoulders in narrow pictures, which is counted already.
    studio.show(subject, { center, reach: reach / Math.max(1, 0.8 / aspect), yaw, distance: lerp(38, 11, t) }, width, height);
  }

  still.addEventListener('change', invalidate);
  canvas.addEventListener('webglcontextrestored', invalidate);
  new ResizeObserver(() => {
    // Resizing clears a canvas, so redraw before the browser shows it.
    cancelAnimationFrame(frame);
    draw(performance.now());
  }).observe($('stage'));

  // Turning

  function turn(to: number): void {
    yaw = to;
    invalidate();
  }
  let drag: { id: number; x: number; yaw: number } | null = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    drag = { id: event.pointerId, x: event.clientX, yaw };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id === event.pointerId) turn(drag.yaw + ((event.clientX - drag.x) / Math.min(canvas.clientWidth, 700)) * 4);
  });
  const release = () => (drag = null);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('dblclick', () => turn(YAW));
  canvas.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -0.15, ArrowRight: 0.15 }[event.key];
    if (!step) return;
    event.preventDefault();
    turn(yaw + step);
  });

  // The panel

  const outline = $<HTMLInputElement>('outline');
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0xb9b2a5 }));
  paper.position.z = -20;
  paper.layers.set(1);
  paper.visible = false;
  studio.place.add(paper);

  const sliders = new Map(PARTS.map((part) => {
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'range', min: String(100 - RANGE), max: String(100 + RANGE), step: '1' });
    label.append(Object.assign(document.createElement('span'), { textContent: LABELS[part] }), input);
    $('sliders').append(label);
    input.oninput = () => {
      proportions = { ...proportions, [part]: input.valueAsNumber / 100 };
      carve();
    };
    input.onchange = save;
    return [part, input] as const;
  }));
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.pair button')];

  function save(): void {
    window.history.replaceState(null, '', `#${write({ person, proportions, moving })}`);
  }
  function label(): void {
    for (const button of buttons) button.setAttribute('aria-pressed', String('near' in button.dataset ? button.dataset.near === String(Number(near)) : button.dataset.moving === String(Number(moving))));
    canvas.setAttribute('aria-label', `${describe(person, person.body.male ? 'Man' : 'Woman')}, ${moving ? 'walking' : 'standing'}. Arrow keys turn the figure.`);
  }
  function carve(): void {
    const skeleton = skeletonOf(proportions);
    walker?.dispose();
    walker = new Walker(studio, person, skeleton);
    gait = gaitOf(skeleton);
    for (const [part, input] of sliders) {
      input.value = String(Math.round(proportions[part] * 100));
      input.setAttribute('aria-valuetext', `${input.value}% of usual`);
    }
    const size = proportions.head;
    $('heads').textContent = `${((eyesOf(skeleton) + CROWN * size) / (HEAD * size)).toFixed(1)} heads tall`;
    $<HTMLButtonElement>('reset').disabled = PARTS.every((part) => proportions[part] === 1);
    label();
    invalidate();
  }

  for (const button of buttons) button.onclick = () => {
    if ('near' in button.dataset) near = button.dataset.near === '1';
    else {
      moving = button.dataset.moving === '1';
      save();
    }
    label();
    invalidate();
  };
  outline.onchange = () => {
    studio.shine(outline.checked ? DARK : STUDIO);
    paper.visible = outline.checked;
    $('stage').classList.toggle('light', outline.checked);
    invalidate();
  };
  $('panel').onsubmit = (event) => event.preventDefault();
  $('reset').onclick = () => {
    proportions = USUAL;
    carve();
    save();
  };
  let timer = 0;
  $('copy').onclick = async () => {
    save();
    const done = await navigator.clipboard?.writeText(location.href).then(() => true, () => false);
    $('copy').textContent = done ? 'Copied' : 'Use address';
    clearTimeout(timer);
    timer = window.setTimeout(() => ($('copy').textContent = 'Copy link'), 2000);
  };
  // Opening another shared link in the same tab.
  window.addEventListener('hashchange', () => {
    const other = read(location.hash.slice(1), moving);
    if (other) {
      ({ person, proportions, moving } = other);
      carve();
    }
    save();
  });

  carve();
  // A link this version can't read must not stay in the address, or it would be shared again.
  if (!first && location.hash) save();
}

function open(canvas: HTMLCanvasElement): Studio | null {
  try {
    return new Studio(canvas);
  } catch {
    return null;
  }
}

const canvas = $<HTMLCanvasElement>('scene');
const studio = open(canvas);
if (studio) start(studio, canvas);
else document.body.replaceChildren(Object.assign(document.createElement('p'), { id: 'failure', textContent: 'This figure is drawn with WebGL, which this browser has turned off or does not support.' }));
