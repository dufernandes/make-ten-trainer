import { describe, expect, it } from "vitest";
import { allTasks, counters, kinds, shuffle, steps, takeAway } from "./exercises";

const missing = (a: number) => `${a}`;

describe("allTasks", () => {
  it("covers every combination of each type", () => {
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
});

describe("steps", () => {
  it("makes ten when adding", () => {
    expect(steps({ kind: "plus", a: 7, b: 8 }, missing).map((s) => s.answer)).toEqual([3, 5, 15]);
  });

  it("goes down to ten when subtracting", () => {
    expect(steps({ kind: "minus", a: 14, b: 8 }, missing).map((s) => s.answer)).toEqual([4, 4, 6]);
  });

  it("keeps every answer on the keypad", () => {
    for (const task of kinds.flatMap(allTasks))
      for (const { answer } of steps(task, missing)) {
        expect(answer).toBeGreaterThanOrEqual(1);
        expect(answer).toBeLessThanOrEqual(20);
      }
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
