import { kinds, result, type Kind } from "./exercises";
import { makeItem, type Item, type TestRecord } from "./quiz";

const KEY = "history";
const MAX_TESTS = 50;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function parseItem(v: any): Item | null {
  if (!v || !kinds.includes(v.kind) || !num(v.a) || !num(v.b) || !num(v.ms) || !(v.given === null || num(v.given))) return null;
  const stage = num(v.stage) && v.stage >= 1 && v.stage <= 3 ? Math.round(v.stage) : 1;
  const task = { kind: v.kind as Kind, a: v.a, b: v.b, stage };
  if (!Number.isFinite(result(task))) return null;
  return makeItem(task, v.given, v.ms); // "ok" is recalculated, not trusted
}

// Keeps what is valid and drops the rest
export function parseTests(value: unknown): TestRecord[] {
  if (!Array.isArray(value)) return [];
  const tests: TestRecord[] = [];
  for (const t of value as any[]) {
    if (!t || typeof t.id !== "string" || !Array.isArray(t.items)) continue;
    const items = t.items.map(parseItem).filter((i: Item | null): i is Item => i !== null);
    if (items.length) tests.push({ id: t.id, items });
  }
  return tests;
}

// Adds the tests the list does not have yet (the id is the date), oldest first, newest 50 kept
export function mergeTests(current: TestRecord[], incoming: TestRecord[]): TestRecord[] {
  const byId = new Map<string, TestRecord>();
  for (const t of [...incoming, ...current]) byId.set(t.id, t);
  return [...byId.values()].sort((x, y) => (x.id < y.id ? -1 : 1)).slice(-MAX_TESTS);
}

export const exportText = (tests: TestRecord[]) => JSON.stringify({ app: "make-ten-trainer", version: 1, tests }, null, 1);

// null if the text is not a history file or holds no valid test
export function parseImport(text: string): TestRecord[] | null {
  try {
    const data = JSON.parse(text);
    if (data?.app !== "make-ten-trainer") return null;
    const tests = parseTests(data.tests);
    return tests.length ? tests : null;
  } catch { return null; }
}

export function loadHistory(): TestRecord[] {
  try { return parseTests(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { return []; }
}

export function saveHistory(tests: TestRecord[]) {
  try { localStorage.setItem(KEY, JSON.stringify(tests)); } catch { /* storage unavailable */ }
}
