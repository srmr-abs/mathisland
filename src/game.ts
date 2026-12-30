import * as THREE from 'three';
import { Boat, PIECES } from './boat';
import { Crab } from './crab';
import { Crates } from './crates';
import { clearInput, endInputFrame, input } from './engine/input';
import { isMuted, mute, sounds } from './engine/sound';
import type { Stage } from './engine/stage';
import { redrawLabels } from './label';
import { BOAT } from './layout';
import { makeSum, type Level, type Sum } from './maths';
import { clock } from './paint';
import { Player } from './player';
import { createScenery } from './scenery';
import { Sky } from './sky';
import { Solids } from './solids';
import { Sparks } from './sparks';
import { ui } from './ui';
import { createWater } from './water';

const HEARTS = 3;
const CRAB_FROM = 3; // the crab comes out after this many right answers
const START: [number, number] = [0, 1];
const WOOD = ['#d19a5b', '#9c6734', '#ffd97a'];
const PUFF = ['#ffffff', '#d9e4e6', '#b7c7cc'];
const PARTY = ['#ffcf3f', '#ff6a5a', '#19a59b', '#ffffff', '#86e3b4'];

type Mode = 'title' | 'play' | 'board' | 'sail' | 'end' | 'over';

/** What it takes to pick a game up again. */
export interface Saved {
  level: Level;
  right: number;
  hearts: number;
  first: number;
  time: number;
  missed: string[];
}

export class Game {
  private mode: Mode = 'title';
  private paused = false;
  private readonly solids = new Solids();
  private readonly sky: Sky;
  private readonly boat: Boat;
  private readonly crates: Crates;
  private readonly crab: Crab;
  private readonly sparks: Sparks;
  private readonly player: Player;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly eye = new THREE.Vector3(0, 18, 24);
  private readonly look = new THREE.Vector3();
  private readonly wantEye = new THREE.Vector3();
  private readonly wantLook = new THREE.Vector3();
  private time = 0;
  private state: Saved = { level: 0, right: 0, hearts: HEARTS, first: 0, time: 0, missed: [] };
  private sum: Sum | null = null;
  private clean = true; // no wrong answer yet for this sum
  private next = 0; // seconds until the next sum, or 0
  private tips = false;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor({ scene, camera }: Stage) {
    this.camera = camera;
    this.sky = new Sky(scene);
    createScenery(scene, this.solids);
    createWater(scene, this.sky.haze);
    this.boat = new Boat(scene);
    this.crates = new Crates(scene);
    this.crab = new Crab(scene);
    this.sparks = new Sparks(scene);
    this.player = new Player(scene, this.solids);
    this.player.place(...START, 0.3);
    ui.onPause(() => this.pause());
    addEventListener('keydown', (event) => {
      if (event.code === 'Escape' || event.code === 'KeyP') this.paused ? this.resume() : this.pause();
    });
    document.addEventListener('visibilitychange', () => document.hidden && this.pause());
    document.fonts?.load('800 88px "Baloo 2"').then(redrawLabels, () => {});
    this.title();
  }

  // ---- menus

  private title() {
    this.mode = 'title';
    this.crab.leave();
    this.crates.clear();
    this.boat.reset(0);
    this.player.place(...START, 0.3);
    ui.showTitle(best(), (level) => this.start({ level, right: 0, hearts: HEARTS, first: 0, time: 0, missed: [] }));
  }

  /** `held` starts it paused. */
  start(state: Saved, held = false) {
    this.state = state;
    this.mode = 'play';
    this.paused = false;
    clearInput();
    this.boat.reset(state.right);
    this.player.place(...START);
    this.crab.leave();
    if (state.right >= CRAB_FROM) this.crab.enter();
    ui.play();
    ui.hearts(state.hearts, HEARTS);
    ui.mended(state.right, PIECES);
    if (state.right >= PIECES) return this.launch();
    this.deal();
    if (state.right === 0) this.say('Run to the crate with the right answer.');
    if (held) this.pause();
  }

  /** The game under way, or null in a menu. */
  save(): Saved | null {
    return this.mode === 'play' || this.mode === 'board' ? { ...this.state } : null;
  }

  private pause() {
    if (this.paused || (this.mode !== 'play' && this.mode !== 'board')) return;
    this.paused = true;
    clearInput();
    ui.card({
      title: 'Paused',
      text: `${this.state.right} of ${PIECES} boat pieces back.`,
      actions: [
        { label: 'Keep playing', run: () => this.resume() },
        {
          label: isMuted() ? 'Turn sound on' : 'Turn sound off',
          run: () => {
            mute(!isMuted());
            this.paused = false;
            this.pause();
          },
        },
        { label: 'Change level', run: () => this.leave() },
      ],
    });
  }

  private resume() {
    if (!this.paused) return;
    this.paused = false;
    clearInput();
    ui.closeCard();
  }

  private leave() {
    this.paused = false;
    this.title();
  }

  private finish(won: boolean) {
    const { level, right, first, time, missed } = this.state;
    const stars = first >= 9 ? 3 : first >= 6 ? 2 : 1;
    this.mode = won ? 'end' : 'over';
    clearInput();
    ui.hideHud();
    if (won) keepBest(level, stars);
    const clockText = `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
    ui.card({
      title: won ? 'Sailing home!' : 'Out of hearts',
      text: won ? `${first} of ${PIECES} right on the first go, in ${clockText}.` : `You won back ${right} of ${PIECES} boat pieces.`,
      stars: won ? stars : undefined,
      missed: missed.slice(-6),
      sunset: won,
      actions: [
        { label: won ? 'Play again' : 'Try again', run: () => this.start({ level, right: 0, hearts: HEARTS, first: 0, time: 0, missed: [] }) },
        { label: 'Change level', run: () => this.leave() },
      ],
    });
  }

  // ---- play

  private say(text: string) {
    ui.tip(text);
    this.tips = Boolean(text);
  }

  private deal() {
    let sum = makeSum(this.state.level, this.state.right);
    while (sum.question === this.sum?.question) sum = makeSum(this.state.level, this.state.right);
    this.sum = sum;
    this.clean = true;
    this.next = 0;
    ui.sum(`${sum.question} = ?`);
    this.say('');
    this.crates.deal(sum.options, this.player.at.x, this.player.at.z);
  }

  private answer(value: number) {
    const sum = this.sum!;
    const { state } = this;
    const at = this.crates.find(value);
    const right = value === sum.answer;
    this.crates.open(value, right);
    this.sparks.burst(at.x, at.y + 0.6, at.z, right ? WOOD : PUFF, right ? 26 : 18, { speed: right ? 5 : 3 });
    if (right) {
      state.right++;
      if (this.clean) state.first++;
      this.boat.mend(at.x, at.y + 0.8, at.z);
      this.player.cheer();
      sounds.right();
      ui.sum(`${sum.question} = ${sum.answer}`, 'good');
      this.say('');
      this.next = 1.5;
      if (state.right === CRAB_FROM) {
        this.crab.enter();
        this.say('Watch out for the crab! Jump on it to tip it over.');
      }
    } else {
      if (this.clean) state.missed.push(`${sum.question} = ${sum.answer}`);
      this.clean = false;
      sounds.wrong();
      ui.sum(`${sum.question} = ?`, 'bad');
      this.say(sum.hint);
      this.hurt();
    }
  }

  private hurt() {
    this.state.hearts--;
    this.player.blink(1.4);
    ui.hearts(this.state.hearts, HEARTS);
    if (this.state.hearts <= 0) {
      this.crates.clear();
      this.finish(false);
    }
  }

  private launch() {
    this.mode = 'board';
    this.sum = null;
    this.crab.leave();
    this.crates.clear();
    ui.sum('Run to your boat!', 'words');
    this.say('');
  }

  private play(dt: number) {
    const { player, crab, state } = this;
    player.move(dt, input.x, -input.y, input.jump);
    if (player.justJumped) sounds.jump();
    state.time += dt;

    if (this.mode === 'board') {
      if (Math.hypot(player.at.x - BOAT.x, player.at.z - BOAT.z) < 2.4 && this.boat.done) {
        this.mode = 'sail';
        clearInput();
        player.board(this.boat.group);
        this.boat.setSail();
        ui.hideHud();
        sounds.home();
      }
      return;
    }

    const met = crab.update(dt, player);
    if (met === 'tip') {
      player.bounce(7);
      sounds.tip();
      this.sparks.burst(crab.group.position.x, crab.group.position.y + 0.6, crab.group.position.z, ['#ffcf3f', '#fff'], 10, { speed: 3 });
    } else if (met === 'bump') {
      sounds.bump();
      player.knock(player.at.x - crab.group.position.x, player.at.z - crab.group.position.z);
      this.hurt();
      if (this.mode !== 'play') return;
    }

    if (this.next > 0) {
      this.next -= dt;
      if (this.next <= 0) state.right >= PIECES ? this.launch() : this.deal();
      return;
    }
    const value = this.crates.touched(player.at);
    if (value !== null) this.answer(value);
    else if (this.tips && this.clean && state.time > 5 && state.right === 0) this.say('');
  }

  update(dt: number) {
    if (this.paused) return;
    clock.value += dt;
    this.time += dt;
    // Small steps keep jumps and bumps the same on a slow phone.
    if (this.mode === 'play' || this.mode === 'board') {
      const steps = Math.ceil(dt / 0.02);
      for (let i = 0; i < steps && (this.mode === 'play' || this.mode === 'board'); i++) {
        this.play(dt / steps);
        if (i === 0) endInputFrame(); // one press, one jump
      }
    }
    this.player.animate(dt);
    this.crates.update(dt);
    if (this.crates.landed) sounds.thud();
    if (this.boat.update(dt)) {
      sounds.mend();
      ui.mended(this.state.right, PIECES, true);
      this.sparks.burst(BOAT.x, 2, BOAT.z, WOOD, 14, { speed: 3 });
    }
    if (this.mode === 'sail' || this.mode === 'end') {
      if (this.mode === 'sail' && this.boat.voyage > 4.2) this.finish(true);
      if (this.boat.voyage < 9 && Math.random() < dt * 7) {
        const { x, z } = this.boat.group.position;
        this.sparks.burst(x + (Math.random() - 0.5) * 7, 4 + Math.random() * 2, z + (Math.random() - 0.5) * 3, PARTY, 14, { speed: 3.5, fall: 5, long: 1.5, size: 0.2 });
      }
    }
    this.sparks.update(dt);
    const sailing = this.mode === 'sail' || this.mode === 'end';
    this.sky.update(dt, sailing ? 1 : this.mode === 'title' ? 0 : (this.state.right / PIECES) * 0.7);
    this.film(dt);
  }

  /** The camera: the whole island on the title, close behind Pip in play, after the boat at the end. */
  private film(dt: number) {
    const { camera, player } = this;
    const tall = THREE.MathUtils.clamp((1.35 - camera.aspect) / 0.85, 0, 1); // 1 on a phone held upright
    if (this.mode === 'title') {
      const a = this.calm ? 0.25 : Math.sin(this.time * 0.12) * 0.5;
      const far = 21 + tall * 15;
      this.wantEye.set(Math.sin(a) * far, 9 + tall * 6, Math.cos(a) * far);
      this.wantLook.set(0, 1.6 - tall * 4.6, 0);
    } else if (this.mode === 'sail' || this.mode === 'end') {
      const z = Math.max(-34, this.boat.group.position.z);
      this.wantEye.set(4 - tall * 3, 5.5 + tall * 2, z + 13 + tall * 6);
      this.wantLook.set(-3.4 * (1 - tall), 2.4 + tall * 2.5, z - 2); // room for the card beside the boat
    } else {
      // The sums are at the top of the screen, so the island sits a little below the middle.
      const x = player.at.x * (0.5 - tall * 0.32);
      const z = player.at.z * 0.5 - 0.6;
      this.wantEye.set(x, 12 + tall * 8.5, z + 12 + tall * 2.5);
      this.wantLook.set(x, 0.8, z - 2.4 - tall * 0.8);
    }
    const speed = this.time < 0.1 ? 1 : Math.min(1, dt * (this.mode === 'play' || this.mode === 'board' ? 4 : 1.6));
    this.eye.lerp(this.wantEye, speed);
    this.look.lerp(this.wantLook, speed);
    camera.fov = 46 + tall * 10;
    camera.updateProjectionMatrix();
    camera.position.copy(this.eye);
    camera.lookAt(this.look);
  }
}

// Best stars for each level, kept in this browser only. The game works the same without them.
const KEY = 'math-island-stars';
function best(): number[] {
  try {
    const stars: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(stars) ? stars.map((n) => Math.max(0, Math.min(3, Number(n) || 0))) : [];
  } catch {
    return [];
  }
}
function keepBest(level: Level, stars: number) {
  const all = [0, 1, 2].map((i) => best()[i] ?? 0);
  all[level] = Math.max(all[level], stars);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Private windows may refuse.
  }
}
