import "./style.css";
import { texts, initialLang, saveLang, type Lang } from "./i18n";
import {
  allTasks, counters, kinds, reveal, route, shuffle, solution, steps, takeAway, title, upTo100,
  type Kind, type Route, type Task,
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
let entry = ""; // digits typed on the keypad of the "to 100" kinds
let msg: (() => string) | null = null;

// For the "to 100" kinds the level is the difficulty: 15 + 6, then 34 + 22, then 38 + 27
const stageOf = (kind: Kind) => (upTo100(kind) ? progress.level[kind] : 1);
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

// The empty number line: stops and jumps appear as the steps are solved
function numberLine(r: Route, shown: { points: number; jumps: number }) {
  const n = r.points.length, W = 340, x = (i: number) => 30 + (i * (W - 60)) / (n - 1), y = 70;
  const arcs = r.jumps.map((j, i) => {
    const known = i < shown.jumps, mid = (x(i) + x(i + 1)) / 2;
    return `<path d="M${x(i)} ${y} Q${mid} 10 ${x(i + 1)} ${y}" class="arc ${j > 0 ? "up" : "down"}${known ? "" : " open"}" marker-end="url(#tip)"/>
      <text x="${mid}" y="34" class="jump">${known ? `${j > 0 ? "+" : "−"}${Math.abs(j)}` : "?"}</text>`;
  });
  const nodes = r.points.map((p, i) =>
    `<circle cx="${x(i)}" cy="${y}" r="5"/><text x="${x(i)}" y="98" class="stop">${i < shown.points ? p : "?"}</text>`);
  return `<svg viewBox="0 0 ${W} 108" class="line" role="img" aria-label="number line">
    <defs><marker id="tip" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="context-stroke"/></marker></defs>
    <line x1="10" y1="${y}" x2="${W - 10}" y2="${y}" class="base"/>${arcs.join("")}${nodes.join("")}</svg>`;
}

function render() {
  const t = texts[lang];
  document.documentElement.lang = lang;
  document.title = t.title;
  const list = steps(task, t.missing);
  const level = progress.level[task.kind];
  const hint = mistakes >= 2; // two misses on the same step: show the way
  const digits = upTo100(task.kind);
  // level 1: counters stay; level 2: they vanish after a moment; level 3: hidden
  const view = level === 1 || missed ? "" : level === 2 ? "flash" : "hidden";
  const { frame, loose } = digits ? { frame: [], loose: 0 } : counters(task, step);
  const away = digits ? null : takeAway(task, step);
  const chip = (attr: string, label: string, on: boolean) => `<button class="chip${on ? " active" : ""}" ${attr}>${label}</button>`;

  const aid = digits
    ? numberLine(route(task)!, reveal(task, step))
    : `<div class="${view}">
      <div class="frame">${Array.from({ length: 10 }, (_, i) => `<div class="cell ${frame[i] ?? ""}"></div>`).join("")}</div>
      <div class="rest">${'<div class="cell b"></div>'.repeat(loose)}</div>
      ${away ? `<div class="away"><span>${t.takeAway(task.b)}</span><div class="rest">${'<div class="cell used">✓</div>'.repeat(away.used)}${away.used ? "<i></i>" : ""}${'<div class="cell todo"></div>'.repeat(away.open)}</div></div>` : ""}
    </div>`;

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
    if (d !== undefined && entry.length < 2) entry += d;
    else if (key === "del") entry = entry.slice(0, -1);
    else if (key === "ok" && entry) answer(Number(entry));
  } else answer(Number(n));
  save(progress);
  render();
});

newTask(); render();
