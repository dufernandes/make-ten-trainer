import { kinds, type Kind } from "./exercises";

export type Mode = "mix" | Kind;
export type Progress = { mode: Mode; stars: number; level: Record<Kind, number>; streak: Record<Kind, number> };

const zero = (n: number) => Object.fromEntries(kinds.map((k) => [k, n])) as Record<Kind, number>;

export const fresh = (): Progress => ({ mode: "mix", stars: 0, level: zero(1), streak: zero(0) });

export function load(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem("progress") ?? "null");
    if (saved && (saved.mode === "mix" || kinds.includes(saved.mode))) {
      const base = fresh(); // progress saved before new exercise types existed has no entry for them
      return { ...base, ...saved, level: { ...base.level, ...saved.level }, streak: { ...base.streak, ...saved.streak } };
    }
  } catch { /* storage unavailable or invalid */ }
  return fresh();
}

export function save(progress: Progress) {
  try { localStorage.setItem("progress", JSON.stringify(progress)); } catch { /* storage unavailable */ }
}
