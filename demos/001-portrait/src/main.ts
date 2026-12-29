/** The page: one person, and a panel that changes them. */

import './style.css';
import { randomPerson, type Changeable } from './cast';
import { mainShape, nearestLook, rerollGenes, setAmount, setLook, setShape, setStrength, strengthOf } from '../../../components/portraits/change';
import { amountOf } from '../../../components/portraits/genes';
import { rewrite, withSex, type GeneEdits } from '../../../components/portraits/genetics';
import { skinTone } from '../../../components/portraits/model/face';
import type { Part } from '../../../components/portraits/model/mesh';
import { describe, personOf, relive, rerollLife, revealing, type Character, type Choice, type Person } from '../../../components/portraits/person';
import { DEFAULT_YAW, PORTRAIT, Studio, type Sitter, type View } from '../../../components/portraits/render';
import { readCharacter, writeCharacter } from '../../../components/portraits/text';
import { designs, isInherited, isShape, scale, shapeName, trait, type GeneTrait, type LifeTrait } from '../../../components/portraits/traits';

const view = (center: View['center'], reach: number, yaw = DEFAULT_YAW): View => ({ center, reach, yaw });
const HEADSHOT = view([0, 0, 0], 1.5);
const WHOLE: View = { ...PORTRAIT, yaw: DEFAULT_YAW };

/** What can be changed: its name on the tab and in a sentence, and how its options are framed. */
interface Topic {
  id: Changeable;
  tab: string;
  noun: string;
  view: View;
}
const topic = (id: Changeable, tab: string, view: View, noun = tab.toLowerCase()): Topic => ({ id, tab, noun, view });

const GROUPS: readonly { title: string; topics: readonly Topic[] }[] = [
  {
    title: 'Shape',
    topics: [
      topic('head', 'Head', HEADSHOT),
      topic('jaw', 'Jaw', view([0, -0.5, 0.35], 1.0)),
      topic('cheeks', 'Cheeks', view([0, -0.3, 0.35], 0.95)),
      topic('ears', 'Ears', view([0.7, -0.08, 0], 0.62, -0.75)),
      topic('frame', 'Frame', WHOLE),
    ],
  },
  {
    title: 'Features',
    topics: [
      topic('brow', 'Brow', view([0, 0.1, 0.6], 0.66)),
      topic('eyes', 'Eyes', view([0, 0, 0.6], 0.6)),
      topic('eyeColor', 'Eye color', view([0, 0, 0.6], 0.5)),
      topic('nose', 'Nose', view([0, -0.24, 0.6], 0.66)),
      topic('mouth', 'Mouth', view([0, -0.68, 0.6], 0.62)),
    ],
  },
  {
    title: 'Skin',
    topics: [
      topic('skinTone', 'Tone', view([0, -0.15, 0.4], 0.95), 'skin tone'),
      topic('undertone', 'Undertone', view([0, -0.15, 0.4], 0.95)),
      topic('freckles', 'Freckles', view([0, -0.15, 0.4], 0.8)),
    ],
  },
  {
    title: 'Hair',
    topics: [
      topic('hairColor', 'Color', WHOLE, 'hair color'),
      topic('hairTexture', 'Texture', WHOLE, 'hair texture'),
      topic('hairline', 'Line', view([0, 0.3, 0.2], 1.1), 'hairline'),
      topic('hairLoss', 'Loss', view([0, 0.3, 0.2], 1.1), 'hair loss'),
      topic('greying', 'Grey', WHOLE, 'greying'),
      topic('beardGrowth', 'Beard', view([0, -0.6, 0.35], 1.15), 'beard growth'),
    ],
  },
  {
    title: 'Life',
    topics: [
      topic('age', 'Age', HEADSHOT),
      topic('sex', 'Sex', WHOLE),
      topic('weight', 'Weight', WHOLE),
      topic('condition', 'Condition', view([0, -0.15, 0.4], 0.95)),
      topic('scar', 'Scar', view([0.08, -0.22, 0.5], 0.95)),
      topic('brokenNose', 'Nose', view([0, -0.24, 0.6], 0.66), 'broken nose'),
    ],
  },
  {
    title: 'Style',
    topics: [
      topic('cut', 'Haircut', WHOLE),
      topic('trim', 'Beard', view([0, -0.6, 0.35], 1.15), 'beard trim'),
      topic('dye', 'Dye', WHOLE),
    ],
  },
];
const TOPICS = new Map(GROUPS.flatMap(({ topics }) => topics).map((t) => [t.id, t]));
const groupOf = (id: Changeable) => GROUPS.find(({ topics }) => topics.some((t) => t.id === id))!;
const WORN: Partial<Record<Part, Changeable>> = { skin: 'freckles', build: 'frame', hair: 'cut', beard: 'trim' };
const topicOf = (part: Part): Topic => TOPICS.get(WORN[part] ?? (part as Changeable))!;
/** What a person of this sex can have. Women carry genes for a beard, but don't show them. */
const available = (id: Changeable, male: boolean) => male || (id !== 'trim' && id !== 'beardGrowth');

/** The person a first visit opens on, as a link holds them. */
const OPENING =
  '2.CPVkxlRt8uzzKS8y2MohA90hEFH81UgwyKx7YjmUREjRJS_qYpUoDtSp0_CcQmDlOEolQfmZRO12iCwP9wSwajAUluY7n215SZH9HBJIIlWxLcp8TGRUcAoADMMAAAAAAAAAAEalErrnPrYncjTuVQxNLVA-liNaircJSjzW8oUlS01dj8c5rNrfASUKWcy1Uy8iQzAtwujNbsc5gUgufwnXmfMqVGx_DUvSRz450KFObhpmp1YrhsEm0NBGGAn6AAAAAAAAAAA.30bahyup01200p02402y13752f02o02m';
/** Their first option is to have none, so a strength means nothing there. */
const OPTIONAL: ReadonlySet<LifeTrait> = new Set(['condition', 'scar', 'brokenNose']);

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const element = <K extends 'button' | 'canvas' | 'p' | 'span'>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Node[]) => {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
};
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const density = () => Math.min(2, window.devicePixelRatio || 1);

const address = () => location.hash.slice(1);
/** The character as a link keeps them, with strengths rounded. */
const tidy = (character: Character): Character => readCharacter(writeCharacter(character))!;

function start(studio: Studio, canvas: HTMLCanvasElement): void {
  const first = readCharacter(address());
  let person: Person = personOf(first ?? readCharacter(OPENING)!);
  /** The person as last randomized or opened, to go back to. */
  let origin = writeCharacter(person);
  let chosen: Changeable = 'nose';
  /** Earlier states, so that undo can return to them. */
  const history: { text: string; origin: string }[] = [];
  const locked = new Set<Changeable>();
  let yaw = DEFAULT_YAW;

  const save = () => window.history.replaceState(null, '', `#${writeCharacter(person)}`);

  // Drawing happens once per frame, and only for what changed.

  let sitter: Sitter | null = null;
  let built = '';
  let hovered: Part | null = null;
  let stale = true;
  let frame = 0;
  /** Small pictures waiting to be drawn, a few per frame so that sliders stay smooth. */
  let waiting: { canvas: HTMLCanvasElement; person: Person; view: View }[] = [];

  const stageView = (): View => ({ ...PORTRAIT, yaw });
  const invalidate = () => (frame ||= requestAnimationFrame(draw));
  const redraw = () => {
    stale = true;
    invalidate();
  };

  function draw(): void {
    frame = 0;
    if (stale && sitter) {
      stale = false;
      studio.show(sitter, stageView(), Math.round(canvas.clientWidth * density()), Math.round(canvas.clientHeight * density()), hovered);
    }
    const until = performance.now() + 14;
    while (waiting.length && performance.now() < until) {
      const next = waiting.shift()!;
      const small = studio.sitter(next.person);
      studio.picture(small, next.view, next.canvas);
      small.dispose();
    }
    if (waiting.length) invalidate();
  }

  // The stage

  const hint = $('hint');
  function hover(part: Part | null): void {
    if (part === hovered) return;
    hovered = part;
    if (part) hint.textContent = part === 'hair' ? 'Hair' : topicOf(part).tab;
    hint.classList.toggle('on', part !== null);
    redraw();
  }
  function turn(to: number): void {
    yaw = Math.min(1.9, Math.max(-1.9, to));
    redraw();
  }
  function partAt(event: MouseEvent): Part | null {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
    return sitter && studio.pick(sitter, stageView(), box.width / box.height, x * 2 - 1, 1 - y * 2);
  }

  let drag: { id: number; x: number; yaw: number } | null = null;
  let dragged = false;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    drag = { id: event.pointerId, x: event.clientX, yaw };
    dragged = false;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id === event.pointerId) {
      const distance = event.clientX - drag.x;
      if (Math.abs(distance) > 6) dragged = true;
      if (!dragged) return;
      hover(null);
      turn(drag.yaw + (distance / Math.min(canvas.clientWidth, 700)) * 2.6);
    } else if (event.pointerType === 'mouse') {
      hover(partAt(event));
    }
  });
  const release = () => (drag = null);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => hover(null));
  canvas.addEventListener('dblclick', () => turn(DEFAULT_YAW));
  canvas.addEventListener('click', (event) => {
    const part = dragged ? null : partAt(event);
    if (part) choose(topicOf(part).id);
  });
  canvas.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -0.15, ArrowRight: 0.15 }[event.key];
    if (!step) return;
    event.preventDefault();
    turn(yaw + step);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    redraw();
    renderOptions();
  });

  // Changes

  /** Rebuilds the person on the stage if they changed. */
  function refresh(): void {
    const text = writeCharacter(person);
    if (text !== built) {
      built = text;
      sitter?.dispose();
      sitter = studio.sitter(person);
      stale = true;
    }
    const words = describe(person, person.body.male ? 'Man' : 'Woman');
    $('who').textContent = words;
    canvas.setAttribute('aria-label', `${words}. Arrow keys turn the head.`);
    $<HTMLButtonElement>('undo').disabled = history.length === 0;
    $<HTMLButtonElement>('reset').disabled = text === origin;
    invalidate();
  }

  function render(): void {
    if (!available(chosen, person.body.male)) chosen = chosen === 'trim' ? 'cut' : 'hairColor';
    refresh();
    renderPanel();
  }

  /** Every change passes through here. The link is the state, so both always agree. */
  function commit(next: Person, { from = writeCharacter(person), fresh = false } = {}): void {
    person = personOf(tidy(next));
    const text = writeCharacter(person);
    if (text !== from) history.push({ text: from, origin });
    if (history.length > 200) history.shift();
    if (fresh) origin = text;
    save();
    render();
  }
  const withLife = (id: LifeTrait, choice: Choice): Person => relive(person, { [id]: choice });
  /** Changes to a feature are changes to the genes, so children can inherit what shows. */
  const withGenes = (changes: GeneEdits): Person => personOf({ genome: rewrite(person.genome, changes), life: person.life });

  function choose(id: Changeable): void {
    if (!available(id, person.body.male)) return;
    chosen = id;
    renderPanel();
  }

  // The panel

  function tab(text: string, pressed: boolean, locked: boolean, key: string, onclick: () => void): HTMLButtonElement {
    const button = element('button', { type: 'button', textContent: text, onclick });
    button.setAttribute('aria-pressed', String(pressed));
    button.dataset.key = key;
    if (locked) {
      button.classList.add('locked');
      button.title = 'Locked';
    }
    return button;
  }

  function renderPanel(): void {
    const focused = (document.activeElement as HTMLElement | null)?.dataset.key;
    const group = groupOf(chosen);
    const shown = (topics: readonly Topic[]) => topics.filter(({ id }) => available(id, person.body.male));
    $('groups').replaceChildren(
      ...GROUPS.map((g) => tab(g.title, g === group, g !== group && g.topics.some(({ id }) => locked.has(id)), `group ${g.title}`, () => choose(shown(g.topics)[0].id))),
    );
    $('traits').replaceChildren(
      ...shown(group.topics).map(({ id, tab: text }) => tab(text, id === chosen, locked.has(id), `trait ${id}`, () => choose(id))),
    );
    const { noun } = TOPICS.get(chosen)!;
    $('reroll').textContent = `Randomize ${noun}`;
    $('reroll').hidden = chosen === 'sex';
    $<HTMLButtonElement>('reroll').disabled = locked.has(chosen);
    $<HTMLInputElement>('lock').checked = locked.has(chosen);
    renderOptions();
    renderSlider();
    if (focused) document.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  }

  // Options

  interface Option {
    name: string;
    on: boolean;
    /** Who they would be, and how to picture it. */
    next: Person;
    pictured?: Person;
  }
  function optionsOf(): Option[] {
    const id = chosen;
    if (id === 'sex') {
      return (['woman', 'man'] as const).map((name) => {
        const male = name === 'man';
        return { name, on: male === person.body.male, next: personOf({ genome: withSex(person.genome, male), life: person.life }) };
      });
    }
    if (isInherited(id)) {
      const age = waits(id);
      const option = (name: string, changes: GeneEdits, on: boolean): Option => {
        const next = withGenes(changes);
        return { name, on, next, pictured: age === undefined ? next : revealing(next, id, age) };
      };
      if (isShape(id)) {
        const { version, clear } = mainShape(person.genome, id);
        const main = shapeName(id, version);
        return designs(id).map(({ name }, v) => option(name, setShape(id, v), clear && name === main));
      }
      const nearest = nearestLook(person.genome, id);
      return scale(id).looks.map((look, i) => option(look.name, setLook(person.genome, look), i === nearest));
    }
    const { variants, stops } = trait(id);
    const now = person.life[id];
    const option = (name: string, choice: Choice, on: boolean): Option => ({ name, on, next: withLife(id, choice) });
    // A scale offers places along it. Other features offer their kinds.
    if (stops) {
      const nearest = stops.reduce((best, stop, i) => (Math.abs(stop.at - now.s) < Math.abs(stops[best].at - now.s) ? i : best), 0);
      return stops.map(({ name, at }, i) => option(name, { v: 0, s: at }, i === nearest));
    }
    if (variants.length < 2) return [];
    return variants.map(({ name }, v) => option(name, { v, s: now.s }, v === now.v));
  }
  /** The age at which to picture a feature, if it doesn't show well by now. */
  function waits(id: GeneTrait): number | undefined {
    if (isShape(id)) return undefined;
    const { age = 0 } = scale(id);
    const { life } = person;
    if (id === 'beardGrowth') return Math.max(age, life.age.s);
    if (id === 'hairLoss' || id === 'greying') return life.age.s < age ? age : undefined;
    // Grey hair, dye and a shaved head hide the rest.
    return age && (person.body.hair.grey > 0.3 || life.dye.v || life.cut.v === 0) ? Math.min(age, life.age.s) : undefined;
  }
  /** Why the pictures differ from the person, or why a change does little. */
  function remark(): string {
    if (chosen === 'freckles' && person.body.tone > 0.45) return 'Hidden by dark skin.';
    if (chosen === 'trim' && person.body.beard.density < 0.3 && person.life.trim.v > 1) return person.life.age.s < 26 ? 'Still growing in.' : 'Grows sparsely.';
    if (chosen === 'sex' || !isInherited(chosen) || isShape(chosen)) return '';
    const age = waits(chosen);
    if (age === undefined || age === person.life.age.s) return '';
    return `Pictured at ${age}.`;
  }
  /** The options stay in place while only their pictures change, so nothing flickers. */
  let listed = '';
  function renderOptions(): void {
    const options = optionsOf();
    $('remark').textContent = remark();
    const box = $('options');
    const fresh = chosen !== listed;
    listed = chosen;
    if (fresh) {
      box.replaceChildren(
        ...options.map(({ name }, i) => {
          const button = element('button', { type: 'button', title: name }, element('canvas'), element('span', { textContent: name }));
          button.dataset.key = `${chosen} ${i}`;
          return button;
        }),
      );
    }
    waiting = [];
    const size = Math.round(((box.querySelector('canvas')?.clientWidth ?? 0) || 100) * density());
    const { view } = TOPICS.get(chosen)!;
    [...box.children].forEach((child, i) => {
      const { on, next, pictured = next } = options[i];
      const button = child as HTMLButtonElement;
      const picture = button.querySelector('canvas')!;
      if (picture.width !== size) picture.width = picture.height = size;
      button.setAttribute('aria-pressed', String(on));
      button.onclick = () => commit(next);
      waiting.push({ canvas: picture, person: pictured, view });
      if (fresh && on) box.scrollLeft = button.offsetLeft - box.offsetLeft - (box.clientWidth - button.offsetWidth) / 2;
    });
    invalidate();
  }

  const slider = $('slider').querySelector('input')!;
  function renderSlider(): void {
    const range = rangeOf();
    $('slider').classList.toggle('off', !range);
    if (!range) return;
    Object.assign(slider, { min: String(range.min), max: String(range.max), step: chosen === 'age' ? '1' : '0.01' });
    slider.value = String(range.now);
    // The track of the skin tone shows the tones themselves.
    slider.classList.toggle('tones', chosen === 'skinTone');
    if (chosen === 'skinTone') {
      const colors = Array.from({ length: 13 }, (_, i) => `rgb(${skinTone(i / 12, person.body.undertone).map((c) => Math.round(c * 255)).join(' ')})`);
      slider.style.setProperty('--tones', `linear-gradient(to right, ${colors.join(', ')})`);
    }
    $('slider').querySelector('span')!.textContent = range.label;
    readSlider();
  }
  /** What the slider moves, and who they are after moving it. */
  function rangeOf(): { label: string; min: number; max: number; now: number; next(value: number): Person } | null {
    const id = chosen;
    if (id === 'sex') return null;
    const { genome, life } = person;
    if (isInherited(id)) {
      if (!isShape(id)) {
        const { amount, label } = scale(id).slider;
        return { label, min: 0, max: 1, now: amountOf(genome, amount), next: (value) => withGenes(setAmount(amount, value)) };
      }
      const now = strengthOf(genome, id);
      return now === null ? null : { label: 'Strength', min: 0.3, max: 1.7, now, next: (value) => withGenes(setStrength(genome, id, value)) };
    }
    const { strength } = trait(id);
    // A strength means nothing for a missing scar.
    if (!strength || (OPTIONAL.has(id) && life[id].v === 0)) return null;
    return { ...strength, now: life[id].s, next: (value) => withLife(id, { v: life[id].v, s: value }) };
  }
  function readSlider(): void {
    const [min, max, now] = [slider.min, slider.max, slider.value].map(Number);
    $('slider').querySelector('output')!.textContent = chosen === 'age' ? String(now) : `${Math.round(((now - min) / (max - min)) * 100)}%`;
  }
  /** Every step of a drag starts from the same person, so that nothing is lost on the way. */
  let drags: { from: string; next(value: number): Person } | null = null;
  slider.oninput = () => {
    if (!drags) {
      const start = person;
      const range = rangeOf();
      if (!range) return;
      drags = { from: writeCharacter(start), next: range.next };
    }
    person = drags.next(Number(slider.value));
    refresh();
    readSlider();
  };
  // One undo step for the whole drag.
  slider.onchange = () => {
    if (!drags) return;
    const { from } = drags;
    drags = null;
    commit(person, { from });
  };

  // Actions

  $('reroll').onclick = () => {
    const seed = randomSeed();
    if (chosen === 'sex') return;
    commit(isInherited(chosen) ? withGenes(rerollGenes(person.genome, chosen, seed)) : withLife(chosen, rerollLife(person, chosen, seed)));
  };
  $('lock').onchange = () => {
    if ($<HTMLInputElement>('lock').checked) locked.add(chosen);
    else locked.delete(chosen);
    renderPanel();
  };
  $('recast').onclick = () => commit(randomPerson(randomSeed(), person, locked), { fresh: true });
  $('reset').onclick = () => commit(personOf(readCharacter(origin)!));

  function undo(): void {
    const last = history.pop();
    if (!last) return;
    person = personOf(readCharacter(last.text)!);
    origin = last.origin;
    save();
    render();
  }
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
    const other = readCharacter(address());
    if (other) commit(personOf(other), { fresh: true });
    else save();
  });

  const observer = new ResizeObserver(() => {
    // Resizing clears a canvas, so redraw before the browser shows it.
    stale = true;
    cancelAnimationFrame(frame);
    draw();
    const picture = $('options').querySelector('canvas');
    if (picture && picture.width !== Math.round(picture.clientWidth * density())) renderOptions();
  });
  observer.observe($('stage'));

  render();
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

const canvas = $<HTMLCanvasElement>('portrait');
const studio = open(canvas);
if (studio) start(studio, canvas);
else document.body.replaceChildren(element('p', { id: 'failure', textContent: 'These portraits are drawn with WebGL, which this browser has turned off or does not support.' }));
