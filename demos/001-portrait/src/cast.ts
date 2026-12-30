/** Finds strangers worth a portrait. */

import { closestAncestry, kindOf, PARTS, shapesIn, swapPart } from '../../../components/portraits/change';
import { founder, graft } from '../../../components/portraits/genes';
import { difference, personOf, randomLife, striking, type Person } from '../../../components/portraits/person';
import { Rng } from '../../../components/portraits/rng';
import { ANCESTRIES, isInherited, type TraitId } from '../../../components/portraits/traits';

/** Everything the panel can change. Sex is part of a life, but not one of its traits. */
export type Changeable = TraitId | 'sex';

/** The best of several strangers: striking, and unlike the person before. Locked features stay. */
export function randomPerson(seed: number, before?: Person, locked: Iterable<Changeable> = []): Person {
  const rng = new Rng(seed);
  const keep = [...locked];
  // Chosen first, because the scores below would favor one sex over the other.
  const chance = rng.next() < 0.5;
  const male = before && keep.includes('sex') ? before.body.male : chance;
  let best: { person: Person; score: number } | null = null;
  for (let i = 0; i < 8; i++) {
    let genome = founder(rng, ANCESTRIES[Math.floor(rng.next() * ANCESTRIES.length)], male);
    const life = randomLife(male, rng.seed(), [20, 72]);
    for (const id of before ? keep : []) {
      if (id === 'sex') continue;
      if (isInherited(id)) genome = graft(genome, before!.genome, id);
      else life[id] = before!.life[id];
    }
    const person = personOf({ genome, life });
    const score = striking(person) + (before ? 0.25 * difference(person, before) : 0);
    if (!best || score > best.score) best = { person, score };
  }
  return best!.person;
}

/**
 * The same person after a small part of the genome is rerolled, and which part that was.
 * `recent` are the parts already used, the latest last. Each has its turn before one repeats.
 */
export function slightlyChanged(seed: number, { genome, life, body }: Person, locked: ReadonlySet<Changeable>, recent: readonly number[]): { person: Person; part: number } | null {
  const rng = new Rng(seed);
  // At least one shape in the face has to be free to change.
  const free = PARTS.map((_, part) => part).filter((part) => shapesIn(part).some((id) => !locked.has(id)));
  if (!free.length) return null;
  const unused = free.filter((part) => !recent.includes(part));
  const part = unused.length ? unused[Math.floor(rng.next() * unused.length)] : recent.find((used) => free.includes(used))!;
  const ancestry = closestAncestry(genome);
  const looks = (of: Person['genome']) => shapesIn(part).map((id) => kindOf(of, id)).join();
  let next = genome;
  for (let i = 0; i < 60 && looks(next) === looks(genome); i++) {
    next = swapPart(genome, founder(rng, ancestry, body.male), part);
    for (const id of locked) if (id !== 'sex' && isInherited(id)) next = graft(next, genome, id);
  }
  return { person: personOf({ genome: next, life }), part };
}
