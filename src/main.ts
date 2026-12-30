import './style.css';
import { startInput } from './engine/input';
import { startLoop } from './engine/loop';
import { createStage } from './engine/stage';
import { createGame } from './game';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const stage = createStage(canvas);

startInput(canvas);
startLoop(stage, createGame(stage));
