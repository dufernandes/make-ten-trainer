import { describe, expect, it } from "vitest";
import { allTasks, blocks, counters, kinds, shuffle, solution, steps, takeAway, type Amount, type Task } from "./exercises";

const missing = (a: number) => `${a}`;
const everyTask = () => kinds.flatMap((kind) => [1, 2, 3].flatMap((stage) => allTasks(kind, stage)));

describe("allTasks", () => {
  it("covers every combination of the first three types", () => {
    expect(allTasks("friends")).toHaveLength(9);
    expect(allTasks("plus")).toHaveLength(36);
    expect(allTasks("minus")).toHaveLength(36);
  });

  it("only creates sums and differences that cross 10", () => {
    for (const { a, b } of allTasks("plus")) expect(a + b).toBeGreaterThan(10);
    for (const { a, b } of allTasks("minus")) {
      expect(a).toBeGreaterThan(10);
      expect(a - b).toBeLessThan(10);
    }
  });

  it("has tasks for every stage up to 100", () => {
    for (const kind of ["plus100", "minus100"] as const)
      for (const stage of [1, 2, 3]) expect(allTasks(kind, stage).length).toBeGreaterThan(50);
  });

  it("keeps results between 1 and 99", () => {
    for (const { kind, a, b } of everyTask()) {
      const result = kind.startsWith("plus") ? a + b : a - b;
      if (kind === "friends") continue;
      expect(result).toBeGreaterThanOrEqual(1);
      expect(result).toBeLessThanOrEqual(99);
    }
  });

  it("stage 1 crosses a ten, stage 2 does not, stage 3 does", () => {
    const crosses = ({ kind, a, b }: Task) => (kind === "plus100" ? (a % 10) + (b % 10) > 10 : (a % 10) < (b % 10));
    for (const kind of ["plus100", "minus100"] as const) {
      expect(allTasks(kind, 1).every(crosses)).toBe(true);
      expect(allTasks(kind, 2).some(crosses)).toBe(false);
      expect(allTasks(kind, 3).every(crosses)).toBe(true);
    }
  });
});

describe("steps", () => {
  const answers = (task: Task) => steps(task, missing).map((s) => s.answer);

  it("makes ten when adding", () => {
    expect(answers({ kind: "plus", a: 7, b: 8 })).toEqual([3, 5, 15]);
  });

  it("goes down to ten when subtracting", () => {
    expect(answers({ kind: "minus", a: 14, b: 8 })).toEqual([4, 4, 6]);
  });

  it("adds past the next ten above 10", () => {
    expect(answers({ kind: "plus100", a: 15, b: 6, stage: 1 })).toEqual([5, 1, 21]);
    expect(answers({ kind: "plus100", a: 34, b: 22, stage: 2 })).toEqual([54, 56]);
    expect(answers({ kind: "plus100", a: 38, b: 27, stage: 3 })).toEqual([58, 2, 5, 65]);
  });

  it("subtracts down to the ten below", () => {
    expect(answers({ kind: "minus100", a: 43, b: 6, stage: 1 })).toEqual([3, 3, 37]);
    expect(answers({ kind: "minus100", a: 56, b: 23, stage: 2 })).toEqual([36, 33]);
    expect(answers({ kind: "minus100", a: 63, b: 27, stage: 3 })).toEqual([43, 3, 4, 36]);
  });

  it("ends every task on the right result and never asks for 0", () => {
    for (const task of everyTask()) {
      const list = steps(task, missing);
      const result = task.kind === "friends" ? task.b : task.kind.startsWith("plus") ? task.a + task.b : task.a - task.b;
      if (task.kind !== "friends") expect(list[list.length - 1].answer).toBe(result);
      for (const { answer } of list) expect(answer).toBeGreaterThanOrEqual(1);
      for (const { done } of list.slice(0, -1)) expect(done).not.toBe("");
    }
  });

  it("keeps answers of the first three types on the 1 to 20 keypad", () => {
    for (const task of kinds.slice(0, 3).flatMap((kind) => allTasks(kind)))
      for (const { answer } of steps(task, missing)) expect(answer).toBeLessThanOrEqual(20);
  });
});

describe("golden beads", () => {
  const value = ({ tens, ones }: Amount) => tens * 10 + ones;
  const to100 = () => everyTask().filter((t) => t.kind.endsWith("100"));

  it("has no beads for the first three types", () => {
    expect(blocks({ kind: "plus", a: 7, b: 8 }, 0)).toBeNull();
  });

  it("shows the start, the part to add or take away, and the exchange", () => {
    const plus = { kind: "plus100", a: 38, b: 27, stage: 3 } as const;
    expect(blocks(plus, 0)).toEqual({ board: { tens: 3, ones: 8 }, pending: { tens: 2, ones: 7 }, swap: null });
    expect(blocks(plus, 2)).toEqual({ board: { tens: 6, ones: 0 }, pending: { tens: 0, ones: 5 }, swap: "bundle" });
    const minus = { kind: "minus100", a: 43, b: 6, stage: 1 } as const;
    expect(blocks(minus, 2)).toEqual({ board: { tens: 3, ones: 10 }, pending: { tens: 0, ones: 3 }, swap: "unbundle" });
  });

  it("always keeps the same total, whatever the step", () => {
    for (const task of to100()) {
      const total = task.kind === "plus100" ? task.a + task.b : task.a - task.b;
      for (let step = 0; step < steps(task, missing).length; step++) {
        const { board, pending } = blocks(task, step)!;
        expect(task.kind === "plus100" ? value(board) + value(pending) : value(board) - value(pending)).toBe(total);
      }
    }
  });

  it("never needs more than 9 rods or 10 cubes on a side", () => {
    for (const task of to100())
      for (let step = 0; step < steps(task, missing).length; step++)
        for (const side of Object.values(blocks(task, step)!).filter((v): v is Amount => typeof v === "object" && v !== null)) {
          expect(side.tens).toBeGreaterThanOrEqual(0);
          expect(side.tens).toBeLessThanOrEqual(9);
          expect(side.ones).toBeGreaterThanOrEqual(0);
          expect(side.ones).toBeLessThanOrEqual(10);
        }
  });
});

describe("solution", () => {
  it("writes the finished task", () => {
    expect(solution({ kind: "minus100", a: 63, b: 27 })).toBe("63 − 27 = 36");
  });
});

describe("counters", () => {
  const task = { kind: "minus", a: 13, b: 4 } as const;

  it("splits the number to take away into used and open", () => {
    expect(takeAway(task, 0)).toEqual({ used: 0, open: 4 });
    expect(takeAway(task, 1)).toEqual({ used: 3, open: 1 });
  });

  it("removes the rest from the ten frame in the last step", () => {
    const { frame, loose } = counters(task, 2);
    expect(frame.filter((c) => c === "a")).toHaveLength(9);
    expect(loose).toBe(0);
  });
});

describe("shuffle", () => {
  it("keeps the same items", () => {
    expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });
});
