# 🔟 Make Ten Trainer

A small app to practise **addition that crosses 10**, such as `7 + 8`, using the "make ten" strategy.

The interface is available in **German, Portuguese and English** (buttons DE / PT / EN). It starts in the browser language, falling back to English, and remembers your choice.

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
npm run build      # type-checks and creates dist/index.html
npx vite preview   # serves the built version
```

`dist/index.html` is a single file with JavaScript and CSS inlined. You can open it directly in a browser, without a server.

## 🎲 How it works

Each sum is solved in three questions. Example with `7 + 8`:

| Step | Question in the app | Answer |
|---|---|---|
| 1 | How many more from 7 to make 10? | 3 |
| 2 | 8 = 3 + ? | 5 |
| 3 | 10 + 5 = ? | 15 |

| Level | What you see |
|---|---|
| 1 | Counters visible |
| 2 and 3 | Counters hidden (both levels currently behave the same) |

- Each completed sum earns a ⭐.
- 5 sums in a row without mistakes move you up a level.
- A mistake resets the streak and reveals the counters.
- Typing the final total too early is not a mistake: the app confirms it and asks you to answer the current step.
- **Show counters** reveals them; **Change level** switches level.
- There is no timer. Progress (stars and level) is not saved: reloading the page starts over.

## 🧱 Architecture

Plain TypeScript with Vite, no framework and no backend.

```
index.html                    base page
src/main.ts                   state, rules and rendering
src/i18n.ts                   UI texts and language choice
src/style.css                 styles
vite.config.ts                builds a single HTML file
.github/workflows/pages.yml   builds and deploys to GitHub Pages
```

Flow in `main.ts`:

1. `newTask()` draws from a shuffled deck of all 36 sums of two numbers from 2 to 9 that are greater than 10. No sum repeats until the deck is used up.
2. `render()` redraws the screen from the state.
3. A single click listener checks the answer, updates the state and calls `render()`.

## 🚀 Deployment

Every push to `main` builds and publishes the app through GitHub Actions. In **Settings → Pages → Source**, **GitHub Actions** must be selected.
