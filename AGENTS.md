# Instructions for AI agents

A small web game: Three.js, TypeScript and Vite. No framework. Needs Node 20.19+ (version 20) or 22.12+.

The game is Math Island: README.md says what the player does.

## Where things are

- `src/game.ts`: the rules, the menus' choices, the camera. Start here.
- `src/maths.ts`: the sums for each level. No Three.js in it.
- `src/player.ts`, `src/crates.ts`, `src/crab.ts`, `src/boat.ts`: one file for each thing that moves.
- `src/layout.ts`: the island's shape, and where the crates and the boat are.
- `src/scenery.ts`, `src/sky.ts`, `src/water.ts`: what the island looks like. `src/paint.ts` merges coloured shapes
  into one mesh, `src/label.ts` draws the numbers, `src/sparks.ts` the bits that fly, `src/solids.ts` the collisions.
- `src/ui.ts`, `index.html`, `src/style.css`: the page around the 3D view.
- `src/main.ts`: connects the parts, and carries a game over when a new version is published.
- `src/engine/`: renderer (`stage.ts`), frame loop (`loop.ts`), `input.x`, `input.y` and `input.jump` (`input.ts`),
  and sounds (`sound.ts`).

## Commands

- `npm install`: once, after cloning.
- `npm run dev`: starts the game with live reload. Run it in the background, leave it running, and give the
  person the address it prints. If the port is taken it picks the next one, so read the address. If it says
  another dev process is running for this project, that one is already serving the game: use its address.
- `npm run build`: checks types and builds to `dist/`. Run it before every push.
- `npm run build:page`: packs the game into one file, `dist-page/index.html`.

## Live updates

Start these in every session before your first change to the game, without being asked. Give the person the address
or page to open right away, not at the end, so they can watch the game change while you work.

- Their own computer: `npm run dev`, then open the address it prints.
- A remote or shared machine: copy `.env.example` to `.env.local`, give this game its own `PORT`, start
  `npm run dev`, and give them the Network address. If the browser says the host is not allowed, add that
  name to `DEV_ALLOWED_HOSTS`. Anyone who can reach the machine can then open the game. To keep it private, skip
  `.env.local` and have them run `ssh -L 5173:localhost:5173 you@machine` on their own computer, with the port
  the server printed, and open `http://localhost:5173`.
- A Claude cloud session (`CLAUDE_CODE_REMOTE` is `true`): nobody outside the session can open its
  localhost. Run `npm run build:page` and publish `dist-page/index.html` as an artifact, without rewriting it.
  After each change, build again and publish to the same artifact. Their open page updates itself.

## Working rules

- Move things by `speed * dt`, never by a fixed amount per frame.
- Don't create geometries, materials or vectors inside `update`. Create them once and reuse them.
- When you remove an object for good, call `dispose()` on its geometry, material and textures.
- Keep it playable by keyboard and by touch, on a wide screen and on a phone held upright.
- Check each change in a browser when you have one, and read the console for errors.
- Commit as you go. After the first push that sets up the repo, push only when the person says so. Never commit `.env.local`, keys or passwords.
