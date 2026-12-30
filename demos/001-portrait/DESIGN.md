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
- **The page never scrolls.** Features form groups, and one feature is open at a time.
- Click a feature on the face, or choose it in the panel.
- **New person** and **Small change** work as in [Family](../002-family/DESIGN.md). A small
  change nudges a face you almost like. A single feature can be randomized too, and a locked
  one survives all three.
- Undo steps back one change. Reset returns to the last new or opened person.
- The address holds the whole character, so it doesn't depend on how strangers are made.

## The controls

**They edit the genome without mentioning genes.** It is the friendly way to do what
[Family](../002-family/DESIGN.md) shows in full. The controls speak of features, such as a hooked nose.

- **What comes in amounts has sliders,** two to four for each feature of the face. They are a
  selection from 45 measurements, and chance varies the rest. Their ends have no names, so
  that moving them is a discovery.
- **What comes in kinds has named buttons,** such as haircuts and scars. There are no pictures:
  they took the room of the face and gave the answers away.
- **A slider moves only the weak genes of one measurement,** so nothing else changes. They do
  little for most people, but their rare extremes reach any face from any other.
- **Both copies change,** so children inherit it from either. An extreme setting is passed on
  more weakly than a designed shape: with an ordinary partner, less than half of it.
- **Sliders of colors show the colors** on their track. If the track has one color, the slider
  does nothing for this person, such as gold in blue eyes.
- **A control that does little says why,** such as freckles on very dark skin, or hair loss at 20.

The groups separate what grows from what is done with it: **Shape, Features, Skin** and
**Hair** are genes. **Life** holds age, sex, weight, condition and injuries. **Style** holds
the haircut, beard trim and dye, and later attire.

## Planned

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
- [cast.ts](src/cast.ts): new people and small changes, and keeps locked features.
- Everything that makes, draws and stores a person is in the
  [portrait builder](../../components/portraits/DESIGN.md).

Tested in Chrome and Firefox on a Mac, but not in Safari or on a real phone.

## Decided against

- **Pictures of every option.** See *The controls*.
- **A description of the person** under the title. It was noise.
- **Changing the designed shape under a slider** to come closer. It jumped, and often stopped short.
