export type Kind = "friends" | "plus" | "minus" | "plus100" | "minus100" | "plus1000" | "minus1000" | "friends100" | "friends1000" | "times";
export const kinds: Kind[] = ["friends", "plus", "minus", "plus100", "minus100", "plus1000", "minus1000", "friends100", "friends1000", "times"];

// stage only matters for the kinds with a digit keypad, where the level is the difficulty:
//   plus100 / minus100: 15 + 6, 34 + 22, 38 + 27
//   plus1000 / minus1000: 350 + 240, 350 + 270, 346 + 287 (hundreds first, then tens, then ones)
//   friends100: 30 + ? = 100, 64 + ? = 100, 100 - 37        friends1000: 300 + ? = 1000, 640 + ? = 1000, 1000 - 638
//   times: tables 2, 5, 10 / 3, 4, 6 / 7, 8, 9
export type Task = { kind: Kind; a: number; b: number; stage?: number };
export type Step = { question: string; answer: number; done: string };

// Levels 1 to 3 add difficulty (or take support away); level 4 hides the picture until a mistake is made;
// level 5 asks for the answer straight away, with no steps (after a mistake the steps come back).
export const MAX_LEVEL = 5;

// Levels 4 and 5 review all three stages at random
export function stageFor(kind: Kind, level: number, random: () => number = Math.random) {
  if (!staged(kind)) return 1;
  return level <= 3 ? level : 1 + Math.floor(random() * 3);
}

export const directStep = (task: Task): Step => ({ question: "", answer: result(task), done: "" });

export const staged = (kind: Kind) => kind !== "friends" && kind !== "plus" && kind !== "minus";
export const usesBeads = (kind: Kind) => ["plus100", "minus100", "plus1000", "minus1000", "friends100", "friends1000"].includes(kind);
const isPlus = (kind: Kind) => kind === "plus" || kind === "plus100" || kind === "plus1000";
const isBig = (kind: Kind) => kind === "plus1000" || kind === "minus1000";
const hundreds = (n: number) => Math.floor(n / 100);
const isFriendsFar = (kind: Kind) => kind === "friends100" || kind === "friends1000";
const endOf = (kind: Kind) => (kind === "friends1000" ? 1000 : 100);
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
  if (isBig(kind)) {
    const digit = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    for (const h of digit(1, 9)) for (const H of digit(1, 9)) for (const t of digit(1, 9)) for (const T of digit(1, 9)) {
      const a = h * 100 + t * 10, b = H * 100 + T * 10, plus = kind === "plus1000";
      if (stage === 1 && (plus ? h + H <= 9 && t + T <= 9 : h > H && t >= T)) add(a, b); // 350 + 240, 780 - 250
      if (stage === 2 && (plus ? h + H <= 8 && t + T >= 11 : h - H >= 2 && t < T)) add(a, b); // 350 + 270, 620 - 270
      if (stage === 3 && (plus ? h + H <= 8 && t + T <= 9 : h > H && t > T))
        for (const o of digit(1, 9)) for (const e of digit(1, 9))
          if (plus ? o + e >= 10 : o < e) add(a + o, b + e); // 346 + 287, 633 - 287
    }
  }
  if (kind === "friends100") {
    if (stage === 1) for (let a = 10; a <= 90; a += 10) add(a, 100 - a); // 30 + ? = 100
    else for (let n = 11; n <= 89; n++) if (ones(n) !== 0) (stage === 2 ? add(n, 100 - n) : add(100, n)); // 64 + ? = 100, 100 - 37
  }
  if (kind === "friends1000") {
    if (stage === 1) for (let a = 100; a <= 900; a += 100) add(a, 1000 - a); // 300 + ? = 1000
    // the hundreds digit stays below 9 and the tens digit below 9 (in stage 3), so every stage has the jumps it is about
    for (let h = 1; h <= 8; h++)
      for (let d = 0; d <= 9; d++) {
        if (stage === 2 && d >= 1) add(h * 100 + d * 10, 1000 - h * 100 - d * 10); // 640 + ? = 1000
        for (let e = 1; e <= 9; e++) if (stage === 3 && d <= 8) add(1000, h * 100 + d * 10 + e); // 1000 - 638
      }
  }
  if (kind === "times") {
    const tables = stage === 1 ? [2, 5, 10] : stage === 2 ? [3, 4, 6] : [7, 8, 9];
    for (const a of tables) for (let b = 2; b <= 10; b++) add(a, b);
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

// For the "friends" of 100 and 1000 in stage 3 the task is written as a subtraction: 100 - 37
const asSubtraction = (task: Task) => isFriendsFar(task.kind) && (task.stage ?? 1) === 3;

export const title = (task: Task) => {
  const { kind, a, b } = task;
  if (kind === "friends") return `${a} + ? = 10`;
  if (isFriendsFar(kind)) return asSubtraction(task) ? `${a} − ${b}` : `${a} + ? = ${endOf(kind)}`;
  if (kind === "times") return `${a} × ${b}`;
  return `${a} ${isPlus(kind) ? "+" : "−"} ${b}`;
};

export const result = (task: Task) => {
  const { kind, a, b } = task;
  if (kind === "friends") return b;
  if (isFriendsFar(kind)) return asSubtraction(task) ? a - b : b;
  if (kind === "times") return a * b;
  return isPlus(kind) ? a + b : a - b;
};

export const solution = (task: Task) => {
  const { kind, a, b } = task;
  if (kind === "friends") return `${a} + ${b} = 10`;
  if (isFriendsFar(kind)) return asSubtraction(task) ? `${a} − ${b} = ${a - b}` : `${a} + ${b} = ${endOf(kind)}`;
  if (kind === "times") return `${a} × ${b} = ${a * b}`;
  return isPlus(kind) ? `${a} + ${b} = ${a + b}` : `${a} − ${b} = ${a - b}`;
};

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

// The stops on the way from start up to end: next ten, next hundred, then the thousand. 638 -> 640, 700, 1000
export function ladder(start: number, end: number): number[] {
  const stops: number[] = [];
  let current = start;
  for (const unit of [10, 100, 1000]) {
    if (unit > end) break;
    const next = Math.ceil(current / unit) * unit;
    if (next > current && next <= end) { stops.push(next); current = next; }
  }
  return stops;
}

// 64 + ? = 100 -> 64 + 6 = 70, 70 + 30 = 100, 6 + 30 = ?
function ladderSteps(start: number, end: number): Step[] {
  let current = start;
  const gaps: number[] = [];
  const list = ladder(start, end).map((stop) => {
    const gap = stop - current, step = { question: `${current} + ? = ${stop}`, answer: gap, done: `${current} + ${gap} = ${stop}` };
    gaps.push(gap); current = stop;
    return step;
  });
  if (gaps.length > 1) list.push({ question: `${gaps.join(" + ")} = ?`, answer: end - start, done: "" });
  return list;
}

const startOf = (task: Task) => (asSubtraction(task) ? task.b : task.a);

// Multiplication from facts the child knows: 7 x 6 = 5 x 6 + 2 x 6
function timesSteps(a: number, b: number): Step[] {
  const q = (question: string, answer: number, done: string): Step => ({ question, answer, done });
  const dbl = q(`2 × ${b} = ?`, 2 * b, `2 × ${b} = ${2 * b}`), five = q(`5 × ${b} = ?`, 5 * b, `5 × ${b} = ${5 * b}`);
  const ten = q(`10 × ${b} = ?`, 10 * b, `10 × ${b} = ${10 * b}`);
  switch (a) {
    case 2: return [q(`${b} + ${b} = ?`, 2 * b, "")];
    case 3: return [dbl, q(`${2 * b} + ${b} = ?`, 3 * b, "")];
    case 4: return [dbl, q(`${2 * b} + ${2 * b} = ?`, 4 * b, "")];
    case 5: return [ten, q(`${10 * b} : 2 = ?`, 5 * b, "")];
    case 6: return [five, q(`${5 * b} + ${b} = ?`, 6 * b, "")];
    case 7: return [five, dbl, q(`${5 * b} + ${2 * b} = ?`, 7 * b, "")];
    case 8: return [dbl, q(`${2 * b} + ${2 * b} = ?`, 4 * b, `${2 * b} + ${2 * b} = ${4 * b}`), q(`${4 * b} + ${4 * b} = ?`, 8 * b, "")];
    case 9: return [ten, q(`${10 * b} − ${b} = ?`, 9 * b, "")];
    default: return [q(`10 × ${b} = ?`, 10 * b, "")];
  }
}

// 350 + 270: hundreds first (550), then up to the next hundred (600), then the rest (620)
// 346 + 287: hundreds (546), tens (626), ones (633)
function bigSteps({ kind, a, b, stage = 1 }: Task): Step[] {
  const plus = kind === "plus1000", sign = plus ? "+" : "−", move = (x: number, n: number) => (plus ? x + n : x - n);
  const q = (question: string, answer: number, done = ""): Step => ({ question, answer, done });
  const h = hundreds(b) * 100, t = tens(b % 100) * 10, e = ones(b), x = move(a, h);
  const first = q(`${a} ${sign} ${h} = ?`, x, `${a} ${sign} ${h} = ${x}`);
  if (stage === 1) return [first, q(`${x} ${sign} ${t} = ?`, move(x, t))];
  if (stage === 3) {
    const y = move(x, t);
    return [first, q(`${x} ${sign} ${t} = ?`, y, `${x} ${sign} ${t} = ${y}`), q(`${y} ${sign} ${e} = ?`, move(y, e))];
  }
  // stage 2: go to the next hundred (plus) or down to the hundred (minus), then use up the rest of the tens
  const hundred = plus ? (hundreds(x) + 1) * 100 : hundreds(x) * 100, gap = Math.abs(hundred - x), left = t - gap;
  return [
    first,
    q(plus ? `${x} + ? = ${hundred}` : `${x} − ? = ${hundred}`, gap, `${x} ${sign} ${gap} = ${hundred}`),
    q(`${t} = ${gap} + ?`, left, `${t} = ${gap} + ${left}`),
    q(`${hundred} ${sign} ${left} = ?`, move(hundred, left)),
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
  if (isFriendsFar(kind)) return ladderSteps(startOf(task), endOf(kind));
  if (kind === "times") return timesSteps(a, b);
  if (isBig(kind)) return bigSteps(task);
  const plus = kind === "plus100", sign = plus ? "+" : "−";
  const toTen = plus ? plusToTen : minusToTen;
  if (stage === 1) return toTen(a, b);
  const t = tens(b) * 10, e = ones(b), after = plus ? a + t : a - t;
  const first: Step = { question: `${a} ${sign} ${t} = ?`, answer: after, done: `${a} ${sign} ${t} = ${after}` };
  if (stage === 2) return [first, { question: `${after} ${sign} ${e} = ?`, answer: plus ? a + b : a - b, done: "" }];
  return [first, ...toTen(after, e)];
}

// Golden beads (base-ten blocks): flats of a hundred, rods of ten and single cubes.
// "board" is the number being built, "pending" is what is still to be added (add), taken away (take)
// or what is missing to reach the target (ghost, drawn as an empty outline).
export type Amount = { hundreds: number; tens: number; ones: number };
export type Swap = "unplate" | "bundle" | "unbundle" | "plate" | "hundred" | "thousand";
export type Blocks = { board: Amount; pending: Amount; look: "add" | "take" | "ghost"; swap: Swap | null };
const A = (hundreds: number, tens: number, ones: number): Amount => ({ hundreds, tens, ones });
const amount = (n: number) => A(Math.floor(n / 100), Math.floor((n % 100) / 10), n % 10);

// The three questions that go to the ten: start on the board, n still to add or take away
function tenPhase(plus: boolean, start: number, n: number, step: number): Blocks {
  const look = plus ? "add" : "take";
  if (step === 0) return { board: amount(start), pending: A(0, 0, n), look, swap: null };
  if (plus) {
    const left = n - ((tens(start) + 1) * 10 - start);
    return { board: A(0, tens(start) + 1, 0), pending: A(0, 0, left), look, swap: "bundle" }; // 10 cubes become 1 rod
  }
  const left = n - ones(start);
  if (step === 1) return { board: A(0, tens(start), 0), pending: A(0, 0, left), look, swap: null };
  return { board: A(0, tens(start) - 1, 10), pending: A(0, 0, left), look, swap: "unbundle" }; // 1 rod becomes 10 cubes
}

function swapFor(stop: number, end: number): Swap {
  if (stop === 1000) return "thousand"; // 10 flats
  if (stop === 100 && end === 100) return "hundred"; // 10 rods
  return stop % 100 === 0 ? "plate" : "bundle";
}

// Hundreds first, then tens, then ones. The board always shows what the answers so far have built.
function bigBlocks({ kind, a, b, stage = 1 }: Task, step: number): Blocks {
  const plus = kind === "plus1000", look = plus ? "add" : "take", move = (x: number, n: number) => (plus ? x + n : x - n);
  const h = hundreds(b) * 100, t = tens(b % 100) * 10, e = ones(b), x = move(a, h);
  if (step === 0) return { board: amount(a), pending: amount(b), look, swap: null };
  if (step === 1) return { board: amount(x), pending: amount(b - h), look, swap: null };
  if (stage === 3) return { board: amount(move(x, t)), pending: amount(e), look, swap: null };
  const hundred = plus ? (hundreds(x) + 1) * 100 : hundreds(x) * 100, left = t - Math.abs(hundred - x);
  if (step === 2) return { board: amount(hundred), pending: amount(left), look, swap: plus ? "plate" : null };
  if (plus) return { board: amount(hundred), pending: amount(left), look, swap: null };
  return { board: A(hundreds(hundred) - 1, 10, 0), pending: amount(left), look, swap: "unplate" }; // 1 flat becomes 10 rods
}

export function blocks(task: Task, step: number): Blocks | null {
  if (!usesBeads(task.kind)) return null;
  const { a, b } = task, stage = task.stage ?? 1;
  if (isFriendsFar(task.kind)) {
    const end = endOf(task.kind), start = startOf(task), stops = ladder(start, end);
    if (step < stops.length) {
      const from = step === 0 ? start : stops[step - 1];
      return { board: amount(from), pending: amount(stops[step] - from), look: "ghost", swap: swapFor(stops[step], end) };
    }
    return { board: amount(start), pending: amount(end - start), look: "add", swap: null };
  }
  if (isBig(task.kind)) return bigBlocks(task, step);
  const plus = task.kind === "plus100";
  if (stage === 1) return tenPhase(plus, a, b, step);
  const t = tens(b), e = ones(b), look = plus ? "add" : "take";
  if (step === 0) return { board: amount(a), pending: A(0, t, e), look, swap: null };
  const moved = plus ? a + t * 10 : a - t * 10;
  if (stage === 2) return { board: amount(moved), pending: A(0, 0, e), look, swap: null };
  return tenPhase(plus, moved, e, step - 1); // stage 3: tens first, then the ten phase on what is left
}

// Dot array for the times tables: a rows of b dots, grouped the way the answer is worked out
export type DotPart = { rows: number; look: "gold" | "blue" | "ghost" };
const g = (rows: number): DotPart => ({ rows, look: "gold" }), bl = (rows: number): DotPart => ({ rows, look: "blue" });
const gh = (rows: number): DotPart => ({ rows, look: "ghost" });
const TIMES_PARTS: Record<number, DotPart[]> = {
  2: [g(1), bl(1)], 3: [g(2), bl(1)], 4: [g(2), bl(2)], 5: [g(5), gh(5)], // 5 x is half of 10 x
  6: [g(5), bl(1)], 7: [g(5), bl(2)], 8: [g(4), bl(4)], 9: [g(9), gh(1)], 10: [g(10)], // 9 x is 10 x minus one row
};

export function dots(task: Task) {
  return task.kind === "times" ? { cols: task.b, parts: TIMES_PARTS[task.a] } : null;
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
