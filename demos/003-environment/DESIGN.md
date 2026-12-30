# Environment: design

Someone in a place. The question for visitors: **what makes a person look like they are really
there?** The plan for all three places is in the [main design document](../../DESIGN.md#environment),
and people come from the [portrait builder](../../components/portraits/DESIGN.md).

First version: 2026-12-30, with only the candlelit room.

## The room so far

A person, a candle and a plain plaster wall. With only these, the person already feels like they belong there, so
a beam or a table has to add something.

- **One flame lights everything:** the face, the wall behind it, and the shadow on the wall. A little warm
  light comes back from the room, so that the dark side is almost black but not empty.
- **The candle moves, and so does the shadow.** Close by, it is huge and swallows half the room. Further away, it
  shrinks to a clear outline.
- **A tall picture is framed anew.** The candle stands more in front, so that a phone shows it too.
- **Dragging turns the person.** The candle and the wall stay still, so the light moves across the face.
- **The flame is mostly calm.** Now and then a draft passes, and light and shadow move together.
  It stands still for people who prefer less motion.
- **Eyes adapt, but not completely.** A distant candle leaves a darker room. Dark and pale faces lose about as much
  to shadow, because the picture adapts a little to the skin.
- **Eyes barely shine in the dark.** They follow the light, and stay only a little brighter than the skin around them.
- **The wall is cut like the people,** in large planes that never quite line up, and quieter than any face.

A link keeps the person and the distance of the candle. A link from Portrait works too, once its ending is
pasted here.

## Known weaknesses

- On a phone the candle leaves the picture once it is further away. Then only its glow shows where it is.
- With long hair and a close candle, the shadow fills the whole right side and has no outline.

## Working on it

- [flicker.ts](src/flicker.ts): how a candle burns. It knows nothing about drawing.
- [room.ts](src/room.ts): the wall, the candle and the light.
- [main.ts](src/main.ts): the person, the controls and links.
