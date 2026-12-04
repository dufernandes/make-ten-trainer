import "./style.css";
import { texts, initialLang, saveLang, type Lang } from "./i18n";
import { allTasks, counters, kinds, shuffle, solution, steps, takeAway, title, type Kind, type Task } from "./exercises";
import { fresh, load, save, type Mode, type Progress } from "./progress";

const ROUND = 5; // tasks of one kind before the mixed path moves on
const modes: Mode[] = ["mix", ...kinds];
const app = document.getElementById("app")!;

let lang: Lang = initialLang();
let progress: Progress = load();
const decks: Record<Kind, Task[]> = { friends: [], plus: [], minus: [] };
let task: Task;
let turn = 0; // tasks finished on the mixed path since the page was opened
let step = 0, mistakes = 0, wrong = 0, missed = false;
let msg: (() => string) | null = null;

function newTask() {
  const kind = progress.mode === "mix" ? kinds[Math.floor(turn / ROUND) % kinds.length] : progress.mode;
  if (decks[kind].length === 0) decks[kind] = shuffle(allTasks(kind));
  task = decks[kind].pop()!;
  step = 0; mistakes = 0; wrong = 0; missed = false;
}

function finishTask() {
  const { kind } = task;
  progress.stars++; turn++;
  if (missed) {
    progress.streak[kind] = 0;
    decks[kind].splice(Math.max(0, decks[kind].length - 2), 0, task); // comes back soon
  } else if (++progress.streak[kind] >= ROUND && progress.level[kind] < 3) {
    progress.level[kind]++; progress.streak[kind] = 0;
  }
  const solved = solution(task);
  msg = () => `${texts[lang].great} ${solved} ⭐`;
  newTask();
}

function answer(n: number) {
  const list = steps(task, texts[lang].missing);
  if (n !== list[step].answer) {
    wrong = n; mistakes++; missed = true; progress.streak[task.kind] = 0;
    msg = () => texts[lang].retry;
    return;
  }
  wrong = 0; mistakes = 0;
  if (step < list.length - 1) { step++; msg = () => texts[lang].correct; }
  else finishTask();
}

function render() {
  const t = texts[lang];
  document.documentElement.lang = lang;
  document.title = t.title;
  const list = steps(task, t.missing);
  const level = progress.level[task.kind];
  const hint = mistakes >= 2; // two misses on the same step: show the way
  // level 1: counters stay; level 2: they vanish after a moment; level 3: hidden
  const view = level === 1 || missed ? "" : level === 2 ? "flash" : "hidden";
  const { frame, loose } = counters(task, step);
  const away = takeAway(task, step);
  const chip = (attr: string, label: string, on: boolean) => `<button class="chip${on ? " active" : ""}" ${attr}>${label}</button>`;
  app.innerHTML = `
    <nav>${(Object.keys(texts) as Lang[]).map((l) => chip(`data-lang="${l}"`, l.toUpperCase(), l === lang)).join("")}</nav>
    <nav>${modes.map((m) => chip(`data-mode="${m}"`, t[m], m === progress.mode)).join("")}</nav>
    <div>⭐ ${progress.stars} · ${t[task.kind]} · ${t.level} ${level}</div>
    <div class="task">${title(task)}</div>
    <div class="${view}">
      <div class="frame">${Array.from({ length: 10 }, (_, i) => `<div class="cell ${frame[i] ?? ""}"></div>`).join("")}</div>
      <div class="rest">${'<div class="cell b"></div>'.repeat(loose)}</div>
      ${away ? `<div class="away"><span>${t.takeAway(task.b)}</span><div class="rest">${'<div class="cell used">✓</div>'.repeat(away.used)}${away.used ? '<i></i>' : ""}${'<div class="cell todo"></div>'.repeat(away.open)}</div></div>` : ""}
    </div>
    <p>${list.slice(0, step).map((s) => s.done).join("<br>")}</p>
    <h2>${list[step].question}</h2>
    <p class="msg ${wrong ? "error" : "ok"}" role="status">${msg ? `${wrong ? "✖ " : ""}${msg()}` : ""}</p>
    <p class="help">${hint ? t.help : ""}</p>
    <div class="pad">${Array.from({ length: 20 }, (_, i) => {
      const n = i + 1;
      return `<button data-n="${n}" class="${n === wrong ? "error" : hint && n === list[step].answer ? "hint" : ""}">${n}</button>`;
    }).join("")}</div>
    <button class="link" id="reset">${t.reset}</button>`;
}

app.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest("button");
  if (!button) return;
  const { lang: l, mode, n } = button.dataset;
  if (l) { lang = l as Lang; saveLang(lang); }
  else if (mode) { progress.mode = mode as Mode; turn = 0; msg = null; newTask(); }
  else if (button.id === "reset") { progress = { ...fresh(), mode: progress.mode }; turn = 0; msg = null; newTask(); }
  else answer(Number(n));
  save(progress);
  render();
});

newTask(); render();
