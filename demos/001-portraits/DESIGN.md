# Procedural Portraits: design

One person at a time, whose features you can change one by one. A second view
shows four unrelated people side by side. The question for visitors: **what makes a face this particular person?**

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

- **One person fills the page,** beside the panel on a desktop and above it on a
  phone. A large face makes the strongest impression.
- **The page never scrolls.** The features form five groups, with one set of
  options visible at a time. Four hold what people are born with or wear, and
  **Life** holds what happened to them. On small screens the options are a row that slides
  sideways.
- Click a feature on the face, or choose it in the panel. Options are drawn on
  that same person, so a nose is judged in context.
- **All four** shows two men and two women. Choose one to change them. A family
  could later use this view, with its own arrangement.
- Randomize a feature, a person or all four. Locked features survive the first
  two kinds: a locked feature can't be rerolled, and it stays when the person is.
- Undo steps back one change, and shows the person it affects. Reset returns a person to how they were generated,
  keeping features that were locked at the time.
- The address holds all four people, every edit and who is open. Locks and head
  turns are not saved.

## How a person is made

    seed + edits -> traits -> measurements and colors -> geometry -> picture

Traits belong to three layers:

| Layer | Contains | Can be inherited later |
|---|---|---|
| Born | Bone structure, features, frame, coloring, freckles, hair texture | Yes |
| Lived | Age, weight, condition of the skin, scars, a broken nose | No |
| Worn | Hairstyle, beard | No |

- **Designed shapes, not raw sliders.** A trait is a named shape, such as a
  hooked nose, and a strength. This keeps faces describable and lets traits be
  passed on.
- **Some features are scales.** Skin tone, frame and weight have no kinds, only
  more or less. Their pictures are places along the scale, and the slider reaches
  everything between them.
- **Skin is pigment over a pale base.** Melanin sets how dark it is, and undertone
  is a small shift. Melanin also hides blood, so blushing shows less on dark skin.
  Other pigments could be added for other kinds of people.
- **Life changes what birth gave.** Any nose can be broken, and weather tans the
  skin and deepens some lines without touching the inherited tone.
- **One or two features stand out.** The generator keeps the rest quieter. An
  edited feature always shows at the strength you chose.
- **Ancestry is a set of tendencies.** It makes some features and colors more
  common and rules out few. The peoples are invented and not shown.
- **Men and women have separate base heads** with the same landmarks, so any
  nose or scar fits anyone.
- **Four people are cast as a group.** Each is chosen from several candidates to
  differ from the others, mostly in skin tone, age, hair and outline.
- **Marks attach to landmarks.** A scar through the left brow stays there on any
  head, parts the eyebrow, and can blind the eye. Tattoos should work this way.

## Where to change things

- [traits.ts](src/traits.ts): shapes, colors, how common they are, and ancestries.
  Start here.
- [person.ts](src/person.ts): generating, casting and rerolling people.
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
open the first faces instead of being misread.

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
- Tested in Chrome and Firefox on a Mac, but not in Safari.

## Later

Roughly in this order, and none of it planned in detail:

1. **Family resemblance,** once single faces are distinct enough.
2. **Illness,** which should change the shape of a face as well as its color.
3. **Clothing cultures, tattoos and piercings.** Culture stays separate from
   ancestry: birth shapes the face, and culture decides what is done to it.

A dynasty simulator belongs in its own experiment.
