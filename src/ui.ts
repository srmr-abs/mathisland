// Everything on the page around the 3D view.

import type { Level } from './maths';

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const hud = get('hud');
const hearts = get('hearts');
const mended = get('mended');
const sum = get('sum');
const tip = get('tip');
const title = get('title');
const card = get('card');
const actions = get('actions');

const HEART = (out: boolean) =>
  `<svg viewBox="0 0 24 24" class="${out ? 'out' : ''}"><path d="M12 21C5 15.500 2 12 2 8a5.200 5.200 0 0 1 10-2 5.200 5.200 0 0 1 10 2c0 4-3 7.500-10 13z"/></svg>`;
const STAR = (out: boolean) =>
  `<svg viewBox="0 0 24 24" class="star ${out ? 'out' : ''}"><path d="m12 2 3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.8z"/></svg>`;
const starRow = (count: number) => [1, 2, 3].map((n) => STAR(n > count)).join('');

export const LEVELS: { name: string; about: string }[] = [
  { name: 'Easy', about: '5 questions: add, take away, sort, match' },
  { name: 'Medium', about: '10 questions: tables, two-digit sums' },
  { name: 'Hard', about: '10 questions: bigger tables, mixed sums' },
];

export interface Card {
  title: string;
  text: string;
  stars?: number;
  /** Sums to look at again, with their answers. */
  missed?: string[];
  actions: { label: string; run: () => void }[];
  sunset?: boolean;
}

export const ui = {
  onPause(run: () => void) {
    get('pause').addEventListener('click', run);
  },
  showTitle(best: number[], start: (level: Level) => void) {
    hud.hidden = card.hidden = true;
    title.hidden = false;
    const list = get('levels');
    list.innerHTML = LEVELS.map(
      ({ name, about }, i) =>
        `<button type="button"><b>${name}</b><span>${about}</span>${best[i] ? `<div class="best" role="img" aria-label="Best so far: ${best[i]} of 3 stars">${starRow(best[i])}</div>` : ''}</button>`,
    ).join('');
    [...list.children].forEach((button, i) => button.addEventListener('click', () => start(i as Level)));
  },
  play() {
    title.hidden = card.hidden = true;
    hud.hidden = false;
    (document.activeElement as HTMLElement | null)?.blur();
  },
  hideHud() {
    hud.hidden = true;
  },
  hearts(left: number, all: number) {
    hearts.innerHTML = Array.from({ length: all }, (_, i) => HEART(i >= left)).join('');
    hearts.setAttribute('aria-label', `${left} of ${all} hearts left`);
  },
  mended(count: number, all: number, fresh = false) {
    mended.innerHTML = Array.from({ length: all }, (_, i) => `<i class="${i < count ? 'in' : ''} ${fresh && i === count - 1 ? 'new' : ''}"></i>`).join('');
    mended.setAttribute('aria-label', `${count} of ${all} questions done`);
  },
  sum(text: string, look: '' | 'good' | 'bad' | 'words' = '') {
    sum.textContent = text;
    sum.className = '';
    void sum.offsetWidth; // starts the animation again
    sum.className = look;
  },
  tip(text: string) {
    tip.textContent = text;
    tip.hidden = !text;
  },
  card({ title: heading, text, stars, missed = [], actions: buttons, sunset = false }: Card) {
    get('card-title').textContent = heading;
    get('card-text').textContent = text;
    const row = get('stars');
    row.hidden = stars === undefined;
    row.innerHTML = starRow(stars ?? 0);
    row.setAttribute('aria-label', `${stars} of 3 stars`);
    get('again').hidden = missed.length === 0;
    get('again')
      .querySelector('ul')!
      .replaceChildren(
        ...missed.map((line) => {
          const item = document.createElement('li');
          item.textContent = line;
          return item;
        }),
      );
    actions.replaceChildren(
      ...buttons.map(({ label, run }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.addEventListener('click', run);
        return button;
      }),
    );
    card.classList.toggle('sunset', sunset);
    card.hidden = false;
    actions.querySelector('button')!.focus();
  },
  closeCard() {
    card.hidden = true;
    (document.activeElement as HTMLElement | null)?.blur();
  },
};
