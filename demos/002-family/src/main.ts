/** The page: a family tree, and where one person's features came from. */

import './style.css';
import { COLORS, grandparentOf, isSilent, mainSource, mixedIn, nameOf, paint, piecesOf, shareOf } from './copies';
import { castFamily, isGrandchild, isGrandparent, peopleOf, PLACES, rerollFeature, rerollHalves, rerollStranger, roleOf, SIDES, type Family, type Relative, type Side } from './family';
import { decode, encode } from './link';
import { redsOf } from '../../../components/portraits/genes';
import { writeGenome } from '../../../components/portraits/genetics';
import type { Part } from '../../../components/portraits/model/mesh';
import { describe, relive, type Person } from '../../../components/portraits/person';
import { DEFAULT_YAW, Studio, type View } from '../../../components/portraits/render';
import type { GeneTrait } from '../../../components/portraits/traits';

/** Room for tall hair above. */
const RELATIVE: View = { center: [0, 0.02, 0], reach: 1.55, yaw: DEFAULT_YAW };

/** What can be followed: its name on the tab and in a sentence. */
interface Topic {
  id: GeneTrait;
  tab: string;
  noun: string;
}
const topic = (id: GeneTrait, tab: string, noun = tab.toLowerCase()): Topic => ({ id, tab, noun });

const GROUPS: readonly { title: string; topics: readonly Topic[] }[] = [
  { title: 'Shape', topics: [topic('head', 'Head'), topic('jaw', 'Jaw'), topic('cheeks', 'Cheeks'), topic('ears', 'Ears'), topic('frame', 'Frame')] },
  { title: 'Features', topics: [topic('brow', 'Brow'), topic('eyes', 'Eyes'), topic('eyeColor', 'Eye color'), topic('nose', 'Nose'), topic('mouth', 'Mouth')] },
  { title: 'Skin', topics: [topic('skinTone', 'Tone', 'skin tone'), topic('undertone', 'Undertone'), topic('freckles', 'Freckles')] },
  {
    title: 'Hair',
    topics: [
      topic('hairColor', 'Color', 'hair color'), topic('hairTexture', 'Texture', 'hair texture'), topic('hairline', 'Line', 'hairline'),
      topic('hairLoss', 'Loss', 'hair loss'), topic('greying', 'Grey', 'greying'), topic('beardGrowth', 'Beard', 'beard growth'),
    ],
  },
];
const TOPICS = new Map(GROUPS.flatMap(({ topics }) => topics).map((t) => [t.id, t]));
const groupOf = (id: GeneTrait) => GROUPS.find(({ topics }) => topics.some((t) => t.id === id))!;
/** The feature that a part of the picture belongs to. Scars and lines of age have no genes. */
const FEATURE: Partial<Record<Part, GeneTrait>> = { skin: 'freckles', build: 'frame', hair: 'hairColor', beard: 'beardGrowth' };
const topicOf = (part: Part): Topic | undefined => TOPICS.get(FEATURE[part] ?? (part as GeneTrait));

/** The family a first visit opens on, and a grandson whose nose has a clear history. */
const OPENING = 13;
const OPENING_PERSON = 9;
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
const list = (words: string[]) => new Intl.ListFormat('en').format(words);

function start(studio: Studio): void {
  const first = decode(location.hash);
  let family: Family = first?.family ?? castFamily(OPENING);
  let people = peopleOf(family);
  /** The person that the panel is about. */
  let current = first?.chosen ?? OPENING_PERSON;
  let chosen: GeneTrait = 'nose';
  /** Shows everyone at one age, so that wrinkles and grey hair don't hide what they share. */
  let sameAge = false;
  /** The family as last opened or made, to go back to. */
  let origin = encode(family, current);
  /** Earlier states, with who was chosen, so that undo shows what it changes. */
  const history: { text: string; origin: string }[] = [];

  const state = () => encode(family, current);
  const save = () => window.history.replaceState(null, '', `#${state()}`);
  const shown = (who: Relative): Person => (sameAge ? relive(who, { age: { v: 0, s: SAME_AGE } }) : who);
  const role = (index: number) => roleOf(index, people[index]);
  const noun = () => TOPICS.get(chosen)!.noun;

  // Pictures are drawn a few per frame.

  let frame = 0;
  let waiting: { canvas: HTMLCanvasElement; person: Person }[] = [];
  /** A picture that is drawn again before its turn only needs the newest version. */
  function queue(canvas: HTMLCanvasElement, person: Person): void {
    waiting = waiting.filter((next) => next.canvas !== canvas);
    waiting.push({ canvas, person });
    frame ||= requestAnimationFrame(draw);
  }
  function draw(): void {
    frame = 0;
    const until = performance.now() + 14;
    while (waiting.length && performance.now() < until) {
      const next = waiting.shift()!;
      const sitter = studio.sitter(next.person);
      studio.picture(sitter, RELATIVE, next.canvas);
      sitter.dispose();
    }
    if (waiting.length) frame = requestAnimationFrame(draw);
  }
  /** Everything a picture depends on, including genes that come from someone else. */
  const portraitKey = (who: Person) => `${writeGenome(who.genome)} ${who.life.age.s}`;

  // The tree

  const tree = PLACES.map((_, index) => {
    const picture = element('canvas');
    const strip = element('i');
    const button = element('button', { type: 'button' }, picture, strip);
    button.onclick = (event) => {
      if (index !== current) return select(index);
      // On the person already chosen, a click on the face chooses a feature. Keys have no place on it.
      const part = event.detail ? partAt(index, picture, event) : null;
      const topic = part && topicOf(part);
      if (topic) choose(topic.id);
    };
    $('tree').append(button);
    return { picture, strip, button, drawn: '' };
  });
  function partAt(index: number, picture: HTMLCanvasElement, event: MouseEvent): Part | null {
    const box = picture.getBoundingClientRect();
    const [x, y] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
    const sitter = studio.sitter(shown(people[index]));
    const part = studio.pick(sitter, RELATIVE, box.width / box.height, x * 2 - 1, 1 - y * 2);
    sitter.dispose();
    return part;
  }

  function renderTree(): void {
    tree.forEach((place, index) => {
      const { picture, strip, button } = place;
      const person = people[index];
      strip.style.background = paint(SIDES.flatMap((side) => piecesOf(person, side, chosen)));
      button.setAttribute('aria-pressed', String(index === current));
      const names = SIDES.map((side) => nameOf(person, side, chosen));
      button.setAttribute('aria-label', `${describe(person, role(index))}. Carries ${noun()}: ${names.join(' and ')}.`);

      const who = shown(person);
      const [width, height] = [Math.round(picture.clientWidth * density()), Math.round(picture.clientHeight * density())];
      const key = `${width} ${height} ${portraitKey(who)}`;
      if (key === place.drawn || !width || !height) return;
      place.drawn = key;
      if (picture.width !== width || picture.height !== height) [picture.width, picture.height] = [width, height];
      queue(picture, who);
    });
    renderLines();
    $('same').setAttribute('aria-pressed', String(sameAge));
  }

  /** Whether the line from this parent is on the way of something the chosen person got or passed on. */
  function isFollowed(index: number, side: Side): boolean {
    const source = mainSource(people[index], side, chosen);
    if (source === null) return false;
    if (index === current) return true;
    if (isGrandparent(current)) return grandparentOf(source) === current;
    const { parents } = PLACES[index];
    if (isGrandchild(current)) return !isGrandchild(index) && SIDES.some((s) => PLACES[current].parents![s] === index && mainSource(people[current], s, chosen) === source);
    return parents![side] === current;
  }
  /** Draws a line from each parent to each child. The followed ones are in the color of the copy that came down. */
  function renderLines(): void {
    const box = (index: number) => {
      const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = tree[index].button;
      return { x: x + w / 2, top: y, bottom: y + h };
    };
    const quiet: string[] = [];
    const lit: string[] = [];
    PLACES.forEach(({ parents }, index) => {
      if (!parents) return;
      for (const side of SIDES) {
        const [from, to] = [box(parents[side]), box(index)];
        const left = side === 'father';
        // The two parents of the grandchildren share a gap, so their lines run at different heights.
        const level = isGrandchild(index) ? (left ? 0.34 : 0.66) : 0.5;
        const y = Math.round(from.bottom + (to.top - from.bottom) * level);
        const path = `M${from.x} ${from.bottom}V${y}H${to.x + (left ? -5 : 5)}V${to.top}`;
        if (isFollowed(index, side)) lit.push(`<path d="${path}" stroke="${COLORS[mainSource(people[index], side, chosen)!]}"/>`);
        else quiet.push(`<path d="${path}"/>`);
      }
    });
    $('lines').innerHTML = `<g class="quiet">${quiet.join('')}</g><g class="lit">${lit.join('')}</g>`;
  }
  /** Marks everyone who changed, unless the whole family is new. */
  function flash(earlier: readonly string[]): void {
    const changed = people.map((person, index) => earlier[index] !== portraitKey(person));
    tree.forEach(({ button }, index) => {
      button.classList.remove('changed');
      if (!changed[index] || !changed.includes(false)) return;
      void button.offsetWidth;
      button.classList.add('changed');
    });
  }

  // Changes

  function render(): void {
    renderTree();
    renderPanel();
  }
  /** Every change passes through here, and can be undone. */
  function commit(next: Family, fresh = false): void {
    const earlier = people.map(portraitKey);
    history.push({ text: state(), origin });
    if (history.length > 200) history.shift();
    family = next;
    people = peopleOf(family);
    if (fresh) origin = state();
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
    const [name, age, ...features] = describe(person, role(current)).split(', ');
    $('name').textContent = `${name}, ${age}`;
    $('who').textContent = features.join(', ');
    const group = groupOf(chosen);
    $('groups').replaceChildren(...GROUPS.map((g) => tab(g.title, g === group, `group ${g.title}`, () => choose(g.topics[0].id))));
    $('traits').replaceChildren(...group.topics.map(({ id, tab: text }) => tab(text, id === chosen, `trait ${id}`, () => choose(id))));
    $('summary').textContent = summary();
    $('copies').replaceChildren(...SIDES.map(isGrandparent(current) ? carried : inherited));
    $('remark').textContent = remark();
    $('one').hidden = !isGrandparent(current);
    $('one').textContent = `Reroll ${noun()}`;
    $('whole').textContent = isGrandparent(current) ? 'New stranger' : 'Reroll both halves';
    $<HTMLButtonElement>('undo').disabled = history.length === 0;
    $<HTMLButtonElement>('reset').disabled = encode(family, 0) === encode(decode(origin)!.family, 0);
    if (focused) document.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  }

  const his = () => (people[current].body.male ? 'his' : 'her');
  const His = () => (people[current].body.male ? 'His' : 'Her');

  /** Whose feature this mostly is. */
  function summary(): string {
    const person = people[current];
    const are = /s$/.test(noun()) && chosen !== 'freckles' ? 'are' : 'is';
    const shares = SIDES.map((side) => shareOf(person, side, chosen));
    const names = SIDES.map((side) => nameOf(person, side, chosen));
    if (shares[0] === null) return `${His()} ${noun()} adds up from many genes.`.replace('many genes', chosen === 'hairLoss' || chosen === 'greying' ? 'a few genes' : 'several genes');
    if (names[0] === names[1]) return `Both copies are ${names[0]}, so it shows in full.`;
    const strong = shares[0]! >= 0.5 ? 0 : 1;
    if (shares[strong]! < 0.6) return `${His()} ${noun()} ${are} an even mix of ${names[0]} and ${names[1]}.`;
    if (isGrandparent(current)) return `${His()} ${noun()} ${are} mostly ${names[strong]}. The ${names[1 - strong]} copy is mostly hidden.`;
    const [side, source] = [SIDES[strong], mainSource(person, SIDES[strong], chosen)!];
    // A grandchild's copy is known by whose it was. The parents have it from the person above them.
    const owner = isGrandchild(current) ? `${his()} ${side}’s ${people[grandparentOf(source)].body.male ? 'father' : 'mother'}` : `${his()} ${side}`;
    return `${His()} ${noun()} ${are} mostly from ${owner}.`;
  }

  /** One row: the color of a copy, what it is, and where it came from or went. */
  function row(side: Side, title: string, note: string, action?: Node): HTMLElement {
    const person = people[current];
    const share = shareOf(person, side, chosen);
    const swatch = element('i');
    swatch.style.background = isSilent(person, side, chosen) ? 'none' : paint(piecesOf(person, side, chosen));
    const name = element('b', { textContent: nameOf(person, side, chosen) });
    const shows = element('small', { textContent: share === null ? '' : `shows ${Math.round(share * 100)}%` });
    const top = element('p', { className: 'title' }, element('span', { textContent: title }));
    if (action) top.append(action);
    return element('section', {}, top, element('p', { className: 'copy' }, swatch, name, shows), element('p', { className: 'note', textContent: note }));
  }

  /** What one parent passed on. */
  function inherited(side: Side): HTMLElement {
    const person = people[current];
    const source = mainSource(person, side, chosen);
    const reroll = element('button', { type: 'button', textContent: 'Reroll', title: `Chance decides again what ${his()} ${side} passed on`, onclick: () => commit(rerollHalves(family, current, [side], randomSeed())) });
    reroll.dataset.key = `reroll ${side}`;
    reroll.setAttribute('aria-label', `Reroll what came from ${his()} ${side}`);
    let note = 'The main gene is on the X. From his father he got a Y.';
    if (source !== null) {
      const parent = PLACES[current].parents![side];
      // The parents choose between two copies of one person, and the grandchildren between two people.
      const apart = isGrandchild(current) ? (a: number, b: number) => grandparentOf(a) !== grandparentOf(b) : (a: number, b: number) => a !== b;
      const mixed = mixedIn(person, side, chosen, source, apart) > 0.2;
      if (isGrandchild(current)) {
        const [whose, other] = people[grandparentOf(source)].body.male ? ['grandfather', 'grandmother'] : ['grandmother', 'grandfather'];
        note = `From the ${whose}${mixed ? `, with parts from the ${other}` : ''}.`;
      } else {
        const [a, b] = SIDES.map((s) => nameOf(people[parent], s, chosen));
        const theirs = side === 'father' ? 'his' : 'her';
        note = a === b ? `Both of ${theirs} copies are ${a}.` : `${side === 'father' ? 'He' : 'She'} also carries ${nameOf(person, side, chosen) === a ? b : a}${mixed ? ', and passed on parts of it' : ''}.`;
      }
    }
    return row(side, `From ${his()} ${side}`, note, reroll);
  }

  /** One of the two copies of a grandparent, and who has it now. */
  function carried(side: Side, i: number): HTMLElement {
    const source = 2 * current + (side === 'father' ? 1 : 0);
    if (isSilent(people[current], side, chosen)) return row(side, i ? 'Second copy' : 'First copy', 'The main gene is on the X. A man has only one.');
    const reached = people.flatMap((person, index) => (!isGrandparent(index) && SIDES.some((s) => mainSource(person, s, chosen) === source) ? [index] : []));
    const count = (word: string) => {
      const n = reached.filter((index) => isGrandchild(index) && role(index) === word).length;
      const all = people.filter((_, index) => isGrandchild(index) && role(index) === word).length;
      const name = word.toLowerCase();
      if (!n) return [];
      if (n === all) return [n === 1 ? `the ${name}` : n === 2 ? `both ${name}s` : `all ${name}s`];
      return [n === 1 ? `a ${name}` : `${['', '', 'two', 'three'][n]} ${name}s`];
    };
    const names = [...reached.filter((index) => !isGrandchild(index)).map((index) => `the ${role(index).toLowerCase()}`), ...count('Son'), ...count('Daughter')];
    return row(side, i ? 'Second copy' : 'First copy', names.length ? `Went to ${list(names)}.` : 'Went to no one.');
  }

  function remark(): string {
    const { body, genome, life } = people[current];
    if (chosen === 'beardGrowth' && !body.male) return 'She carries these genes, but they show only in men.';
    if (chosen === 'hairLoss' && !body.male) return 'Women carry these genes, but they show much less.';
    if (chosen === 'hairColor' && redsOf(genome) === 1) return 'One red copy shows only in a beard. Red hair takes two.';
    if (chosen === 'freckles' && body.tone > 0.45) return 'Dark skin hides freckles.';
    if ((chosen === 'hairLoss' || chosen === 'greying') && life.age.s < 40) return 'It will show later in life.';
    return '';
  }

  // Actions

  $('one').onclick = () => commit(rerollFeature(family, current, chosen, randomSeed()));
  $('whole').onclick = () => commit(isGrandparent(current) ? rerollStranger(family, current, randomSeed()) : rerollHalves(family, current, SIDES, randomSeed()));
  $('all').onclick = () => commit(castFamily(randomSeed()), true);
  $('same').onclick = () => {
    sameAge = !sameAge;
    render();
  };
  $('reset').onclick = () => commit(decode(origin)!.family);

  function restore(text: string): void {
    const past = decode(text);
    if (!past) return;
    const earlier = people.map(portraitKey);
    ({ family, chosen: current } = past);
    people = peopleOf(family);
    save();
    render();
    flash(earlier);
  }
  function undo(): void {
    const last = history.pop();
    if (!last) return;
    origin = last.origin;
    restore(last.text);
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
    const next = decode(location.hash);
    if (!next) return save();
    const from = state();
    if (location.hash.slice(1) === from) return;
    history.push({ text: from, origin });
    origin = encode(next.family, next.chosen);
    restore(location.hash);
  });

  render();
  // Filling the panel can resize the tree again, so wait for the next frame.
  new ResizeObserver(() => requestAnimationFrame(renderTree)).observe($('tree'));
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
