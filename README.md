# Math Island

A small 3D maths game for the browser, by keyboard or by touch. Your boat lies in ten pieces on the beach. Read the sum
at the top and run to the crate with the right answer to win back a piece. When the boat is whole, you sail home into
the sunset.

- **Levels:** Easy has five questions: add, sort four numbers, take away, match numbers to dots, and one more of any
  kind. Medium has ten (times tables, sharing, two-digit sums), and so has Hard (bigger tables, mixed sums).
- **Hearts:** three. A wrong crate costs one and shows a hint. So does bumping into the crab, which comes out after
  the third right answer. Jump on it to tip it over.
- **Stars:** three for at least nine in ten right on the first go, two for six in ten, one for getting home.
- **Controls:** arrow keys or WASD and Space, or drag to run and tap to jump. P or Escape pauses.

Everything you see and hear is made in code. There are no picture, model or sound files.

## Run it

Needs Node 20.19 or newer in version 20, or 22.12 or newer.

```sh
npm install
npm run dev
```

`npm run build:page` packs the whole game into one file, `dist-page/index.html`.

## Change it

- The questions, levels and how many of them: `src/maths.ts`
- Hearts, stars and when the crab comes out: the top of `src/game.ts`, and `finish()` in the same file
- Words on the buttons and cards: `src/ui.ts` and `index.html`

Built from [threejs-game-starter](https://github.com/srdj-abs/threejs-game-starter).
