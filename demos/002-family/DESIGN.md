# Family: design

A family ruled by chance. You change a grandparent, see who changes with them, and read why.
The question for visitors: **how does a
face come from its genes, and what reaches the children?**

How genes work is in the
design of the [portrait builder](../../components/portraits/DESIGN.md). The
collection's rules are in the [main design document](../../DESIGN.md).

First version: 2026-12-29. It began as part of
[Portrait](../001-portrait/DESIGN.md).

## The experience

Change a grandparent a little, and see who gets it. Chance is the subject
here, and deliberate design belongs in [Portrait](../001-portrait/DESIGN.md).

- **The whole family is always in sight,** beside the panel on a desktop and above it on
  a phone. Four grandparents, two parents and four children stand in three rows. All frames
  have the same size and shape, and lines connect parents to children.
- **Nothing is chosen, only rerolled,** and always for a whole person. The buttons stand by
  the name, away from the features, which only decide what is being followed.
  - A grandparent can become a **new person**, clearly unlike the old one and the other three.
  - Or they get a **small change**: one or two of the ten pairs of chromosomes are rerolled,
    which hold a few features. There are eight such parts, and each has its turn before one
    repeats. A shape in the face always changes. New parts come from the same ancestry, so a
    small change stays small.
  - Parents and children **inherit again**: the same person in the same place, with a new
    draw from both parents.
- **Each grandparent has one color,** always visible as their frame. Everything that came from
  them has it too: the lines, the strip under a face, and the bar in the panel.
- **One feature is followed at a time.** The strip under a face shows whose copies it is made
  of. The lines of the chosen person are lit, and as thick as each copy counts.
- **The panel explains it with faces.** Each copy has the face of the grandparent it came
  from, and one wide bar shows how much of each copy shows. A grandparent has the faces of
  those who got each copy instead.
- **Features that add up from many genes,** such as skin tone, have no copy that wins. Their
  bar shows the share of the genes from each grandparent.
- **The whole genome is in the panel,** as ten pairs of chromosomes, with the father's half on
  the left. Each gene has the color of the grandparent it came from. A grandparent has one
  color, a parent two, and a grandchild is a mosaic: 6% to 42% can come from one grandparent.
  - The genes of the chosen feature swell and brighten. A nose is one block that mostly travels
    whole, and skin tone is scattered. Clicking a gene chooses its feature.
  - **It shows the data itself.** Each gene is a row of four cells, which spell its version in
    binary: a light cell is a 1. So every grandparent has their own pattern, a reroll visibly
    changes it, and a stretch of a grandchild has the same pattern as the grandparent it came
    from. Genes are copied, not blended.
  - Pointing at a gene says what it means, such as "nose: hooked" or "skin tone: 12 of 15".
  - Chromosomes look grown and not drawn with a ruler, with pinches and bends. These mean
    nothing. Spare genes are faint, and the Y is short because the rest of it is silent.
  - Small screens have a tab for it, in place of the faces and the bar.
- **A feature can split.** Strands cross over, so a child can get the shape of a nose from one
  grandparent and its details from another. The panel adds a second, small face.
- **Sex is inherited too.** Inheriting again can turn a son into a daughter. The
  parents stay a man and a woman.
- **Only genes change.** Age and haircut stay, or they would hide what the genes did. Lives
  are plain: average weight, no scars or moods, hair swept back to show the ears and the
  hairline.
- **Men wear the beard they can grow,** kept short. It runs from nothing, through a chin beard,
  to dense and high on the cheeks, and fills in during the twenties. A dense one hides the jaw,
  as it would in life.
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

**Ages.** **Same age** stays for now. Once
[children have a head of their own](../../components/portraits/DESIGN.md), the grandchildren
can differ more in age, some grown and some not.

### Open questions

- Would it help to see the strands of the parents cross over? It could also get annoying.
- Is it clear enough which features a small change touched?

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

- A small change can be hard to spot, especially when it is in the eyes or cheeks. It can
  also reach no one.
- The colors could be clearer. They stand for people, but a visitor still has to notice that
  the frames, lines and bars belong together.
- The lines don't tell the two copies of a grandparent apart. Only the panel does.
- Coloring is easier to trace than the shape of the face.

## Decided against

- **Marking who changed after a reroll.** The glow was annoying and covered the faces. A face
  that changes in place is easy to notice.
- **Marking the part of the genome that a small change touched.** The face speaks for itself.
- **A switch between inheritance and data in the genome.** Together they show that a pattern
  and its color travel as one. Shades instead of binary would show only five or six versions.
- **A switch to shave everyone.** Not worth another button.
- **Choosing copies.** Editing the genes of grandparents and routing single copies to the
  children took too many labels and controls, and nobody could tell what they would do.
- **Rerolling one half of a child, or one feature of a grandparent.** The button stood beside
  a feature but changed the whole person, so it seemed broken.
- **Highlighting inherited features on the faces.** Choosing a feature and following its lines
  says the same more clearly.
- **Different haircuts.** The same one for everyone goes unnoticed, and makes telling men from
  women a fair test of the faces.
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
- [genome.ts](src/genome.ts): the picture of the chromosomes.
- [copies.ts](src/copies.ts): names, colors and origins of single copies.
- Genetics and drawing are in the
  [portrait builder](../../components/portraits/DESIGN.md).
