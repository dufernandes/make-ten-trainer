# 🔟 Zehner-Trainer

Um app pequeno para treinar a **adição com passagem pelo 10** (*Zehnerübergang*), como em `7 + 8`. A interface é em alemão, como na escola.

## ▶️ Usar online

**https://dufernandes.github.io/zehner-trainer/**

O endereço funciona depois que o GitHub Pages estiver ativado e a publicação terminar com sucesso (veja [Publicação](#-publicação)).

## 💻 Rodar localmente

Você precisa do [Node.js](https://nodejs.org) 22 (a mesma versão usada na publicação).

```bash
git clone https://github.com/dufernandes/zehner-trainer.git
cd zehner-trainer
npm install
npm run dev
```

Abra o endereço mostrado no terminal (normalmente `http://localhost:5173`).

## 🏗️ Compilar

```bash
npm run build      # checa os tipos e gera dist/index.html
npx vite preview   # serve a versão compilada
```

O `dist/index.html` é um arquivo único, com JavaScript e CSS embutidos. Dá para abrir direto no navegador, sem servidor.

## 🎲 Como funciona

Cada conta é resolvida em três perguntas. Exemplo com `7 + 8`:

| Passo | Pergunta no app | Resposta |
|---|---|---|
| 1 | Wie viele fehlen von 7 bis 10? | 3 |
| 2 | 8 = 3 + ? | 5 |
| 3 | 10 + 5 = ? | 15 |

| Stufe (nível) | O que aparece |
|---|---|
| 1 | Tampinhas visíveis |
| 2 e 3 | Tampinhas escondidas (hoje os dois níveis se comportam igual) |

- Cada conta concluída vale uma ⭐.
- 5 contas seguidas sem erro sobem um nível.
- Um erro zera a sequência e mostra as tampinhas.
- **Plättchen zeigen** mostra as tampinhas; **Stufe wechseln** troca o nível.
- Não há cronômetro. O progresso não é salvo: recarregar a página começa do zero.

## 🧱 Arquitetura

TypeScript puro com Vite, sem framework e sem backend.

```
index.html                    página base
src/main.ts                   estado, regras e renderização
src/style.css                 aparência
vite.config.ts                gera um único HTML
.github/workflows/pages.yml   compila e publica no GitHub Pages
```

O fluxo em `main.ts`:

1. `newTask()` sorteia `a` e `b` (de 2 a 9, com `a ≥ 6` e soma maior que 10).
2. `render()` redesenha a tela a partir do estado.
3. Um único listener de clique valida a resposta, atualiza o estado e chama `render()`.

## 🚀 Publicação

1. Em **Settings → Pages → Source**, escolha **GitHub Actions**.
2. Cada push na branch `main` compila e publica o app.
3. Para repetir uma execução que falhou: aba **Actions** → abra a execução → **Re-run all jobs**.
