# Experiments

A curated collection of self-contained interactive studies. Each explores
one subject deeply enough to be worth playing with on its own.

## Scope

A good experiment has a question visitors can investigate by changing
something and observing the result. Keep features that deepen that question.
Give an idea its own entry when it changes what the visitor is there to do.

- **Procedural Portraits** can grow from individual faces into clothing,
  aging, and family resemblance. A dynasty simulator belongs elsewhere.
- **Procedural Landscapes** lets visitors walk one region and tune its
  generation and rendering in place. Combat builds deserve their own
  experiment with a simple arena.
- **Tiny Planet** can support a complex ecosystem. A visitor should still
  be able to change one condition and follow its consequences.

Publish a satisfying version when it's ready. Extend it over time without
renumbering it or changing its address.

## Visitor experience

Keep the gallery quiet and neutral. Lead with large, representative thumbnails,
consistent typography, and one factual sentence per entry. Show the number,
title, creation date, and last update. Order by newest creation first.

Give each experiment its own visual identity and a discreet **← Experiments**
link. Open on an interesting result. Make the first interaction obvious,
keep controls secondary, and offer a way back to a known state. For procedural
work, let visitors reroll, hold the seed fixed, and share a URL that restores
the seed and relevant settings.

## Repository and publishing

- `gallery/` holds plain HTML and CSS. `scripts/` generates the index and
  assembles the static site. Each `demos/NNN-slug/` is independently runnable.
- Keep `thumbnail.webp` and `demo.json` beside each demo. The folder supplies
  its stable number and URL. New entries start as drafts.

```json
{
  "title": "Procedural Portraits",
  "description": "Explore how facial proportions shape a low-poly portrait.",
  "created": "2026-12-29",
  "updated": "2026-12-29",
  "published": false
}
```

On pushes to `main`, GitHub Actions builds only entries explicitly marked
`"published": true`, generates the gallery from the same list, and deploys
one static site to GitHub Pages. For example, `demos/001-portraits/` maps
to `/experiments/001-portraits/`. Drafts stay out of the site. Their source
remains visible in a public repository.
