// The sums. No Three.js and no page in this file, so it can be tested alone.

export type Level = 0 | 1 | 2;

export interface Sum {
  question: string;
  answer: number;
  /** Four different numbers, one of them the answer. */
  options: number[];
  hint: string;
}

let random = Math.random;
/** Tests pass their own generator to get the same numbers every time. */
export const setRandom = (next: () => number) => void (random = next);

export const int = (from: number, to: number) => from + Math.floor(random() * (to - from + 1));
export const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)];
export function shuffle<T>(list: T[]) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = int(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

type Draft = Omit<Sum, 'options'> & { near: number[] };

const plus = (a: number, b: number): Draft => {
  const tens = b - (b % 10);
  const hint = b < 10 || b % 10 === 0 ? `Start at ${a} and count on ${b}.` : `${a} + ${tens} is ${a + tens}. Then add ${b % 10}.`;
  return { question: `${a} + ${b}`, answer: a + b, hint, near: a + b > 20 ? [-10, 10, -1, 1, -2, 2] : [-2, -1, 1, 2, 3] };
};
const minus = (a: number, b: number): Draft => ({
  question: `${a} − ${b}`,
  answer: a - b,
  hint: `Start at ${a} and count back ${b}.`,
  near: a > 20 ? [-10, 10, -1, 1, 2] : [-2, -1, 1, 2, 3],
});
const times = (a: number, b: number): Draft => ({
  question: `${a} × ${b}`,
  answer: a * b,
  hint: a > 10 ? `10 × ${b} is ${10 * b}, and ${a - 10} × ${b} is ${(a - 10) * b}.` : `${a - 1} × ${b} is ${(a - 1) * b}. Add one more ${b}.`,
  near: [-b, b, -a, a, -1, 1, 10],
});
const share = (a: number, b: number): Draft => ({
  question: `${a * b} ÷ ${b}`,
  answer: a,
  hint: `How many ${b}s make ${a * b}?`,
  near: [-2, -1, 1, 2, 3],
});

// Each level goes through its kinds in turn, so every game has a mix.
const KINDS: Record<Level, ((step: number) => Draft)[]> = {
  0: [
    (step) => plus(int(2, 5 + Math.floor(step / 2)), int(1, 5)),
    (step) => {
      const b = int(1, 5);
      return minus(b + int(2, 5 + Math.floor(step / 2)), b);
    },
  ],
  1: [
    () => times(int(2, 9), pick([2, 3, 4, 5, 10])),
    () => plus(int(12, 48), int(11, 39)),
    () => share(int(2, 9), pick([2, 3, 4, 5])),
    () => {
      const b = int(6, 9);
      return minus(b + int(12, 60), b);
    },
  ],
  2: [
    () => times(int(6, 12), int(6, 9)),
    () => share(int(6, 12), int(6, 9)),
    () => {
      const [a, b, c] = [int(3, 12), int(3, 9), int(3, 9)];
      return { question: `${a} + ${b} × ${c}`, answer: a + b * c, hint: `Multiply first: ${b} × ${c} is ${b * c}.`, near: [c, -b, (a + b) * c - (a + b * c), 1, 10] };
    },
    () => minus(int(101, 160), int(24, 88)),
  ],
};

export function makeSum(level: Level, step: number): Sum {
  const kinds = KINDS[level];
  const { question, answer, hint, near } = kinds[step % kinds.length](step);
  const options = new Set([answer]);
  for (const gap of shuffle([...near])) {
    if (options.size < 4 && answer + gap > 0) options.add(answer + gap);
  }
  for (let n = answer + 3; options.size < 4; n++) options.add(n);
  return { question, answer, hint, options: shuffle([...options]) };
}
