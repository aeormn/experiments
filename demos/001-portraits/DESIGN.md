# Procedural Portraits: design

A character editor. You make one person with a memorable face and attire, and keep
the picture. The question for visitors: **what makes a face this particular person?**

First version: 2026-12-29. How people are made and drawn is in the design of the
[portrait builder](../../components/portraits/DESIGN.md). The collection's rules are
in the [main design document](../../DESIGN.md).

**Status, 2026-12-29:** the published version still holds the editor and the genetics
together, and opens on a family. The family and the genes move to the
[genetics sim](../002-genetics/DESIGN.md). They stay here until it is ready to publish.

## The experience

- **One person fills the page,** beside the panel on a desktop and above it on a
  phone. A large face makes the strongest impression.
- **The page never scrolls.** Features form groups, with one set of options visible at
  a time. On small screens the options are a row that slides sideways.
- Click a feature on the face, or choose it in the panel. Options are drawn on that
  same person, so a nose is judged in context.
- Randomize a feature or the person. A locked feature survives both.
- Undo steps back one change. The address holds the character.

## Planned

**It edits the genome without mentioning genes.** It is the friendly way to do what
the genetics sim shows in full. The controls speak of features, such as a hooked nose.

- **Choosing a shape sets both copies** of its gene, so children reliably inherit it.
  Untouched features keep what they hide.
- **Strength moves the weak genes** behind a shape. By calculation they reach nearly
  the whole range of today's slider, except for the softer brow and jaw of women.
- **Fine-tuning** offers the weak genes one by one, such as the height of the bridge.
- **Side effects are shown, not hidden.** The pictures include them, and a short text
  or tooltip explains them. A control that does little, such as freckles on very dark
  skin, stays available and says why.
- **Nothing is called "natural".** A generated nose is a mix, so the closest shape is
  marked only when it is clear. Each feature can return to the face you started with.
- **Genes that don't show yet,** such as hair loss at 20, are pictured at an age when
  they do.

The groups separate what grows from what is done with it: **Shape, Features, Skin** and
**Hair** are genes. **Life** holds age, weight, condition and injuries. **Style** holds
the haircut, beard trim and dye, and later attire.

**Save as an image.** The file can also contain the character, so that dropping it back
restores them. Many sites remove such data, so the link stays the reliable way.

**Attire** is grounded and medieval, in a few materials and colors. Ornate fantasy
pieces can come later. In this order:

1. Collars and shoulders: tunic, cloak, fur, armor.
2. Jewelry and piercings, attached to landmarks.
3. Headwear. It has the biggest effect and is the hardest, because it must work with
   every hairstyle.

Culture stays separate from ancestry: birth shapes the face, and culture decides what
is done to it.

**See their children** opens the character in the genetics sim. The link holds the
whole character. A person can come back the same way.

Backgrounds can wait, and a control for expressions can wait longer.

## Until the code moves

- [traits.ts](src/traits.ts): shapes, colors, how common they are, and ancestries.
  Start here.
- [genetics.ts](src/genetics.ts): genomes, children and mutation. It knows nothing
  about faces.
- [genes.ts](src/genes.ts): what each gene does, and the genomes of strangers.
- [person.ts](src/person.ts): giving people a life, comparing and rerolling them.
- [head.ts](src/model/head.ts): landmarks, facets and what each measurement moves.
- [hair.ts](src/model/hair.ts), [marks.ts](src/model/marks.ts): hair and beards;
  scars and age lines.
- [render.ts](src/render.ts): light and framing.
- [family.ts](src/family.ts), [gene-view.ts](src/gene-view.ts): the family, and the map
  of its genes. These go to the genetics sim.
- [main.ts](src/main.ts), [link.ts](src/link.ts): the page and its address. Raise the
  version in link.ts when a change would give old links different people. They then
  open the first family instead of being misread.

Tested in Chrome and Firefox on a Mac, but not in Safari or on a real phone.
