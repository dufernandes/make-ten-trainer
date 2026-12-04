export type Kind = "friends" | "plus" | "minus";
export const kinds: Kind[] = ["friends", "plus", "minus"];

export type Task = { kind: Kind; a: number; b: number };

export type Step = { question: string; answer: number; done: string };

export function allTasks(kind: Kind): Task[] {
  const tasks: Task[] = [];
  if (kind === "friends") for (let a = 1; a <= 9; a++) tasks.push({ kind, a, b: 10 - a });
  if (kind === "plus") for (let a = 2; a <= 9; a++) for (let b = 11 - a; b <= 9; b++) tasks.push({ kind, a, b });
  // minus: a - b crosses 10, for example 14 - 8
  if (kind === "minus") for (let a = 11; a <= 18; a++) for (let b = a - 9; b <= 9; b++) tasks.push({ kind, a, b });
  return tasks;
}

export function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export const title = ({ kind, a, b }: Task) =>
  kind === "friends" ? `${a} + ? = 10` : `${a} ${kind === "plus" ? "+" : "−"} ${b}`;

export const solution = ({ kind, a, b }: Task) =>
  kind === "friends" ? `${a} + ${b} = 10` : kind === "plus" ? `${a} + ${b} = ${a + b}` : `${a} − ${b} = ${a - b}`;

export function steps({ kind, a, b }: Task, missing: (a: number) => string): Step[] {
  if (kind === "friends") return [{ question: missing(a), answer: b, done: `${a} + ${b} = 10` }];
  if (kind === "plus") {
    const need = 10 - a, left = b - need;
    return [
      { question: missing(a), answer: need, done: `${a} + ${need} = 10` },
      { question: `${b} = ${need} + ?`, answer: left, done: `${b} = ${need} + ${left}` },
      { question: `10 + ${left} = ?`, answer: 10 + left, done: "" },
    ];
  }
  const ones = a - 10, left = b - ones;
  return [
    { question: `${a} − ? = 10`, answer: ones, done: `${a} − ${ones} = 10` },
    { question: `${b} = ${ones} + ?`, answer: left, done: `${b} = ${ones} + ${left}` },
    { question: `10 − ${left} = ?`, answer: 10 - left, done: "" },
  ];
}

// The number being subtracted, split into the part already taken away and the part still to take
export function takeAway({ kind, a, b }: Task, step: number) {
  if (kind !== "minus") return null;
  const used = step > 0 ? a - 10 : 0;
  return { used, open: b - used };
}

// What the ten frame and the loose counters show at a given step
export function counters({ kind, a, b }: Task, step: number) {
  if (kind === "friends") return { frame: Array(a).fill("a"), loose: 0 };
  if (kind === "plus") {
    const need = 10 - a, moved = step > 0 ? need : 0;
    return { frame: [...Array(a).fill("a"), ...Array(moved).fill("b")], loose: b - moved };
  }
  const ones = a - 10, taken = step > 1 ? b - ones : 0;
  return { frame: [...Array(10 - taken).fill("a"), ...Array(taken).fill("gone")], loose: step > 0 ? 0 : ones };
}
