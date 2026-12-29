# Experiments

A curated collection of self-contained interactive studies. Each explores
one subject deeply enough to be worth playing with on its own.

## Scope

A good experiment has a question visitors can investigate by changing
something and observing the result. Keep features that deepen that question.
Give an idea its own entry when it changes what the visitor is there to do.

- **Portrait** is a character editor. It can grow into attire,
  aging, and saved pictures.
- **Family** rerolls what people inherit and shows who changes. It draws people with the
  same builder, but the visitor is there to experiment and not to make someone.
  A dynasty simulator belongs elsewhere.
- **Procedural Landscapes** lets visitors walk one region and tune its
  generation and rendering in place. Combat builds deserve their own
  experiment with a simple arena.
- **Tiny Planet** can support a complex ecosystem. A visitor should still
  be able to change one condition and follow its consequences.

Publish a satisfying version when it's ready. Extend it over time without
renumbering it or changing its address.

## Visitor experience

**Every demo is one screen.** The subject and its controls are visible together, without
scrolling the page or switching views, so that a change and its effect are seen at once.
A row of options may slide sideways, and controls may lie over a scene.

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
