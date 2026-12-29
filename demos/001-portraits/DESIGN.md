# Procedural Portraits: design

Three generations of one family, and any one of them up close, whose features you
can change one by one. The questions for visitors: **what makes a face this
particular person, and what makes it one of the family?**

First version: 2026-12-29. The collection's rules are in the
[main design document](../../DESIGN.md).

## The look

**Believable but memorable**, somewhere between Warcraft 3 and Mount & Blade. A
scar should feel like part of someone's history, not a sticker.

- **Carved.** Facets follow the planes of a face, and each has one clean tone.
  Warm light, cool shadows, slate backdrop.
- **Everyone has a gaze.** Eyes stay bright in shadow and look at the viewer.
- **Heads are turned slightly,** because a front view hides the nose and jaw.
- **Expressions are slight** and part of the person. They have no control.

The look came from an earlier Rust version. Its painterly style was left out for
now. The geometry and code here are new.

## The experience

- **The family opens first:** four grandparents, two parents and four children, in
  three rows. Each couple stands above their own child, so no lines are needed.
- **Same age** shows everyone at 30, because wrinkles and grey hair hide what the
  grandparents passed on.
- **One person fills the page** when chosen, beside the panel on a desktop and
  above it on a phone.
- **The page never scrolls.** The features form five groups, with one set of
  options visible at a time. Four hold what people are born with or wear, and
  **Life** holds what happened to them. On small screens the options are a row that slides
  sideways.
- Click a feature on the face, or choose it in the panel. Options are drawn on
  that same person, so a nose is judged in context.
- **Look and Genes are separate.** Look changes only this person, exactly as chosen.
  Genes changes what they pass on. Changing a gene clears a look that would hide it.
- **The genome editor shows both strands,** the mother's above the father's, in the
  color of the grandparent each stretch came from. Changed genes have their own
  color, which also shows in the descendants who inherit them.
- **Versions are chosen by picture,** on the same person. Weak genes with the same
  effect are one control. The text says what shows and what stays hidden.
- **The family stays in sight** in small under the portrait, and outlines everyone a
  change reached.
- Randomizing a grandparent brings another stranger, and their descendants change
  too. Randomizing anyone else gives another child of the same parents.
- Randomize a feature, a person or the whole family. Locked features survive the first
  two kinds: a locked feature can't be rerolled, and it stays when the person is.
  A locked feature that someone was born with keeps its genes, so it still passes on.
- Undo steps back one change, and shows the person it affects. Reset returns a person to how they were generated,
  keeping features that were locked at the time.
- The address holds the whole family, every edit and who is open. Locks, head turns
  and the shared age are not saved.

## How a person is made

    genome + life + edits -> measurements and colors -> geometry -> picture

Traits belong to three layers:

| Layer | Contains | Inherited |
|---|---|---|
| Born | Bone structure, features, frame, coloring, freckles, hair texture | Yes |
| Lived | Age, weight, condition of the skin, scars, a broken nose | No |
| Worn | Hairstyle, beard | No |

- **A genome is two strands of 200 genes,** one from each parent. Each gene has 16
  versions, so a person can be stored in 200 bytes. Every combination is a valid person.
- **Strong genes hold designed shapes,** such as a hooked nose. Each feature has
  one. Two different versions mix, but some show more than others, so a shape can
  stay mostly hidden and return in a grandchild. Red hair takes two copies.
- **Weak genes adjust single measurements,** so no two noses are quite the same.
- **A child gets a shuffled half of each parent.** The genes of one feature are
  neighbors and mostly travel together. Skin and hair genes are scattered, so
  children of dark and fair parents usually fall in between. Mutation is rare.
- **The shuffle depends only on a seed.** Editing one gene of a parent changes only
  the descendants who inherited it.
- **A look is not a gene.** Each feature of a person starts as "natural". The other
  options replace it on them, and children never inherit that.
- **Some features are scales.** Skin tone, frame and weight have no kinds, only
  more or less. Their pictures are places along the scale, and the slider reaches
  everything between them.
- **Skin is pigment over a pale base.** Melanin sets how dark it is, and undertone
  is a small shift. Melanin also hides blood, so blushing shows less on dark skin.
  Other pigments could be added for other kinds of people.
- **Life changes what birth gave.** Any nose can be broken, and weather tans the
  skin and deepens some lines without touching the inherited tone.
- **Only grandparents are cast.** Each is chosen from several strangers to have one
  to three clear features and to differ from the others, mostly in skin tone, hair
  and outline. Children are left to chance, or the family resemblance is fake.
- **Most couples share an ancestry.** When all four grandparents differed as much as
  possible, every family blended into the same middle.
- **An ancestry is how common each version of a gene is.** It rules out few
  things. The peoples are invented and not shown.
- **Men and women read the same genes differently,** and have separate
  base heads. The landmarks are the same, so any nose or scar fits anyone.
- **Marks attach to landmarks.** A scar through the left brow stays there on any
  head, parts the eyebrow, and can blind the eye. Tattoos should work this way.

## Where to change things

- [traits.ts](src/traits.ts): shapes, colors, how common they are, and ancestries.
  Start here.
- [genetics.ts](src/genetics.ts): genomes, children and mutation. It knows nothing
  about faces, so it could be reused.
- [genes.ts](src/genes.ts): what each gene does, and the genomes of strangers.
- [gene-view.ts](src/gene-view.ts): the map of the strands and the cells below it.
- [family.ts](src/family.ts): who descends from whom, casting and randomizing.
- [person.ts](src/person.ts): giving people a life, comparing and rerolling them.
- [head.ts](src/model/head.ts): landmarks, facets and what each measurement moves.
- [hair.ts](src/model/hair.ts), [marks.ts](src/model/marks.ts): hair and beards;
  scars and age lines.
- [render.ts](src/render.ts): light and framing. [main.ts](src/main.ts): the page.

**Never copy from a WebGL canvas.** Firefox on Android gave the previous picture,
so portraits swapped places. The large portrait is drawn directly on the page, and
small pictures are read from memory.

**Old links don't have to keep working for now.** Any change to the generator, or
to the order of traits and variants, changes the people behind them. When it does,
raise the version number in [link.ts](src/link.ts). Links with another version
open the first family instead of being misread.

## How to judge it

1. Can you describe each person in about five words?
2. Can you tell them apart at thumbnail size, or with the same hair?
3. Do the women look designed in their own right?
4. Does a scar feel like part of someone's history?

## Known weaknesses

- Long hair can look stringy behind the neck, especially when coily.
- Age lines sometimes look drawn on rather than carved.
- Several bold features at full strength can become caricature.
- Hair, beards and coloring still do much of the work of telling people apart.
- One copy of a shape often changes little, because the other copy still shows.
- The bars of the weak genes have no names until they are chosen.
- Inherited shapes mix, so a grandparent's shape rarely returns whole.
- Weight changes the face more than the neck and shoulders.
- A nose bent toward the light is hard to see until the head turns.
- Tested in Chrome and Firefox on a Mac, but not in Safari.

## Later

Roughly in this order, and none of it planned in detail:

1. **The genome as text:** one hexadecimal character a gene, to edit, share and
   randomize, either from an ancestry or blindly.
2. **Illness,** which should change the shape of a face as well as its color.
3. **Clothing cultures, tattoos and piercings.** Culture stays separate from
   ancestry: birth shapes the face, and culture decides what is done to it.

A dynasty simulator belongs in its own experiment.
