import './style.css';
import { startInput } from './engine/input';
import { startLoop } from './engine/loop';
import { createStage } from './engine/stage';
import { Game, type Saved } from './game';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const stage = createStage(canvas);
const game = new Game(stage);

startInput(canvas, document.querySelector<HTMLElement>('#jump')!);
startLoop(stage, (dt) => game.update(dt));

// On a claude.ai page, a new version reloads the page. This picks the game up where it was.
interface Hot {
  data?: unknown;
  snapshot?: (take: () => unknown) => void;
  ready?: (start: (data: unknown) => void) => void;
}
const hot = (globalThis as { claude?: { hot?: Hot } }).claude?.hot;
const carryOn = (data: unknown) => {
  const saved = (data as { saved?: Saved } | undefined)?.saved;
  if (saved) game.start(saved, true);
};
hot?.snapshot?.(() => ({ saved: game.save() }));
if (hot?.ready) hot.ready(carryOn);
else carryOn(hot?.data);

export { game, stage };
