# Portrait builder: design

Makes a person and draws them. The [character editor](../../demos/001-portrait/DESIGN.md)
and the [family](../../demos/002-family/DESIGN.md) both use it, and a
strategy game might one day. The rules for components are in the
[main design document](../../DESIGN.md).

**Status, 2026-12-29:** everything below is built, except what is marked *(planned)* or *(later)*.

## Order of work

1. Stop parts from cutting through each other. See *Clipping*.
2. Give the editor saved images and the first attire.
3. Connect the two with **See their children** and **Open in editor**.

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
- **Both halves are cut alike.** Small shifts of the nose, brow and mouth keep a face uneven, not the cuts.
- **A soft plane folds the way it bulges.** So a full cheek is lit as one mass, and a thin one keeps its
  hard diagonal shadow. It turns when the plane is flat or nearly so, so the change
  can hardly be seen.
- **A shaved head has more planes on the skull.** Hair hides how few there are. Without it,
  the outline came to a point at the top and the back.
- **The neck grows out of the head** in a few large planes. Two cords run from behind the ears to the
  notch between the collarbones, the base sits further back than the head, and the back widens into the
  shoulders. Men have a thicker neck, clearer cords and an Adam's apple. Women have a slender,
  nearly smooth one. Weight hides cords and apple, and thinness sharpens them.
- **The Adam's apple is no gene yet.** It follows sex, frame, weight and luck. With the new genome, a mother
  could pass on her father's, as with beards.
- **Everyone has a gaze.** Eyes stay bright in shadow and look at the viewer. A light
  can weaken this, as the candle in Environment does.
- **Heads are turned slightly,** because a front view hides the nose and jaw.
- **Expressions are slight** and part of the person. They have no control.

The look came from an earlier Rust version. Its painterly style was left out for
now. The geometry and code here are new.

**Light is separate from the sculpture,** so that [Environment](../../DESIGN.md#environment) can bring
its own. The light described here is the default, and pictures made with it must not change.

- **Creases are darker in any light:** nostrils, the bowl of the ear, the inner side of a lock.
- **Other parts are only covered from above:** upper eyelids, the upper lip, the underside of the jaw,
  the neck. The sculpture says how covered they are, and the light says how much of it comes from
  above. A low flame reaches them. A full throat is less covered.
- **The main light is far away or a flame.** A flame stands at a point, gets weaker with distance, and lights
  whatever is placed around the person too.

## Large masses and small planes

Artists learn heads from plane heads, sculptures cut into flat planes that show how light falls.
The best known is John Asaro's *Planes of the Head*: one half has a few large planes, and the
other has the same ones cut smaller. We use such heads **to test ours, not as a template.**

- **Every small plane belongs to a large mass,** such as the front or the side of the face. Small
  cuts add variety within it. The strongest contrasts belong where two masses meet, so the
  head still reads when you squint.
- **Spend cuts unevenly.** Many at the eyes, nose and mouth, few on the forehead, cheeks and jaw.
- **Don't copy anyone's planes.** Teachers cut the same head differently, and most show one
  ideal man. Copying him would pull everyone toward the same face.
- **Some planes should break the rule.** If all obeyed, people would look bland again. A gaunt
  cheek can be character.

| Reference | What it is good for |
|---|---|
| John Asaro, *Planes of the Head* (1976) | How small planes sit inside large ones |
| Andrew Loomis, *Drawing the Head and Hands* (1956) | The large masses: first front, side and bottom, then smaller planes |
| George Bridgman | Heads as blocks and wedges, rougher than Loomis |
| Uldis Zarins, [*Form of the Head and Neck*](https://anatomy4sculptors.com/blog/form-of-the-head-and-neck-book/) | How sex, age, ancestry and fat change the form. The same authors describe [building a head from large to small](https://anatomy4sculptors.com/blog/forming-the-head-simple-to-complex/) |
| [3D Facial Norms](https://www.facebase.org/resources/human/facial_norms/notes/) | Real proportions, by sex and age. Only people of European descent, aged 3 to 40. For finding accidents, not for pulling faces to the average |
| Unfinished wooden sculptures and medieval portrait busts | Where a carver decides that one cut is enough. Not studied yet |
| Jean-Antoine Houdon, [*Écorché*](https://www.getty.edu/publications/artists-things/things/ecorche/) | Muscles without skin, for the Anatomy experiment |
| James Gurney, [*Plane Heads*](https://gurneyjourney.blogspot.com/2014/07/plane-heads.html) | A comparison of several plane heads |

We know these from web pages and memory, and haven't studied the books. Statistical heads made
from scans, such as FLAME, don't suit us: they aim for smooth, average realism.

**Ours has ten masses:** forehead with the brow, side of the head, eye sockets, ridge, side and base of the
nose, front of the cheek, mouth, chin, and underside of the jaw. The skull is separate. Which plane
belongs where was chosen by hand, in a temporary script. The list moves into the project when
Art styles needs it.

**First test (2026-12-30).** We drew 20 people with each large mass in one tone, and measured 300
for planes that stand out from their mass.

- **The large masses work.** Front, side and underside alone already read as a head. With eye
  sockets, nose, mouth and cheeks added, people can be told apart.
- **The spike beside the outer eye was a flaw.** Two bright slivers met there in 83 to 99% of
  people, at any age or weight, so it said nothing about the person. *Fixed:* the bone beside
  the eye sat too deep, so the temple folded inward. Brow, temple and cheekbone now share a
  plane, and the eye socket ends in one clean edge.
- **The dark wedge in front of the ear is mostly a flaw,** but a small one. About 80% of thin and average
  people have it from the side, at any age. It hardly shows from the usual angle, and real heads
  have some shadow there. *Left alone:* moving the point below the ear hardly changed it.
- **The hollow cheek is character.** From the side, it goes from 98% of thin old people to none of
  the heavy young ones. Keep it.
- **Not a flaw:** strong contrast at the nose, eyelids, lips and corner of the forehead. Nor is the soft
  turn from the front of the cheek to its side, which spreads over several planes.
- **A dark crease in heavy cheeks was a flaw.** It followed weight, but made full faces look
  gaunt. *Fixed:* weight now covers the step below the cheekbone.
- **A dark triangle beside the mouth is left alone.** It shows on heavy people turned away from the
  usual side. It can pass for a fold, but is sharp on young faces.

A plane that stands out on everyone is a flaw. One that follows age or weight is character, if
it fits that person.

**How to use the test:**

- **It finds suspects, and a person decides.** It also flags nostrils and lips, which should stand out.
- **How often a flaw appears isn't how much it matters.** One beside the eyes, seen from the usual
  angle, matters more than one in profile.
- **Don't trust the number alone.** One cut nearly emptied the list, but dented almost every face.
- **Look for the point that sits wrong** before cutting planes differently. New cuts alone only moved
  the spike beside the eye.
- **Close the gap each person has.** One fixed amount fixed typical heavy cheeks, but not the worst.
- **Compare the same people before and after,** from both sides, the front and in profile. Keep a fixed cast
  of about 20 with the awkward ones in it: young and old, thin and heavy, palest and darkest, shaved,
  bearded, scarred.

## A character has two parts

    genome -> expressed for a sex and an age -> life on top -> geometry -> picture

| Part | Contains | Inherited |
|---|---|---|
| **Genome** | Sex, shape of the face, frame, coloring, freckles, and how hair and beard grow | Yes |
| **Life** | Age, weight, skin condition, injuries, hairstyle, beard trim, dye, attire *(later)*, expression, small asymmetries | No |

There is no third layer. Changing an inherited feature changes the genome, so what
you see is what children can inherit.

Both demos exchange exactly these two parts, so nothing needs converting.

## Realism

Realism wins over convenience, but not to an extreme.

- **Genes decide what is possible, ancestry decides what is common.** Rare
  combinations, such as dark skin with blond hair, can be made. They just don't
  come up often.
- **Linked effects stay linked.** Red hair brings freckles and slightly fairer skin.
  Nothing rewrites other genes to hide that.
- **Effects fade, they don't switch off.** Dark skin makes freckles faint. Their
  genes remain, and they return if the skin gets lighter.
- What genes can't do, such as green hair, is dye or paint, and belongs to life.

## Genes

- **A genome is two strands of 200 genes,** one from each parent. Each gene has 16
  versions, so a genome can be stored in 200 bytes. Every combination is a valid
  person.
- **Strong genes hold designed shapes,** such as a hooked nose. Each feature of the
  face has one. A trait stays describable this way.
- **Weak genes adjust single measurements,** so no two noses are quite the same.
  Rare extremes do far more than ordinary ones, so any shape can be reached with them alone.
- **A child gets a shuffled half of each parent.** The genes of one feature are
  neighbors and mostly travel together. Skin and hair genes are scattered, so
  children of dark and fair parents usually fall in between. Mutation *(later)*.
- **The shuffle depends only on a seed.** Editing one gene of a parent changes only
  the descendants who inherited it.
- **Red hair takes two copies.** One copy gives a reddish beard under brown
  hair.
- **An ancestry is how common each version of a gene is.** The peoples are invented
  and not shown.

**The genome stays small,** so that a large simulation can hold everyone. 200 bytes a person
is about 20 MB for 100,000 people. New features should use spare genes first.

**How real it is.** Passing on is close to nature: one shuffled strand from each parent,
with about one crossover for each chromosome. So are red hair, eye color, and skin tone as
a sum of genes, although people have about 20,000 genes on 23 pairs. **The strong shape
genes are our biggest invention.** Real faces come almost entirely from many weak genes.
We keep them for now, because they make faces distinct and easy to describe.

**Sex chromosomes.** One of the ten pairs is X and Y, so sex belongs to the genome, not to
life.

- A father passes his Y unchanged to sons, and his X unchanged to daughters. A mother
  shuffles her two X chromosomes like any other pair.
- The main gene for hair loss is on the X. A man gets it only from his mother, so it can
  come from her father. Two genes for thickness of hair are there too, and most of the other
  places are spare.
- **The Y is a marker.** Its other genes are silent, but kept. The editor changes sex by
  flipping the marker, so changing back restores the same person.

**Dominance.** Two different versions of a shape mix, but one can win.

- The stronger one shows about 71% in a typical pair, and at least 80% in a quarter of
  pairs. The rest still mix. At 81%, families would read more easily, but children
  would seem to pick one parent's nose.
- The order of the shapes in [traits.ts](traits.ts) decides which wins. Bold shapes
  usually do. A few striking ones, such as the hooked nose and the jutting jaw, are
  near the end, so that they can skip a generation.
- Measured on 600 families: two thirds of a child's clear features match a parent, up
  from 56% when no shape was meant to win. A grandparent's shape skips a generation as
  often as before, about once a child. After ten generations faces are as bold as in
  the first, and about a fifth less different from each other.

## Expression

The same genes give different results depending on sex and age. Each feature has its
own timeline.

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
- Children *(later)* also need a head of their own, with a larger skull, a shorter face and a
  smaller jaw. The timelines already start in childhood.

## Hair

What grows is genetic. What is done with it is life.

| | Genes | Life |
|---|---|---|
| **Hair** | Texture, color, thickness, hairline, loss, greying | Length and cut, dye |
| **Beard** | How dense it is, where it grows, when it starts | Trim |

Growth limits style: a full beard on sparse growth covers only the chin, and one on a
man of 18 hardly shows. Beards start at the chin and reach the cheeks last.

**Beards vary a lot.** Growth responds steeply to its genes, so a small difference in genes
can show clearly. Of 500 older men, about 10% grow almost nothing, and 30% a dense beard.
Ancestries differ.

## Skin and marks

- **Skin is pigment over a pale base.** Melanin sets how dark it is, and undertone is
  a small shift. Melanin also hides blood, so blushing shows less on dark skin.
- **Life changes what birth gave.** Any nose can be broken, and weather tans the skin
  and deepens some lines without touching the genes.
- **Marks attach to landmarks.** A scar through the left brow stays there on any head,
  parts the eyebrow, and can blind the eye. Tattoos and piercings should work this way.

## Clipping

Parts often cut through each other, such as skin through hair. The cause is general. Parts are built separately and kept apart by
fixed distances. Hair is placed only at a few points, so it can cut through the head between
them. Head and neck are already one closed skin, which ends inside the collar.

*(Planned)* General rules instead of one fix for each case:

1. **Remove what is covered.** Skin under hair, beards and collars is cut away or pulled
   inward, so it can't come through.
2. **Build in layers.** Each part is pushed outside everything beneath it, also between its
   points.
3. **Limit turning** to about 70° to each side.
4. **Check automatically.** Generate hundreds of people, measure where parts cross, and look
   at the worst.

*Open:* hair that rests on shoulders is the hardest case, and may need its own rule. Pushing
parts outward could also make hair and beards look thick. Attire will add more layers, so
this comes first.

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

- Parts cut through each other. See *Clipping*.
- **Eyes have tiny gaps at the corners,** between the eye and its lids, seen from above or from the
  side. They pass for eyeliner on a dark background, but a bright one would show through. Close them
  before the snowy field.
- Long hair can look stringy behind the neck, especially when coily.
- Age lines sometimes look drawn on rather than carved.
- Several bold features at full strength can become caricature.
- Hair, beards and coloring still do much of the work of telling people apart.
- **Very heavy faces break into separate bulges.** Cheek, mouth, chin and throat each stand out, with
  dents between them, where fat should join them into a few full masses. It shows in the usual
  light, and much more in light from below. The dark triangle beside the mouth is probably part
  of it. *Later:* Anatomy, with fat as a layer over bone. Judge it in both lights.
- Weight changes the face more than the neck and shoulders.
- A nose bent toward the light is hard to see until the head turns.

## Working on it

- [traits.ts](traits.ts): shapes, scales, what life can do, and ancestries. Start here.
- [genetics.ts](genetics.ts): genomes, and what a parent passes on. It knows nothing about
  faces.
- [genes.ts](genes.ts): what each gene does, and the genomes of strangers.
- [body.ts](body.ts): how genes show in a man or a woman of some age.
- [change.ts](change.ts): changes to a genome by what shows, for friendly controls.
- [person.ts](person.ts): characters and their lives, describing and comparing people.
- [text.ts](text.ts): a whole character as about 300 letters, for links and files.
- [face.ts](model/face.ts): turns a body and a life into measurements and colors.
- [head.ts](model/head.ts): landmarks, facets and what each measurement moves.
- [neck.ts](model/neck.ts): the neck and the tunic.
- [hair.ts](model/hair.ts), [marks.ts](model/marks.ts): hair and beards; scars and age
  lines.
- [light.ts](light.ts): what shines on a person, and the default light.
- [render.ts](render.ts): drawing and framing.

There is nothing to install or run here. Demos import these files directly and bring
their own Three.js. Two settings make that work, in the demo's `vite.config.ts` and
`tsconfig.json`: both point `three` at the demo's own copy.

**Never copy from a WebGL canvas.** Firefox on Android gave the previous picture, so
portraits swapped places. A large portrait is drawn directly on the page, and small
pictures are read from memory.

## Decided against

- **Describing a mix by the shape it happens to resemble.** A broad and a pointed nose can
  look most like a snub one, but the name only confuses. The two copies are named instead.
- **Laying edits over the genes.** Children didn't inherit what you saw, and every
  feature needed a confusing "natural" option.
- **Quietly changing other genes** so that an edit has no side effects. The editor
  would hide how the character works.
- **Averaging parents.** Everyone grows alike within a few generations.
