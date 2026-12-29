# Genetics sim: design

A family whose genes you can roll and edit. The question for visitors: **how does a
face come from its genes, and what reaches the children?**

The name and address are provisional until it is published. How genes work is in the
design of the [portrait builder](../../components/portraits/DESIGN.md). The
collection's rules are in the [main design document](../../DESIGN.md).

**Status, 2026-12-29:** a draft, so it isn't on the site. Everything under "The
experience" works. It came from [Procedural Portraits](../001-portraits/DESIGN.md).

## The experience

- **The family opens first:** four grandparents, two parents and four children, in
  three rows. Each couple stands above their own child, so no lines are needed.
- **Same age** shows everyone at 30, because wrinkles and grey hair hide what the
  grandparents passed on.
- **Only grandparents are cast.** Each is chosen from several strangers to have one to
  three clear features and to differ from the others. Children are left to chance, or
  the family resemblance is fake.
- **Most couples share an ancestry.** When all four grandparents differed as much as
  possible, every family blended into the same middle.
- Randomizing a grandparent brings another stranger, and their descendants change too.
  Randomizing anyone else gives another child of the same parents.
- **The genome editor shows both strands,** the mother's above the father's, in the
  color of the grandparent each stretch came from. Changed genes have their own color,
  which also shows in the descendants who inherit them.
- **Versions are chosen by picture,** on the same person. Weak genes with the same
  effect are one control. One copy can be changed, or both. The text says what shows
  and what stays hidden.
- **It works both ways.** A place on the map shows its part of the face, and a click on
  the face shows its genes.
- **The family stays in sight** in small under the portrait, and outlines everyone a
  change reached.
- The address holds the whole family and every edit.

## Planned

- **Open in editor** sends a person to the character editor. Everything that isn't
  genetic is changed there, and not here.
- **Guests from the editor** take the place of a grandparent. A second way to start
  would suit them better: a couple with four children, where the partner is rolled or
  also a guest.
- **Strong and weak versions are marked** in the pictures, so that a visitor can
  predict a child.
- **The genome as text:** one hexadecimal character a gene, to edit, share and
  randomize, either from an ancestry or blindly. It is an extra, not the main way.
- **More generations.** Measure first, without a page, whether faces stay distinct after
  ten of them. Then perhaps let a child continue the line.

A dynasty simulator belongs in its own experiment.

## How to judge it

1. Can you see who is related without being told?
2. Do the grandparents still look like four different people?
3. Can you guess what a change will do to the children?

## Known weaknesses

- Changing one copy of a shape can still change little, when the other copy is stronger.
- Coloring is easier to trace than the shape of the face.
- The bars of the weak genes have no names until they are chosen.
- On the smallest phones the portrait is small beside the genes.

## Working on it

- [main.ts](src/main.ts), [link.ts](src/link.ts): the page and its address. Raise the
  version in link.ts when a change would give old links different people. They then
  open the first family instead of being misread.
- [family.ts](src/family.ts): three generations, and what a changed gene does to them.
- [gene-view.ts](src/gene-view.ts): the map of a genome.
- Genetics and drawing are in the
  [portrait builder](../../components/portraits/DESIGN.md).
