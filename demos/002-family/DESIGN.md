# Family: design

A family where you follow single copies of genes. The question for visitors: **how does a
face come from its genes, and what reaches the children?**

How genes work is in the
design of the [portrait builder](../../components/portraits/DESIGN.md). The
collection's rules are in the [main design document](../../DESIGN.md).

First version: 2026-12-29. It began as part of
[Portrait](../001-portrait/DESIGN.md).

## The experience

Give a grandparent a nose, then route it down to a grandchild.

- **The whole family is always in sight,** beside the panel on a desktop and above it on
  a phone. Four grandparents, two parents and four children stand in three rows. Each
  couple stands above their own child, so no lines are needed.
- **Everyone carries two copies of a feature,** named under their face in the color of the
  grandparent they came from. Two shades tell a grandparent's two copies apart.
- **The chosen copies light up** in everyone who carries them. If no one inherited a copy,
  the panel says so before it is changed, and says who could pass it on.
- **Only grandparents have genes to edit.** Each copy is chosen by picture, and the panel
  says how much of it shows.
- **Descendants choose which copy each parent passed on.** A child always gets half from
  each parent, so there is no amount to set between the two. How much of a copy shows
  follows from which version is stronger, and can't be set either.
- **Skin tone is a slider for each parent,** because many genes add up to it.
- **Same age** shows everyone at 30, because wrinkles and grey hair hide what the
  grandparents passed on.
- A click on someone chooses them. A click on the face of the person already chosen picks
  the feature there.
- **Only grandparents are cast.** Each is chosen from several strangers to have one to
  three clear features and to differ from the others. Children are left to chance, or
  the family resemblance is fake.
- **Most couples share an ancestry.** When all four grandparents differed as much as
  possible, every family blended into the same middle.
- Randomizing a grandparent brings another stranger, and their descendants change too.
  Randomizing anyone else gives another child of the same parents.
- The address holds the whole family and every edit.

**Two simplifications.** A feature always travels whole, except for skin tone, although in
the builder its genes can part. Weak genes travel with their feature and keep every nose a
little different, but they are never mentioned.

## Planned

- **Open in editor** sends a person to the character editor. Everything that isn't
  genetic is changed there, and not here.
- **Guests from the editor** take the place of a grandparent. A second way to start
  would suit them better: a couple with four children, where the partner is rolled or
  also a guest.
- **Strong and weak versions are marked** in the pictures, so that a visitor can
  predict a child.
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
- The older copies of a parent have no face to point to, only a name and a color.
- On short phones the copies are shown as colors without names.

## Decided against

- **Mutations,** for now. They were rare and mostly invisible, but needed a color and an
  explanation. Without them, every gene leads back to a grandparent.
- **A map of the genome and controls for weak genes.** They were the hardest part to
  understand, and the main idea doesn't need them.
- **A large portrait of one person.** It hid the family that a change was meant to reach.

## Working on it

- [main.ts](src/main.ts), [link.ts](src/link.ts): the page and its address. Raise the
  version in link.ts when a change would give old links different people. They then
  open the first family instead of being misread.
- [family.ts](src/family.ts): three generations, changed genes, and what each parent
  passed on.
- [copies.ts](src/copies.ts): names, colors and carriers of single copies.
- Genetics and drawing are in the
  [portrait builder](../../components/portraits/DESIGN.md).
