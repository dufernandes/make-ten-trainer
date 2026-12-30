# 🔟 Make Ten Trainer

A small web app that helps children practise **mental arithmetic without counting on their fingers**. It teaches a few concrete strategies, from "make ten" (`7 + 8`) to golden beads (`38 + 27`), completing to 100 and 1000, and the times tables.

The interface is available in **German, Portuguese and English** (buttons DE / PT / EN). It starts in the browser language, falling back to English, and remembers your choice.

<p>
<img src="docs/screenshot-beads.png" alt="Addition to 100 with golden beads" width="230">
<img src="docs/screenshot-flats.png" alt="Friends of 1000 with flats, rods and an empty outline for the missing part" width="230">
<img src="docs/screenshot-times.png" alt="Times table with a dot array" width="230">
</p>

📘 **[Strategies behind the exercises](docs/STRATEGIES.md)**: what each exercise teaches and how it helps children.

## ▶️ Use it online

**https://dufernandes.github.io/make-ten-trainer/**

## 💻 Run locally

You need [Node.js](https://nodejs.org) 22 (the version used for deployment).

```bash
git clone https://github.com/dufernandes/make-ten-trainer.git
cd make-ten-trainer
npm install
npm run dev
```

Open the address shown in the terminal (usually `http://localhost:5173`).

## 🏗️ Build

```bash
npm test           # runs the unit tests
npm run build      # type-checks and creates dist/index.html
npx vite preview   # serves the built version
```

`dist/index.html` is a single file with JavaScript and CSS inlined. You can open it directly in a browser, without a server.

## 🎲 How it works

Each task is solved in short steps, and the steps already solved stay on screen. The strategy behind each exercise is explained in [docs/STRATEGIES.md](docs/STRATEGIES.md).

| Mode | Example | Steps |
|---|---|---|
| Friends of 10 | `7 + ? = 10` | one question |
| Plus | `7 + 8` | `7 + 3 = 10`, `8 = 3 + 5`, `10 + 5` |
| Minus | `14 − 8` | `14 − 4 = 10`, `8 = 4 + 4`, `10 − 4` |
| Plus to 100 | `15 + 6`, `34 + 22`, `38 + 27` | step by step with golden beads |
| Minus to 100 | `43 − 6`, `56 − 23`, `63 − 27` | step by step with golden beads |
| Plus to 1000 | `350 + 240`, `350 + 270`, `346 + 287` | hundreds first, then tens, then ones |
| Minus to 1000 | `780 − 250`, `620 − 270`, `633 − 287` | hundreds first, then tens, then ones |
| Friends of 100 | `64 + ? = 100`, `100 − 37` | climb to the next ten, then to 100 |
| Friends of 1000 | `640 + ? = 1000`, `1000 − 638` | climb to the next ten, hundred and 1000 |
| Times tables | `7 × 6` | `5 × 6 = 30`, `2 × 6 = 12`, `30 + 12` |
| Mixed (default) | | 5 of each of the ten types in turn, then again, so older types are always reviewed |

| Level (per exercise type) | Friends of 10, Plus, Minus | Plus / Minus to 100 | Plus / Minus to 1000 | Friends of 100 / 1000 | Times tables |
|---|---|---|---|---|
| 1 | counters visible | `15 + 6`, `43 − 6` | `350 + 240`, `780 − 250` | `30 + ? = 100`, `300 + ? = 1000` | tables 2, 5, 10 |
| 2 | counters vanish after 3 seconds | `34 + 22`, `56 − 23` | `350 + 270`, `620 − 270` | `64 + ? = 100`, `640 + ? = 1000` | tables 3, 4, 6 |
| 3 | counters hidden | `38 + 27`, `63 − 27` | `346 + 287`, `633 − 287` | `100 − 37`, `1000 − 638` | tables 7, 8, 9 |

**Golden beads.** Numbers are built from flats of a hundred, rods of ten and single cubes, as in the classroom material. Gold is the number on the board, blue is what is still to add, purple is what is still to take away, and a dashed outline is what is missing to reach the target. When ten cubes are complete they are exchanged for one rod, ten rods for a flat, and the other way round when subtracting. The exchange is written on screen.

**Dot array (times tables).** `a × b` is shown as `a` rows of `b` dots, coloured like the strategy: for example `7 × 6` is 5 gold rows plus 2 blue rows.

**Levels 4 and 5.** From level 4 the picture is hidden and only appears after a mistake. At level 5 the child gets just the task and types the answer, with no steps. After a mistake the steps and the picture come back for that task. For the types with difficulty levels, levels 4 and 5 mix the tasks of all three levels, so older material keeps being reviewed.

Answers to the first three types are tapped on a 1 to 20 keypad, all the others are typed on a digit keypad.

- Each completed task earns a ⭐.
- 5 tasks in a row without mistakes move that exercise type up a level (5 levels in total).
- The **Level 1 2 3 4 5 buttons** choose the level by hand: for the exercise type being practised, or for all types in the mixed mode. This lets a child go back to earlier levels, or jump to the levels without pictures.
- A wrong answer turns the answer red, shows the counters (first three types) and brings the task back soon.
- After two wrong answers on the same step, the right button turns green.
- Stars, levels and the chosen mode are saved in the browser. **Start over** resets stars and levels.

## 📝 Test and history

The **📝 Test** button starts a test of 20 mixed tasks (2 of each of the 10 types, at the child's current level) answered on a digit keypad, with no help and no feedback. For every answer the app records whether it was right and **how long it took**, because a child who still counts answers correctly but slowly.

The result screen shows the score, the score and average time per type, the mistakes with the right answer, and the answers that were much slower than the rest. **Practise mistakes** starts a practice with exactly those tasks (with the support of levels 1 to 3, and without changing levels).

The last 50 tests are saved in the browser (`localStorage`). There is no server and no login, so nothing leaves the device. To keep the history, or to move it to another device, use **Export history** (downloads `make-ten-history.json`) and **Import history** (adds the tests that are not there yet). The file is plain JSON.

## 🧱 Architecture

Plain TypeScript with Vite, no framework and no backend.

```
index.html                    base page
src/main.ts                   game flow and rendering
src/exercises.ts              tasks, steps, golden-bead layouts and dot arrays for each exercise type
src/exercises.test.ts         unit tests for the exercises (Vitest)
src/quiz.test.ts              unit tests for levels 4 and 5, the test and the history
src/quiz.ts                   builds a test, summarises it, finds slow answers and the tasks to practise
src/history.ts                saved test history: merge, export and validated import
src/progress.ts               stars, levels and mode, saved in localStorage
src/i18n.ts                   UI texts and language choice
src/style.css                 styles
docs/STRATEGIES.md            the teaching ideas behind the exercises
vite.config.ts                builds a single HTML file
.github/workflows/pages.yml   tests, builds and deploys to GitHub Pages
```

An exercise type is a `Kind`. For each kind, `exercises.ts` knows how to list its tasks per level (`allTasks`), how to split a task into questions (`steps`), and what to draw at each question (`blocks` for golden beads, `dots` for arrays, `counters` for the ten frame). `quiz.ts` and `history.ts` contain no DOM code either, so the test logic is covered by unit tests. `main.ts` only picks a task, asks the questions and draws what `exercises.ts` describes. Each exercise type (and, for the types with a keypad, each level) draws from its own shuffled deck. A single click listener updates the state, saves progress and calls `render()`.

### Adding an exercise type

1. Add the kind to `Kind` and `kinds` in `src/exercises.ts`, and handle it in `allTasks`, `title`, `solution`, `result` and `steps`.
2. Describe what to draw (`blocks`, `dots` or a new helper) and render it in `render()` in `src/main.ts`.
3. Add its name to each language in `src/i18n.ts`.
4. Add tests to `src/exercises.test.ts`. The tests check, for every task of every kind, that the last step gives the result and that no step asks for 0.

Progress saved before a new kind existed keeps working: missing levels start at 1.

## 🚀 Deployment

Every push to `main` tests, builds and publishes the app through GitHub Actions. In **Settings → Pages → Source**, **GitHub Actions** must be selected.

## 🤖 How it was built

I built this app with Claude (an LLM by Anthropic) as a coding assistant. I brought the learning problem, tried the app and decided what to change based on the difficulties observed. The assistant wrote the code, tests and documentation.

## 📄 License

[MIT](LICENSE)
