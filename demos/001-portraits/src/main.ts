/** The page: four portraits, and a panel that changes the selected one. */

import './style.css';
import { decode, encode } from './link';
import type { Part } from './model/mesh';
import { castFour, MALE, personOf, recast, reroll, type Cast, type Choice, type Person } from './person';
import { DEFAULT_YAW, PORTRAIT, Studio, type Sitter, type View } from './render';
import { FACE_TRAITS, TRAIT_IDS, trait, type TraitId } from './traits';

/** What each part of the face lets you change, and how its options are framed. */
interface Section {
  title: string;
  traits: readonly TraitId[];
  view: View;
}

const view = (center: View['center'], reach: number, yaw = DEFAULT_YAW): View => ({ center, reach, yaw });
const HEADSHOT = view([0, 0, 0], 1.5);

const SECTIONS: Record<Part, Section> = {
  head: { title: 'Head', traits: ['head'], view: HEADSHOT },
  jaw: { title: 'Jaw', traits: ['jaw'], view: view([0, -0.5, 0.35], 1.0) },
  cheeks: { title: 'Cheeks', traits: ['cheeks'], view: view([0, -0.3, 0.35], 0.95) },
  brow: { title: 'Brow', traits: ['brow'], view: view([0, 0.1, 0.6], 0.66) },
  eyes: { title: 'Eyes', traits: ['eyes', 'eyeColor'], view: view([0, 0, 0.6], 0.6) },
  nose: { title: 'Nose', traits: ['nose'], view: view([0, -0.24, 0.6], 0.66) },
  mouth: { title: 'Mouth', traits: ['mouth'], view: view([0, -0.68, 0.6], 0.62) },
  ears: { title: 'Ears', traits: ['ears'], view: view([0.7, -0.08, 0], 0.62, -0.75) },
  build: { title: 'Build', traits: ['build'], view: { ...PORTRAIT, yaw: DEFAULT_YAW } },
  skin: { title: 'Skin', traits: ['skinTone', 'complexion'], view: view([0, -0.15, 0.4], 0.95) },
  hair: { title: 'Hair', traits: ['hair', 'hairTexture', 'hairColor'], view: { ...PORTRAIT, yaw: DEFAULT_YAW } },
  beard: { title: 'Beard', traits: ['beard'], view: view([0, -0.6, 0.35], 1.15) },
  age: { title: 'Age', traits: ['age'], view: HEADSHOT },
  scar: { title: 'Scar', traits: ['scar'], view: view([0.08, -0.22, 0.5], 0.95) },
};
const ORDER = Object.keys(SECTIONS) as Part[];
const available = (part: Part, male: boolean) => part !== 'beard' || male;

/** The faces a first visit opens on. */
const OPENING = 11;
/** Muted features are shown clearly in the options, or they would all look alike. */
const CLEAR = 0.85;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
type Tag = 'button' | 'canvas' | 'div' | 'fieldset' | 'input' | 'label' | 'legend' | 'output' | 'p' | 'span';
const element = <K extends Tag>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Node[]): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
};
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const density = () => Math.min(2, window.devicePixelRatio || 1);

function start(studio: Studio): void {
  let cast: Cast = decode(location.hash) ?? decode(encode(castFour(OPENING)))!;
  let selected = 0;
  let section: Part = 'nose';
  const history: string[] = [];
  const locks = MALE.map(() => new Set<Part>());

  // Portraits

  const portraits = MALE.map((male, index) => {
    const canvas = element('canvas');
    const hint = element('span', { className: 'hint' });
    const button = element('button', { className: 'portrait', type: 'button' }, canvas, hint);
    const portrait = {
      index, male, canvas, hint, button,
      person: null as unknown as Person, built: '', sitter: null as Sitter | null,
      yaw: DEFAULT_YAW, hovered: null as Part | null, stale: true,
    };
    $('wall').append(button);

    let drag: { x: number; yaw: number; moved: boolean } | null = null;
    let dragged = false;
    const partAt = (event: MouseEvent): Part | null => {
      const box = canvas.getBoundingClientRect();
      const [x, y] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
      return portrait.sitter && studio.pick(portrait.sitter, viewOf(portrait), box.width / box.height, x * 2 - 1, 1 - y * 2);
    };
    const hover = (part: Part | null) => {
      if (part === portrait.hovered) return;
      portrait.hovered = part;
      hint.textContent = part ? SECTIONS[part].title : '';
      hint.classList.toggle('on', part !== null);
      invalidate(portrait);
    };
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      drag = { x: event.clientX, yaw: portrait.yaw, moved: false };
      dragged = false;
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove', (event) => {
      if (drag) {
        const distance = event.clientX - drag.x;
        if (Math.abs(distance) > 5) drag.moved = dragged = true;
        if (!drag.moved) return;
        hover(null);
        turn(portrait, drag.yaw + (distance / canvas.clientWidth) * 2.6);
      } else if (index === selected && event.pointerType === 'mouse') {
        hover(partAt(event));
      }
    });
    const release = () => (drag = null);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', () => hover(null));
    button.addEventListener('dblclick', () => turn(portrait, DEFAULT_YAW));
    button.addEventListener('click', (event) => {
      if (dragged && event.detail > 0) return;
      if (index !== selected) return select(index);
      // A click from the keyboard has no position on the face.
      const part = event.detail > 0 ? partAt(event) : null;
      if (part) show(part);
    });
    button.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: -0.15, ArrowRight: 0.15 }[event.key];
      if (!step) return;
      event.preventDefault();
      turn(portrait, portrait.yaw + step);
    });
    return portrait;
  });
  type Portrait = (typeof portraits)[number];

  function viewOf(portrait: Portrait): View {
    return { ...PORTRAIT, yaw: portrait.yaw };
  }

  function turn(portrait: Portrait, yaw: number): void {
    portrait.yaw = Math.min(1.9, Math.max(-1.9, yaw));
    invalidate(portrait);
  }

  // Drawing happens once per frame, and only for what changed.

  let frame = 0;
  function invalidate(portrait?: Portrait): void {
    if (portrait) portrait.stale = true;
    frame ||= requestAnimationFrame(draw);
  }

  /** Small pictures waiting to be drawn, a few per frame so that sliders stay smooth. */
  let waiting: { canvas: HTMLCanvasElement; person: Person; view: View }[] = [];

  function draw(): void {
    frame = 0;
    for (const portrait of portraits) {
      if (!portrait.stale || !portrait.sitter) continue;
      portrait.stale = false;
      studio.draw(portrait.sitter, viewOf(portrait), portrait.canvas, portrait.hovered);
    }
    const until = performance.now() + 14;
    while (waiting.length && performance.now() < until) {
      const { canvas, person, view } = waiting.shift()!;
      const sitter = studio.sitter(person);
      studio.draw(sitter, view, canvas);
      sitter.dispose();
    }
    if (waiting.length) invalidate();
  }

  new ResizeObserver(() => {
    for (const portrait of portraits) {
      const { canvas } = portrait;
      const [width, height] = [Math.round(canvas.clientWidth * density()), Math.round(canvas.clientHeight * density())];
      if (canvas.width === width && canvas.height === height) continue;
      [canvas.width, canvas.height] = [width, height];
      portrait.stale = true;
    }
    // Resizing clears a canvas, so redraw before the browser shows it.
    cancelAnimationFrame(frame);
    draw();
  }).observe($('wall'));

  // State

  /** Rebuilds the people who changed. */
  function refresh(): void {
    for (const portrait of portraits) {
      const key = JSON.stringify(cast[portrait.index]);
      if (key === portrait.built) continue;
      portrait.built = key;
      portrait.person = personOf(cast[portrait.index], portrait.index);
      portrait.sitter?.dispose();
      portrait.sitter = studio.sitter(portrait.person);
      portrait.button.setAttribute('aria-label', describe(portrait.person));
      invalidate(portrait);
    }
    for (const portrait of portraits) portrait.button.setAttribute('aria-pressed', String(portrait.index === selected));
    $('who').textContent = describe(portraits[selected].person);
    $<HTMLButtonElement>('undo').disabled = history.length === 0;
    $<HTMLButtonElement>('reset').disabled = Object.keys(cast[selected].edits).length === 0;
  }

  function save(): void {
    window.history.replaceState(null, '', `#${encode(cast)}`);
  }

  /** Every change passes through here. The link is the state, so both always agree. */
  function commit(next: Cast, before = encode(cast)): void {
    const text = encode(next);
    cast = decode(text)!;
    if (text !== before) history.push(before);
    if (history.length > 200) history.shift();
    save();
    refresh();
    renderPanel();
  }

  const replaceSlot = (slot: Cast[number]) => cast.map((old, i) => (i === selected ? slot : old));
  const withEdits = (edits: Cast[number]['edits']) => {
    const slot = cast[selected];
    return replaceSlot({ ...slot, edits: { ...slot.edits, ...edits } });
  };

  function select(index: number): void {
    selected = index;
    if (!available(section, MALE[index])) section = 'jaw';
    refresh();
    renderPanel();
  }

  function show(part: Part): void {
    if (!available(part, MALE[selected])) return;
    section = part;
    renderPanel();
    $('editor').scrollTop = 0;
  }

  // Panel

  function renderPanel(): void {
    const { person } = portraits[selected];
    const locked = locks[selected];
    const { title, traits, view } = SECTIONS[section];
    waiting = [];

    const focused = (document.activeElement as HTMLElement | null)?.dataset.key;
    $('sections').replaceChildren(
      ...ORDER.filter((part) => available(part, person.male)).map((part) => {
        const button = element('button', { type: 'button', textContent: SECTIONS[part].title, onclick: () => show(part) });
        button.dataset.key = `section ${part}`;
        button.setAttribute('aria-pressed', String(part === section));
        if (locked.has(part)) {
          button.classList.add('locked');
          button.title = 'Locked';
        }
        return button;
      }),
    );

    const lock = element('input', { type: 'checkbox', checked: locked.has(section) });
    lock.dataset.key = 'lock';
    lock.onchange = () => {
      if (lock.checked) locked.add(section);
      else locked.delete(section);
      renderPanel();
    };
    const randomize = element('button', {
      type: 'button', textContent: `Randomize ${title.toLowerCase()}`, disabled: locked.has(section),
      onclick: () => commit(withEdits(reroll(person, traits, randomSeed()))),
    });
    randomize.dataset.key = 'randomize';
    const label = element('label', { title: 'Keep this when you randomize the person' }, lock, new Text('Lock'));
    $('editor').replaceChildren(element('div', { className: 'tools' }, randomize, label), ...traits.map((id) => field(id, person, view)));
    if (focused) document.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
    invalidate();
  }

  function field(id: TraitId, person: Person, view: View): HTMLElement {
    const { title, variants, strength } = trait(id);
    const current = person.traits[id];
    const set = element('fieldset', {}, element('legend', { textContent: title }));

    if (variants.length > 1) {
      // Facial features need a closer look than hair or color.
      const large = FACE_AND_BUILD.has(id);
      const options = element('div', { className: large ? 'options large' : 'options' });
      const size = (large ? 106 : 78) * density();
      variants.forEach((variant, v) => {
        const s = v === current.v || !strength || id === 'skinTone' ? current.s : Math.max(CLEAR, current.s);
        const choice: Choice = { v, s };
        const canvas = element('canvas', { width: size, height: size });
        const button = element('button', { type: 'button', onclick: () => commit(withEdits({ [id]: choice })) }, canvas, element('span', { textContent: variant.name }));
        button.dataset.key = `${id} ${v}`;
        button.setAttribute('aria-pressed', String(v === current.v));
        options.append(button);
        waiting.push({ canvas, person: { ...person, traits: { ...person.traits, [id]: choice } }, view });
      });
      set.append(options);
    }

    // A strength means nothing for a plain feature or a missing scar.
    const works = !FACE_AND_BUILD.has(id) || Object.keys(variants[current.v].shape).length > 0;
    const absent = (id === 'scar' && current.v === 0) || (id === 'complexion' && current.v === 0);
    if (strength && works && !absent) {
      const years = id === 'age';
      const span = strength.max - strength.min;
      const read = (s: number) => (years ? String(Math.round(s)) : `${Math.round(((s - strength.min) / span) * 100)}%`);
      const input = element('input', { type: 'range', min: String(strength.min), max: String(strength.max), step: years ? '1' : '0.01' });
      input.value = String(current.s);
      input.dataset.key = `${id} strength`;
      const output = element('output', { textContent: read(current.s) });
      let before: string | null = null;
      input.oninput = () => {
        before ??= encode(cast);
        const s = Number(input.value);
        output.textContent = read(s);
        cast = withEdits({ [id]: { v: current.v, s } });
        refresh();
      };
      // One undo step for the whole drag.
      input.onchange = () => {
        if (before !== null) commit(cast, before);
        before = null;
      };
      set.append(element('label', { className: 'slider' }, new Text(strength.label), input, output));
    }
    return set;
  }

  // Actions

  $('person').onclick = () => {
    const held = [...locks[selected]].flatMap((part) => [...SECTIONS[part].traits]);
    commit(replaceSlot(recast(cast, selected, held, randomSeed())));
  };
  $('reset').onclick = () => commit(replaceSlot({ ...cast[selected], edits: {} }));
  $('all').onclick = () => {
    locks.forEach((set) => set.clear());
    commit(castFour(randomSeed()));
  };
  const undo = () => {
    const last = history.pop();
    if (!last) return;
    cast = decode(last)!;
    save();
    refresh();
    renderPanel();
  };
  $('undo').onclick = undo;
  window.addEventListener('keydown', (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.key.toLowerCase() !== 'z') return;
    event.preventDefault();
    undo();
  });
  let copied = 0;
  $('copy').onclick = async () => {
    save();
    const done = await navigator.clipboard.writeText(location.href).then(() => true, () => false);
    $('copy').textContent = done ? 'Link copied' : 'Copy it from the address bar';
    clearTimeout(copied);
    copied = window.setTimeout(() => ($('copy').textContent = 'Copy link'), 2000);
  };
  // Opening another shared link in the same tab.
  window.addEventListener('hashchange', () => {
    const next = decode(location.hash);
    if (next) commit(next);
    else save();
  });

  refresh();
  renderPanel();
}

const FACE_AND_BUILD: ReadonlySet<TraitId> = new Set([...FACE_TRAITS, 'build']);

/** A short description, led by what stands out. */
function describe(person: Person): string {
  const { traits, male } = person;
  const name = (id: TraitId) => trait(id).variants[traits[id].v].name;
  const nouns: Partial<Record<TraitId, string>> = { head: 'head', jaw: 'jaw', cheeks: 'cheeks', brow: 'brow', eyes: 'eyes', nose: 'nose', mouth: 'mouth', ears: 'ears' };
  const bold = TRAIT_IDS.filter((id) => nouns[id] && traits[id].s >= 0.99 && Object.keys(trait(id).variants[traits[id].v].shape).length)
    .sort((a, b) => traits[b].s - traits[a].s)
    .slice(0, 3)
    .map((id) => `${name(id)} ${nouns[id]}`);
  if (traits.scar.v) bold.push(`a scar ${name('scar')}`);
  return [`${male ? 'Man' : 'Woman'}, ${Math.round(traits.age.s)}`, ...bold].join(', ');
}

function open(): Studio | null {
  try {
    return new Studio();
  } catch {
    return null;
  }
}

const studio = open();
if (studio) start(studio);
else document.body.replaceChildren(element('p', { id: 'failure', textContent: 'These portraits are drawn with WebGL, which this browser has turned off or does not support.' }));
