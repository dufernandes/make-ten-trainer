export type Kind = "friends" | "plus" | "minus" | "plus100" | "minus100";
export const kinds: Kind[] = ["friends", "plus", "minus", "plus100", "minus100"];

// stage only matters for the "to 100" kinds: 1 = 15 + 6, 2 = 34 + 22, 3 = 38 + 27
export type Task = { kind: Kind; a: number; b: number; stage?: number };
export type Step = { question: string; answer: number; done: string };

export const upTo100 = (kind: Kind) => kind === "plus100" || kind === "minus100";
const isPlus = (kind: Kind) => kind === "plus" || kind === "plus100";
const tens = (n: number) => Math.floor(n / 10);
const ones = (n: number) => n % 10;

export function allTasks(kind: Kind, stage = 1): Task[] {
  const tasks: Task[] = [];
  const add = (a: number, b: number) => tasks.push({ kind, a, b, stage });
  if (kind === "friends") for (let a = 1; a <= 9; a++) add(a, 10 - a);
  if (kind === "plus") for (let a = 2; a <= 9; a++) for (let b = 11 - a; b <= 9; b++) add(a, b);
  // minus: a - b crosses 10, for example 14 - 8
  if (kind === "minus") for (let a = 11; a <= 18; a++) for (let b = a - 9; b <= 9; b++) add(a, b);
  if (kind === "plus100")
    for (let a = 11; a <= 98; a++) {
      if (ones(a) === 0) continue;
      if (stage === 1) for (let b = 2; b <= 9; b++) if (ones(a) + b >= 11 && a + b <= 99) add(a, b); // 15 + 6
      if (stage > 1)
        for (let tb = 1; tb <= 8; tb++)
          for (let eb = 1; eb <= 9; eb++) {
            const crosses = ones(a) + eb >= 11;
            const fits = a + tb * 10 + eb <= 99;
            if (fits && (stage === 2 ? ones(a) + eb <= 9 : crosses && eb >= 2)) add(a, tb * 10 + eb); // 34 + 22, 38 + 27
          }
    }
  if (kind === "minus100")
    for (let a = 21; a <= 99; a++) {
      if (ones(a) === 0) continue;
      if (stage === 1) for (let b = ones(a) + 1; b <= 9; b++) add(a, b); // 43 - 6
      if (stage > 1)
        for (let tb = 1; tb < tens(a); tb++)
          for (let eb = 1; eb <= 9; eb++) {
            if (stage === 2 ? ones(a) >= eb : ones(a) < eb) add(a, tb * 10 + eb); // 56 - 23, 63 - 27
          }
    }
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
  kind === "friends" ? `${a} + ? = 10` : `${a} ${isPlus(kind) ? "+" : "−"} ${b}`;

export const solution = ({ kind, a, b }: Task) =>
  kind === "friends" ? `${a} + ${b} = 10` : isPlus(kind) ? `${a} + ${b} = ${a + b}` : `${a} − ${b} = ${a - b}`;

// Three questions that go to the next ten and then add the rest: 15 + 6 -> 15 + 5 = 20, 6 = 5 + 1, 20 + 1
function plusToTen(start: number, n: number): Step[] {
  const ten = (tens(start) + 1) * 10, need = ten - start, left = n - need;
  return [
    { question: `${start} + ? = ${ten}`, answer: need, done: `${start} + ${need} = ${ten}` },
    { question: `${n} = ${need} + ?`, answer: left, done: `${n} = ${need} + ${left}` },
    { question: `${ten} + ${left} = ?`, answer: ten + left, done: "" },
  ];
}

// 43 - 6 -> 43 - 3 = 40, 6 = 3 + 3, 40 - 3
function minusToTen(start: number, n: number): Step[] {
  const ten = tens(start) * 10, down = start - ten, left = n - down;
  return [
    { question: `${start} − ? = ${ten}`, answer: down, done: `${start} − ${down} = ${ten}` },
    { question: `${n} = ${down} + ?`, answer: left, done: `${n} = ${down} + ${left}` },
    { question: `${ten} − ${left} = ?`, answer: ten - left, done: "" },
  ];
}

export function steps(task: Task, missing: (a: number) => string): Step[] {
  const { kind, a, b } = task, stage = task.stage ?? 1;
  if (kind === "friends") return [{ question: missing(a), answer: b, done: `${a} + ${b} = 10` }];
  if (kind === "plus") {
    const need = 10 - a, left = b - need;
    return [
      { question: missing(a), answer: need, done: `${a} + ${need} = 10` },
      { question: `${b} = ${need} + ?`, answer: left, done: `${b} = ${need} + ${left}` },
      { question: `10 + ${left} = ?`, answer: 10 + left, done: "" },
    ];
  }
  if (kind === "minus") {
    const ones = a - 10, left = b - ones;
    return [
      { question: `${a} − ? = 10`, answer: ones, done: `${a} − ${ones} = 10` },
      { question: `${b} = ${ones} + ?`, answer: left, done: `${b} = ${ones} + ${left}` },
      { question: `10 − ${left} = ?`, answer: 10 - left, done: "" },
    ];
  }
  const plus = kind === "plus100", sign = plus ? "+" : "−";
  const toTen = plus ? plusToTen : minusToTen;
  if (stage === 1) return toTen(a, b);
  const t = tens(b) * 10, e = ones(b), after = plus ? a + t : a - t;
  const first: Step = { question: `${a} ${sign} ${t} = ?`, answer: after, done: `${a} ${sign} ${t} = ${after}` };
  if (stage === 2) return [first, { question: `${after} ${sign} ${e} = ?`, answer: plus ? a + b : a - b, done: "" }];
  return [first, ...toTen(after, e)];
}

// Golden beads (base-ten blocks): rods of ten and single cubes.
// "board" is the number being built, "pending" is what is still to be added (plus) or taken away (minus).
export type Amount = { tens: number; ones: number };
export type Blocks = { board: Amount; pending: Amount; swap: "bundle" | "unbundle" | null };
const amount = (n: number): Amount => ({ tens: tens(n), ones: ones(n) });

// The three questions that go to the ten: start on the board, n still to add or take away
function tenPhase(plus: boolean, start: number, n: number, step: number): Blocks {
  if (step === 0) return { board: amount(start), pending: { tens: 0, ones: n }, swap: null };
  if (plus) {
    const left = n - ((tens(start) + 1) * 10 - start);
    return { board: { tens: tens(start) + 1, ones: 0 }, pending: { tens: 0, ones: left }, swap: "bundle" }; // 10 cubes become 1 rod
  }
  const left = n - ones(start);
  if (step === 1) return { board: { tens: tens(start), ones: 0 }, pending: { tens: 0, ones: left }, swap: null };
  return { board: { tens: tens(start) - 1, ones: 10 }, pending: { tens: 0, ones: left }, swap: "unbundle" }; // 1 rod becomes 10 cubes
}

export function blocks(task: Task, step: number): Blocks | null {
  if (!upTo100(task.kind)) return null;
  const { a, b } = task, stage = task.stage ?? 1, plus = task.kind === "plus100";
  if (stage === 1) return tenPhase(plus, a, b, step);
  const t = tens(b), e = ones(b);
  if (step === 0) return { board: amount(a), pending: { tens: t, ones: e }, swap: null };
  const moved = plus ? a + t * 10 : a - t * 10;
  if (stage === 2) return { board: amount(moved), pending: { tens: 0, ones: e }, swap: null };
  return tenPhase(plus, moved, e, step - 1); // stage 3: tens first, then the ten phase on what is left
}

// The number to take away, split into the part already taken and the part still to take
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
