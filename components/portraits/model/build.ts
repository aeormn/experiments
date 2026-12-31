/** Puts a whole person together. The same person always gives the same geometry. */

import type { Person } from '../person';
import { faceOf } from './face';
import { beard, hair, stubble } from './hair';
import { ears, eyebrows, eyes, Head, skin } from './head';
import { lines, scar } from './marks';
import { Mesh } from './mesh';
import { neck, tunic } from './neck';

export interface Bust {
  head: Head;
  body: Mesh;
}

/** Without the tunic, the neck ends in an open rim, for a body to cover. */
export function build(person: Person, dressed = true): Bust {
  const head = new Head(faceOf(person));
  const body = new Mesh();
  skin(body, head, stubble(head));
  ears(body, head);
  eyebrows(body, head);
  neck(body, head);
  if (dressed) tunic(body, head);
  lines(body, head);
  scar(body, head);
  beard(body, head);
  hair(body, head);
  return { head, body };
}

/** The eyes are separate, because they move whenever the head turns. */
export function buildEyes(head: Head, yaw: number): Mesh {
  const mesh = new Mesh();
  eyes(mesh, head, yaw);
  return mesh;
}
