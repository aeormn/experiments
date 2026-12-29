/** The page: a family, and the genes of one person in it. */

import './style.css';
import { castFamily, peopleOf, PLACES, recast, withGenes, type Family, type Relative, type Slot } from './family';
import { blocksOf, drawMap, levelOf, ORIGINS, readBlock, shapeName, SIDES, stripes, traitAt, versionsAt, type Side } from './gene-view';
import { decode, encode } from './link';
import { isRed, motherShows } from '../../../components/portraits/genes';
import { GENES, VERSIONS, writeGenome } from '../../../components/portraits/genetics';
import type { Part } from '../../../components/portraits/model/mesh';
import { describe, relive, revealing, type Person } from '../../../components/portraits/person';
import { DEFAULT_YAW, PORTRAIT, Studio, type Sitter, type View } from '../../../components/portraits/render';
import { isShape, type GeneTrait } from '../../../components/portraits/traits';

const view = (center: View['center'], reach: number, yaw = DEFAULT_YAW): View => ({ center, reach, yaw });
const HEADSHOT = view([0, 0, 0], 1.5);
/** In the family, with room for tall hair. */
const RELATIVE = view([0, 0.1, 0], 1.6);
const WHOLE: View = { ...PORTRAIT, yaw: DEFAULT_YAW };

/** What can be changed: its name on the tab and in a sentence, and how its options are framed. */
interface Topic {
  id: GeneTrait;
  tab: string;
  noun: string;
  view: View;
}
const topic = (id: GeneTrait, tab: string, view: View, noun = tab.toLowerCase()): Topic => ({ id, tab, noun, view });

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
];
const TOPICS = new Map(GROUPS.flatMap(({ topics }) => topics).map((t) => [t.id, t]));
const groupOf = (id: GeneTrait) => GROUPS.find(({ topics }) => topics.some((t) => t.id === id))!;
/** The feature that a part of the picture belongs to. Scars and lines of age have no genes. */
const FEATURE: Partial<Record<Part, GeneTrait>> = { skin: 'freckles', build: 'frame', hair: 'hairColor', beard: 'beardGrowth' };
const topicOf = (part: Part): Topic | undefined => TOPICS.get(FEATURE[part] ?? (part as GeneTrait));
/** The part of the face that shows a feature. */
const PLACE: Partial<Record<GeneTrait, Part>> = {
  frame: 'build', eyeColor: 'eyes', hairColor: 'hair', hairTexture: 'hair', hairline: 'hair', hairLoss: 'hair', greying: 'hair', beardGrowth: 'beard', freckles: 'skin',
};
const partOf = (id: GeneTrait): Part | null => PLACE[id] ?? (isShape(id) ? id : null);

/** The family a first visit opens on. */
const OPENING = 12;
/** Everyone's age while the family is compared. */
const SAME_AGE = 30;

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
  let chosen: GeneTrait = 'nose';
  /** Which genes the panel changes: a block of the chosen feature, and whose copy. */
  let picked = 0;
  let side: Side = 'mother';
  let both = false;
  /** Earlier states, with who was open, so that undo shows what it changes. */
  const history: string[] = [];
  const yaws = PLACES.map(() => DEFAULT_YAW);

  const open = () => (everyone ? null : current);
  const state = () => encode(family, open());
  const save = () => window.history.replaceState(null, '', `#${state()}`);

  // Drawing happens once per frame, and only for what changed.

  let person: Relative;
  let sitter: Sitter | null = null;
  let built = '';
  let hovered: Part | null = null;
  let stale = true;
  let frame = 0;
  /** Small pictures waiting to be drawn, a few per frame so that sliders stay smooth. */
  let waiting: { canvas: HTMLCanvasElement; person: Person; view: View }[] = [];
  /** A picture that is drawn again before its turn only needs the newest version. */
  const queue = (picture: HTMLCanvasElement, who: Person, view: View) => {
    waiting = waiting.filter((next) => next.canvas !== picture);
    waiting.push({ canvas: picture, person: who, view });
  };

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
  function hover(part: Part | null, name = ''): void {
    if (name) {
      hint.textContent = name;
      hint.classList.add('on');
    }
    if (part === hovered && (name || !hint.classList.contains('on'))) return;
    hovered = part;
    if (part && !name) hint.textContent = part === 'hair' ? 'Hair' : topicOf(part)!.tab;
    hint.classList.toggle('on', part !== null || name !== '');
    redraw();
  }
  function turn(yaw: number): void {
    yaws[current] = Math.min(1.9, Math.max(-1.9, yaw));
    redraw();
  }
  function partAt(event: MouseEvent): Part | null {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
    const part = sitter && studio.pick(sitter, stageView(), box.width / box.height, x * 2 - 1, 1 - y * 2);
    return part && topicOf(part) ? part : null;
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
    if (part) choose(topicOf(part)!.id);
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
  const portraitKey = (who: Person) => `${writeGenome(who.genome)} ${JSON.stringify(who.life)}`;
  function renderWall(): void {
    $('same').setAttribute('aria-pressed', String(sameAge));
    wall.forEach((place, index) => {
      const { picture, button } = place;
      const real = people[index];
      const who = sameAge ? relive(real, { age: { v: 0, s: SAME_AGE } }) : real;
      const [width, height] = [Math.round(button.clientWidth * density()), Math.round(button.clientHeight * density())];
      const key = `${width} ${height} ${portraitKey(who)}`;
      if (key === place.drawn || !width || !height) return;
      place.drawn = key;
      button.setAttribute('aria-label', `Change ${describe(real, PLACES[index].role)}`);
      if (picture.width !== width || picture.height !== height) [picture.width, picture.height] = [width, height];
      queue(picture, who, RELATIVE);
    });
    invalidate();
  }

  // The family in small, which shows whom a change reaches

  const kin = PLACES.map(({ role, parents }, index) => {
    const picture = element('canvas');
    const button = element('button', { type: 'button', title: role, onclick: () => show(index) }, picture);
    if (!parents) button.style.setProperty('--origin', ORIGINS[index]);
    $('kin').append(button);
    return { picture, button, drawn: '', key: '' };
  });
  /** Marks everyone who looks different since `earlier`. */
  function renderKin(): void {
    kin.forEach((place, index) => {
      const { picture, button } = place;
      const size = Math.round(button.clientWidth * density());
      const key = `${size} ${portraitKey(people[index])}`;
      button.setAttribute('aria-pressed', String(index === current));
      if (key === place.drawn || !size) return;
      place.drawn = key;
      if (picture.width !== size) picture.width = picture.height = size;
      queue(picture, people[index], RELATIVE);
    });
    invalidate();
  }
  function flash(earlier: readonly string[]): void {
    kin.forEach(({ button }, index) => {
      if (earlier[index] === portraitKey(people[index])) return;
      button.classList.remove('changed');
      void button.offsetWidth;
      button.classList.add('changed');
    });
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
    $<HTMLButtonElement>('reset').disabled = Object.keys(family[current].genes).length === 0;
    if (!everyone) renderKin();
    invalidate();
  }

  function render(): void {
    document.body.dataset.view = everyone ? 'people' : 'person';
    refresh();
    if (everyone) renderWall();
    else renderPanel();
  }

  /** Every change passes through here. The link is the state, so both always agree. */
  function commit(next: Family, before = state()): void {
    const earlier = (before === state() ? people : peopleOf(decode(before)!.family)).map(portraitKey);
    family = decode(encode(next))!.family;
    people = peopleOf(family);
    if (state() !== before) history.push(before);
    if (history.length > 200) history.shift();
    save();
    render();
    if (!everyone) flash(earlier);
  }
  const replace = (slot: Slot) => family.map((old, i) => (i === current ? slot : old));

  /** Opens one person, or everyone. */
  function show(index: number | null): void {
    everyone = index === null;
    if (index !== null) current = index;
    hovered = null;
    hint.classList.remove('on');
    stale = true;
    waiting = [];
    [...wall, ...kin].forEach((place) => (place.drawn = ''));
    kin.forEach(({ button }) => button.classList.remove('changed'));
    save();
    render();
    (index === null ? wall[current].button : canvas).focus({ preventScroll: true });
  }

  function choose(id: GeneTrait): void {
    if (id !== chosen) picked = 0;
    chosen = id;
    renderPanel();
  }

  // The panel

  function tab(text: string, pressed: boolean, key: string, onclick: () => void): HTMLButtonElement {
    const button = element('button', { type: 'button', textContent: text, onclick });
    button.setAttribute('aria-pressed', String(pressed));
    button.dataset.key = key;
    return button;
  }

  function renderPanel(): void {
    const focused = (document.activeElement as HTMLElement | null)?.dataset.key;
    const group = groupOf(chosen);
    $('groups').replaceChildren(...GROUPS.map((g) => tab(g.title, g === group, `group ${g.title}`, () => choose(g.topics[0].id))));
    $('traits').replaceChildren(...group.topics.map(({ id, tab: text }) => tab(text, id === chosen, `trait ${id}`, () => choose(id))));
    $('recast').title = PLACES[current].parents ? 'Another child of the same parents' : 'Another stranger. Their descendants change too';
    renderGenes();
    renderOptions();
    renderSlider();
    if (focused) document.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  }

  // Genes

  const block = () => blocksOf(chosen)[picked];
  const sides = (): readonly Side[] => (both ? SIDES : [side]);
  /** The family with these versions in the picked genes. */
  const withVersions = (versions: readonly number[]): Family =>
    withGenes(family, current, Object.fromEntries(sides().flatMap((s) => block().places.map((place, i) => [place + (s === 'father' ? GENES : 0), versions[i]]))));

  function renderGenes(): void {
    drawMap($<HTMLCanvasElement>('map'), person, chosen);
    const blocks = blocksOf(chosen);
    const cells = $('cells');
    cells.style.setProperty('--blocks', String(blocks.length - 1));
    cells.replaceChildren(
      ...SIDES.flatMap((s) =>
        blocks.map((b, i) => {
          const text = readBlock(person.genome, s, b);
          const cell = element('button', { type: 'button', title: `${b.label}, from ${person.life.male ? 'his' : 'her'} ${s}: ${text}` }, element('span', { textContent: b.kind === 'amount' ? '' : text }));
          cell.dataset.key = `cell ${s} ${i}`;
          cell.setAttribute('aria-pressed', String(i === picked && sides().includes(s)));
          cell.style.setProperty('--stripes', stripes(person, s, b));
          if (b.kind === 'amount') cell.style.setProperty('--level', String(levelOf(person.genome, s, b.places)));
          cell.onclick = () => {
            [picked, side] = [i, s];
            renderPanel();
          };
          return cell;
        }),
      ),
    );
    $<HTMLInputElement>('both').checked = both;
    $('about').textContent = explain();
  }

  /** What the picked gene does here, including what stays hidden. */
  function explain(): string {
    const { kind, label, places, trait: id } = block();
    const { mother, father } = person.genome;
    const their = person.life.male ? 'his' : 'her';
    const place = places[0];
    if (kind === 'shape') {
      const [a, b] = [shapeName(id, mother[place]), shapeName(id, father[place])];
      if (a === b) return `Shape: ${a} from both parents, so it shows in full.`;
      const share = Math.round(motherShows(person.genome, place) * 100);
      return `Shape: ${a} from ${their} mother shows ${share}%, ${b} from ${their} father ${100 - share}%.`;
    }
    if (kind === 'red') {
      const count = Number(isRed(mother[place])) + Number(isRed(father[place]));
      return ['Red hair: no copies.', 'Red hair: one copy, which shows only in a beard. Hair takes two.', 'Red hair: two copies, so it shows.'][count];
    }
    const [a, b] = SIDES.map((s) => Math.round(levelOf(person.genome, s, places) * 100));
    return `${label}: ${a}% from ${their} mother, ${b}% from ${their} father.${id === 'beardGrowth' && !person.life.male ? ' Shows only in men, as pictured.' : places.length > 1 ? ` ${places.length} genes on each side.` : ''}`;
  }

  // Options

  interface Option {
    name: string;
    on: boolean;
    person: Person;
    next: Family;
  }
  function optionsOf(): Option[] {
    const { kind, places, trait: id, age } = block();
    const option = (name: string, versions: number[], on: boolean): Option => {
      const next = withVersions(versions);
      const who = peopleOf(next)[current];
      return { name, on, person: age === undefined ? who : revealing(who, id, age), next };
    };
    const copies = sides().map((s) => person.genome[s][places[0]]);
    if (kind === 'shape') {
      // Every version without a design is plain, so one of them stands for all.
      const names = Array.from({ length: VERSIONS }, (_, v) => shapeName(id, v));
      return [...new Set(names)].map((name) => option(name, [names.indexOf(name)], copies.every((c) => names[c] === name)));
    }
    if (kind === 'red') return ['not red', 'red'].map((name, i) => option(name, [i ? VERSIONS - 1 : 0], copies.every((c) => isRed(c) === Boolean(i))));
    const level = sides().reduce((sum, s) => sum + levelOf(person.genome, s, places), 0) / sides().length;
    return ['lowest', 'low', 'high', 'highest'].map((name, i) => option(name, versionsAt(i / 3, places), Math.round(level * 3) === i));
  }

  /** The options stay in place while only their pictures change, so nothing flickers. */
  let listed = '';
  function renderOptions(): void {
    const options = optionsOf();
    const box = $('options');
    const key = `${current} ${chosen} ${picked} ${sides()}`;
    const fresh = key !== listed;
    listed = key;
    if (fresh) {
      box.replaceChildren(
        ...options.map(({ name }, i) => {
          const button = element('button', { type: 'button', title: name }, element('canvas'), element('span', { textContent: name }));
          button.dataset.key = `${chosen} ${i}`;
          return button;
        }),
      );
    }
    // Pictures of the family wait behind these.
    const others = waiting.filter(({ canvas: picture }) => kin.some((place) => place.picture === picture));
    waiting = [];
    const size = Math.round(((box.querySelector('canvas')?.clientWidth ?? 0) || 100) * density());
    const { view } = TOPICS.get(chosen)!;
    [...box.children].forEach((child, i) => {
      const { on, person: who, next } = options[i];
      const button = child as HTMLButtonElement;
      const picture = button.querySelector('canvas')!;
      if (picture.width !== size) picture.width = picture.height = size;
      button.setAttribute('aria-pressed', String(on));
      button.onclick = () => commit(next);
      waiting.push({ canvas: picture, person: who, view });
      if (fresh && on) box.scrollLeft = button.offsetLeft - box.offsetLeft - (box.clientWidth - button.offsetWidth) / 2;
    });
    waiting.push(...others);
    invalidate();
  }

  /** Several weak genes move together. A shape gene has no more or less. */
  const slider = $('slider').querySelector('input')!;
  function renderSlider(): void {
    const { kind, label, places } = block();
    $('slider').classList.toggle('off', kind !== 'amount');
    Object.assign(slider, { min: '0', max: '1', step: String(1 / ((VERSIONS - 1) * places.length)) });
    slider.value = String(sides().reduce((sum, s) => sum + levelOf(person.genome, s, places), 0) / sides().length);
    $('slider').querySelector('span')!.textContent = label;
    readSlider();
  }
  const readSlider = () => ($('slider').querySelector('output')!.textContent = `${Math.round(Number(slider.value) * 100)}%`);
  let before: string | null = null;
  slider.oninput = () => {
    before ??= state();
    family = withVersions(versionsAt(Number(slider.value), block().places));
    people = peopleOf(family);
    refresh();
    renderGenes();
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
  $('both').onchange = () => {
    both = $<HTMLInputElement>('both').checked;
    renderPanel();
  };
  // The map answers in both directions: a place on it shows the part of the face.
  const map = $('map');
  const under = (event: MouseEvent) => {
    const box = map.getBoundingClientRect();
    return traitAt((event.clientX - box.left) / box.width);
  };
  map.onpointermove = (event) => {
    const id = under(event);
    hover(id ? partOf(id) : null, id ? TOPICS.get(id)!.noun : 'spare genes');
  };
  map.onpointerleave = () => hover(null);
  map.onclick = (event) => {
    const id = under(event);
    if (id) choose(id);
  };
  $('same').onclick = () => {
    sameAge = !sameAge;
    renderWall();
  };
  $('recast').onclick = () => commit(replace(recast(family, current, randomSeed())));
  $('reset').onclick = () => commit(replace({ ...family[current], genes: {} }));
  $('all').onclick = () => commit(castFamily(randomSeed()));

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
