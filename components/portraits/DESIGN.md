# Portrait builder: design

Makes a person and draws them. The [character editor](../../demos/001-portraits/DESIGN.md)
and the [genetics sim](../../demos/002-genetics/DESIGN.md) both use it, and a
strategy game might one day. The rules for components are in the
[main design document](../../DESIGN.md).

**Status, 2026-12-29:** the code is here and works as it did before the move. Points
marked *(new)* are not built yet.

## Order of work

1. Make a character a genome and a life, with expression by sex and age, hair apart
   from style, and the new dominance.
2. Split the demos. The genetics sim starts as a draft.
3. Give the editor saved images and the first attire.
4. Connect the two with **See their children** and **Open in editor**.

## What belongs here

- The character: its genome, its life, and how to store both as text.
- Genetics: inheritance, ancestries, and what each gene does.
- Expression, geometry, light and drawing.

Panels, pages, families on screen and saved links belong to the demos. The builder
takes a character and gives a picture.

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

## A character has two parts *(new)*

    genome -> expressed for a sex and an age -> life on top -> geometry -> picture

| Part | Contains | Inherited |
|---|---|---|
| **Genome** | Shape of the face, frame, coloring, freckles, and how hair and beard grow | Yes |
| **Life** | Sex, age, weight, skin condition, injuries, hairstyle, beard trim, dye, attire, expression, small asymmetries | No |

There is no third layer. Changing an inherited feature changes the genome, so what
you see is what children can inherit. Today a look can still be laid over the genes.

Both demos exchange exactly these two parts, so nothing needs converting.

## Realism

Realism wins over convenience, but not to an extreme.

- **Genes decide what is possible, ancestry decides what is common.** Rare
  combinations, such as dark skin with blond hair, can be made. They just don't
  come up often.
- **Linked effects stay linked.** Red hair brings freckles and slightly fairer skin.
  Nothing rewrites other genes to hide that.
- **Effects fade, they don't switch off.** Dark skin makes freckles faint. Their
  genes remain, and they return if the skin gets lighter. *(new: today they vanish on
  skin that is still quite light)*
- What genes can't do, such as green hair, is dye or paint, and belongs to life.

## Genes

- **A genome is two strands of 200 genes,** one from each parent. Each gene has 16
  versions, so a genome can be stored in 200 bytes. Every combination is a valid
  person.
- **Strong genes hold designed shapes,** such as a hooked nose. Each feature of the
  face has one. A trait stays describable this way.
- **Weak genes adjust single measurements,** so no two noses are quite the same.
- **A child gets a shuffled half of each parent.** The genes of one feature are
  neighbors and mostly travel together. Skin and hair genes are scattered, so
  children of dark and fair parents usually fall in between. Mutation is rare.
- **The shuffle depends only on a seed.** Editing one gene of a parent changes only
  the descendants who inherited it.
- **Red hair takes two copies.** One copy could still give a red beard under brown
  hair. *(new)*
- **An ancestry is how common each version of a gene is.** The peoples are invented
  and not shown.

**Dominance** *(new)*. Two different versions of a shape mix, but one can win. Today
none does: the stronger usually shows about 59%, and half of all pairs are nearly
even. So changing one copy does little, and a grandparent's shape rarely returns.

- Aim for the stronger one to show about 71% in a typical pair, and at least 80% in
  about a third of pairs. The rest still mix. At 81%, families would read more
  easily, but children would seem to pick one parent's nose.
- Choose by design which shapes win, where it is now arbitrary. Bold shapes usually
  do, but not always, or families would grow bolder every generation. A few striking
  ones are recessive, so that they can skip a generation.

## Expression *(new)*

The same genes give different results depending on sex and age. Each feature has its
own timeline, where aging is now one general effect applied later.

| Stage | What begins to show |
|---|---|
| Childhood | Coloring, eyes, the basic face |
| Puberty | The full nose, jaw and brow, and the beard |
| Adulthood | Hair loss, greying |
| Old age | Longer ears and nose, sagging skin |

- **Men and women read the same genes differently,** and have separate base heads.
  Brow and jaw are softer in women. The landmarks are the same, so any nose or scar
  fits anyone.
- **A gene can wait.** A child can carry a long nose that shows only years later, and
  a mother can pass on her father's heavy beard.
- **Genes set how early hair greys or falls out,** with a little chance from life, so
  that brothers differ.
- Children also need a head of their own, with a larger skull, a shorter face and a
  smaller jaw. That comes later, but the model should be ready for it.

## Hair *(new)*

What grows is genetic. What is done with it is life. The two are mixed today.

| | Genes | Life |
|---|---|---|
| **Hair** | Texture, color, thickness, hairline, loss, greying | Length and cut, dye |
| **Beard** | How dense it is, where it grows, when it starts | Trim |

Growth limits style: a full beard on sparse growth looks thin.

## Skin and marks

- **Skin is pigment over a pale base.** Melanin sets how dark it is, and undertone is
  a small shift. Melanin also hides blood, so blushing shows less on dark skin.
- **Life changes what birth gave.** Any nose can be broken, and weather tans the skin
  and deepens some lines without touching the genes.
- **Marks attach to landmarks.** A scar through the left brow stays there on any head,
  parts the eyebrow, and can blind the eye. Tattoos and piercings should work this way.

## Open for later

- **Other peoples,** such as orcs and elves: new versions of genes and other
  pigments. Half-orcs then need nothing special. Tusks would need new geometry. Leave
  spare genes, and don't build human limits into the genome.
- **A strategy game** with up to 100,000 characters: about 20 MB of genomes. Portraits
  are built only when someone looks. Genetics must not depend on portraits, so it
  could also carry health or talent.
- **A tendency to be lean or heavy** that runs in families. Weight itself stays part of
  life.

Old links don't have to keep working for now, so genes can still move. A game with
saves to protect could only add them at the end.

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
- Weight changes the face more than the neck and shoulders.
- A nose bent toward the light is hard to see until the head turns.

## Working on it

- [traits.ts](traits.ts): shapes, colors, how common they are, and ancestries. Start
  here.
- [genetics.ts](genetics.ts): genomes, children and mutation. It knows nothing about
  faces.
- [genes.ts](genes.ts): what each gene does, and the genomes of strangers.
- [person.ts](person.ts): giving people a life, comparing and rerolling them.
- [face.ts](model/face.ts): turns a person into measurements and colors.
- [head.ts](model/head.ts): landmarks, facets and what each measurement moves.
- [hair.ts](model/hair.ts), [marks.ts](model/marks.ts): hair and beards; scars and age
  lines.
- [render.ts](render.ts): light and framing.

There is nothing to install or run here. Demos import these files directly and bring
their own Three.js. Two settings make that work, in the demo's `vite.config.ts` and
`tsconfig.json`: both point `three` at the demo's own copy.

**Never copy from a WebGL canvas.** Firefox on Android gave the previous picture, so
portraits swapped places. A large portrait is drawn directly on the page, and small
pictures are read from memory.

## Decided against

- **Laying edits over the genes.** Children didn't inherit what you saw, and every
  feature needed a confusing "natural" option.
- **Quietly changing other genes** so that an edit has no side effects. The editor
  would hide how the character works.
- **Averaging parents.** Everyone grows alike within a few generations.
