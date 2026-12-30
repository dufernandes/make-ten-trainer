import { describe, expect, it } from "vitest";
import {
  allTasks, blocks, counters, dots, kinds, ladder, result, shuffle, solution, staged, steps, takeAway, title, usesBeads,
  type Amount, type Task,
} from "./exercises";

const missing = (a: number) => `${a}`;
let cache: Task[] | null = null; // building every task of every kind is slow, so it is done once
const everyTask = () => (cache ??= kinds.flatMap((kind) => [1, 2, 3].flatMap((stage) => allTasks(kind, stage))));
const answers = (task: Task) => steps(task, missing).map((s) => s.answer);
const value = ({ hundreds, tens, ones }: Amount) => hundreds * 100 + tens * 10 + ones;
const beadTasks = () => everyTask().filter((t) => usesBeads(t.kind));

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

  it("has tasks for every stage of every type", () => {
    for (const kind of kinds.filter(staged))
      for (const stage of [1, 2, 3]) expect(allTasks(kind, stage).length).toBeGreaterThanOrEqual(9);
  });

  it("keeps results between 1 and 1000", () => {
    for (const task of everyTask()) {
      expect(result(task)).toBeGreaterThanOrEqual(1);
      expect(result(task)).toBeLessThanOrEqual(1000);
    }
  });

  it("stage 1 crosses a ten, stage 2 does not, stage 3 does (plus and minus to 100)", () => {
    const crosses = ({ kind, a, b }: Task) => (kind === "plus100" ? (a % 10) + (b % 10) > 10 : (a % 10) < (b % 10));
    for (const kind of ["plus100", "minus100"] as const) {
      expect(allTasks(kind, 1).every(crosses)).toBe(true);
      expect(allTasks(kind, 2).some(crosses)).toBe(false);
      expect(allTasks(kind, 3).every(crosses)).toBe(true);
    }
  });

  it("uses the tables 2, 5, 10, then 3, 4, 6, then 7, 8, 9", () => {
    const tables = (stage: number) => [...new Set(allTasks("times", stage).map((t) => t.a))];
    expect(tables(1)).toEqual([2, 5, 10]);
    expect(tables(2)).toEqual([3, 4, 6]);
    expect(tables(3)).toEqual([7, 8, 9]);
  });

  it("builds the friends of 100 and 1000 from the right numbers", () => {
    expect(allTasks("friends100", 1).map((t) => t.a)).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90]);
    expect(allTasks("friends1000", 1).map((t) => t.a)).toEqual([100, 200, 300, 400, 500, 600, 700, 800, 900]);
    expect(allTasks("friends100", 2).every((t) => t.a % 10 !== 0 && t.a + t.b === 100)).toBe(true);
    expect(allTasks("friends1000", 2).every((t) => t.a % 100 !== 0 && t.a % 10 === 0 && t.a + t.b === 1000)).toBe(true);
    expect(allTasks("friends100", 3).every((t) => t.a === 100 && t.b % 10 !== 0)).toBe(true);
    expect(allTasks("friends1000", 3).every((t) => t.a === 1000 && t.b % 10 !== 0)).toBe(true);
  });
});

describe("steps", () => {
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

  it("climbs a ladder of stops for the friends of 100 and 1000", () => {
    expect(answers({ kind: "friends100", a: 30, b: 70, stage: 1 })).toEqual([70]);
    expect(answers({ kind: "friends100", a: 64, b: 36, stage: 2 })).toEqual([6, 30, 36]);
    expect(answers({ kind: "friends100", a: 100, b: 37, stage: 3 })).toEqual([3, 60, 63]);
    expect(answers({ kind: "friends1000", a: 300, b: 700, stage: 1 })).toEqual([700]);
    expect(answers({ kind: "friends1000", a: 640, b: 360, stage: 2 })).toEqual([60, 300, 360]);
    expect(answers({ kind: "friends1000", a: 1000, b: 638, stage: 3 })).toEqual([2, 60, 300, 362]);
  });

  it("works out the times tables from facts the child knows", () => {
    expect(answers({ kind: "times", a: 2, b: 7 })).toEqual([14]);
    expect(answers({ kind: "times", a: 3, b: 5 })).toEqual([10, 15]);
    expect(answers({ kind: "times", a: 4, b: 6 })).toEqual([12, 24]);
    expect(answers({ kind: "times", a: 5, b: 8 })).toEqual([80, 40]);
    expect(answers({ kind: "times", a: 6, b: 7 })).toEqual([35, 42]);
    expect(answers({ kind: "times", a: 7, b: 6 })).toEqual([30, 12, 42]);
    expect(answers({ kind: "times", a: 8, b: 3 })).toEqual([6, 12, 24]);
    expect(answers({ kind: "times", a: 9, b: 4 })).toEqual([40, 36]);
    expect(answers({ kind: "times", a: 10, b: 10 })).toEqual([100]);
  });

  it("ends every task on the right result and never asks for 0", () => {
    for (const task of everyTask()) {
      const list = steps(task, missing);
      expect(list[list.length - 1].answer).toBe(result(task));
      for (const { answer } of list) expect(answer).toBeGreaterThanOrEqual(1);
      for (const { done } of list.slice(0, -1)) expect(done).not.toBe("");
    }
  });

  it("keeps answers of the first three types on the 1 to 20 keypad", () => {
    for (const task of kinds.slice(0, 3).flatMap((kind) => allTasks(kind)))
      for (const { answer } of steps(task, missing)) expect(answer).toBeLessThanOrEqual(20);
  });

  it("keeps answers of the other types within three digits", () => {
    for (const task of everyTask().filter((t) => staged(t.kind)))
      for (const { answer } of steps(task, missing)) expect(answer).toBeLessThanOrEqual(999 + 1);
  });
});

describe("plus and minus to 1000", () => {
  const big = (kind: "plus1000" | "minus1000", stage: number) => allTasks(kind, stage);

  it("has tasks in every stage that stay inside 100 to 999", () => {
    for (const kind of ["plus1000", "minus1000"] as const)
      for (const stage of [1, 2, 3]) {
        expect(big(kind, stage).length).toBeGreaterThan(20);
        for (const task of big(kind, stage)) expect(result(task)).toBeGreaterThanOrEqual(100), expect(result(task)).toBeLessThanOrEqual(999);
      }
  });

  it("splits the second number into hundreds, tens and ones", () => {
    expect(answers({ kind: "plus1000", a: 350, b: 240, stage: 1 })).toEqual([550, 590]);
    expect(answers({ kind: "plus1000", a: 350, b: 270, stage: 2 })).toEqual([550, 50, 20, 620]);
    expect(answers({ kind: "plus1000", a: 346, b: 287, stage: 3 })).toEqual([546, 626, 633]);
    expect(answers({ kind: "minus1000", a: 780, b: 250, stage: 1 })).toEqual([580, 530]);
    expect(answers({ kind: "minus1000", a: 620, b: 270, stage: 2 })).toEqual([420, 20, 50, 350]);
    expect(answers({ kind: "minus1000", a: 633, b: 287, stage: 3 })).toEqual([433, 353, 346]);
  });

  it("exchanges 10 rods for a flat when adding, and a flat for 10 rods when subtracting", () => {
    expect(blocks({ kind: "plus1000", a: 350, b: 270, stage: 2 }, 2)).toEqual({ board: { hundreds: 6, tens: 0, ones: 0 }, pending: { hundreds: 0, tens: 2, ones: 0 }, look: "add", swap: "plate" });
    expect(blocks({ kind: "minus1000", a: 620, b: 270, stage: 2 }, 3)).toEqual({ board: { hundreds: 3, tens: 10, ones: 0 }, pending: { hundreds: 0, tens: 5, ones: 0 }, look: "take", swap: "unplate" });
  });
});

describe("ladder", () => {
  it("lists the next ten, the next hundred and the thousand", () => {
    expect(ladder(638, 1000)).toEqual([640, 700, 1000]);
    expect(ladder(640, 1000)).toEqual([700, 1000]);
    expect(ladder(300, 1000)).toEqual([1000]);
    expect(ladder(64, 100)).toEqual([70, 100]);
    expect(ladder(30, 100)).toEqual([100]);
  });
});

describe("golden beads", () => {
  it("has no beads for the first three types and the times tables", () => {
    expect(blocks({ kind: "plus", a: 7, b: 8 }, 0)).toBeNull();
    expect(blocks({ kind: "times", a: 7, b: 6 }, 0)).toBeNull();
  });

  it("shows the start, the part to add or take away, and the exchange", () => {
    const plus = { kind: "plus100", a: 38, b: 27, stage: 3 } as const;
    expect(blocks(plus, 0)).toEqual({ board: { hundreds: 0, tens: 3, ones: 8 }, pending: { hundreds: 0, tens: 2, ones: 7 }, look: "add", swap: null });
    expect(blocks(plus, 2)).toEqual({ board: { hundreds: 0, tens: 6, ones: 0 }, pending: { hundreds: 0, tens: 0, ones: 5 }, look: "add", swap: "bundle" });
    const minus = { kind: "minus100", a: 43, b: 6, stage: 1 } as const;
    expect(blocks(minus, 2)).toEqual({ board: { hundreds: 0, tens: 3, ones: 10 }, pending: { hundreds: 0, tens: 0, ones: 3 }, look: "take", swap: "unbundle" });
  });

  it("draws what is missing as an empty outline for the friends of 100 and 1000", () => {
    const view = blocks({ kind: "friends1000", a: 640, b: 360, stage: 2 }, 0)!;
    expect(view).toEqual({ board: { hundreds: 6, tens: 4, ones: 0 }, pending: { hundreds: 0, tens: 6, ones: 0 }, look: "ghost", swap: "plate" });
    expect(blocks({ kind: "friends100", a: 30, b: 70, stage: 1 }, 0)!.swap).toBe("hundred");
    expect(blocks({ kind: "friends1000", a: 300, b: 700, stage: 1 }, 0)!.swap).toBe("thousand");
    expect(blocks({ kind: "friends100", a: 64, b: 36, stage: 2 }, 0)!.swap).toBe("bundle");
  });

  it("always keeps the same total for plus and minus to 100, whatever the step", () => {
    for (const task of beadTasks().filter((t) => /^(plus|minus)/.test(t.kind))) {
      for (let step = 0; step < steps(task, missing).length; step++) {
        const { board, pending } = blocks(task, step)!;
        expect(task.kind.startsWith("plus") ? value(board) + value(pending) : value(board) - value(pending)).toBe(result(task));
      }
    }
  });

  it("builds up to the target for the friends of 100 and 1000", () => {
    for (const task of beadTasks().filter((t) => t.kind.startsWith("friends"))) {
      const end = task.kind === "friends100" ? 100 : 1000, list = steps(task, missing);
      for (let step = 0; step < list.length; step++) {
        const { board, pending } = blocks(task, step)!;
        expect(value(board) + value(pending)).toBeLessThanOrEqual(end);
      }
      const last = blocks(task, list.length - 1)!;
      expect(value(last.board) + value(last.pending)).toBe(end);
    }
  });

  it("never needs more than 9 flats, 10 rods or 10 cubes on a side", () => {
    for (const task of beadTasks())
      for (let step = 0; step < steps(task, missing).length; step++) {
        const view = blocks(task, step)!;
        for (const side of [view.board, view.pending]) {
          expect(side.hundreds).toBeLessThanOrEqual(9);
          expect(side.tens).toBeGreaterThanOrEqual(0);
          expect(side.tens).toBeLessThanOrEqual(10); // 10 rods only appear when a flat is exchanged
          expect(side.ones).toBeGreaterThanOrEqual(0);
          expect(side.ones).toBeLessThanOrEqual(10);
        }
      }
  }, 60000);
});

describe("dot array", () => {
  const times = () => everyTask().filter((t) => t.kind === "times");

  it("only exists for the times tables", () => {
    expect(dots({ kind: "plus", a: 7, b: 8 })).toBeNull();
  });

  it("shows a rows of b dots, plus the rows that are only there to compare", () => {
    for (const task of times()) {
      const { cols, parts } = dots(task)!;
      expect(cols).toBe(task.b);
      expect(parts.filter((p) => p.look !== "ghost").reduce((sum, p) => sum + p.rows, 0)).toBe(task.a);
      expect(parts.filter((p) => p.look === "ghost").reduce((sum, p) => sum + p.rows, 0)).toBe(task.a === 5 ? 5 : task.a === 9 ? 1 : 0);
    }
  });
});

describe("titles and solutions", () => {
  it("writes the task and the finished task", () => {
    expect(title({ kind: "friends100", a: 64, b: 36, stage: 2 })).toBe("64 + ? = 100");
    expect(title({ kind: "friends1000", a: 1000, b: 638, stage: 3 })).toBe("1000 − 638");
    expect(title({ kind: "times", a: 7, b: 6 })).toBe("7 × 6");
    expect(solution({ kind: "minus100", a: 63, b: 27 })).toBe("63 − 27 = 36");
    expect(solution({ kind: "friends1000", a: 1000, b: 638, stage: 3 })).toBe("1000 − 638 = 362");
    expect(solution({ kind: "times", a: 7, b: 6 })).toBe("7 × 6 = 42");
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
