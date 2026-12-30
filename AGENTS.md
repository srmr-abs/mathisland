# Instructions for AI agents

A small web game: Three.js, TypeScript and Vite. No framework. Needs Node 20.19+ (version 20) or 22.12+.

If `git remote get-url origin` shows `srdj-abs/threejs-game-starter`, this is the starter itself.
Don't build a game in it. Follow "Make a new game" in README.md first.

## Where things are

- `src/game.ts`: the game. Start here.
- `index.html` and `src/style.css`: the page. Put on-screen text such as a score here, next to `#hint`, and
  change it from the game with `document.querySelector`.
- `src/main.ts`: connects the parts.
- `src/engine/stage.ts`: renderer, scene, camera, lights, resize.
- `src/engine/loop.ts`: calls `update(dt)` every frame, `dt` in seconds.
- `src/engine/input.ts`: `input.x`, `input.y`, `input.action`, `input.isDown('KeyE')`. Keyboard, touch and mouse.
- `src/engine/assets.ts`: `loadTexture`, `loadModel`, `loadSound`. The comment on top shows how to import a file.
- `src/engine/sound.ts`: `beep()` and `play()`.
- `src/assets/`: models, images and sounds.

Everything in `src` may be changed or removed. Split `game.ts` into more files as the game grows.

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
