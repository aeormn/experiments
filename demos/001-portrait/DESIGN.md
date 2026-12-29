# Portrait: design

A character editor. You make one person with a memorable face and attire, and keep
the picture. The question for visitors: **what makes a face this particular person?**

First version: 2026-12-29. How people are made and drawn is in the design of the
[portrait builder](../../components/portraits/DESIGN.md). The collection's rules are
in the [main design document](../../DESIGN.md).

The family it once opened on is now [an experiment of its own](../002-family/DESIGN.md).

## The experience

- **One person fills the page,** beside the panel on a desktop and above it on a
  phone. A large face makes the strongest impression.
- **The page never scrolls.** Features form groups, with one set of options visible at
  a time. On small screens the options are a row that slides sideways.
- Click a feature on the face, or choose it in the panel. Options are drawn on that
  same person, so a nose is judged in context.
- Randomize a feature or the person. A locked feature survives both.
- Undo steps back one change. Reset returns to the person as last randomized or opened.
- The address holds the whole character, so it doesn't depend on how strangers are made.

## The controls

**They edit the genome without mentioning genes.** It is the friendly way to do what
[Family](../002-family/DESIGN.md) shows in full. The controls speak of features, such as a hooked nose.

- **Choosing a shape sets both copies** of its gene, so children reliably inherit it.
  Untouched features keep what they hide.
- **Strength moves the weak genes** behind a shape. They reach from
  barely visible to well beyond the design.
- **Fine-tuning** *(later)* offers the weak genes one by one, such as the height of the bridge.
- **Side effects are shown, not hidden.** The pictures include them. A control that does little, such as freckles on very dark
  skin, stays available and says why.
- **Nothing is called "natural".** A generated nose is a mix, so the closest shape is
  marked only when it is clear. Later, each feature can
  return to the face you started with.
- **Age is pictured** at 20, 40, 60 and 80, and the slider reaches the years between.
- **Genes that don't show yet,** such as hair loss at 20, are pictured at an age when
  they do.

The groups separate what grows from what is done with it: **Shape, Features, Skin** and
**Hair** are genes. **Life** holds age, sex, weight, condition and injuries. **Style** holds
the haircut, beard trim and dye, and later attire.

## Planned

**Sliders instead of pictures.** The pictures take too much room, help little, and spoil some
of the discovery. Each feature gets two or three sliders, such as the length, width and
bridge of a nose, and everything in a group is visible at once. They replace the choice of a
shape, its strength and fine-tuning. Strangers are still made from the designed shapes. This
comes after the new version of [Family](../002-family/DESIGN.md).

- *Open:* which sliders does each feature get, and how many fit on a phone?
- *Open:* weak genes alone don't reach the boldest shapes. A slider may also have to change
  the strong gene, without a visible jump.
- *Open:* what happens to things that are kinds and not amounts, such as haircuts and scars?
- *Open:* a hooked nose now takes several moves. Is that discovery or work?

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

**See their children** opens the character in [Family](../002-family/DESIGN.md). The link holds the
whole character. A person can come back the same way.

Backgrounds can wait, and a control for expressions can wait longer.

## Working on it

- [main.ts](src/main.ts): the page.
- [cast.ts](src/cast.ts): finds strangers worth a portrait, and keeps locked features.
- Everything that makes, draws and stores a person is in the
  [portrait builder](../../components/portraits/DESIGN.md).

Tested in Chrome and Firefox on a Mac, but not in Safari or on a real phone.
