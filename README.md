# gallery-wall

A browser tool to design a gallery wall for your own room. The interface is in Dutch.

## Your room and photos stay with you

Everything you fill in lives in the address of the page, after the `#`. Browsers never send that part to a server. Copy
the address to keep a design, or send it to someone to show it to them.

Photos that you add stay in your own browser. They are not part of the link.

## Run it

You need Node.js 22.12 or later. Clone or download this repository, open a terminal in its folder, and run:

```sh
npm install
npm run dev
```

Vite prints a local address. Open it in your browser.

## Publish your own copy

`npm run build` writes a static site to `dist`. The site has no server and no accounts, so you can put that folder on any web host.

## Checks

`npm run gate` runs all checks at the same time: the types, the unit tests, and the build. GitHub runs the same command
for every pull request.

`npm run gate -- --since main` is quicker while you work. It runs only the tests that your changes since `main` can reach,
or all of them after a change in the settings or in a shared test helper.

Every night GitHub also runs `npm run gate:time`. It compares the gate with that of an earlier commit on the same machine
and fails when the gate has become more than a fifth slower. In a copy without this history, first put a commit of your
own in `scripts/gate-time.mjs`.

## Licence

MIT. See [LICENSE](LICENSE).
