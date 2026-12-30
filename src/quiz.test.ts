import { describe, expect, it } from "vitest";
import { MAX_LEVEL, allTasks, directStep, kinds, result, stageFor, steps, type Kind } from "./exercises";
import { exportText, mergeTests, parseImport, parseTests } from "./history";
import { PER_KIND, TEST_SIZE, buildTest, makeItem, reviewTasks, slowItems, summarize, type Item, type TestRecord } from "./quiz";
import { fresh, setLevel } from "./progress";

const levels = (n: number) => Object.fromEntries(kinds.map((k) => [k, n])) as Record<Kind, number>;
const task = { kind: "plus", a: 7, b: 8 } as const;
const item = (over: Partial<Item> = {}): Item => ({ kind: "plus", a: 7, b: 8, stage: 1, given: 15, ok: true, ms: 3000, ...over });
const record = (id: string, items: Item[] = [item()]): TestRecord => ({ id, items });

describe("levels 4 and 5", () => {
  it("goes up to level 5", () => {
    expect(MAX_LEVEL).toBe(5);
  });

  it("keeps the stage of levels 1 to 3 and mixes all three stages from level 4 on", () => {
    expect([1, 2, 3].map((l) => stageFor("plus100", l))).toEqual([1, 2, 3]);
    expect(stageFor("plus100", 4, () => 0)).toBe(1);
    expect(stageFor("plus100", 5, () => 0.5)).toBe(2);
    expect(stageFor("times", 5, () => 0.99)).toBe(3);
    expect(stageFor("plus", 5)).toBe(1); // the first three types have no stages
  });

  it("asks straight for the result, whatever the kind", () => {
    for (const kind of kinds)
      for (const stage of [1, 2, 3]) {
        const tasks = allTasks(kind, stage);
        for (const t of [tasks[0], tasks[tasks.length - 1]]) {
          expect(directStep(t).answer).toBe(result(t));
          expect(directStep(t).answer).toBe(steps(t, String).at(-1)!.answer);
        }
      }
  });

  it("lets the level be chosen by hand, for some kinds or all, and resets the streak", () => {
    const p = fresh();
    p.streak.plus = 4;
    setLevel(p, ["plus", "times"], 4);
    expect([p.level.plus, p.level.times, p.level.minus]).toEqual([4, 4, 1]);
    expect(p.streak.plus).toBe(0);
    setLevel(p, ["plus"], 9);
    expect(p.level.plus).toBe(5);
    setLevel(p, ["plus"], 0);
    expect(p.level.plus).toBe(1);
  });

  it("starts every kind at level 1", () => {
    expect(Object.values(fresh().level).every((l) => l === 1)).toBe(true);
  });
});

describe("buildTest", () => {
  it("has the same number of tasks of every kind, with different tasks", () => {
    const tasks = buildTest(levels(1));
    expect(tasks).toHaveLength(TEST_SIZE);
    for (const kind of kinds) {
      const own = tasks.filter((t) => t.kind === kind);
      expect(own).toHaveLength(PER_KIND);
      expect(new Set(own.map((t) => `${t.a}:${t.b}`)).size).toBe(PER_KIND);
    }
  });

  it("uses the stage of the current level, at most 3", () => {
    expect(buildTest(levels(2)).filter((t) => t.kind === "plus100").every((t) => t.stage === 2)).toBe(true);
    expect(buildTest(levels(5)).filter((t) => t.kind === "minus1000").every((t) => t.stage === 3)).toBe(true);
    expect(buildTest(levels(3)).filter((t) => t.kind === "plus").every((t) => t.stage === 1)).toBe(true);
  });
});

describe("summarize", () => {
  it("makes an item that knows if it is right and caps a long pause", () => {
    expect(makeItem(task, 15, 2000).ok).toBe(true);
    expect(makeItem(task, 14, 2000).ok).toBe(false);
    expect(makeItem(task, null, 2000).ok).toBe(false);
    expect(makeItem(task, 15, 10 * 60_000).ms).toBe(60_000);
  });

  it("counts right and wrong answers and the average time per kind", () => {
    const s = summarize([item({ ms: 2000 }), item({ given: 14, ok: false, ms: 4000 }), item({ kind: "minus", a: 14, b: 8, given: 6, ms: 1000 })]);
    expect(s.total).toBe(3);
    expect(s.correct).toBe(2);
    expect(s.perKind.plus).toEqual({ n: 2, ok: 1, avgMs: 3000 });
    expect(s.perKind.minus).toEqual({ n: 1, ok: 1, avgMs: 1000 });
    expect(s.perKind.times).toBeUndefined();
    expect(s.wrong).toHaveLength(1);
  });

  it("flags correct answers that took much longer than usual, but not when nothing stands out", () => {
    const quick = [item({ ms: 2000 }), item({ ms: 2500 }), item({ ms: 3000 })];
    expect(slowItems([...quick, item({ ms: 20000 })])).toHaveLength(1);
    expect(slowItems([...quick, item({ ms: 5000 })])).toHaveLength(0);
    expect(slowItems([item({ ms: 20000 }), item({ ms: 21000 })])).toHaveLength(0); // too few answers to compare
    expect(slowItems([...quick, item({ ms: 30000, ok: false, given: 1 })])).toHaveLength(0); // wrong ones are not "slow"
  });

  it("practises the wrong and the slow tasks", () => {
    const items = [item({ ms: 2000 }), item({ ms: 2500 }), item({ ms: 3000 }), item({ a: 6, b: 7, given: 5, ok: false }), item({ a: 9, b: 9, given: 18, ms: 30000 })];
    expect(reviewTasks(items).map((t) => `${t.a}+${t.b}`)).toEqual(["6+7", "9+9"]);
  });
});

describe("history", () => {
  it("merges by id, oldest first, without duplicates", () => {
    const merged = mergeTests([record("2026-01-02"), record("2026-01-04")], [record("2026-01-03"), record("2026-01-04")]);
    expect(merged.map((r) => r.id)).toEqual(["2026-01-02", "2026-01-03", "2026-01-04"]);
  });

  it("keeps the newest 50 tests", () => {
    const many = Array.from({ length: 60 }, (_, i) => record(`2026-01-01T00:${String(i).padStart(2, "0")}`));
    const merged = mergeTests([], many);
    expect(merged).toHaveLength(50);
    expect(merged[0].id).toBe("2026-01-01T00:10");
  });

  it("exports and imports the same tests", () => {
    const tests = [record("2026-01-02", [item(), item({ given: 14, ok: false })])];
    expect(parseImport(exportText(tests))).toEqual(tests);
  });

  it("recalculates 'ok' instead of trusting the file", () => {
    const text = JSON.stringify({ app: "make-ten-trainer", version: 1, tests: [record("x", [item({ given: 99, ok: true })])] });
    expect(parseImport(text)![0].items[0].ok).toBe(false);
  });

  it("rejects files that are not a history, and drops invalid entries", () => {
    expect(parseImport("not json")).toBeNull();
    expect(parseImport(JSON.stringify({ tests: [record("x")] }))).toBeNull(); // not from this app
    expect(parseImport(JSON.stringify({ app: "make-ten-trainer", tests: [{ id: "x", items: [{ kind: "nope" }] }] }))).toBeNull();
    const mixed = parseTests([record("a"), { id: 5 }, { id: "b", items: [item(), { kind: "plus" }] }]);
    expect(mixed.map((r) => [r.id, r.items.length])).toEqual([["a", 1], ["b", 1]]);
  });
});
