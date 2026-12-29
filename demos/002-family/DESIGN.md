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

## Planned: reroll, see who changed, read why

Agreed on 2026-12-29 and not built yet. It replaces the controls described above. Chance
is the subject here, and deliberate design belongs in [Portrait](../001-portrait/DESIGN.md).
In this order:

1. **Genetics.** Add the sex chromosomes, as planned in the
   [portrait builder](../../components/portraits/DESIGN.md). Features stop traveling whole,
   so a child can get part of a nose from each grandparent.
2. **Simpler lives.** Scars, broken noses, weathering and moods go, because they distract
   from what is inherited. Everyone has average weight, a simple haircut that shows the
   ears and the hairline, and stubble where it grows.
3. **Family tree.** Everyone has a frame of the same size and shape, each parent is
   centered under their own couple, and lines connect them. The sentence in the header
   goes.
4. **Rerolls instead of choices.**
   - Parents and children: what came from the mother, from the father, or both. The other
     half is held, so its part stays visible.
   - Grandparents: a new stranger, or only the chosen feature. Then one change can be
     followed down the family.
   - Only genes change. Age and haircut stay, or they would hide what the genes did.
   - The address needs a seed for each half, so old links stop working.
   - Rerolling a grandchild can change their sex. The parents stay a man and a woman.
5. **The whole genome.** Ten pairs of chromosomes, painted in the colors of the four
   grandparents. A grandparent has one color, a parent two, and a child is a mosaic.
   Pointing at a gene shows its feature, and pointing at a face shows its genes. On a
   reroll, the strands of the parents visibly cross over and form the new one.
6. **Highlights on the faces.** See below. This is the riskiest part, so try it on one
   family before polishing it.

**Highlights.** Choose someone, and the features they share by descent stay lit on their
relatives while the rest of those faces dims. Dimming keeps the true colors, which a tint
would spoil. It works in both directions: a grandparent shows what each descendant got.
With no one chosen, the family looks normal.

- A feature is **lit** when the copy shows in both people, and only **outlined** when one
  of them carries it hidden. Otherwise the picture would claim a resemblance that isn't
  there.
- Measured on 250 families: the copy that shows most in a grandchild also shows most in
  the grandparent it came from in 74% of cases. Of those, 76% have the same closest shape,
  against 19% for the other grandparents.
- It suits the eyes, brow, nose, mouth, ears, jaw, cheeks and hair. Skin tone, undertone,
  freckles and frame have no place of their own on a face, so they belong in the genome.

**Ages.** The family opens at their real ages, and **Same age** stays for now. Once
[children have a head of their own](../../components/portraits/DESIGN.md), the grandchildren
can differ more in age, some grown and some not.

### Open questions

- How should a highlight treat a feature that came partly from two grandparents?
- The shape and the color of the eyes share one place on the face, and so do the color,
  texture and line of the hair. How do we tell them apart?
- What does the panel say in words once the pictures and the genome explain most of it?
- Do both the genome and ten faces fit on a phone?
- Which haircut hides the least, and is it the same for men and women?
- Is it still fun without deliberate edits?

### Later

- **Open in editor** sends a person to the character editor.
- **Guests from the editor** take the place of a grandparent. A second way to start
  would suit them better: a couple with four children, where the partner is rolled or
  also a guest.
- **An age slider for the whole family,** instead of Same age. Baldness, grey hair and
  beards would arrive as inherited traits.
- **More generations.** Measure first, without a page, whether faces stay distinct after
  ten of them. Then perhaps let a child continue the line.

A dynasty simulator belongs in its own experiment.

## How to judge it

1. Can you see who is related without being told?
2. Do the grandparents still look like four different people?
3. Can you guess what a change will do to the children?

## Known weaknesses

- The labels and controls are confusing, and a child is still hard to predict. The faces
  themselves are different enough.
- The parents look more important than they are, because their frames are twice as wide.
  Without lines, the family looks like a grid.
- Changing one copy of a shape can still change little, when the other copy is stronger.
- Coloring is easier to trace than the shape of the face.
- The older copies of a parent have no face to point to, only a name and a color.
- On short phones the copies are shown as colors without names.

## Decided against

- **Mutations,** for now. They were rare and mostly invisible, but needed a color and an
  explanation. Without them, every gene leads back to a grandparent.
- **Controls for weak genes.** They were the hardest part to understand, and the main idea
  doesn't need them.
- **One version of each feature for a grandparent, or a stronger version that nearly always
  wins.** Both would make children easier to predict, but only by simplifying biology.
- **Everyone at one age from the start.** Real ages suit a family better.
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
