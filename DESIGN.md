# Experiments

A curated collection of self-contained interactive studies. Each explores
one subject deeply enough to be worth playing with on its own.

## Scope

A good experiment has a question visitors can investigate by changing
something and observing the result. Keep features that deepen that question.
Give an idea its own entry when it changes what the visitor is there to do.

- **Portrait** is a character editor. It can grow into attire,
  aging, and saved pictures.
- **Family** changes grandparents and shows who inherits it. A dynasty simulator belongs elsewhere.
- **Environment** puts someone in a place and changes the place. It doesn't change who they are.
- **Body** *(next)* shows the whole person, beyond the face.
- These four are the exception to the rule above. They share a person, so they will become connected
  scenes of one project, [People](#people-one-project-with-connected-scenes).
- **Procedural Landscapes** lets visitors walk one region and tune its
  generation and rendering in place. Combat builds deserve their own
  experiment with a simple arena.
- **Tiny Planet** can support a complex ecosystem. A visitor should still
  be able to change one condition and follow its consequences.

Publish a satisfying version when it's ready. Extend it over time without
renumbering it or changing its address.

## Roadmap

**The next experiments are about procedural humans.** They build on the shared
[portrait builder](components/portraits/DESIGN.md) and may add to it. **Whole bodies that move come first,**
because together they open the way to small game-like experiments. Tiny Planet and Procedural Landscapes
wait. People with bodies could one day live in both.

Names are provisional, and the order can change.

| | Step | Question or result | Needs |
|---|---|---|---|
| 1 | **Body: a rough test** | Does the carved look survive a whole figure that walks? | |
| 2 | **People** | Portrait, Environment and Family become scenes with the same main character | |
| 3 | **Body** | What makes a whole person, beyond the face? | The test, People |
| 4 | **Movement** | How much of a person shows in their walk? | Body |
| 5 | **A small game-like experiment** | One character to control in a simple place, and later several | Movement |

The rest can wait without holding up any of this:

| | Question | Needs |
|---|---|---|
| **More places for Environment** | What makes someone look like they are really there? Only the candlelit room is built | |
| **Art styles** | What does a painter keep of a face, and what do they leave out? | The candlelit room |
| **Anatomy** | How do bone, muscle and fat make a face? | |
| **Expressions** | How little has to move before we read a mood? | Anatomy |
| **Lifetime** | What is someone born with, and what does life add? | Anatomy, Expressions, children's heads |
| **Humanoids** | How far can a face go from human and still work? | Anatomy, new genome |
| **Dogs** | Does the system hold for animals that vary far more than we do? | Anatomy, and genes of their own |
| **Hair** | How do strands, curls and braids fall and move? | |
| **Islands** | When do separated people start to look like different peoples? | New genome |

### People: one project with connected scenes

**Decided 2026-12-30: the demos about a person merge.** People get attached to someone they made,
and then want to do things with them. The main complaint of an early visitor was that a character
from Portrait can't be used in Family. Merging gets harder with every new demo, so it shouldn't wait long.

**One person moves between scenes.** It isn't one page with all the controls.

- **One scene shows at a time,** with only its own controls, so a phone has little more to show than
  now. The new part is a small switcher.
- **Each scene keeps its own question, opening, look and address.** Otherwise scenes turn into
  tabs of an editor.
- **An unfinished scene can stay hidden** while the others are public.
- **Old addresses lead to the matching scenes,** because Portrait, Family and Environment are published.

| | |
|---|---|
| **One person, seen in different ways** | Portrait, Environment, Body, Movement, and later Art styles, Expressions and Lifetime |
| **Several people** | Family |
| **Separate experiments** | Dogs, Islands and any game. A game could still accept a person from here |

**There is one main character,** the same in every scene. Portrait changes them, and the other scenes show them.
Nobody has to return to Family after an edit.

**In Family, the main character is one of the four grandparents.** The other three are strangers, who can be
rerolled as now but not edited.

- **The main character looks the same as everywhere else,** with their own age, haircut and scars. Only genes are passed on.
  A young grandparent is fine, if the visitor made one.
- **They have an Edit button** that leads to Portrait, in place of New person and Small change. One careless
  click shouldn't replace someone who took an hour to make.
- **They are easy to find.** They always belong to the same couple, and are chosen when Family opens, so their lines are lit.
- **A change of sex** moves them to the other place in the couple, and a new stranger becomes their partner.
- **The descendants follow an edit.** What a child inherits depends on a seed, so a change reaches only those
  who got the changed genes.
- **Children and grandchildren are left to chance.** They can only be rerolled, and don't appear in other scenes.
- **A link to Family holds one whole person,** and seeds for everyone else. Links to other scenes hold only
  the main character, so the browser should remember the family.

*Later:* editing all four grandparents. It is tempting, but we don't know yet how it should work. Family should
let any grandparent be a whole person or a seed, so that this stays possible.

**Order:**

1. The rough test of Body, on its own as a draft. It may fail or change a lot.
2. Portrait and Environment merge.
3. Family joins, with the main character as a grandparent.
4. Body becomes a scene, and then Movement.

The number of the merged project is open. It could take over 004 from the test.

### Body

**It starts as a rough test, `004-body`:** an average man of about 35 with short hair, a belted tunic,
trousers and boots. He stands or walks in place on a plain floor.

- **About 6 heads tall.** Real adults have 7.5. Bigger heads and hands keep faces readable and suit the look.
- **Proportions are adjustable from the start.** Legs, arms, torso, shoulders, hands and head change separately,
  and later age, height and frame move them together.
- **He has joints from the start,** because adding them later means rebuilding the body.
- **Clothes hide most of the anatomy.** Hands begin as carved mitts with a separate thumb.
- **He uses the same people as Portrait.** The builder has to give a head and neck without the tunic, and
  light and frame a whole figure. The pictures in the other demos must not change.
- **The test has sliders for proportions, a close and a full view, and a plain silhouette.** The sliders
  are for us. Visitors would later change age, weight and build.

It succeeds if:

1. the silhouette reads as a grown man,
2. the head seems to belong to the body,
3. he still looks carved while walking, with no flickering facets or collapsing joints,
4. we want to see a second person.

If the third fails, try separate carved parts that meet at the joints, like a wooden figure.

**The second test is a heavy old woman in a long dress.** She is difficult in almost every way he isn't.
After that, people should differ in outline and posture, and not only in width.

What to watch:

- **Adults may look like children in costume,** because 6 heads is also what a real child of six has. Broad
  shoulders, long legs, big hands and heavy boots should prevent it.
- **The shoulders of the bust are too narrow for a body.** They are about 1.2 head heights wide, and
  real ones are nearer 2.
- **A face is small on a whole figure,** so outline, posture and clothes must carry the character.

**Children come later,** because they also need a head of their own. Roughly 4.5 to 5 heads would suit a child of six, and
4 a toddler. Try such proportions early, to make sure that nothing breaks.

**The body needs neither Anatomy nor the new genome.** Sex, age, weight and frame are enough to begin.
Height has no gene yet. Unclothed bodies would need Anatomy.

### Movement

**The walk is made from the person,** and not from recorded clips. Leg length sets the pace, and age,
weight and temperament shape the rest. Clips look natural sooner, but make everyone
move alike, and some licenses don't allow the files in a public repository. They may
suit complex actions later, such as fighting.

- **Slightly stiff, weighty movement** may suit carved people better than smooth realism.
- **Life comes from small things first:** breathing, shifting weight, turning the head, a gaze that follows.
- **The hard part is fitting every body.** Feet slide, arms pass through bellies, and long hair cuts into shoulders.
- **Moving faces come much later,** after Anatomy. The head stays a separate part on the neck, so
  that they don't need a new body. Blinking would be the first step, and needs eyelids that close.

### The look of people

**Decided 2026-12-30: the original carved look stays.** Flat facets, one tone each, and one
material for skin, hair and cloth. It began as a meeting of Warcraft 3 and Mount & Blade, and
became something of its own: **painted wooden portrait sculpture** describes it best.

We tried to improve it and rolled everything back:

| Experiment | What happened |
|---|---|
| **Smooth shading and rounder shapes** | People looked more like people and less like carvings, but bland and safe, as in films for children |
| **Bone, eyes, skin and harder light on top of smooth skin** | Better faces, but the skin turned plastic, and they could be from any other game |
| **Flat facets with curved borders** | Cleaner outlines, most of all on bald heads. The best of these on its own |
| **Different materials for skin, hair and cloth** | Reddish shadows and shining locks looked plastic again |
| **Two-tone hair, blended or one tone for each lock** | Didn't work. On so few large planes, grey looks like a painted marking |
| **Fuller cheeks and a second chin for heavy people** | Fixed the shape. Brought back later without the new rendering |

What we learned:

- **The roughness is the character.** Small uneven planes and dull shadows do much of the work.
  Each change took a little of it away and seemed like an improvement on its own.
- **Judge a whole face beside the original,** and not whether a change fixes a flaw.
- **Fix ugly facets by changing the shape.** Smoothing only hides them.
- **People may be awkward, severe or ugly.** Making them prettier is a step back.

**The sculpting is done for now.** Wrinkles, cheeks, bald heads and the bone beside the eye are fixed.
More polishing would risk the roughness, and Anatomy may change how landmarks are placed. What we
left is in the [builder notes](components/portraits/DESIGN.md#large-masses-and-small-planes).

Still open:

- **Skin, hair and cloth look like the same material.** The next idea is to tell them apart by shape,
  under the same matte light: broad, quiet planes for skin, long overlapping wedges for hair, short
  broken ones for beards, and thick edges and a few uneven folds for cloth. The collar is a
  good place to start. It would help to have such clothes before the snowy field.
- **Eyes are alike.** Heavier upper lids on some people, and more variety in how much white shows,
  could tell a tired face from an anxious one. Keep the faceted iris, the gaze and the highlight.

The code is on the local branch `look-experiments`, with a page for comparing the looks.

**Later:** stronger expressions, clothes and roles may add more than rendering can. A role, such as
soldier, scholar or shepherd, would make clothes, expression and hair agree. It belongs to a
person's life and not to their genes.

### Environment

You put a person in a place. The light, the background and the air all follow from it.

| | Candlelit room | Snowy field | Forest edge |
|---|---|---|---|
| **Main light** | One close, warm flame | A pale, wide sky | Sun broken up by leaves |
| **Reflected light** | A little warm brown from wood and plaster | Strong, cool white from below | Green from grass and leaves |
| **Air** | Dark, with a glow near the flame | Haze and falling snow | Slight mist between the trees |
| **Background** | Plaster wall, beam, edge of a table | Low hills, a few bare trees | Layers of trunks, a bright field behind |
| **Movement** | Flickering light and shadow | Falling snow | Patches of light drifting over the face |
| **Its own slider** | Distance of the candle | Heaviness of the snow | Height of the sun |
| **Hardest part** | Hiding much of a face without losing the person | Pale skin and white hair stand out | Patches of light don't look like stains |

**Build them in this order.** The room has the simplest background and the hardest light, so it
shows soonest whether the look of people and the light work together. More places, times of day
and weather come later.

- **One system with different settings:** a main light, light from above and below, haze, a
  background, and something in the air. A game could use the same system.
- **The person and the scene change separately,** each with its own seed. Keeping one while
  changing the other shows what the place does.
- **Dragging turns the person.** The place stays still, so the light moves across the face.
- **The place leaves signs on the person,** such as snow on hair and shoulders, or a nose red
  from cold. They aren't saved with the person. Attire comes later.
- **Eyes follow the scene.** They partly ignore light now, and would seem to glow in the dark.
  They stay a little brighter than the skin around them, so that they can be read. In the
  room one eye may disappear, but the other keeps the gaze.
- **Exposure adapts to the dark,** as our eyes do, but night still looks like night. It follows
  the lit side of the face, so that people of every skin tone lose about as much to shadow.
- Scenery is a stage seen from one side, carved like the people and quiet enough for the face
  to lead. Places to walk through belong to Procedural Landscapes.

**The candlelit room may hide much of a face.** Portrait shows nearly everything, because it is
an editor. Here half a face can go dark, and hair can melt into the background.

- **It needs its own light,** and not a warmer version of ours, whose sky, fill and rim light
  leave nothing dark. Lit edges on hair need a source, such as a dim window behind.
- **Shadows stay fairly crisp,** because a flame is small. Soft ones suit the snow.
- **A close flame doesn't weaken the carved look.** Hard edges between planes and crisp shadows carry it.

**Light is already separate from sculpture.** A place can bring its own, and the jaw, neck and eyelids
catch light from a table. See the [builder notes](components/portraits/DESIGN.md#the-look). Separating
the way people are drawn waits for Art styles.

Whatever works here stays here. It isn't a reason to change the look of Portrait.

**Steps for the room:**

1. *(Done)* Separate light from sculpture. Portrait and Family look the same as before.
2. *(Done)* Close the underside of the jaw, and give the neck a shape.
3. *(Done)* Test one light value for each facet. There was no visible difference, not even with a close flame, so
   light stays at every point. If skin ever looks airbrushed beside a flame, switching is a small change.
4. *(Done)* Build the room: the person, the flame and a plain wall that catches the person's shadow. It
   works without more scenery. See the [demo](demos/003-environment/DESIGN.md).

The dark side may get almost black, as long as the lit side keeps one eye, the nose and the mouth.

How to judge it:

1. With the background hidden, can you tell the place from the face alone?
2. Is one person clearly the same in all three places?
3. Do the palest and the darkest people look good everywhere?

### Art styles

One experiment with a few well-developed styles. **Oil comes first,** and the next style waits
until it looks good. The aim is a dark, warm portrait in the manner of the 17th century, with
thick paint in the light and thin paint in the shadows.

**The visitor limits the number of strokes.** With about 40, the painter manages a few masses and one
eye. With 2,000, a finished portrait. What goes first and what stays is the answer to our question.

- **Strokes go where they matter for this person.** The builder already knows which features are
  unusual. A hooked nose gets attention, and a plain ear gets three strokes or none.
- **Strokes may cross facets** and leave small ones out, but the large masses stay. Only the
  person must remain recognizable, not the carving.
- **The painter starts from the large masses.** Every plane of the face is already
  [sorted into them](components/portraits/DESIGN.md#large-masses-and-small-planes), which says where the
  first 40 strokes go.
- **A painter also chooses the light, the pose and the crop,** so a style may bring its own.

*The test:* at how few strokes can you still pick the person out of a lineup?

**Woodcut is the likely second style.** Flat planes turn naturally into areas of parallel cuts, and it
is as far from oil as possible. Charcoal or chalk could follow. Tempera and early Renaissance
portraits want even light, not the candlelit room.

The results are still pictures. Strokes follow the planes of the face, because the builder
knows its shape, light and parts. A filter over a finished image can't do that.

Materials such as clay, marble and bronze are a separate, smaller idea. Realism is
much harder, because it needs a smooth head, skin and real hair.

### Anatomy

**A new foundation for the builder, and not only a cutaway to look at.** Bone, cartilage,
muscle and fat decide where the landmarks of a face are. Moving faces, aging, unclothed bodies, orcs and
dogs can then share the same layers, each with its own skeleton.

- **It moves landmarks and doesn't simulate flesh.** The facets are still designed. This keeps
  the carved look and the speed, and scars and hair stay attached.
- **Bone and fat matter most for a face at rest.** Muscles barely shape its surface, according to
  *Form of the Head and Neck*. They matter once it moves.
- **How planes are cut may follow from bone and fat too.** The same diagonal from cheekbone to chin
  appears on almost everyone, so an expressive feature became part of the pattern. It shouldn't be
  random, or families would look less alike. A cut can change only while the planes are nearly flat,
  or the face jumps when a slider moves.
- **Temperament separates from anatomy.** Both use the same measurements now, so a sad
  expression partly cancels a brow that was stern from birth. Muscles should act on top of bone.
- **Aim for a closed solid.** It removes many visible gaps, and [3D printing](#3d-export) needs it.

Start with a prototype of one head. It replaces the current builder only if:

1. faces are at least as distinct as now,
2. the jaw and brow move believably,
3. an orc skull needs no special handling.

Otherwise the builder stays, and muscles are added on top of it.

**The sliders for Portrait and the work on clipping wait for this,** because both depend on
how a head is put together. This changes the order in the design of the builder. Only the open
jaw was closed earlier, for Environment.

### The new genome

Change it once, after Anatomy shows which bones and tissues need genes. Links to old people
then break only once.

**Stay at 200 genes.** A short genome can be shown whole and followed by eye, and lets large
simulations hold many people. Only 17 genes are spare now, 16 of them on the X, so room has
to come from elsewhere:

- **Fewer weak genes.** They take 135 places, three for each of 45 measurements. Two for each
  would free 45. *To test:* compare variety, family resemblance, and how alike people are
  after ten generations with the current genome.
- **Shared genes where nature shares them,** such as overall size, heavy bones, or where fat
  settles. Traits must really go together in life, and enough variety must remain. Separate
  genes still adjust each part. Never link unrelated traits just to save room.
- **Unused versions.** A gene has 16, and no feature has more than 10 designed shapes. Orc jaws
  and elf ears can use the rest. Horns and tusks also need a few genes.

**Richer ancestries.** They now affect the designed shapes, coloring, curl, frame and beard,
but not the weak genes, which are random for everyone. They should shift those too, so that a
people is recognizable by more than coloring. A dog breed is the same thing with most
genes fixed. A human ancestry mostly shifts the odds.

**Large simulations needn't store every genome.**

- A child follows from two parents and a seed, and a stranger from an ancestry, a sex and a
  seed. Mutations can come from the child's seed too. Only edited people need a whole genome.
- Rebuilding slows down over many generations, so some genomes should be saved along the way.
- Changing the generator or an ancestry changes everyone rebuilt from it. A saved game has to
  keep the version it began with.

### 3D export

**Part of Portrait, and not an experiment of its own.** You make someone, and can take them
with you as a model and not only as a picture. It comes in three steps:

| Step | For | When |
|---|---|---|
| 1. **A model file** (GLB) | Blender, Godot, and Unity with a free package | Any time |
| 2. **A printable bust** (STL, then 3MF for color) | 3D printers | After Anatomy |
| 3. **A face that moves** | Games and animation | After Expressions. A skeleton follows with Body |

**The model file**

- Skin, hair, beard, eyes and clothes are separate, named parts, so each can get another material.
- It also contains the character. Dropping it back into Portrait restores the person.
- **The look travels only partly.** Facets, colors, blush and painted creases are baked into the
  colors. Matte skin and bright eyes become ordinary materials, and the main light can come
  along as a lamp. The cool rim and the exact shadows come from our own shader and stay behind.
- A ready-made Blender scene or Godot shader could match the look exactly. That waits for
  Environment, which changes the light.
- Oil portraits stay pictures, because their strokes are made for one view.

**The printable bust** needs one closed solid. Now the parts are separate surfaces that cut
through each other, and some are open. It also needs a flat base, a real size, and hair thick
enough not to snap.

**The face that moves** carries the movements from Expressions, so that a game can make it smile
and blink.

### Later experiments

- **Expressions** start from the theory of facial muscles (FACS). The face needs new structure
  more than extra polygons: lips that part, an inner mouth and teeth, and eyes that close.
- **Lifetime** follows one person from childhood to old age, through events such as a broken
  nose, hunger or hard winters.
- **Humanoids** begin with elves and orcs, then horns. A single eye is the hardest test,
  because the head assumes a mirrored pair.
- **Dogs** keep the way genes are inherited, but need their own genes and head. A few strong
  genes really do decide much about a dog, which suits our system.
- **Islands** split one people and let generations pass. They could produce ancestries, so that
  we don't have to write them by hand. With deliberate selection, they could produce breeds.

## Visitor experience

**Every demo is one screen.** The subject and its controls are visible together, without
scrolling the page or switching views, so that a change and its effect are seen at once.
A row of options may slide sideways, and controls may lie over a scene. In a project with
several scenes, this holds for each scene, and a switcher moves between them.

Keep the gallery quiet and neutral. Lead with large, representative thumbnails,
consistent typography, and one factual sentence per entry. Show the number,
title, creation date, and last update. Order by number, so that the first experiment
comes first.

Give each experiment its own visual identity and a discreet **← Experiments**
link. Open on an interesting result. Make the first interaction obvious,
keep controls secondary, and offer a way back to a known state. For procedural
work, let visitors reroll, hold the seed fixed, and share a URL that restores
the seed and relevant settings.

## Repository and publishing

- `gallery/` holds plain HTML and CSS. `scripts/` generates the index, assembles the
  static site, and serves everything locally. Each `demos/NNN-slug/` is independently runnable.
- `components/` holds what several demos share, such as the portrait builder. See
  below.
- Keep `thumbnail.webp` and `demo.json` beside each demo. The folder supplies
  its stable number and URL. New entries start as drafts.

```json
{
  "title": "Portrait",
  "description": "Explore how facial proportions shape a low-poly portrait.",
  "created": "2026-12-29",
  "updated": "2026-12-29",
  "published": false
}
```

### Components

Demos are self-contained for visitors, but they can share source code.

- Something becomes a component when a second demo needs it, not before.
- A component does one job and has no pages, panels or links of its own.
- Demos never import from each other.
- A demo that uses a component still installs, runs and builds from its own folder.
- Start with separate interface code, even where two demos look alike.
- A change to a component can change every demo that uses it, so check them all.

### Publishing

On pushes to `main`, GitHub Actions builds only entries explicitly marked
`"published": true`, generates the gallery from the same list, and deploys
one static site to GitHub Pages. For example, `demos/001-portrait/` maps
to `/experiments/001-portrait/`. Drafts stay out of the site. Their source
remains visible in a public repository.
