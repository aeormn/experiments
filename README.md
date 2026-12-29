# Experiments

A collection of small interactive studies. See them at
**[aeormn.github.io/experiments](https://aeormn.github.io/experiments/)**.

## Run a demo locally

You need [Node.js](https://nodejs.org) 22.12 or later. If you use nvm, `nvm use`
picks the right version. Each demo is independent, so install and start it from
its own folder:

```sh
git clone https://github.com/aeormn/experiments.git
cd experiments/demos/001-portraits
npm ci
npm run dev
```

Then open the address it prints. To try it on a phone on the same network, use
`npm run dev -- --host` and open the "Network" address.

`npm run build` checks the types and writes the finished demo to `dist/`.

## Preview the whole site

From the top folder, build the gallery and every published demo, then serve them:

```sh
node scripts/build-site.mjs
python3 -m http.server -d site
```

Open <http://localhost:8000/experiments/>. Pushing to `main` publishes the same
site.

## License

[Unlicense](LICENSE). Libraries used by the demos keep their own licenses.
