/** The page: a family, and one person of it to change. */

import './style.css';
import { castFamily, peopleOf, PLACES, recast, type Family, type Slot } from './family';
import { decode, encode } from './link';
import { skinTone } from './model/face';
import type { Part } from './model/mesh';
import { writeGenome } from './genetics';
import { likeness, reroll, type Choice, type Person } from './person';
import { DEFAULT_YAW, PORTRAIT, Studio, type Sitter, type View } from './render';
import { FACE_TRAITS, NATURAL, trait, type TraitId } from './traits';

const view = (center: View['center'], reach: number, yaw = DEFAULT_YAW): View => ({ center, reach, yaw });
const HEADSHOT = view([0, 0, 0], 1.5);
/** In the family, with room for tall hair. */
const RELATIVE = view([0, 0.1, 0], 1.6);
const WHOLE: View = { ...PORTRAIT, yaw: DEFAULT_YAW };

/** What can be changed: its name on the tab and in a sentence, and how its options are framed. */
interface Topic {
  id: TraitId;
  tab: string;
  noun: string;
  view: View;
}
const topic = (id: TraitId, tab: string, view: View, noun = tab.toLowerCase()): Topic => ({ id, tab, noun, view });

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
      topic('hair', 'Style', WHOLE, 'hairstyle'),
      topic('hairTexture', 'Texture', WHOLE, 'hair texture'),
      topic('hairColor', 'Color', WHOLE, 'hair color'),
      topic('beard', 'Beard', view([0, -0.6, 0.35], 1.15)),
    ],
  },
  {
    title: 'Life',
    topics: [
      topic('age', 'Age', HEADSHOT),
      topic('weight', 'Weight', WHOLE),
      topic('condition', 'Condition', view([0, -0.15, 0.4], 0.95)),
      topic('scar', 'Scar', view([0.08, -0.22, 0.5], 0.95)),
      topic('brokenNose', 'Nose', view([0, -0.24, 0.6], 0.66), 'broken nose'),
    ],
  },
];
const TOPICS = new Map(GROUPS.flatMap(({ topics }) => topics).map((t) => [t.id, t]));
const groupOf = (id: TraitId) => GROUPS.find(({ topics }) => topics.some((t) => t.id === id))!;
const topicOf = (part: Part): Topic => TOPICS.get(part === 'skin' ? 'freckles' : part === 'build' ? 'frame' : part)!;
const available = (id: TraitId, male: boolean) => id !== 'beard' || male;

/** The family a first visit opens on. */
const OPENING = 9;
/** Muted features are shown clearly in the options, or they would all look alike. */
const CLEAR = 0.85;
/** Everyone's age while the family is compared. */
const SAME_AGE = 30;
const SHAPES: ReadonlySet<TraitId> = new Set(FACE_TRAITS);
/** Their first option is to have none, so a strength means nothing there. */
const OPTIONAL: ReadonlySet<TraitId> = new Set(['freckles', 'condition', 'scar', 'brokenNose']);

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const element = <K extends 'button' | 'canvas' | 'p' | 'span'>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Node[]) => {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
};
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const density = () => Math.min(2, window.devicePixelRatio || 1);

function start(studio: Studio, canvas: HTMLCanvasElement): void {
  const first = decode(location.hash);
  let family: Family = first?.family ?? decode(encode(castFamily(OPENING)))!.family;
  let people = peopleOf(family);
  /** The person on the stage, and whether the family covers them. */
  let current = first?.open ?? 0;
  let everyone = !first || first.open === null;
  /** Shows the family at one age, so that wrinkles and grey hair don't hide what they share. */
  let sameAge = false;
  let chosen: TraitId = 'nose';
  /** Earlier states, with who was open, so that undo shows what it changes. */
  const history: string[] = [];
  const locks = PLACES.map(() => new Set<TraitId>());
  const yaws = PLACES.map(() => DEFAULT_YAW);

  const open = () => (everyone ? null : current);
  const state = () => encode(family, open());
  const save = () => window.history.replaceState(null, '', `#${state()}`);

  // Drawing happens once per frame, and only for what changed.

  let person: Person;
  let sitter: Sitter | null = null;
  let built = '';
  let hovered: Part | null = null;
  let stale = true;
  let frame = 0;
  /** Small pictures waiting to be drawn, a few per frame so that sliders stay smooth. */
  let waiting: { canvas: HTMLCanvasElement; person: Person; view: View }[] = [];

  const stageView = (): View => ({ ...PORTRAIT, yaw: yaws[current] });
  const invalidate = () => (frame ||= requestAnimationFrame(draw));
  const redraw = () => {
    stale = true;
    invalidate();
  };

  function draw(): void {
    frame = 0;
    if (stale && !everyone && sitter) {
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
    if (part) hint.textContent = topicOf(part).tab === 'Style' ? 'Hair' : topicOf(part).tab;
    hint.classList.toggle('on', part !== null);
    redraw();
  }
  function turn(yaw: number): void {
    yaws[current] = Math.min(1.9, Math.max(-1.9, yaw));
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
    drag = { id: event.pointerId, x: event.clientX, yaw: yaws[current] };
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
    turn(yaws[current] + step);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    redraw();
    renderOptions();
  });

  // Everyone

  const wall = PLACES.map((_, index) => {
    const picture = element('canvas');
    const button = element('button', { type: 'button', onclick: () => show(index) }, picture);
    $('wall').append(button);
    return { picture, button, drawn: '' };
  });
  /** Everything a picture depends on, including genes that come from someone else. */
  const portraitKey = (who: Person) => `${who.seed} ${writeGenome(who.genome)} ${JSON.stringify(who.traits)}`;
  function renderWall(): void {
    $('same').setAttribute('aria-pressed', String(sameAge));
    wall.forEach((place, index) => {
      const { picture, button } = place;
      const real = people[index];
      const who = sameAge ? { ...real, traits: { ...real.traits, age: { v: 0, s: SAME_AGE } } } : real;
      const [width, height] = [Math.round(button.clientWidth * density()), Math.round(button.clientHeight * density())];
      const key = `${width} ${height} ${portraitKey(who)}`;
      if (key === place.drawn || !width || !height) return;
      place.drawn = key;
      button.setAttribute('aria-label', `Change ${describe(real, PLACES[index].role)}`);
      if (picture.width !== width || picture.height !== height) [picture.width, picture.height] = [width, height];
      waiting = waiting.filter((next) => next.canvas !== picture);
      waiting.push({ canvas: picture, person: who, view: RELATIVE });
    });
    invalidate();
  }

  // Changes

  /** Rebuilds the person on the stage if they changed. */
  function refresh(): void {
    const key = `${current} ${portraitKey(people[current])}`;
    if (key !== built) {
      built = key;
      person = people[current];
      sitter?.dispose();
      sitter = studio.sitter(person);
      stale = true;
    }
    const words = describe(person, PLACES[current].role);
    $('who').textContent = words;
    canvas.setAttribute('aria-label', `${words}. Arrow keys turn the head.`);
    document.querySelectorAll<HTMLButtonElement>('.undo').forEach((button) => (button.disabled = history.length === 0));
    $<HTMLButtonElement>('reset').disabled = Object.keys(family[current].edits).length === 0;
    invalidate();
  }

  function render(): void {
    document.body.dataset.view = everyone ? 'people' : 'person';
    if (!available(chosen, PLACES[current].male)) chosen = 'hair';
    refresh();
    if (everyone) renderWall();
    else renderPanel();
  }

  /** Every change passes through here. The link is the state, so both always agree. */
  function commit(next: Family, before = state()): void {
    family = decode(encode(next))!.family;
    people = peopleOf(family);
    if (state() !== before) history.push(before);
    if (history.length > 200) history.shift();
    save();
    render();
  }
  const replace = (slot: Slot) => family.map((old, i) => (i === current ? slot : old));
  const withEdit = (id: TraitId, choice: Choice) => replace({ ...family[current], edits: { ...family[current].edits, [id]: choice } });

  /** Opens one person, or everyone. */
  function show(index: number | null): void {
    everyone = index === null;
    if (index !== null) current = index;
    hovered = null;
    hint.classList.remove('on');
    stale = true;
    waiting = [];
    wall.forEach((place) => (place.drawn = ''));
    save();
    render();
    (index === null ? wall[current].button : canvas).focus({ preventScroll: true });
  }

  function choose(id: TraitId): void {
    if (!available(id, PLACES[current].male)) return;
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
    const locked = locks[current];
    const group = groupOf(chosen);
    $('groups').replaceChildren(
      ...GROUPS.map((g) => tab(g.title, g === group, g !== group && g.topics.some(({ id }) => locked.has(id)), `group ${g.title}`, () => choose(g.topics[0].id))),
    );
    $('traits').replaceChildren(
      ...group.topics.filter(({ id }) => available(id, person.male)).map(({ id, tab: text }) => tab(text, id === chosen, locked.has(id), `trait ${id}`, () => choose(id))),
    );
    const { noun } = TOPICS.get(chosen)!;
    $('reroll').textContent = `Randomize ${noun}`;
    $('recast').title = PLACES[current].parents ? 'Another child of the same parents' : 'Another stranger. Their descendants change too';
    $<HTMLButtonElement>('reroll').disabled = locked.has(chosen);
    $<HTMLInputElement>('lock').checked = locked.has(chosen);
    renderOptions();
    renderSlider();
    if (focused) document.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  }

  /** The options stay in place while only their pictures change, so nothing flickers. */
  let listed = '';
  function renderOptions(): void {
    const { variants, strength, stops } = trait(chosen);
    const now = person.traits[chosen];
    const own = (): Choice => ({ v: 0, s: 1 });
    // A scale offers places along it. Other features offer their kinds.
    const nearest = stops?.reduce((best, stop, i) => (Math.abs(stop.at - now.s) < Math.abs(stops[best].at - now.s) ? i : best), 0);
    const choices: { name: string; choice: Choice; on: boolean }[] = stops
      ? stops.map(({ name, at }, i) => ({ name, choice: { v: 0, s: at }, on: i === nearest }))
      : variants.length > 1
        ? variants.map(({ name }, v) => ({ name, choice: v === now.v ? now : v === 0 && NATURAL.has(chosen) ? own() : { v, s: strength ? Math.max(CLEAR, now.s) : now.s }, on: v === now.v }))
        : [];
    const box = $('options');
    const key = `${current} ${chosen}`;
    const fresh = key !== listed;
    listed = key;
    if (fresh) {
      box.replaceChildren(
        ...choices.map(({ name }, i) => {
          const button = element('button', { type: 'button', title: name }, element('canvas'), element('span', { textContent: name }));
          button.dataset.key = `${chosen} ${i}`;
          return button;
        }),
      );
    }
    waiting = [];
    const size = Math.round(((box.querySelector('canvas')?.clientWidth ?? 0) || 100) * density());
    const { view } = TOPICS.get(chosen)!;
    const id = chosen;
    [...box.children].forEach((child, i) => {
      const { choice, on } = choices[i];
      const button = child as HTMLButtonElement;
      const picture = button.querySelector('canvas')!;
      if (picture.width !== size) picture.width = picture.height = size;
      button.setAttribute('aria-pressed', String(on));
      button.onclick = () => commit(withEdit(id, choice));
      waiting.push({ canvas: picture, person: { ...person, traits: { ...person.traits, [id]: choice } }, view });
      if (fresh && on) box.scrollLeft = button.offsetLeft - box.offsetLeft - (box.clientWidth - button.offsetWidth) / 2;
    });
    invalidate();
  }

  let before: string | null = null;
  function renderSlider(): void {
    const { variants, strength } = trait(chosen);
    const now = person.traits[chosen];
    // A strength means nothing for a plain feature or a missing scar.
    const plain = SHAPES.has(chosen) && now.v > 0 ? Object.keys(variants[now.v].shape).length === 0 : OPTIONAL.has(chosen) && now.v === 0;
    $('slider').classList.toggle('off', !strength || plain);
    if (!strength) return;
    const input = $('slider').querySelector('input')!;
    Object.assign(input, { min: String(strength.min), max: String(strength.max), step: chosen === 'age' ? '1' : '0.01' });
    input.value = String(now.s);
    // The track of the skin tone shows the tones themselves.
    input.classList.toggle('tones', chosen === 'skinTone');
    if (chosen === 'skinTone') {
      const colors = Array.from({ length: 13 }, (_, i) => `rgb(${skinTone(i / 12, person.traits.undertone.s).map((c) => Math.round(c * 255)).join(' ')})`);
      input.style.setProperty('--tones', `linear-gradient(to right, ${colors.join(', ')})`);
    }
    $('slider').querySelector('span')!.textContent = strength.label;
    readSlider();
  }
  function readSlider(): void {
    const { min, max } = trait(chosen).strength!;
    const { s } = person.traits[chosen];
    $('slider').querySelector('output')!.textContent = chosen === 'age' ? String(Math.round(s)) : `${Math.round(((s - min) / (max - min)) * 100)}%`;
  }
  const slider = $('slider').querySelector('input')!;
  slider.oninput = () => {
    before ??= state();
    family = withEdit(chosen, { v: person.traits[chosen].v, s: Number(slider.value) });
    people = peopleOf(family);
    refresh();
    readSlider();
  };
  // One undo step for the whole drag.
  slider.onchange = () => {
    if (before === null) return;
    const from = before;
    before = null;
    commit(family, from);
  };

  // Actions

  $('everyone').onclick = () => show(null);
  $('same').onclick = () => {
    sameAge = !sameAge;
    renderWall();
  };
  $('reroll').onclick = () => {
    const choice = reroll(person, [chosen], randomSeed())[chosen];
    if (choice) commit(withEdit(chosen, choice));
  };
  $('lock').onchange = () => {
    if ($<HTMLInputElement>('lock').checked) locks[current].add(chosen);
    else locks[current].delete(chosen);
    renderPanel();
  };
  $('recast').onclick = () => commit(replace(recast(family, current, [...locks[current]], randomSeed())));
  $('reset').onclick = () => commit(replace({ ...family[current], edits: {} }));
  $('all').onclick = () => {
    locks.forEach((set) => set.clear());
    commit(castFamily(randomSeed()));
  };

  function restore(text: string): void {
    const past = decode(text);
    if (!past) return;
    family = past.family;
    people = peopleOf(family);
    everyone = past.open === null;
    if (past.open !== null) current = past.open;
    stale = true;
    save();
    render();
  }
  const undo = () => {
    const last = history.pop();
    if (last) restore(last);
  };
  document.querySelectorAll<HTMLButtonElement>('.undo').forEach((button) => (button.onclick = undo));
  window.addEventListener('keydown', (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.key.toLowerCase() !== 'z') return;
    event.preventDefault();
    undo();
  });
  document.querySelectorAll<HTMLButtonElement>('.copy').forEach((button) => {
    let timer = 0;
    button.onclick = async () => {
      save();
      const done = await navigator.clipboard?.writeText(location.href).then(() => true, () => false);
      button.textContent = done ? 'Copied' : 'Use address';
      clearTimeout(timer);
      timer = window.setTimeout(() => (button.textContent = 'Copy link'), 2000);
    };
  });
  // Opening another shared link in the same tab.
  window.addEventListener('hashchange', () => {
    if (!decode(location.hash)) return save();
    const from = state();
    restore(location.hash);
    if (state() !== from) history.push(from);
    refresh();
  });

  const observer = new ResizeObserver(() => {
    if (everyone) return renderWall();
    // Resizing clears a canvas, so redraw before the browser shows it.
    stale = true;
    cancelAnimationFrame(frame);
    draw();
    const picture = $('options').querySelector('canvas');
    if (picture && picture.width !== Math.round(picture.clientWidth * density())) renderOptions();
  });
  observer.observe($('stage'));
  observer.observe($('wall'));

  render();
  // A link this version can't read must not stay in the address, or it would be shared again.
  if (!first && location.hash) save();
}

/** A short description, led by what stands out. */
function describe(person: Person, role: string): string {
  const { traits } = person;
  const name = (id: TraitId) => trait(id).variants[traits[id].v].name;
  const bold = FACE_TRAITS.map((id) => ({ id, ...likeness(person, id) }))
    .filter(({ strength }) => strength >= 0.9)
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 3)
    .map(({ id, name }) => `${id === 'nose' && traits.brokenNose.v ? 'broken ' : ''}${name} ${id}`);
  if (traits.brokenNose.v && !bold.some((text) => text.startsWith('broken'))) bold.push('a broken nose');
  if (traits.scar.v) bold.push(`a scar ${name('scar')}`);
  return [`${role}, ${Math.round(traits.age.s)}`, ...bold].join(', ');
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
