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

- `npm run typecheck` checks the types.
- `npm test` runs the unit tests.
- `npm run build` checks that the site builds.

## Licence

MIT. See [LICENSE](LICENSE).
