import { allTasks, kinds, result, shuffle, staged, type Kind, type Task } from "./exercises";

// A test: a few tasks of every kind, mixed, answered without any help or feedback.
// Besides right and wrong it records how long each answer took, because a child who still counts
// answers correctly but slowly.
export const PER_KIND = 2;
export const TEST_SIZE = kinds.length * PER_KIND;
const MAX_MS = 60_000; // a pause (phone put down) must not distort the average

export type Item = { kind: Kind; a: number; b: number; stage: number; given: number | null; ok: boolean; ms: number };
export type TestRecord = { id: string; items: Item[] };

const asTask = ({ kind, a, b, stage }: Item): Task => ({ kind, a, b, stage });

// The kinds with a keypad are tested at the child's current difficulty (at most level 3: the tasks are the same
// from there on, only the support changes), the first three kinds have no difficulty levels.
export function buildTest(level: Record<Kind, number>, random: () => number = Math.random): Task[] {
  const tasks: Task[] = [];
  for (const kind of kinds) {
    const stage = staged(kind) ? Math.min(level[kind] ?? 1, 3) : 1;
    const all = allTasks(kind, stage), seen = new Set<number>();
    while (seen.size < Math.min(PER_KIND, all.length)) seen.add(Math.floor(random() * all.length));
    for (const i of seen) tasks.push(all[i]);
  }
  return shuffle(tasks);
}

export function makeItem(task: Task, given: number | null, ms: number): Item {
  return { kind: task.kind, a: task.a, b: task.b, stage: task.stage ?? 1, given, ok: given === result(task), ms: Math.min(Math.max(0, ms), MAX_MS) };
}

const median = (values: number[]) => {
  const sorted = [...values].sort((x, y) => x - y), mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

// Correct, but much slower than the child's usual pace: probably worked out by counting
export function slowItems(items: Item[]): Item[] {
  const right = items.filter((i) => i.ok);
  if (right.length < 3) return [];
  const limit = Math.max(6000, 2 * median(right.map((i) => i.ms)));
  return right.filter((i) => i.ms > limit);
}

export type KindStats = { n: number; ok: number; avgMs: number };

export function summarize(items: Item[]) {
  const perKind: Partial<Record<Kind, KindStats>> = {};
  for (const item of items) {
    const s = (perKind[item.kind] ??= { n: 0, ok: 0, avgMs: 0 });
    s.avgMs = (s.avgMs * s.n + item.ms) / (s.n + 1);
    s.n++; if (item.ok) s.ok++;
  }
  return { total: items.length, correct: items.filter((i) => i.ok).length, perKind, wrong: items.filter((i) => !i.ok), slow: slowItems(items) };
}

// What to practise after a test: everything that was wrong or slow
export function reviewTasks(items: Item[]): Task[] {
  const { wrong, slow } = summarize(items);
  return [...wrong, ...slow].map(asTask);
}

export { asTask };
