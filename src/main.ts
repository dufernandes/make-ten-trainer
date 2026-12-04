import "./style.css";
import { texts, initialLang, saveLang, type Lang } from "./i18n";

// Levels: 1 = counters visible, 2 and 3 = counters hidden
let level = 1, stars = 0, streak = 0, step = 0, a = 0, b = 0, peek = false;
let msg: (() => string) | null = null;
let wrong = 0; // last wrong answer, highlighted in red; 0 = none
let lang: Lang = initialLang();
const app = document.getElementById("app")!;
let deck: [number, number][] = [];

// All sums of two numbers from 2 to 9 that cross 10, in random order (Fisher-Yates)
function shuffledSums() {
  const sums: [number, number][] = [];
  for (let x = 2; x <= 9; x++) for (let y = 11 - x; y <= 9; y++) sums.push([x, y]);
  for (let i = sums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [sums[i], sums[j]] = [sums[j], sums[i]];
  }
  return sums;
}

function newTask() {
  if (deck.length === 0) deck = shuffledSums();
  [a, b] = deck.pop()!;
  step = 0; peek = false;
}

const cells = (red: number, blue: number) =>
  Array.from({ length: 10 }, (_, i) => `<div class="cell ${i < red ? "a" : i < red + blue ? "b" : ""}"></div>`).join("");

function render() {
  const t = texts[lang];
  document.documentElement.lang = lang;
  document.title = t.title;
  const need = 10 - a, left = b - need;
  const questions = [
    t.missing(a),
    `${b} = ${need} + ?`,
    `10 + ${left} = ?`,
  ];
  const lines = [`${a} + ${need} = 10`, `${b} = ${need} + ${left}`].slice(0, step);
  const filled = step > 0 ? need : 0;
  const inHand = step > 0 ? left : b;
  app.innerHTML = `
    <div>${(Object.keys(texts) as Lang[]).map((l) => `<button class="lang${l === lang ? " active" : ""}" data-lang="${l}">${l.toUpperCase()}</button>`).join(" ")}</div>
    <div>⭐ ${stars} · ${t.level} ${level}</div>
    <div class="task">${a} + ${b}</div>
    <div class="${level === 1 || peek ? "" : "hidden"}">
      <div class="frame">${cells(a, filled)}</div>
      <div class="rest">${'<div class="cell b"></div>'.repeat(inHand)}</div>
    </div>
    <p>${lines.join("<br>")}</p>
    <h2>${questions[step]}</h2>
    <p class="msg ${wrong ? "error" : "ok"}" role="status">${msg ? `${wrong ? "✖ " : ""}${msg()}` : ""}</p>
    <div class="pad">${Array.from({ length: 20 }, (_, i) => `<button data-n="${i + 1}" class="${i + 1 === wrong ? "error" : ""}">${i + 1}</button>`).join("")}</div>
    ${level > 1 ? `<button class="link" id="peek">${t.show}</button>` : ""}
    <button class="link" id="level">${t.change}</button>`;
}

app.addEventListener("click", (e) => {
  const t = (e.target as HTMLElement).closest("button");
  if (!t) return;
  if (t.dataset.lang) { lang = t.dataset.lang as Lang; saveLang(lang); }
  else if (t.id === "peek") peek = true;
  else if (t.id === "level") { level = (level % 3) + 1; streak = 0; msg = null; wrong = 0; newTask(); }
  else {
    const need = 10 - a;
    const right = [need, b - need, a + b][step];
    wrong = 0;
    if (Number(t.dataset.n) !== right) { wrong = Number(t.dataset.n); msg = () => texts[lang].retry; peek = true; streak = 0; }
    else if (step < 2) { step++; msg = () => texts[lang].correct; }
    else {
      stars++; streak++; const solved = `${a} + ${b} = ${a + b}`;
      msg = () => `${texts[lang].great} ${solved} ⭐`;
      if (streak >= 5 && level < 3) { level++; streak = 0; }
      newTask();
    }
  }
  render();
});

newTask(); render();
