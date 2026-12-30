/** The page: a family tree, and where one person's features came from. */

import './style.css';
import { COLORS, flowsOf, grandparentOf, isSilent, mainSource, mixedIn, nameOf, shareOf } from './copies';
import { castFamily, inheritAgain, isGrandchild, isGrandparent, peopleOf, PLACES, rerollPart, rerollStranger, roleOf, SIDES, type Family, type Relative, type Side } from './family';
import { drawGenome, geneAt, meaningOf, sharesOf } from './genome';
import { decode, encode } from './link';
import { redsOf } from '../../../components/portraits/genes';
import { writeGenome } from '../../../components/portraits/genetics';
import type { Part } from '../../../components/portraits/model/mesh';
import { describe, relive, type Person } from '../../../components/portraits/person';
import { DEFAULT_YAW, Studio, type View } from '../../../components/portraits/render';
import { isShape, type GeneTrait } from '../../../components/portraits/traits';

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

/** For screen readers, since a grandparent is known by color. */
const COLOR_NAMES = ['blue', 'green', 'purple', 'yellow'];

/** The family a first visit opens on, as a link holds it. The grandson's nose has a clear history. */
const OPENING = '4=1485ffu=03f61ta~0qrp7rf~1j1fu7l~14s0d99~02rqdd806nah9y~157c59p1phxbfc~1hh6vht1qih8su~1qgc6u902ccllo~1q6oceq1gy13rm~04kkbnd08afvyt=9';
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
  const opened = first ?? decode(OPENING)!;
  let family: Family = opened.family;
  let people = peopleOf(family);
  /** The person that the panel is about. */
  let current = opened.chosen;
  let chosen: GeneTrait = 'nose';
  /** Small screens show either the copies of a feature or the genome. Others have room for both. */
  let genomeOpen = false;
  /** Shows everyone at one age, so that wrinkles and grey hair don't hide what they share. */
  let sameAge = false;
  /** The family as last opened or made, to go back to. */
  let origin = encode(family, current);
  /** Earlier states, with who was chosen, so that undo shows what it changes. */
  const history: { text: string; origin: string }[] = [];

  const genome = document.querySelector<SVGSVGElement>('#genome')!;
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
      const index = tree.findIndex(({ picture }) => picture === next.canvas);
      document.querySelectorAll<HTMLCanvasElement>(`canvas[data-face='${index}']`).forEach(copyFace);
    }
    if (waiting.length) frame = requestAnimationFrame(draw);
  }
  /** Everything a picture depends on, including genes that come from someone else. */
  const portraitKey = (who: Person) => `${writeGenome(who.genome)} ${who.life.age.s}`;

  // The tree

  const tree = PLACES.map((_, index) => {
    const picture = element('canvas');
    const strip = element('i');
    strip.hidden = isGrandparent(index);
    const button = element('button', { type: 'button' }, picture, strip);
    button.onclick = (event) => {
      if (index !== current) return select(index);
      // On the person already chosen, a click on the face chooses a feature. Keys have no place on it.
      const part = event.detail ? partAt(index, picture, event) : null;
      const topic = part && topicOf(part);
      if (topic) choose(topic.id);
    };
    // A grandparent's color frames them, whatever is being followed.
    if (isGrandparent(index)) button.style.setProperty('--own', COLORS[index]);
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
      if (!isGrandparent(index)) strip.replaceChildren(...segments(person));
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

  /** The lines to follow: what the chosen person got, or what they passed on. */
  function followed(index: number, side: Side): { from: number; weight: number }[] {
    const parent = PLACES[index].parents![side];
    if (index === current || parent === current) return flowsOf(people[index], side, chosen);
    if (isGrandparent(current)) return flowsOf(people[index], side, chosen).filter(({ from }) => from === current);
    // What the parents of the chosen person got, as far as it reached them.
    if (!isGrandchild(current) || isGrandchild(index)) return [];
    const onward = SIDES.find((s) => PLACES[current].parents![s] === index)!;
    return flowsOf(people[current], onward, chosen).filter(({ from }) => from === parent);
  }
  /** Draws a line from each parent to each child. The followed ones are as wide as what came down, in the color of who it came from. */
  function renderLines(): void {
    const box = (index: number) => {
      const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = tree[index].button;
      return { x: x + w / 2, top: y, bottom: y + h };
    };
    const gap = box(4).top - box(0).bottom;
    const widthOf = (weight: number) => Math.max(1.5, weight * gap * 0.34);
    const quiet: string[] = [];
    const lit: string[] = [];
    for (const [parent, side] of [[0, 'father'], [1, 'mother'], [2, 'father'], [3, 'mother'], [4, 'father'], [5, 'mother']] as const) {
      const children = PLACES.flatMap(({ parents }, index) => (parents?.[side] === parent ? [{ index, flows: followed(index, side) }] : []));
      // What came from each grandparent runs in a lane of its own.
      const lanes = new Map<number, { width: number; at: number }>();
      for (const { from, weight } of children.flatMap(({ flows }) => flows)) {
        lanes.set(from, { width: Math.max(lanes.get(from)?.width ?? 0, widthOf(weight)), at: 0 });
      }
      let at = -[...lanes.values()].reduce((sum, { width }) => sum + width, 0) / 2;
      for (const [, lane] of [...lanes].sort(([a], [b]) => a - b)) {
        lane.at = at + lane.width / 2;
        at += lane.width;
      }
      const alone = children.filter(({ flows }) => flows.length).length === 1;
      for (const { index, flows } of children) {
        const [from, to] = [box(parent), box(index)];
        const left = side === 'father';
        // The two parents of the grandchildren share a gap, so their lines run at different heights.
        const level = from.bottom + gap * (isGrandchild(index) ? (left ? 0.32 : 0.68) : 0.5);
        const end = to.x + (left ? -1 : 1) * gap * 0.14;
        const path = (shift: number) => `M${from.x + shift} ${from.bottom}V${level + (alone && end > from.x ? -shift : shift)}H${end + shift}V${to.top}`;
        if (!flows.length) quiet.push(`<path d="${path(0)}"/>`);
        for (const { from: source, weight } of flows) lit.push(`<path d="${path(lanes.get(source)!.at)}" stroke="${COLORS[source]}" stroke-width="${widthOf(weight)}"/>`);
      }
    }
    $('lines').innerHTML = `<g class="quiet">${quiet.join('')}</g><g>${lit.join('')}</g>`;
  }
  // Changes

  function render(): void {
    renderTree();
    renderPanel();
  }
  /** Every change passes through here, and can be undone. */
  function commit(next: Family, fresh = false): void {
    history.push({ text: state(), origin });
    if (history.length > 200) history.shift();
    family = next;
    people = peopleOf(family);
    if (fresh) origin = state();
    save();
    render();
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
    $('name').textContent = `${role(current)}, ${person.life.age.s}`;
    for (const id of ['new', 'part']) $(id).hidden = !isGrandparent(current);
    $('again').hidden = isGrandparent(current);
    const group = groupOf(chosen);
    $('groups').replaceChildren(...GROUPS.map((g) => tab(g.title, g === group, `group ${g.title}`, () => {
      genomeOpen = false;
      choose(g.topics[0].id);
    })), tab('Genome', genomeOpen, 'group Genome', () => {
      genomeOpen = true;
      render();
    }));
    $('panel').classList.toggle('genome-open', genomeOpen);
    $('traits').replaceChildren(...group.topics.map(({ id, tab: text }) => tab(text, id === chosen, `trait ${id}`, () => choose(id))));
    $('copies').replaceChildren(...SIDES.map(isGrandparent(current) ? carried : inherited));
    renderBar();
    $('remark').textContent = remark();
    // It takes the room that the rest leaves.
    renderGenome();
    $<HTMLButtonElement>('undo').disabled = history.length === 0;
    $<HTMLButtonElement>('reset').disabled = encode(family, 0) === encode(decode(origin)!.family, 0);
    if (focused) document.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  }

  /** The parts of a feature, as wide as they count and in the color of who they came from. */
  function segments(person: Relative): HTMLElement[] {
    return SIDES.flatMap((side) =>
      flowsOf(person, side, chosen).map(({ from, weight }) => {
        const part = element('span');
        part.style.cssText = `flex-grow:${weight};background:${COLORS[from]}`;
        part.dataset.percent = `${Math.round(weight * 100)}%`;
        return part;
      }),
    );
  }
  function renderBar(): void {
    const person = people[current];
    const shares = SIDES.map((side) => shareOf(person, side, chosen));
    const parts = segments(person);
    const summed = shares[0] === null;
    // Two percentages always add up to 100 and have an end of the bar each. More of them need room of their own.
    if (!summed) parts[1].dataset.percent = `${100 - Math.round(shares[0]! * 100)}%`;
    $('bar').replaceChildren(...parts);
    $('bar').classList.toggle('summed', summed);
    $('bar').setAttribute('aria-label', parts.map((part) => part.dataset.percent).join(' and '));
    $('measure').textContent = summed ? 'Share of the genes' : 'How much shows';
  }

  function renderGenome(): void {
    const { clientWidth: width, clientHeight: height } = genome;
    if (!width || !height) return;
    const person = people[current];
    genome.setAttribute('viewBox', `0 0 ${width} ${height}`);
    genome.innerHTML = drawGenome(person, chosen, width, height);
    const shares = sharesOf(person).flatMap((share, index) => (share ? [`${Math.round(share * 100)}% from the ${COLOR_NAMES[index]} ${role(index).toLowerCase()}`] : []));
    genome.setAttribute('aria-label', `Genome, ten pairs of chromosomes: ${shares.join(', ')}`);
  }
  const geneUnder = (event: MouseEvent) => {
    const box = genome.getBoundingClientRect();
    return geneAt(people[current], event.clientX - box.left, event.clientY - box.top, box.width, box.height);
  };
  genome.addEventListener('click', (event) => {
    const gene = geneUnder(event);
    if (gene) choose(gene.id);
  });
  genome.addEventListener('pointermove', (event) => {
    const gene = geneUnder(event);
    genome.style.cursor = gene ? 'pointer' : '';
    $('gene').textContent = gene && event.pointerType === 'mouse' ? `${TOPICS.get(gene.id)!.noun}: ${meaningOf(people[current], gene)}` : '';
  });
  genome.addEventListener('pointerleave', () => ($('gene').textContent = ''));

  /** A small copy of someone's portrait in the tree, ringed in their color if they are a grandparent. */
  function face(index: number): HTMLCanvasElement {
    const canvas = element('canvas', { className: 'face', width: 176, height: 176, title: role(index) });
    canvas.dataset.face = String(index);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', role(index));
    if (isGrandparent(index)) canvas.style.setProperty('--own', COLORS[index]);
    copyFace(canvas);
    return canvas;
  }
  function copyFace(canvas: HTMLCanvasElement): void {
    const { picture } = tree[Number(canvas.dataset.face)];
    const size = Math.min(picture.width, picture.height) * 0.86;
    canvas.getContext('2d')!.drawImage(picture, picture.width * 0.49 - size / 2, picture.height * 0.49 - size / 2, size, size, 0, 0, canvas.width, canvas.height);
  }

  const his = () => (people[current].body.male ? 'his' : 'her');

  /** What one parent passed on, and whose it was. */
  function inherited(side: Side): HTMLElement {
    const person = people[current];
    const source = mainSource(person, side, chosen);
    const name = element('b', { textContent: nameOf(person, side, chosen) });
    if (source === null) return element('section', {}, name, element('p', { textContent: `The main gene is on the X. From ${his()} father he got a Y.` }));
    const owner = grandparentOf(source);
    const whose = isGrandchild(current) ? `${his()} ${side}’s ${people[owner].body.male ? 'father' : 'mother'}` : `${his()} ${side}`;
    const section = element('section', {}, face(owner), name, element('p', { textContent: `from ${whose}` }));
    // A strand can switch between the two grandparents in the middle of a feature.
    if (isGrandchild(current) && mixedIn(person, side, chosen, source, (a, b) => grandparentOf(a) !== grandparentOf(b)) > 0.2) {
      const { parents } = PLACES[PLACES[current].parents![side]];
      const other = SIDES.map((s) => parents![s]).find((index) => index !== owner)!;
      section.append(element('p', { className: 'also' }, element('span', { textContent: isShape(chosen) ? 'details from' : 'also from' }), face(other)));
    }
    return section;
  }

  /** One of the two copies of a grandparent, and who has it now. */
  function carried(side: Side): HTMLElement {
    const source = 2 * current + (side === 'father' ? 1 : 0);
    const name = element('b', { textContent: nameOf(people[current], side, chosen) });
    if (isSilent(people[current], side, chosen)) return element('section', {}, name, element('p', { textContent: 'The main gene is on the X. A man has only one.' }));
    const reached = people.flatMap((person, index) => (!isGrandparent(index) && SIDES.some((s) => mainSource(person, s, chosen) === source) ? [index] : []));
    const heirs = element('div', { className: 'heirs' }, ...reached.map(face));
    return element('section', {}, name, element('p', { textContent: reached.length ? 'went to' : 'went to no one' }), heirs);
  }

  function remark(): string {
    const { body, genome, life } = people[current];
    if (chosen === 'beardGrowth' && !body.male) return 'She carries these genes, but they show only in men.';
    if (chosen === 'beardGrowth' && life.age.s < 26 && !sameAge) return 'His beard is still growing in.';
    if (chosen === 'hairLoss' && !body.male) return 'Women carry these genes, but they show much less.';
    if (chosen === 'hairColor' && redsOf(genome) === 1) return 'One red copy shows only in a beard. Red hair takes two.';
    if (chosen === 'freckles' && body.tone > 0.45) return 'Dark skin hides freckles.';
    if ((chosen === 'hairLoss' || chosen === 'greying') && life.age.s < 40) return 'It will show later in life.';
    return '';
  }

  // Actions

  $('new').onclick = () => commit(rerollStranger(family, current, randomSeed()));
  $('part').onclick = () => commit(rerollPart(family, current, randomSeed()));
  $('again').onclick = () => commit(inheritAgain(family, current, randomSeed()));
  $('all').onclick = () => commit(castFamily(randomSeed()), true);
  $('same').onclick = () => {
    sameAge = !sameAge;
    render();
  };
  $('reset').onclick = () => commit(decode(origin)!.family);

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
  new ResizeObserver(() => requestAnimationFrame(renderGenome)).observe(genome);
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
