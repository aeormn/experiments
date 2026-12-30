import './style.css';
import { ANCESTRIES } from '../../../components/portraits/traits';
import { describe, difference, personOf, randomLife, striking, type Person } from '../../../components/portraits/person';
import { founder } from '../../../components/portraits/genes';
import { DEFAULT_YAW, Studio, type Sitter } from '../../../components/portraits/render';
import { Rng } from '../../../components/portraits/rng';
import { readCharacter, writeCharacter } from '../../../components/portraits/text';
import { burn, CALM } from './flicker';
import { Room } from './room';

/** An old man whose white beard catches the light. */
const OPENING = '2.gYNtAqqEXWYv_3eGhUl00pRsxOsx6Q09XmPqoqfePAZCc6fdqdiZ0X2n-T7Uv1f36dWVT3FZUabs-_y_DMpJOrxl_6-8GsMNORX-gQw3_dWFK9c_mAxxBf_7C8Y1_Hxg3qohojAX0gUEWxLir-7H1v6of0hqY8noBKdIDXWDMmPyIxgLD0absHdhw-VGExnR-NfT-dfR5WA7hJAelunM-7rEskriVkjW-MiFV-OpzpxiRfnbVyNzuYBUK7LP-vR26jUlZM-VXFs.4013lpey01n01f02903001u42e52s02r';
const CANDLE = 15;
/** Further than this, the back of the head would face the viewer. */
const TURN = 1.35;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const density = () => Math.min(2, window.devicePixelRatio || 1);

/** The best of several strangers: striking, and unlike the person before. */
function stranger(seed: number, before?: Person): Person {
  const rng = new Rng(seed);
  const score = (person: Person) => striking(person) + (before ? 0.25 * difference(person, before) : 0);
  const people = Array.from({ length: 8 }, () => {
    const male = rng.next() < 0.5;
    return personOf({ genome: founder(rng, ANCESTRIES[Math.floor(rng.next() * ANCESTRIES.length)], male), life: randomLife(male, rng.seed(), [20, 72]) });
  });
  return people.reduce((best, person) => (score(person) > score(best) ? person : best));
}

interface State {
  person: Person;
  /** The distance of the candle, 0 to 100. */
  candle: number;
}
const write = ({ person, candle }: State): string => `${writeCharacter(person)}~${candle}`;
/** Also reads a person from Portrait, who comes without a candle. */
function read(text: string): State | null {
  const [who, candle = String(CANDLE), ...more] = text.split('~');
  const character = readCharacter(who);
  if (!character || more.length || !/^\d{1,3}$/.test(candle) || Number(candle) > 100) return null;
  return { person: personOf(character), candle: Number(candle) };
}

function start(studio: Studio, canvas: HTMLCanvasElement): void {
  const room = new Room(studio);
  const first = read(location.hash.slice(1));
  let { person, candle } = first ?? read(OPENING)!;
  let yaw = DEFAULT_YAW;
  /** The people before, for undo. */
  const history: string[] = [];

  // Drawing. The candle always moves, unless the visitor prefers stillness.

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let sitter: Sitter | null = null;
  let frame = 0;
  const invalidate = () => (frame ||= requestAnimationFrame(draw));

  function draw(now: number): void {
    frame = 0;
    const [width, height] = [Math.round(canvas.clientWidth * density()), Math.round(canvas.clientHeight * density())];
    if (sitter && width && height) {
      const aspect = width / height;
      const tall = Math.min(1, Math.max(0, (1.4 - aspect) / 0.55));
      room.light(candle / 100, tall, still.matches ? CALM : burn(now / 1000));
      // A wide picture leaves room for the shadow on the wall, and a tall one for the candle.
      const shift = 0.5 * Math.min(1, Math.max(0, aspect - 1)) - 0.25 * tall;
      studio.show(sitter, { center: [0, -0.16, 0], reach: 1.72 + 0.23 * tall, yaw, shift }, width, height);
    }
    if (!still.matches) invalidate();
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
    yaw = Math.min(TURN, Math.max(-TURN, to));
    invalidate();
  }
  let drag: { id: number; x: number; yaw: number } | null = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    drag = { id: event.pointerId, x: event.clientX, yaw };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id === event.pointerId) turn(drag.yaw + ((event.clientX - drag.x) / Math.min(canvas.clientWidth, 700)) * 2.6);
  });
  const release = () => (drag = null);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('dblclick', () => turn(DEFAULT_YAW));
  canvas.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -0.15, ArrowRight: 0.15 }[event.key];
    if (!step) return;
    event.preventDefault();
    turn(yaw + step);
  });

  // Changes

  const distance = $<HTMLInputElement>('distance');
  const save = () => window.history.replaceState(null, '', `#${write({ person, candle })}`);

  function place(): void {
    distance.value = String(candle);
    distance.setAttribute('aria-valuetext', candle < 15 ? 'beside the face' : candle < 55 ? 'near' : 'far away');
    invalidate();
  }
  function seat(next: Person): void {
    // As a link keeps them, so that a shared picture is the same.
    person = personOf(readCharacter(writeCharacter(next))!);
    sitter?.dispose();
    sitter = studio.sitter(person);
    room.welcome(person);
    canvas.setAttribute('aria-label', `${describe(person, person.body.male ? 'Man' : 'Woman')}, by candlelight. Arrow keys turn the head.`);
    $<HTMLButtonElement>('undo').disabled = history.length === 0;
    invalidate();
  }
  function invite(next: Person): void {
    history.push(writeCharacter(person));
    if (history.length > 200) history.shift();
    seat(next);
    save();
  }
  function undo(): void {
    const last = history.pop();
    if (!last) return;
    seat(personOf(readCharacter(last)!));
    save();
  }

  distance.oninput = () => {
    candle = distance.valueAsNumber;
    place();
  };
  distance.onchange = save;
  $('controls').onsubmit = (event) => event.preventDefault();
  $('recast').onclick = () => invite(stranger(crypto.getRandomValues(new Uint32Array(1))[0], person));
  $('undo').onclick = undo;
  window.addEventListener('keydown', (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.key.toLowerCase() !== 'z') return;
    event.preventDefault();
    undo();
  });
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
    const other = read(location.hash.slice(1));
    if (other) {
      candle = other.candle;
      place();
      invite(other.person);
    } else save();
  });

  seat(person);
  place();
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
else document.body.replaceChildren(Object.assign(document.createElement('p'), { id: 'failure', textContent: 'This room is drawn with WebGL, which this browser has turned off or does not support.' }));
