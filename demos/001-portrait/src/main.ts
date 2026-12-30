/** The page: one person, and a panel that changes them. */

import './style.css';
import { randomPerson, slightlyChanged, type Changeable } from './cast';
import { frecklesFrom } from '../../../components/portraits/body';
import { rerollGenes, setAmount, setMeasure, setRed } from '../../../components/portraits/change';
import { amountOf, eyeColorOf, hairColors, redsOf, shapeOf } from '../../../components/portraits/genes';
import { rewrite, withSex, type GeneEdits } from '../../../components/portraits/genetics';
import { skinTone } from '../../../components/portraits/model/face';
import type { Part } from '../../../components/portraits/model/mesh';
import { describe, personOf, relive, rerollLife, variantOf, type Character, type Choice, type Person } from '../../../components/portraits/person';
import { DEFAULT_YAW, PORTRAIT, Studio, type Sitter, type View } from '../../../components/portraits/render';
import { readCharacter, writeCharacter } from '../../../components/portraits/text';
import { isInherited, isShape, scale, SLIDER_END, SLIDERS, trait, type Amount, type LifeTrait, type Rgb } from '../../../components/portraits/traits';

/** What can be changed: its name on the tab and in a sentence. */
interface Topic {
  id: Changeable;
  tab: string;
  noun: string;
}
const topic = (id: Changeable, tab: string, noun = tab.toLowerCase()): Topic => ({ id, tab, noun });

const GROUPS: readonly { title: string; topics: readonly Topic[] }[] = [
  {
    title: 'Shape',
    topics: [
      topic('head', 'Head'),
      topic('jaw', 'Jaw'),
      topic('cheeks', 'Cheeks'),
      topic('ears', 'Ears'),
      topic('frame', 'Frame'),
    ],
  },
  {
    title: 'Features',
    topics: [
      topic('brow', 'Brow'),
      topic('eyes', 'Eyes'),
      topic('eyeColor', 'Eye color'),
      topic('nose', 'Nose'),
      topic('mouth', 'Mouth'),
    ],
  },
  {
    title: 'Skin',
    topics: [
      topic('skinTone', 'Tone', 'skin tone'),
      topic('undertone', 'Undertone'),
      topic('freckles', 'Freckles'),
    ],
  },
  {
    title: 'Hair',
    topics: [
      topic('hairColor', 'Color', 'hair color'),
      topic('hairTexture', 'Texture', 'hair texture'),
      topic('hairline', 'Line', 'hairline'),
      topic('hairLoss', 'Loss', 'hair loss'),
      topic('greying', 'Grey', 'greying'),
      topic('beardGrowth', 'Beard', 'beard growth'),
    ],
  },
  {
    title: 'Life',
    topics: [
      topic('age', 'Age'),
      topic('sex', 'Sex'),
      topic('weight', 'Weight'),
      topic('condition', 'Condition'),
      topic('scar', 'Scar'),
      topic('brokenNose', 'Nose', 'broken nose'),
    ],
  },
  {
    title: 'Style',
    topics: [
      topic('cut', 'Haircut'),
      topic('trim', 'Beard', 'beard trim'),
      topic('dye', 'Dye'),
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
const element = <K extends 'button' | 'input' | 'label' | 'output' | 'p' | 'span'>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Node[]) => {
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
  canvas.addEventListener('webglcontextrestored', redraw);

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
    renderSliders();
    $('remark').textContent = remark();
    if (focused) document.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  }

  // Options, for what comes in kinds

  interface Option {
    name: string;
    on: boolean;
    next(): Person;
  }
  function optionsOf(): Option[] {
    const id = chosen;
    if (id === 'sex') {
      return (['woman', 'man'] as const).map((name) => {
        const male = name === 'man';
        return { name, on: male === person.body.male, next: () => personOf({ genome: withSex(person.genome, male), life: person.life }) };
      });
    }
    if (id === 'hairColor') {
      const red = redsOf(person.genome) === 2;
      return [false, true].map((on) => ({ name: on ? 'red' : 'not red', on: on === red, next: () => withGenes(setRed(person.genome, on)) }));
    }
    if (isInherited(id)) return [];
    const { variants } = trait(id);
    const now = person.life[id];
    return variants.length < 2 ? [] : variants.map(({ name }, v) => ({ name, on: v === now.v, next: () => withLife(id, { v, s: now.s }) }));
  }
  function renderOptions(): void {
    $('options').replaceChildren(
      ...optionsOf().map(({ name, on, next }, i) => {
        const button = element('button', { type: 'button', textContent: name, onclick: () => commit(next()) });
        button.dataset.key = `${chosen} ${i}`;
        button.setAttribute('aria-pressed', String(on));
        return button;
      }),
    );
  }
  /** Why a change does little. */
  function remark(): string {
    const { life, body } = person;
    if (chosen === 'freckles' && body.tone > 0.45) return 'Hidden by dark skin.';
    if (chosen === 'trim' && body.beard.density < 0.3 && life.trim.v > 1) return life.age.s < 26 ? 'Still growing in.' : 'Grows sparsely.';
    if (chosen === 'beardGrowth' && variantOf(life, 'trim').name === 'none') return 'Shaved off.';
    if (chosen === 'beardGrowth' && life.age.s < 26) return 'Still growing in.';
    if (['hairColor', 'hairTexture', 'hairline', 'hairLoss', 'greying'].includes(chosen) && variantOf(life, 'cut').name === 'shaved') return 'Shaved off.';
    if ((chosen === 'hairColor' || chosen === 'greying') && life.dye.v) return 'Hidden by dye.';
    if (chosen === 'hairColor' && body.hair.grey > 0.3) return 'Turning grey.';
    if ((chosen === 'hairLoss' || chosen === 'greying') && life.age.s < 40) return 'Shows later in life.';
    return '';
  }

  // Sliders, for what comes in amounts

  interface Range {
    label: string;
    min: number;
    max: number;
    now: number;
    /** Who they are with this value. */
    next(value: number): Person;
    /** What the track shows at a place from 0 to 1, for colors. */
    color?(at: number): Rgb;
  }
  function rangesOf(): Range[] {
    const id = chosen;
    if (id === 'sex') return [];
    const { genome, life, body } = person;
    if (isInherited(id)) {
      if (isShape(id)) {
        const shape = shapeOf(genome, id);
        return SLIDERS[id].map(({ measure, label }) => ({ label, min: -SLIDER_END, max: SLIDER_END, now: shape[measure] ?? 0, next: (value) => withGenes(setMeasure(genome, id, measure, value)) }));
      }
      const colors: Partial<Record<Amount, (at: number) => Rgb>> = {
        tone: (at) => skinTone(at, body.undertone),
        undertone: (at) => skinTone(body.tone, at),
        eyeDark: (at) => eyeColorOf(rewrite(genome, setAmount('eyeDark', at))),
        eyeGold: (at) => eyeColorOf(rewrite(genome, setAmount('eyeGold', at))),
        hairDark: (at) => hairColors(rewrite(genome, setAmount('hairDark', at))).hair,
        hairWarm: (at) => hairColors(rewrite(genome, setAmount('hairWarm', at))).hair,
      };
      return scale(id).sliders.map(({ amount, label }) => ({ label, min: amount === 'freckles' ? frecklesFrom(genome) - 0.02 : 0, max: 1, now: amountOf(genome, amount), next: (value) => withGenes(setAmount(amount, value)), color: colors[amount] }));
    }
    const { strength } = trait(id);
    // A strength means nothing for a missing scar.
    if (!strength || (OPTIONAL.has(id) && life[id].v === 0)) return [];
    return [{ ...strength, now: life[id].s, next: (value) => withLife(id, { v: life[id].v, s: value }) }];
  }
  /** Every step of a drag starts from the same person, so that nothing is lost on the way. */
  let held: { from: string; next(value: number): Person } | null = null;
  /** The sliders stay in place while only their values change, so a held one is never replaced. */
  let listed = '';
  function renderSliders(): void {
    const ranges = rangesOf();
    const key = `${chosen} ${ranges.length}`;
    if (key !== listed) {
      listed = key;
      $('sliders').replaceChildren(
        ...ranges.map(({ label }, i) => {
          const input = element('input', { type: 'range' });
          const output = element('output');
          input.oninput = () => {
            held ??= { from: writeCharacter(person), next: rangesOf()[i].next };
            person = held.next(Number(input.value));
            if (chosen === 'age') output.textContent = input.value;
            refresh();
          };
          // One undo step for the whole drag.
          input.onchange = () => {
            if (!held) return;
            const { from } = held;
            held = null;
            commit(person, { from });
          };
          return element('label', {}, element('span', { textContent: label }), input, output);
        }),
      );
    }
    ranges.forEach(({ min, max, now, color }, i) => {
      const [, input, output] = $('sliders').children[i].children as unknown as [HTMLElement, HTMLInputElement, HTMLElement];
      Object.assign(input, { min: String(min), max: String(max), step: chosen === 'age' ? '1' : '0.01' });
      input.value = String(now);
      output.textContent = chosen === 'age' ? String(now) : '';
      // The track of a color shows the colors themselves.
      input.classList.toggle('colors', Boolean(color));
      if (!color) return;
      const stops = Array.from({ length: 13 }, (_, k) => `rgb(${color(k / 12).map((c) => Math.round(c * 255)).join(' ')})`);
      input.style.setProperty('--colors', `linear-gradient(to right, ${stops.join(', ')})`);
    });
  }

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
  /** Parts of the genome that small changes have used, the latest last. */
  let recent: number[] = [];
  $('part').onclick = () => {
    const changed = slightlyChanged(randomSeed(), person, locked, recent);
    if (!changed) return;
    recent = [...recent.filter((part) => part !== changed.part), changed.part];
    commit(changed.person);
  };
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
