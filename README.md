# Experiments

A collection of small interactive studies. See them at
**[aeormn.github.io/experiments](https://aeormn.github.io/experiments/)**.

## Run it locally

You need [Node.js](https://nodejs.org) 22.12 or later. If you use nvm, `nvm use`
picks the right version.

```sh
git clone https://github.com/aeormn/experiments.git
cd experiments
npm run dev
```

Then open the address it prints. It shows the gallery with every demo, including
drafts, and pages reload as you edit. The first start installs what the demos need.
To try it on a phone on the same network, use `npm run dev -- --host` and open the
second address.

Each demo is also independent. To run only one, use its own folder:

```sh
cd demos/001-portrait
npm ci
npm run dev
```

There, `npm run build` checks the types and writes the finished demo to `dist/`.

## Preview the published site

From the top folder, `npm run preview` builds the gallery and every published demo,
and serves them. Pushing to `main` publishes the same site.

## License

[Unlicense](LICENSE). Libraries used by the demos keep their own licenses.
