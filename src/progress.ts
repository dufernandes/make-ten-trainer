import { kinds, type Kind } from "./exercises";

export type Mode = "mix" | Kind;
export type Progress = { mode: Mode; stars: number; level: Record<Kind, number>; streak: Record<Kind, number> };

export const fresh = (): Progress => ({
  mode: "mix", stars: 0,
  level: { friends: 1, plus: 1, minus: 1 },
  streak: { friends: 0, plus: 0, minus: 0 },
});

export function load(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem("progress") ?? "null");
    if (saved && (saved.mode === "mix" || kinds.includes(saved.mode))) return saved;
  } catch { /* storage unavailable or invalid */ }
  return fresh();
}

export function save(progress: Progress) {
  try { localStorage.setItem("progress", JSON.stringify(progress)); } catch { /* storage unavailable */ }
}
