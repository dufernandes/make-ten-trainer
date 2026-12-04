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
| Mixed (default) | | 5 friends, 5 plus, 5 minus, then again |

In minus tasks a second row shows the number being taken away. After step 1, the counters already used are ticked and the ones still to take stand apart.

| Level (per exercise type) | Counters |
|---|---|
| 1 | visible |
| 2 | vanish after 3 seconds |
| 3 | hidden |

- Each completed task earns a ⭐.
- 5 tasks in a row without mistakes move that exercise type up a level.
- A wrong answer turns the button red, shows the counters and brings the task back soon.
- After two wrong answers on the same step, the right button turns green.
- Stars, levels and the chosen mode are saved in the browser. **Start over** resets stars and levels.

## 🧱 Architecture

Plain TypeScript with Vite, no framework and no backend.

```
index.html                    base page
src/main.ts                   game flow and rendering
src/exercises.ts              tasks, steps and counters for each exercise type
src/exercises.test.ts         unit tests (Vitest)
src/progress.ts               stars, levels and mode, saved in localStorage
src/i18n.ts                   UI texts and language choice
src/style.css                 styles
vite.config.ts                builds a single HTML file
.github/workflows/pages.yml   tests, builds and deploys to GitHub Pages
```

Each exercise type draws from its own shuffled deck. A single click listener updates the state, saves progress and calls `render()`.

## 🚀 Deployment

Every push to `main` tests, builds and publishes the app through GitHub Actions. In **Settings → Pages → Source**, **GitHub Actions** must be selected.

## 🤖 How it was built

I built this app with Claude (an LLM by Anthropic) as a coding assistant. I brought the learning problem, tried the app and decided what to change based on the difficulties observed. The assistant wrote the code, tests and documentation.

## 📄 License

[MIT](LICENSE)
