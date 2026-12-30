import "./style.css";
import { texts, initialLang, saveLang, type Lang } from "./i18n";
import {
  allTasks, blocks, counters, dots, kinds, shuffle, solution, staged, steps, takeAway, title, usesBeads,
  type Amount, type Blocks, type Kind, type Task,
} from "./exercises";
import { fresh, load, save, type Mode, type Progress } from "./progress";

const ROUND = 5; // tasks of one kind before the mixed path moves on
const modes: Mode[] = ["mix", ...kinds];
const app = document.getElementById("app")!;

let lang: Lang = initialLang();
let progress: Progress = load();
const decks: Record<string, Task[]> = {};
let task: Task;
let turn = 0; // tasks finished on the mixed path since the page was opened
let step = 0, mistakes = 0, wrong = 0, missed = false;
let entry = ""; // digits typed on the keypad of the kinds that have one
let msg: (() => string) | null = null;

// For the kinds with a keypad the level is the difficulty (for example 15 + 6, then 34 + 22, then 38 + 27)
const stageOf = (kind: Kind) => (staged(kind) ? progress.level[kind] : 1);
const deckKey = (kind: Kind, stage: number) => `${kind}:${stage}`;

function newTask() {
  const kind = progress.mode === "mix" ? kinds[Math.floor(turn / ROUND) % kinds.length] : progress.mode;
  const key = deckKey(kind, stageOf(kind));
  if (!decks[key]?.length) decks[key] = shuffle(allTasks(kind, stageOf(kind)));
  task = decks[key].pop()!;
  step = 0; mistakes = 0; wrong = 0; missed = false; entry = "";
}

function finishTask() {
  const { kind } = task;
  const deck = decks[deckKey(kind, task.stage ?? 1)];
  let leveledUp = false;
  progress.stars++; turn++;
  if (missed) {
    progress.streak[kind] = 0;
    deck.splice(Math.max(0, deck.length - 2), 0, task); // comes back soon
  } else if (++progress.streak[kind] >= ROUND && progress.level[kind] < 3) {
    progress.level[kind]++; progress.streak[kind] = 0; leveledUp = true;
  }
  const solved = solution(task);
  msg = () => `${texts[lang].great} ${solved} ⭐${leveledUp ? ` ${texts[lang].up}` : ""}`;
  newTask();
}

function answer(n: number) {
  const list = steps(task, texts[lang].missing);
  if (n !== list[step].answer) {
    wrong = n; mistakes++; missed = true; progress.streak[task.kind] = 0;
    msg = () => texts[lang].retry;
    return;
  }
  wrong = 0; mistakes = 0; entry = "";
  if (step < list.length - 1) { step++; msg = () => texts[lang].correct; }
  else finishTask();
}

// Golden beads: flats of a hundred, rods of ten and single cubes. Gold is the number on the board,
// blue is what is still to add, purple is what is still to take away, an empty outline is what is missing.
function beads(view: Blocks, t: (typeof texts)[Lang]) {
  const group = (a: Amount, cls: string) => {
    const label = `${a.hundreds} flats, ${a.tens} rods, ${a.ones} cubes`;
    const tall = a.tens > 0 || a.ones > 0; // rods and cubes are as tall as a rod; flats alone need less room
    return `<div class="group ${cls}${tall ? " tall" : ""}" role="img" aria-label="${label}">
      ${a.hundreds ? `<div class="plates" style="--cols:${Math.min(5, a.hundreds)}">${'<i class="plate">100</i>'.repeat(a.hundreds)}</div>` : ""}
      ${a.tens ? `<div class="rods">${'<i class="rod"></i>'.repeat(a.tens)}</div>` : ""}${a.ones ? `<div class="cubes">${'<i class="cube"></i>'.repeat(a.ones)}</div>` : ""}</div>`;
  };
  return `<div class="beads">${group(view.board, "board")}<div class="op">${view.look === "take" ? "−" : "+"}</div>${group(view.pending, view.look)}</div>
    <p class="swap">${view.swap ? t[view.swap] : ""}</p>`;
}

// A dot array for the times tables: a rows of b dots, grouped like the way the answer is worked out
function dotGrid(task: Task) {
  const { cols, parts } = dots(task)!;
  return `<div class="dots" role="img" aria-label="${task.a} rows of ${cols} dots">${parts
    .map((p) => `<div class="part ${p.look}" style="grid-template-columns:repeat(${cols},12px)">${'<i class="dot"></i>'.repeat(p.rows * cols)}</div>`)
    .join("")}</div><p class="swap"></p>`;
}

function render() {
  const t = texts[lang];
  document.documentElement.lang = lang;
  document.title = t.title;
  const list = steps(task, t.missing);
  const level = progress.level[task.kind];
  const hint = mistakes >= 2; // two misses on the same step: show the way
  const digits = staged(task.kind);
  // level 1: counters stay; level 2: they vanish after a moment; level 3: hidden
  const view = level === 1 || missed ? "" : level === 2 ? "flash" : "hidden";
  const { frame, loose } = digits ? { frame: [], loose: 0 } : counters(task, step);
  const away = digits ? null : takeAway(task, step);
  const chip = (attr: string, label: string, on: boolean) => `<button class="chip${on ? " active" : ""}" ${attr}>${label}</button>`;

  const aid = usesBeads(task.kind)
    ? beads(blocks(task, step)!, t)
    : digits
      ? dotGrid(task)
      : `<div class="${view}">
      <div class="frame">${Array.from({ length: 10 }, (_, i) => `<div class="cell ${frame[i] ?? ""}"></div>`).join("")}</div>
      <div class="rest">${'<div class="cell b"></div>'.repeat(loose)}</div>
      ${away ? `<div class="away"><span>${t.takeAway(task.b)}</span><div class="rest">${'<div class="cell used">✓</div>'.repeat(away.used)}${away.used ? "<i></i>" : ""}${'<div class="cell todo"></div>'.repeat(away.open)}</div></div>` : ""}
    </div>`;
  // "100 - 37" is worked out as "37 + ? = 100"
  const think = (task.kind === "friends100" || task.kind === "friends1000") && task.stage === 3 ? `<p class="think">${t.think(task.b, task.a)}</p>` : "";

  const expected = String(list[step].answer);
  const typed = wrong ? "" : entry; // after a wrong answer, typing starts over
  const next = typed === expected ? "ok" : expected.startsWith(typed) ? expected[typed.length] : "del";
  const pad = digits
    ? `<div class="entry ${wrong ? "error" : ""}">${entry || "?"}</div>
      <div class="pad digits">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-d="${d}" class="${hint && next === String(d) ? "hint" : ""}">${d}</button>`).join("")}
      <button data-key="del" class="${hint && next === "del" ? "hint" : ""}">⌫</button>
      <button data-d="0" class="${hint && next === "0" ? "hint" : ""}">0</button>
      <button data-key="ok" class="${hint && next === "ok" ? "hint" : ""}">✓</button></div>`
    : `<div class="pad">${Array.from({ length: 20 }, (_, i) => {
      const n = i + 1;
      return `<button data-n="${n}" class="${n === wrong ? "error" : hint && n === list[step].answer ? "hint" : ""}">${n}</button>`;
    }).join("")}</div>`;

  app.innerHTML = `
    <nav>${(Object.keys(texts) as Lang[]).map((l) => chip(`data-lang="${l}"`, l.toUpperCase(), l === lang)).join("")}</nav>
    <nav>${modes.map((m) => chip(`data-mode="${m}"`, t[m], m === progress.mode)).join("")}</nav>
    <div>⭐ ${progress.stars} · ${t[task.kind]} · ${t.level} ${level}</div>
    <div class="task">${title(task)}</div>
    ${think}
    ${aid}
    <p>${list.slice(0, step).map((s) => s.done).join("<br>")}</p>
    <h2>${list[step].question}</h2>
    <p class="msg ${wrong ? "error" : "ok"}" role="status">${msg ? `${wrong ? "✖ " : ""}${msg()}` : ""}</p>
    <p class="help">${hint ? t.help : ""}</p>
    ${pad}
    <button class="link" id="reset">${t.reset}</button>`;
}

app.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest("button");
  if (!button) return;
  const { lang: l, mode, n, d, key } = button.dataset;
  if (l) { lang = l as Lang; saveLang(lang); }
  else if (mode) { progress.mode = mode as Mode; turn = 0; msg = null; newTask(); }
  else if (button.id === "reset") { progress = { ...fresh(), mode: progress.mode }; turn = 0; msg = null; newTask(); }
  else if (d !== undefined || key) {
    if (wrong) { entry = ""; wrong = 0; msg = null; } // typing again after a wrong answer starts over
    if (d !== undefined && entry.length < 3) entry += d;
    else if (key === "del") entry = entry.slice(0, -1);
    else if (key === "ok" && entry) answer(Number(entry));
  } else answer(Number(n));
  save(progress);
  render();
});

newTask(); render();
