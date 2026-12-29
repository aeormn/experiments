# Family: design

A family ruled by chance. You reroll what someone inherited, see who changes, and read why.
The question for visitors: **how does a
face come from its genes, and what reaches the children?**

How genes work is in the
design of the [portrait builder](../../components/portraits/DESIGN.md). The
collection's rules are in the [main design document](../../DESIGN.md).

First version: 2026-12-29. It began as part of
[Portrait](../001-portrait/DESIGN.md).

## The experience

Reroll one half of a child, and see what the other half still decides. Chance is the subject
here, and deliberate design belongs in [Portrait](../001-portrait/DESIGN.md).

- **The whole family is always in sight,** beside the panel on a desktop and above it on
  a phone. Four grandparents, two parents and four children stand in three rows. All frames
  have the same size and shape, and lines connect parents to children.
- **Nothing is chosen, only rerolled.** For a parent or a child, that is what came from the
  father, from the mother, or both. The half that isn't rerolled is held, so its part stays
  visible. For a grandparent, it is a new stranger or only the chosen feature.
- **Everyone who changed lights up for a moment,** so one reroll can be followed down the
  family.
- **One feature is followed at a time.** A strip under each face shows whose copies that
  person carries. Each grandparent has a color, in two shades for their two copies. The lines
  that the copies of the chosen person traveled along take the same color.
- **The panel explains it in words:** whose nose this mostly is, what each copy looks like,
  how much of it shows, and where it came from or went.
- **A feature can split.** Strands cross over, so a child can get part of a nose from each
  grandparent. The strip and the panel both show it.
- **Sex is inherited too.** Rerolling the father's half can turn a son into a daughter. The
  parents stay a man and a woman.
- **Only genes change.** Age and haircut stay, or they would hide what the genes did. Lives
  are plain: average weight, no scars or moods, hair swept back to show the ears and the
  hairline, and stubble where it grows.
- **The family opens at real ages.** Same age shows everyone at 30, because wrinkles and grey
  hair hide what the grandparents passed on.
- A click on someone chooses them. A click on the face of the person already chosen picks
  the feature there.
- **Only grandparents are cast.** Each is chosen from several strangers to have one to
  three clear features and to differ from the others. Children are left to chance, or
  the family resemblance is fake.
- **Most couples share an ancestry.** When all four grandparents differed as much as
  possible, every family blended into the same middle.
- The address holds the seeds of the whole family, so a link shows the same people.

## Planned

In this order:

1. **The whole genome.** Ten pairs of chromosomes, painted in the colors of the four
   grandparents. A grandparent has one color, a parent two, and a child is a mosaic.
   Pointing at a gene shows its feature, and pointing at a face shows its genes. On a
   reroll, the strands of the parents visibly cross over and form the new one.
2. **Highlights on the faces.** See below. This is the riskiest part, so try it on one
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

**Ages.** **Same age** stays for now. Once
[children have a head of their own](../../components/portraits/DESIGN.md), the grandchildren
can differ more in age, some grown and some not.

### Open questions

- How should a highlight treat a feature that came partly from two grandparents?
- The shape and the color of the eyes share one place on the face, and so do the color,
  texture and line of the hair. How do we tell them apart?
- What does the panel say in words once the pictures and the genome explain most of it?
- Do both the genome and ten faces fit on a phone?
- Is swept-back hair right for everyone? It hides little, but makes the family look alike.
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

- A child is still hard to predict. The new controls ask for less prediction, but nobody has
  judged them yet.
- With the same haircut and calm face on everyone, siblings can look very alike.
- The four colors have to be learned. Nothing on a face says which one is whose.
- Rerolling one feature of a grandparent sometimes changes little, or reaches no one.
- Coloring is easier to trace than the shape of the face.

## Decided against

- **Choosing copies.** Editing the genes of grandparents and routing single copies to the
  children took too many labels and controls, and nobody could tell what they would do.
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
- [family.ts](src/family.ts): three generations grown from seeds, and the rerolls.
- [copies.ts](src/copies.ts): names, colors and origins of single copies.
- Genetics and drawing are in the
  [portrait builder](../../components/portraits/DESIGN.md).
