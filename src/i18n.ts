export const texts = {
  de: { title: "Zehner-Trainer", level: "Stufe", missing: (a: number) => `Wie viele fehlen von ${a} bis 10?`, show: "Plättchen zeigen", change: "Stufe wechseln", retry: "Probier es noch einmal.", correct: "Richtig!", great: "Super!", mix: "Alles", friends: "Zehnerfreunde", plus: "Plus", minus: "Minus", help: "Tipp: Drück den grünen Knopf.", reset: "Neu anfangen", takeAway: (n: number) => `Wegnehmen: ${n}`, plus100: "Plus bis 100", minus100: "Minus bis 100", plus1000: "Plus bis 1000", minus1000: "Minus bis 1000", up: "Neue Stufe!", bundle: "10 Einerwürfel = 1 Zehnerstange", unbundle: "1 Zehnerstange = 10 Einerwürfel", friends100: "Hunderterfreunde", friends1000: "Tausenderfreunde", times: "Einmaleins", unplate: "1 Hunderterplatte = 10 Zehnerstangen", plate: "10 Zehnerstangen = 1 Hunderterplatte", hundred: "10 Zehnerstangen = 100", thousand: "10 Hunderterplatten = 1000", think: (n: number, end: number) => `Denk dir: ${n} + ? = ${end}` },
  pt: { title: "Treino do 10", level: "Nível", missing: (a: number) => `Quanto falta de ${a} para chegar a 10?`, show: "Mostrar tampinhas", change: "Mudar nível", retry: "Tente outra vez.", correct: "Certo!", great: "Muito bem!", mix: "Percurso", friends: "Amigos do 10", plus: "Mais", minus: "Menos", help: "Dica: aperte o botão verde.", reset: "Recomeçar", takeAway: (n: number) => `Tirar: ${n}`, plus100: "Mais até 100", minus100: "Menos até 100", plus1000: "Mais até 1000", minus1000: "Menos até 1000", up: "Novo nível!", bundle: "10 cubinhos = 1 barrinha", unbundle: "1 barrinha = 10 cubinhos", friends100: "Amigos do 100", friends1000: "Amigos do 1000", times: "Tabuada", unplate: "1 placa = 10 barrinhas", plate: "10 barrinhas = 1 placa", hundred: "10 barrinhas = 100", thousand: "10 placas = 1000", think: (n: number, end: number) => `Pense: ${n} + ? = ${end}` },
  en: { title: "Make Ten Trainer", level: "Level", missing: (a: number) => `How many more from ${a} to make 10?`, show: "Show counters", change: "Change level", retry: "Try again.", correct: "Correct!", great: "Great!", mix: "Mixed", friends: "Friends of 10", plus: "Plus", minus: "Minus", help: "Hint: press the green button.", reset: "Start over", takeAway: (n: number) => `Take away: ${n}`, plus100: "Plus to 100", minus100: "Minus to 100", plus1000: "Plus to 1000", minus1000: "Minus to 1000", up: "Level up!", bundle: "10 cubes = 1 rod", unbundle: "1 rod = 10 cubes", friends100: "Friends of 100", friends1000: "Friends of 1000", times: "Times tables", unplate: "1 flat = 10 rods", plate: "10 rods = 1 flat", hundred: "10 rods = 100", thousand: "10 flats = 1000", think: (n: number, end: number) => `Think: ${n} + ? = ${end}` },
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
