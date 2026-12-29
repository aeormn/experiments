/** The page: a family, and the copies that one person in it carries or inherits. */

import './style.css';
import { carriers, COLORS, nameOf, paint, shareOf, sourcesOf } from './copies';
import { castFamily, isOriginal, mostOf, original, peopleOf, PLACES, recast, SIDES, withLook, withPassed, withShape, type Family, type Relative, type Side } from './family';
import { decode, encode } from './link';
import { redsOf } from '../../../components/portraits/genes';
import { VERSIONS, writeGenome } from '../../../components/portraits/genetics';
import type { Part } from '../../../components/portraits/model/mesh';
import { describe, relive, revealing, type Person } from '../../../components/portraits/person';
import { DEFAULT_YAW, PORTRAIT, Studio, type View } from '../../../components/portraits/render';
import { GENE_TRAITS, isShape, scale, shapeName, type GeneTrait } from '../../../components/portraits/traits';

const view = (center: View['center'], reach: number, yaw = DEFAULT_YAW): View => ({ center, reach, yaw });
const HEADSHOT = view([0, 0, 0], 1.5);
/** In the family, with room for tall hair above and names below. */
const RELATIVE = view([0, 0.02, 0], 1.6);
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

/** The family a first visit opens on. */
const OPENING = 12;
/** Everyone's age while the family is compared. */
const SAME_AGE = 30;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const element = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Node[]) => {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
};
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const density = () => Math.min(2, window.devicePixelRatio || 1);

function start(studio: Studio): void {
  const first = decode(location.hash);
  let family: Family = first?.family ?? castFamily(OPENING);
  let people = peopleOf(family);
  /** The person that the panel is about. */
  let current = first?.chosen ?? 0;
  let chosen: GeneTrait = 'nose';
  /** Which copy of a grandparent the panel changes. */
  let side: Side = 'mother';
  /** Shows everyone at one age, so that wrinkles and grey hair don't hide what they share. */
  let sameAge = false;
  /** Earlier states, with who was chosen, so that undo shows what it changes. */
  const history: string[] = [];

  const state = () => encode(family, current);
  const save = () => window.history.replaceState(null, '', `#${state()}`);
  const shown = (who: Relative): Person => (sameAge ? relive(who, { age: { v: 0, s: SAME_AGE } }) : who);
  const parentsOf = (index: number) => PLACES[index].parents;

  // Pictures are drawn a few per frame, so that sliders stay smooth.

  let frame = 0;
  let waiting: { canvas: HTMLCanvasElement; person: Person; view: View }[] = [];
  /** A picture that is drawn again before its turn only needs the newest version. */
  function queue(canvas: HTMLCanvasElement, person: Person, view: View): void {
    waiting = waiting.filter((next) => next.canvas !== canvas && next.canvas.isConnected);
    waiting.push({ canvas, person, view });
    frame ||= requestAnimationFrame(draw);
  }
  function draw(): void {
    frame = 0;
    const until = performance.now() + 14;
    while (waiting.length && performance.now() < until) {
      const next = waiting.shift()!;
      const sitter = studio.sitter(next.person);
      studio.picture(sitter, next.view, next.canvas);
      sitter.dispose();
    }
    if (waiting.length) frame = requestAnimationFrame(draw);
  }
  /** Everything a picture depends on, including genes that come from someone else. */
  const portraitKey = (who: Person) => `${writeGenome(who.genome)} ${JSON.stringify(who.life)}`;

  // The family

  const wall = PLACES.map((_, index) => {
    const picture = element('canvas');
    const copies = SIDES.map(() => element('span', {}, element('i'), element('b')));
    const button = element('button', { type: 'button' }, picture, element('div', { className: 'copies' }, ...copies));
    button.onclick = (event) => {
      if (index !== current) return select(index);
      // On the person already chosen, a click on the face chooses a feature. Keys have no place on it.
      const part = event.detail ? partAt(index, picture, event) : null;
      const topic = part && topicOf(part);
      if (topic) choose(topic.id);
    };
    $('wall').append(button);
    return { picture, button, copies, drawn: '' };
  });
  function partAt(index: number, picture: HTMLCanvasElement, event: MouseEvent): Part | null {
    const box = picture.getBoundingClientRect();
    const [x, y] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
    const sitter = studio.sitter(shown(people[index]));
    const part = studio.pick(sitter, RELATIVE, box.width / box.height, x * 2 - 1, 1 - y * 2);
    sitter.dispose();
    return part;
  }

  /** The copies that light up: the chosen one of a grandparent, or both that a descendant got. */
  function followed(): Set<number> {
    const sides = parentsOf(current) ? SIDES : [side];
    return new Set(sides.flatMap((s) => sourcesOf(people[current], s, chosen)));
  }

  function renderWall(): void {
    const sources = followed();
    wall.forEach((place, index) => {
      const { picture, button, copies } = place;
      const person = people[index];
      const names = SIDES.map((s) => nameOf(person, s, chosen));
      copies.forEach((copy, i) => {
        const from = sourcesOf(person, SIDES[i], chosen);
        copy.style.setProperty('--paint', paint(from));
        copy.classList.toggle('followed', from.some((source) => sources.has(source)));
        copy.querySelector('b')!.textContent = names[i];
      });
      button.setAttribute('aria-pressed', String(index === current));
      button.setAttribute('aria-label', `${describe(person, PLACES[index].role)}. Carries ${TOPICS.get(chosen)!.noun}: ${names.join(' and ')}.`);

      const who = shown(person);
      const [width, height] = [Math.round(picture.clientWidth * density()), Math.round(picture.clientHeight * density())];
      const key = `${width} ${height} ${portraitKey(who)}`;
      if (key === place.drawn || !width || !height) return;
      place.drawn = key;
      if (picture.width !== width || picture.height !== height) [picture.width, picture.height] = [width, height];
      queue(picture, who, RELATIVE);
    });
    $('same').setAttribute('aria-pressed', String(sameAge));
  }
  /** Marks everyone who changed, unless the whole family is new. */
  function flash(earlier: readonly string[]): void {
    const changed = people.map((person, index) => earlier[index] !== portraitKey(person));
    wall.forEach(({ button }, index) => {
      button.classList.remove('changed');
      if (!changed[index] || !changed.includes(false)) return;
      void button.offsetWidth;
      button.classList.add('changed');
    });
  }

  // Changes

  function render(): void {
    renderWall();
    renderPanel();
  }
  /** Every change passes through here, and can be undone. */
  function commit(next: Family, before = state()): void {
    const earlier = (before === state() ? people : peopleOf(decode(before)!.family)).map(portraitKey);
    family = next;
    people = peopleOf(family);
    if (state() !== before) history.push(before);
    if (history.length > 200) history.shift();
    save();
    render();
    flash(earlier);
  }
  function select(index: number): void {
    current = index;
    save();
    render();
  }
  function choose(id: GeneTrait): void {
    chosen = id;
    render();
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
    const person = people[current];
    const { role, parents } = PLACES[current];
    const [name, age, ...features] = describe(person, role).split(', ');
    $('name').textContent = `${name}, ${age}`;
    $('who').textContent = features.join(', ');
    const group = groupOf(chosen);
    $('groups').replaceChildren(...GROUPS.map((g) => tab(g.title, g === group, `group ${g.title}`, () => choose(g.topics[0].id))));
    $('traits').replaceChildren(...group.topics.map(({ id, tab: text }) => tab(text, id === chosen, `trait ${id}`, () => choose(id))));
    $('recast').title = parents ? 'Another child of the same parents' : 'Another stranger. Their descendants change too';
    $<HTMLButtonElement>('undo').disabled = history.length === 0;
    $<HTMLButtonElement>('reset').disabled = isOriginal(family[current]);
    renderEditor();
    $('about').textContent = explain();
    if (focused) document.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  }

  /** What becomes of the chosen copy, and why the pictures may differ from the person. */
  function explain(): string {
    const person = people[current];
    const { male } = person.life;
    const words: string[] = [];
    if (!parentsOf(current)) {
      const reached = carriers(people, followed(), chosen).filter((i) => i !== current);
      const parent = current < 2 ? 'father' : 'mother';
      const children = (role: string) => {
        const count = reached.filter((i) => PLACES[i].role === role).length;
        return count === 2 ? [`both ${role.toLowerCase()}s`] : count ? [`a ${role.toLowerCase()}`] : [];
      };
      const below = [...children('Son'), ...children('Daughter')];
      if (!reached.length) words.push(`None of ${male ? 'his' : 'her'} descendants inherited this copy. To pass it on, choose the ${parent}.`);
      else if (!below.length) words.push(`The ${parent} inherited this copy, but none of the children did.`);
      else words.push(`Inherited by ${new Intl.ListFormat('en').format([`the ${parent}`, ...below])}.`);
    }
    if (chosen === 'hairColor' && redsOf(person.genome) === 1) words.push('One red copy shows only in a beard. Hair takes two.');
    const age = isShape(chosen) ? undefined : scale(chosen).age;
    if (chosen === 'beardGrowth' && !male) words.push(`Shows only in men, so it is pictured on a man of ${age}.`);
    else if (age !== undefined && age !== shown(person).life.age.s) words.push(`Pictured at ${age}, when it shows.`);
    return words.join(' ');
  }

  /** One picture to choose: a version for a grandparent, or a copy for a descendant. */
  interface Card {
    name: string;
    on: boolean;
    next: Family;
    /** The colors of the copy, and whose it was. */
    sources?: readonly number[];
    owner?: string;
  }
  function versions(): Card[] {
    const now = nameOf(people[current], side, chosen);
    const id = chosen;
    if (!isShape(id)) return scale(id).looks.map((look) => ({ name: look.name, on: look.name === now, next: withLook(family, current, side, people[current].genome, look) }));
    // Every version without a design is plain, so one of them stands for all.
    const names = Array.from({ length: VERSIONS }, (_, v) => shapeName(id, v));
    return [...new Set(names)].map((name) => ({ name, on: name === now, next: withShape(family, current, side, id, names.indexOf(name)) }));
  }
  const passedBy = (from: Side): number => {
    const slot = family[current];
    return 'passed' in slot ? slot.passed[from][GENE_TRAITS.indexOf(chosen)] : 0;
  };
  /** The two copies that a parent carries. */
  function copiesOf(from: Side): Card[] {
    const parent = parentsOf(current)![from === 'mother' ? 0 : 1];
    return SIDES.map((s, value) => {
      // The oldest copies came from people who aren't here.
      const older = parentsOf(parent)?.[value];
      return {
        name: nameOf(people[parent], s, chosen),
        on: passedBy(from) === value,
        next: withPassed(family, current, from, chosen, value),
        sources: sourcesOf(people[parent], s, chosen),
        owner: older === undefined ? '' : PLACES[older].role,
      };
    });
  }

  /** The controls stay in place while only their pictures change, so nothing flickers. */
  let built = '';
  function renderEditor(): void {
    const editor = $('editor');
    const parents = parentsOf(current);
    const key = parents ? `${current} ${chosen}` : `${current} ${chosen} ${side}`;
    const fresh = key !== built;
    built = key;
    if (!parents) {
      if (fresh) {
        const tabs = SIDES.map((s) => {
          const button = element('button', { type: 'button', onclick: () => ((side = s), render()) }, element('i'), element('b'), element('small'));
          button.dataset.key = `copy ${s}`;
          return button;
        });
        editor.replaceChildren(element('div', { className: 'pair' }, ...tabs), element('div', { className: 'cards many' }));
      }
      editor.querySelectorAll<HTMLButtonElement>('.pair button').forEach((button, i) => {
        const share = shareOf(people[current], SIDES[i], chosen);
        button.style.setProperty('--paint', COLORS[2 * current + i]);
        button.setAttribute('aria-pressed', String(SIDES[i] === side));
        button.querySelector('b')!.textContent = nameOf(people[current], SIDES[i], chosen);
        button.querySelector('small')!.textContent = share === null ? '' : `shows ${share}%`;
      });
      renderCards(editor.querySelector('.cards')!, versions(), 'version', fresh);
      return;
    }
    const his = people[current].life.male ? 'his' : 'her';
    if (fresh) {
      editor.replaceChildren(
        ...SIDES.map((from) => {
          const title = element('p', {}, element('span', { textContent: `From ${his} ${from}` }), element('small'));
          const box = element('section', { className: 'parent' }, title);
          box.append(chosen === 'skinTone' ? blend(from) : element('div', { className: 'cards' }));
          return box;
        }),
      );
    }
    editor.querySelectorAll<HTMLElement>('.parent').forEach((box, i) => {
      const from = SIDES[i];
      const share = shareOf(people[current], from, chosen);
      box.querySelector('small')!.textContent = share === null ? '' : `shows ${share}%`;
      if (chosen !== 'skinTone') return renderCards(box.querySelector('.cards')!, copiesOf(from), from, fresh);
      const slider = box.querySelector('input')!;
      slider.value = String(passedBy(from));
      copiesOf(from).forEach(({ name, sources, owner }, end) => {
        const label = box.querySelectorAll<HTMLElement>('.end')[end];
        label.style.setProperty('--paint', paint(sources!));
        label.querySelector('b')!.textContent = name;
        label.querySelector('small')!.textContent = owner!;
      });
      slider.setAttribute('aria-valuetext', `${slider.value} of ${slider.max} genes from the father of ${his} ${from}`);
    });
  }

  function renderCards(box: HTMLElement, cards: readonly Card[], kind: string, fresh: boolean): void {
    if (fresh) {
      box.replaceChildren(
        ...cards.map((_, i) => {
          const button = element('button', { type: 'button' }, element('canvas'), element('b'), element('small'));
          button.dataset.key = `${kind} ${i}`;
          return button;
        }),
      );
    }
    const { view } = TOPICS.get(chosen)!;
    const size = Math.round((box.querySelector('canvas')!.clientWidth || 100) * density());
    [...box.children].forEach((child, i) => {
      const { name, on, next, sources, owner } = cards[i];
      const button = child as HTMLButtonElement;
      const picture = button.querySelector('canvas')!;
      if (picture.width !== size) picture.width = picture.height = size;
      button.title = name;
      button.querySelector('b')!.textContent = name;
      button.querySelector('small')!.textContent = owner ?? '';
      button.classList.toggle('copy', sources !== undefined);
      if (sources) button.style.setProperty('--paint', paint(sources));
      button.setAttribute('aria-pressed', String(on));
      button.onclick = () => commit(next);
      const who = shown(peopleOf(next)[current]);
      const age = isShape(chosen) ? undefined : scale(chosen).age;
      queue(picture, age === undefined ? who : revealing(who, chosen, age), view);
      if (fresh && on) box.scrollLeft = button.offsetLeft - box.offsetLeft - (box.clientWidth - button.offsetWidth) / 2;
    });
  }

  /** Many genes add up to the tone of the skin, so a parent can pass on some of each. */
  function blend(from: Side): HTMLElement {
    const slider = element('input', { type: 'range', min: '0', max: String(mostOf(chosen)), step: '1' });
    slider.dataset.key = `blend ${from}`;
    slider.setAttribute('aria-label', `Skin tone from the ${from}`);
    let before: string | null = null;
    slider.oninput = () => {
      before ??= state();
      family = withPassed(family, current, from, 'skinTone', Number(slider.value));
      people = peopleOf(family);
      renderWall();
    };
    // One undo step for the whole drag.
    slider.onchange = () => {
      if (before === null) return;
      const start = before;
      before = null;
      commit(family, start);
    };
    const end = () => element('span', { className: 'end' }, element('i'), element('b'), element('small'));
    return element('div', { className: 'blend' }, slider, end(), end());
  }

  // Actions

  $('same').onclick = () => {
    sameAge = !sameAge;
    render();
  };
  $('all').onclick = () => commit(castFamily(randomSeed()));
  $('recast').onclick = () => {
    const slot = recast(family, current, randomSeed());
    commit(family.map((old, i) => (i === current ? slot : old)));
  };
  $('reset').onclick = () => commit(family.map((old, i) => (i === current ? original(old) : old)));

  function restore(text: string): void {
    const past = decode(text);
    if (!past) return;
    ({ family, chosen: current } = past);
    people = peopleOf(family);
    save();
    render();
  }
  function undo(): void {
    const last = history.pop();
    if (last) restore(last);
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
    if (!decode(location.hash)) return save();
    const from = state();
    if (location.hash.slice(1) !== from) history.push(from);
    restore(location.hash);
  });

  render();
  // Filling the panel can resize the wall again, so wait for the next frame.
  new ResizeObserver(() => requestAnimationFrame(render)).observe($('wall'));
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

const studio = open(document.createElement('canvas'));
if (studio) start(studio);
else document.body.replaceChildren(element('p', { id: 'failure', textContent: 'These portraits are drawn with WebGL, which this browser has turned off or does not support.' }));
