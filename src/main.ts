import "./style.css";
import { texts, initialLang, saveLang, type Lang } from "./i18n";
import {
  MAX_LEVEL, allTasks, blocks, counters, directStep, dots, kinds, shuffle, solution, stageFor, staged, steps, takeAway, title, usesBeads,
  type Amount, type Blocks, type Kind, type Task,
} from "./exercises";
import { exportText, loadHistory, mergeTests, parseImport, saveHistory } from "./history";
import { fresh, load, save, setLevel, type Mode, type Progress } from "./progress";
import { TEST_SIZE, asTask, buildTest, makeItem, reviewTasks, summarize, type Item, type TestRecord } from "./quiz";

const ROUND = 5; // tasks of one kind before the mixed path moves on
const modes: Mode[] = ["mix", ...kinds];
const app = document.getElementById("app")!;

type Screen = "practice" | "home" | "quiz" | "result";
let screen: Screen = "practice";
let lang: Lang = initialLang();
let progress: Progress = load();
let history: TestRecord[] = loadHistory();
const decks: Record<string, Task[]> = {};
let task: Task;
let turn = 0; // tasks finished on the mixed path since the page was opened
let step = 0, mistakes = 0, wrong = 0, missed = false;
let entry = ""; // digits typed on the keypad of the kinds that have one
let msg: (() => string) | null = null;
let notice: (() => string) | null = null; // result of an import
let review: Task[] | null = null; // practice of the mistakes of a test
let quiz: { tasks: Task[]; items: Item[]; shownAt: number } | null = null;
let shown: TestRecord | null = null; // the test on the result screen

// For the kinds with a keypad the level is the difficulty (for example 15 + 6, then 34 + 22, then 38 + 27);
// from level 4 on the three stages are mixed. When practising mistakes the support of levels 1 to 3 stays on.
const levelOf = (kind: Kind) => (review ? Math.min(progress.level[kind], 3) : progress.level[kind]);
const deckKey = (kind: Kind, stage: number) => `${kind}:${stage}`;

function newTask() {
  step = 0; mistakes = 0; wrong = 0; missed = false; entry = "";
  if (review?.length) { task = review.shift()!; return; }
  review = null;
  const kind = progress.mode === "mix" ? kinds[Math.floor(turn / ROUND) % kinds.length] : progress.mode;
  const stage = stageFor(kind, progress.level[kind]);
  const key = deckKey(kind, stage);
  if (!decks[key]?.length) decks[key] = shuffle(allTasks(kind, stage));
  task = decks[key].pop()!;
}

// Level 5 asks straight for the answer; after a mistake the steps come back
const direct = () => levelOf(task.kind) >= MAX_LEVEL && !missed;
const stepList = () => (direct() ? [directStep(task)] : steps(task, texts[lang].missing));

function finishTask() {
  const { kind } = task;
  const practising = review !== null;
  const solved = solution(task);
  progress.stars++; turn++;
  let leveledUp = false;
  if (practising) {
    // practising mistakes changes no levels
  } else if (missed) {
    progress.streak[kind] = 0;
    const deck = decks[deckKey(kind, task.stage ?? 1)];
    deck.splice(Math.max(0, deck.length - 2), 0, task); // comes back soon
  } else if (++progress.streak[kind] >= ROUND && progress.level[kind] < MAX_LEVEL) {
    progress.level[kind]++; progress.streak[kind] = 0; leveledUp = true;
  }
  newTask();
  const done = practising && !review;
  msg = () => `${texts[lang].great} ${solved} ⭐${leveledUp ? ` ${texts[lang].up}` : ""}${done ? ` ${texts[lang].reviewDone}` : ""}`;
}

function answer(n: number) {
  const list = stepList();
  if (n !== list[step].answer) {
    wrong = n; mistakes++; missed = true; if (!review) progress.streak[task.kind] = 0;
    msg = () => texts[lang].retry;
    return;
  }
  wrong = 0; mistakes = 0; entry = "";
  if (step < list.length - 1) { step++; msg = () => texts[lang].correct; }
  else finishTask();
}

// ---- test ----

function startQuiz() {
  quiz = { tasks: buildTest(progress.level), items: [], shownAt: Date.now() };
  entry = ""; screen = "quiz";
}

function submitQuiz() {
  if (!quiz) return;
  quiz.items.push(makeItem(quiz.tasks[quiz.items.length], Number(entry), Date.now() - quiz.shownAt));
  entry = ""; quiz.shownAt = Date.now();
  if (quiz.items.length < quiz.tasks.length) return;
  shown = { id: new Date().toISOString(), items: quiz.items };
  history = mergeTests(history, [shown]);
  saveHistory(history);
  quiz = null; screen = "result";
}

function startReview() {
  const tasks = shown ? reviewTasks(shown.items) : [];
  if (!tasks.length) return;
  review = shuffle(tasks); screen = "practice"; msg = null; newTask();
}

function download() {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([exportText(history)], { type: "application/json" }));
  link.download = "make-ten-history.json";
  link.click();
  URL.revokeObjectURL(link.href);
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


const chip = (attr: string, label: string, on: boolean) => `<button class="chip${on ? " active" : ""}" ${attr}>${label}</button>`;
const langNav = () => `<nav>${(Object.keys(texts) as Lang[]).map((l) => chip(`data-lang="${l}"`, l.toUpperCase(), l === lang)).join("")}</nav>`;
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

// next key to press, to light up the hint (null: no hint)
function keypad(next: string | null) {
  const hint = (k: string) => (next === k ? "hint" : "");
  return `<div class="pad digits">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-d="${d}" class="${hint(String(d))}">${d}</button>`).join("")}
      <button data-key="del" class="${hint("del")}">⌫</button>
      <button data-d="0" class="${hint("0")}">0</button>
      <button data-key="ok" class="${hint("ok")}">✓</button></div>`;
}

// The level buttons change the level of the kind being practised, or of all kinds in the mixed mode
const levelsInView = (): Kind[] => (progress.mode === "mix" ? kinds : [progress.mode]);

function renderPractice() {
  const t = texts[lang];
  const list = stepList();
  const level = levelOf(task.kind);
  const hint = mistakes >= 2; // two misses on the same step: show the way
  const digits = staged(task.kind) || direct();
  const bare = level >= 4 && !missed; // from level 4 the picture is hidden until a mistake is made
  // level 1: counters stay; level 2: they vanish after a moment; level 3 and up: hidden
  const view = level === 1 || missed ? "" : level === 2 ? "flash" : "hidden";
  const { frame, loose } = staged(task.kind) ? { frame: [], loose: 0 } : counters(task, step);
  const away = staged(task.kind) ? null : takeAway(task, step);

  const aid = bare && staged(task.kind)
    ? ""
    : usesBeads(task.kind)
      ? beads(blocks(task, step)!, t)
      : staged(task.kind)
        ? dotGrid(task)
        : `<div class="${view}">
      <div class="frame">${Array.from({ length: 10 }, (_, i) => `<div class="cell ${frame[i] ?? ""}"></div>`).join("")}</div>
      <div class="rest">${'<div class="cell b"></div>'.repeat(loose)}</div>
      ${away ? `<div class="away"><span>${t.takeAway(task.b)}</span><div class="rest">${'<div class="cell used">✓</div>'.repeat(away.used)}${away.used ? "<i></i>" : ""}${'<div class="cell todo"></div>'.repeat(away.open)}</div></div>` : ""}
    </div>`;
  // "100 - 37" is worked out as "37 + ? = 100"
  const think = !bare && (task.kind === "friends100" || task.kind === "friends1000") && task.stage === 3 ? `<p class="think">${t.think(task.b, task.a)}</p>` : "";

  const expected = String(list[step].answer);
  const typed = wrong ? "" : entry; // after a wrong answer, typing starts over
  const next = typed === expected ? "ok" : expected.startsWith(typed) ? expected[typed.length] : "del";
  const pad = digits
    ? `<div class="entry ${wrong ? "error" : ""}">${entry || "?"}</div>${keypad(hint ? next : null)}`
    : `<div class="pad">${Array.from({ length: 20 }, (_, i) => {
      const n = i + 1;
      return `<button data-n="${n}" class="${n === wrong ? "error" : hint && n === list[step].answer ? "hint" : ""}">${n}</button>`;
    }).join("")}</div>`;

  app.innerHTML = `
    ${langNav()}
    <nav>${modes.map((m) => chip(`data-mode="${m}"`, t[m], m === progress.mode && !review)).join("")}${chip('data-screen="home"', `📝 ${t.test}`, false)}</nav>
    <nav class="levels">${t.level}: ${[1, 2, 3, 4, 5].map((n) => chip(`data-level="${n}"`, String(n), levelsInView().every((k) => progress.level[k] === n))).join("")}</nav>
    <div>⭐ ${progress.stars} · ${t[task.kind]} · ${t.level} ${level}${review ? ` · ${t.reviewing(review.length + 1)}` : ""}</div>
    <div class="task">${title(task)}</div>
    ${think}
    ${aid}
    <p>${list.slice(0, step).map((s) => s.done).join("<br>")}</p>
    ${list[step].question ? `<h2>${list[step].question}</h2>` : ""}
    <p class="msg ${wrong ? "error" : "ok"}" role="status">${msg ? `${wrong ? "✖ " : ""}${msg()}` : ""}</p>
    <p class="help">${hint ? t.help : ""}</p>
    ${pad}
    <button class="link" id="reset">${t.reset}</button>`;
}

function renderHome() {
  const t = texts[lang];
  const rows = [...history].reverse().slice(0, 10).map((r) => {
    const { correct, total } = summarize(r.items);
    return `<button class="row" data-test="${r.id}"><span>${new Date(r.id).toLocaleString(lang)}</span><b>${correct}/${total}</b></button>`;
  }).join("");
  app.innerHTML = `
    ${langNav()}
    <h2>📝 ${t.test}</h2>
    <p>${t.testIntro(TEST_SIZE)}</p>
    <button class="primary" data-act="start">${t.testStart}</button>
    <h3>${t.history}</h3>
    ${rows || `<p>${t.noHistory}</p>`}
    <div class="actions">
      ${history.length ? `<button class="chip" data-act="export">${t.exportBtn}</button>` : ""}
      <button class="chip" data-act="import">${t.importBtn}</button>
      <input type="file" id="file" accept=".json,application/json" hidden>
    </div>
    <p class="msg" role="status">${notice ? notice() : ""}</p>
    <button class="link" data-act="practice">${t.back}</button>`;
}

function renderQuiz() {
  const t = texts[lang], q = quiz!, current = q.tasks[q.items.length];
  app.innerHTML = `
    <div>${q.items.length + 1} / ${q.tasks.length}</div>
    <div class="task">${title(current)}</div>
    <div class="entry">${entry || "?"}</div>
    ${keypad(null)}
    <button class="link" data-act="cancel">${t.cancel}</button>`;
}

function renderResult() {
  const t = texts[lang], r = shown!, { total, correct, perKind, wrong: bad, slow } = summarize(r.items);
  const line = (item: Item, extra: string) => `<li>${solution(asTask(item))} · ${extra}</li>`;
  const table = kinds.filter((k) => perKind[k]).map((k) => {
    const s = perKind[k]!;
    return `<tr><td>${t[k]}</td><td class="${s.ok === s.n ? "good" : "bad"}">${s.ok}/${s.n}</td><td>${seconds(s.avgMs)}</td></tr>`;
  }).join("");
  app.innerHTML = `
    ${langNav()}
    <h2>${t.score(correct, total)}</h2>
    <p>${correct === total ? t.perfect : ""}</p>
    <h3>${t.byType}</h3>
    <table class="stats">${table}</table>
    ${bad.length ? `<h3>${t.mistakesTitle}</h3><ul class="list">${bad.map((i) => line(i, `${t.answered} ${i.given ?? "–"}`)).join("")}</ul>` : ""}
    ${slow.length ? `<h3>${t.slowTitle}</h3><ul class="list">${slow.map((i) => line(i, seconds(i.ms))).join("")}</ul>` : ""}
    ${bad.length || slow.length ? `<button class="primary" data-act="review">${t.practiseMistakes}</button>` : ""}
    <button class="link" data-act="home">${t.back}</button>`;
}

function render() {
  document.documentElement.lang = lang;
  document.title = texts[lang].title;
  if (screen === "home") renderHome();
  else if (screen === "quiz") renderQuiz();
  else if (screen === "result") renderResult();
  else renderPractice();
}

app.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest("button");
  if (!button) return;
  const { lang: l, mode, n, d, key, act, screen: to, test, level } = button.dataset;
  if (act === "import") { (document.getElementById("file") as HTMLInputElement).click(); return; }
  if (act === "export") { download(); return; }
  if (l) { lang = l as Lang; saveLang(lang); }
  else if (act === "start") startQuiz();
  else if (act === "cancel") { quiz = null; screen = "home"; entry = ""; }
  else if (act === "home" || to === "home") { screen = "home"; notice = null; }
  else if (act === "review") startReview();
  else if (act === "practice") { screen = "practice"; }
  else if (test) { shown = history.find((r) => r.id === test) ?? null; if (shown) screen = "result"; }
  else if (screen === "quiz") {
    if (d !== undefined && entry.length < 3) entry += d;
    else if (key === "del") entry = entry.slice(0, -1);
    else if (key === "ok" && entry) submitQuiz();
  }
  else if (level) { setLevel(progress, levelsInView(), Number(level)); review = null; msg = null; newTask(); }
  else if (mode) { progress.mode = mode as Mode; review = null; turn = 0; msg = null; newTask(); }
  else if (button.id === "reset") { progress = { ...fresh(), mode: progress.mode }; review = null; turn = 0; msg = null; newTask(); }
  else if (d !== undefined || key) {
    if (wrong) { entry = ""; wrong = 0; msg = null; } // typing again after a wrong answer starts over
    if (d !== undefined && entry.length < 3) entry += d;
    else if (key === "del") entry = entry.slice(0, -1);
    else if (key === "ok" && entry) answer(Number(entry));
  } else answer(Number(n));
  save(progress);
  render();
});

app.addEventListener("change", async (e) => {
  const input = e.target as HTMLInputElement;
  if (input.id !== "file" || !input.files?.[0]) return;
  const tests = parseImport(await input.files[0].text());
  if (tests) {
    const before = history.length;
    history = mergeTests(history, tests);
    saveHistory(history);
    const added = history.length - before;
    notice = () => texts[lang].imported(added);
  } else notice = () => texts[lang].importFailed;
  render();
});

newTask(); render();
