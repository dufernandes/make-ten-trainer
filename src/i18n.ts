export const texts = {
  de: { title: "Zehner-Trainer", level: "Stufe", missing: (a: number) => `Wie viele fehlen von ${a} bis 10?`, show: "Plättchen zeigen", change: "Stufe wechseln", retry: "Probier es noch einmal.", correct: "Richtig!", great: "Super!", early: (n: number) => `${n} ist das richtige Ergebnis! Beantworte jetzt noch die Frage oben.` },
  pt: { title: "Treino do 10", level: "Nível", missing: (a: number) => `Quanto falta de ${a} para chegar a 10?`, show: "Mostrar tampinhas", change: "Mudar nível", retry: "Tente outra vez.", correct: "Certo!", great: "Muito bem!", early: (n: number) => `${n} é o resultado certo! Agora responda à pergunta acima.` },
  en: { title: "Make Ten Trainer", level: "Level", missing: (a: number) => `How many more from ${a} to make 10?`, show: "Show counters", change: "Change level", retry: "Try again.", correct: "Correct!", great: "Great!", early: (n: number) => `${n} is the right total! Now answer the question above.` },
};

export type Lang = keyof typeof texts;

const isLang = (v: string): v is Lang => v in texts;

export function initialLang(): Lang {
  let saved = "";
  try { saved = localStorage.getItem("lang") ?? ""; } catch { /* storage unavailable */ }
  const browser = navigator.language.slice(0, 2);
  return isLang(saved) ? saved : isLang(browser) ? browser : "en";
}

export function saveLang(lang: Lang) {
  try { localStorage.setItem("lang", lang); } catch { /* storage unavailable */ }
}
