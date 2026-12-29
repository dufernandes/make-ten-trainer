# 🔟 Make Ten Trainer

A small app to practise **addition that crosses 10**, such as `7 + 8`, using the "make ten" strategy.

The interface is available in **German, Portuguese and English** (buttons DE / PT / EN). It starts in the browser language, falling back to English, and remembers your choice.

<img src="docs/screenshot.png" alt="Subtraction exercise with a ten frame and counters to take away" width="320">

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

| Mode | Example | Steps |
|---|---|---|
| Friends of 10 | `7 + ? = 10` | one question |
| Plus | `7 + 8` | `7 + 3 = 10`, `8 = 3 + 5`, `10 + 5` |
| Minus | `14 − 8` | `14 − 4 = 10`, `8 = 4 + 4`, `10 − 4` |
| Plus to 100 | `15 + 6`, `34 + 22`, `38 + 27` | step by step with golden beads (see below) |
| Minus to 100 | `43 − 6`, `56 − 23`, `63 − 27` | step by step with golden beads |
| Mixed (default) | | 5 of each type in turn, then again, so older types are always reviewed |

| Level (per exercise type) | Friends of 10, Plus, Minus | Plus / Minus to 100 |
|---|---|---|
| 1 | counters visible | `15 + 6`, `43 − 6` (next ten, then the rest) |
| 2 | counters vanish after 3 seconds | `34 + 22`, `56 − 23` (tens first, then ones) |
| 3 | counters hidden | `38 + 27`, `63 − 27` (tens, then the next ten, then the rest) |

**Golden beads (to 100).** Numbers are built from rods of ten and single cubes, as in the classroom material. Each task is solved in small steps, for example `38 + 27`: `38 + 20 = 58`, `58 + 2 = 60`, `60 + 5 = 65`. Gold is the number on the board, blue is what is still to add and purple is what is still to take away. When ten cubes are complete, they are exchanged for one rod (and the other way round when subtracting). Answers are typed on a digit keypad.

- Each completed task earns a ⭐.
- 5 tasks in a row without mistakes move that exercise type up a level.
- A wrong answer turns the answer red, shows the counters (first three types) and brings the task back soon.
- After two wrong answers on the same step, the right button turns green.
- Stars, levels and the chosen mode are saved in the browser. **Start over** resets stars and levels.

## 🧱 Architecture

Plain TypeScript with Vite, no framework and no backend.

```
index.html                    base page
src/main.ts                   game flow and rendering
src/exercises.ts              tasks, steps, counters and golden-bead layouts for each exercise type
src/exercises.test.ts         unit tests (Vitest)
src/progress.ts               stars, levels and mode, saved in localStorage
src/i18n.ts                   UI texts and language choice
src/style.css                 styles
vite.config.ts                builds a single HTML file
.github/workflows/pages.yml   tests, builds and deploys to GitHub Pages
```

Each exercise type (and, for the to-100 types, each level) draws from its own shuffled deck. A single click listener updates the state, saves progress and calls `render()`.

## 🚀 Deployment

Every push to `main` tests, builds and publishes the app through GitHub Actions. In **Settings → Pages → Source**, **GitHub Actions** must be selected.

## 🤖 How it was built

I built this app with Claude (an LLM by Anthropic) as a coding assistant. I brought the learning problem, tried the app and decided what to change based on the difficulties observed. The assistant wrote the code, tests and documentation.

## 📄 License

[MIT](LICENSE)
