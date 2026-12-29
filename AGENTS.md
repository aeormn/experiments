# Working on Experiments

Read [DESIGN.md](DESIGN.md) for the scope of the collection and the publishing
conventions. I set the direction and evaluate the result. You own implementation.

## One rule for edits

By default, stay read-only. Inspect, research, discuss, plan, or review as
the conversation calls for. Follow my pace. Don't suggest switching modes
or ask for permission to start building.

Only a message from me beginning with `[do]` authorizes changes. That permission
covers the requested work and its verification for this turn only. It expires
with your final reply, even if you stop for clarification. Agreement, feedback,
and quoted examples grant no permission. Never assume permission to publish,
push, or deploy.

## When building

- Deliver a working experience I can try. Fill in reasonable details yourself.
  Ask only when a choice would change the central idea or conflict with a
  constraint. Keep unrelated experiments untouched.
- For new demos, default to npm, Vite, strict TypeScript, and HTML/CSS controls.
  Use Three.js for 3D and Canvas or SVG for 2D. Follow existing local conventions
  when revisiting a demo.
- Give each demo its own dependencies, lockfile, assets, and build. Support
  `npm ci`, `npm run dev`, and `npm run build` from its folder. Include type
  checking in the build. Use relative asset URLs so nested Pages paths work.
- Keep generation and simulation separate from rendering and controls. Share
  gallery and build tooling. Move code to `components/` only when a second demo
  needs it, following the rules in DESIGN.md. Avoid speculative abstractions.

## Before handing back

Build the affected demo and test the main interaction in a browser. After changing
a component, do this for every demo that uses it. Check resizing, reset, and
shared links where applicable. For gallery or deployment changes, preview the
full site under `/experiments/`. Check links and confirm that drafts are absent
from both the index and the published files.

Briefly tell me what to try, what you verified, and what remains uncertain.
If I ask how a technique works, start from observable behavior and first
principles. Show implementation details only when requested.
