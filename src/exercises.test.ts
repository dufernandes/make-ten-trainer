import { describe, expect, it } from "vitest";
import { allTasks, counters, kinds, reveal, route, shuffle, solution, steps, takeAway, type Task } from "./exercises";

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

describe("number line", () => {
  it("has no route for the first three types", () => {
    expect(route({ kind: "plus", a: 7, b: 8 })).toBeNull();
  });

  it("ends where the sum or difference ends, with jumps that add up", () => {
    for (const task of everyTask().filter((t) => t.kind.endsWith("100"))) {
      const { points, jumps } = route(task)!;
      expect(points[0]).toBe(task.a);
      expect(points[points.length - 1]).toBe(task.kind === "plus100" ? task.a + task.b : task.a - task.b);
      expect(jumps.reduce((x, y) => x + y, 0)).toBe(points[points.length - 1] - points[0]);
    }
  });

  it("shows more of the route as the steps are solved", () => {
    const task: Task = { kind: "plus100", a: 38, b: 27, stage: 3 };
    expect(reveal(task, 0)).toEqual({ points: 1, jumps: 1 });
    expect(reveal(task, 3)).toEqual({ points: 3, jumps: 3 });
    expect(route(task)).toEqual({ points: [38, 58, 60, 65], jumps: [20, 2, 5] });
  });

  it("has a step to reveal for every question", () => {
    for (const task of everyTask().filter((t) => t.kind.endsWith("100")))
      for (let step = 0; step < steps(task, missing).length; step++) expect(reveal(task, step).points).toBeDefined();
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
