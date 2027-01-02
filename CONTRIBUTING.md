# Contributing

Small pull requests are welcome: 1 fix or 1 idea each.

1. Want to change how the tool works? Open an issue first. A bug fix can go straight to a pull request.
2. Add a test that fails without your change, if a test can catch it.
3. Run `npm install` once, then `npm run gate`. Everything has to be green.
4. Say why you made the change and how you checked it. Add a screenshot when something looks different.

Texts in the tool are in Dutch. Some tests look for the Dutch words, so when you change a text, change its test too. Code, commits, and pull requests are in English. Issues can be in either.

Everyone can read this repository. Leave out names, photos of someone's home, and anything else that leads back to a person. Use the example room for screenshots.

## Where things live

- `src/design` holds the example room with every default, and the limits of every measurement.
- `src/layout` decides which frames hang where.
- `src/look` gives the frames their edges, colors, and drawings, and `src/pictures` fits your photos in.
- `src/light` works out the daylight in the room.
- `src/room`, `src/front`, and `src/plan` draw the room, the front view, and the plan.
- `src/panel` holds the 4 tabs, `src/controls` the sliders and buttons in them, and `src/share` the link.
- `docs` holds the 2 pictures in the README. Make new ones when your change shows in them.

The layout and the daylight run in web workers, so the sliders keep moving while they work.

Looking for the crib? The code calls it `cot`, and spells color as `colour`.

## Checks

`npm run gate` runs the types, the tests, and the build at the same time. GitHub runs it on every pull request.

`npm run gate -- --since main` is quicker while you work. It skips the tests that your changes since `main` can't reach.

Every night, GitHub compares the gate with that of an earlier commit. That check fails when the gate has become more than 20% slower. In a copy without this history, first put a commit of your own in `scripts/gate-time.mjs`.
