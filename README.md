# Three.js game starter

A bare starting point for web games: a scene, a camera, a game loop, keyboard and touch input, file loading,
sound, live reload, and one cube that spins and jumps.

Tell your AI agent:

> Make a new game called my-game from https://github.com/srdj-abs/threejs-game-starter

## Make a new game (agents, follow this)

The new game gets its own GitHub repo in the person's own account, with no link back to this one.
Replace `my-game` with their name for it. Make the repo private unless they ask for public.

### 1. Create the repo

**On a computer or a remote machine**, with the GitHub CLI (`gh`):

```sh
gh repo create my-game --template srdj-abs/threejs-game-starter --private --clone
cd my-game
```

**In a Claude cloud session, or when that command fails**, copy the files with a fresh history:

```sh
git clone --depth 1 https://github.com/srdj-abs/threejs-game-starter my-game
cd my-game
rm -rf .git
git init -b main
git add -A
git commit -m "Start from threejs-game-starter"
```

Then make an empty GitHub repo, the first way that works:

1. `gh api user/repos -f name=my-game -F private=true`
2. Ask the person to create it at https://github.com/new, with no README, licence or .gitignore.

In a cloud session, first give the session access to the new repo: use its `add_repo` tool, or ask the person to
add the repo to the session. Then connect it and push:

```sh
git remote add origin https://github.com/THEIR-ACCOUNT/my-game.git
git push -u origin main
```

If no repo can be made yet, carry on without it and push later.

### 2. Make it theirs

```sh
npm pkg set name=my-game
npm install
```

Change the `<title>` and the hint text in `index.html`. Replace this README with a few lines about the new game.
What you still need from here is also in `AGENTS.md`.

### 3. Start live updates, then build the game

Read `AGENTS.md`. Before the first change to the game, start live updates as it says and give the person the address or page to
open, without waiting to be asked. Then make the changes they ask for, and push when they say so.

## See changes live

| Where the agent runs | How you see the game |
| --- | --- |
| Your own computer | The agent runs `npm run dev`. Then open the address it prints. The page reloads on every change. |
| A remote or shared machine | The same, with the settings below. |
| A Claude cloud session | You can't open the session's dev server. The agent publishes the game as a private Claude artifact instead, and your open page updates each time it publishes again. |

On a remote or shared machine, copy `.env.example` to `.env.local` and give each game its own `PORT`. Then open
`http://MACHINE-ADDRESS:PORT`. Anyone who can reach that machine can open the game while it runs. To keep it to
yourself, skip `.env.local` and forward the port from your computer instead:
`ssh -L 5173:localhost:5173 you@machine`, then open `http://localhost:5173`.

## By hand

Needs Node 20.19 or newer in version 20, or 22.12 or newer.

```sh
npm install
npm run dev
```
