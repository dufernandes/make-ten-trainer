import "./style.css";

// Stufen: 1 = mit Plättchen, 2 = Plättchen verdeckt, 3 = nur Zahlen
let level = 1, stars = 0, streak = 0, step = 0, a = 0, b = 0, msg = "", peek = false;
const app = document.getElementById("app")!;
const rnd = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

function newTask() {
  const old = `${a},${b}`;
  do { a = rnd(6, 9); b = rnd(11 - a, 9); } while (`${a},${b}` === old);
  step = 0; peek = false;
}

const cells = (red: number, blue: number) =>
  Array.from({ length: 10 }, (_, i) => `<div class="cell ${i < red ? "a" : i < red + blue ? "b" : ""}"></div>`).join("");

function render() {
  const need = 10 - a, left = b - need;
  const questions = [
    `Wie viele fehlen von ${a} bis 10?`,
    `${b} = ${need} + ?`,
    `10 + ${left} = ?`,
  ];
  const lines = [`${a} + ${need} = 10`, `${b} = ${need} + ${left}`].slice(0, step);
  const filled = step > 0 ? need : 0;
  const inHand = step > 0 ? left : b;
  app.innerHTML = `
    <div>⭐ ${stars} · Stufe ${level}</div>
    <div class="task">${a} + ${b}</div>
    <div class="${level === 1 || peek ? "" : "hidden"}">
      <div class="frame">${cells(a, filled)}</div>
      <div class="rest">${'<div class="cell b"></div>'.repeat(inHand)}</div>
    </div>
    <p>${lines.join("<br>")}</p>
    <h2>${questions[step]}</h2>
    <p>${msg}</p>
    <div class="pad">${Array.from({ length: 20 }, (_, i) => `<button data-n="${i + 1}">${i + 1}</button>`).join("")}</div>
    ${level > 1 ? '<button class="link" id="peek">Plättchen zeigen</button>' : ""}
    <button class="link" id="level">Stufe wechseln</button>`;
}

app.addEventListener("click", (e) => {
  const t = (e.target as HTMLElement).closest("button");
  if (!t) return;
  if (t.id === "peek") peek = true;
  else if (t.id === "level") { level = (level % 3) + 1; streak = 0; msg = ""; newTask(); }
  else {
    const need = 10 - a;
    const right = [need, b - need, a + b][step];
    if (Number(t.dataset.n) !== right) { msg = "Probier es noch einmal."; peek = true; streak = 0; }
    else if (step < 2) { step++; msg = "Richtig!"; }
    else {
      stars++; streak++; msg = `Super! ${a} + ${b} = ${a + b} ⭐`;
      if (streak >= 5 && level < 3) { level++; streak = 0; }
      newTask();
    }
  }
  render();
});

newTask(); render();
