// Jakość odczytu etykiety (OCR) i dopasowanie rozmyte. Autor: MT
// Wniosek z raportu JB-ETY-20261129-18367B: zniekształcony odczyt zdjęcia dawał „braki” (data, adres, tabela),
// których na etykiecie nie było. Zasada: brak elementu wolno zgłosić tylko przy dobrym odczycie; przy słabym
// odczycie to punkt „do weryfikacji” z prośbą o potwierdzenie na etykiecie.

const DIA = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };
/** Małe litery, bez polskich znaków, bez interpunkcji – do porównań odpornych na błędy OCR. */
export const norm = (s) => String(s || "").toLowerCase().replace(/[ąćęłńóśźż]/g, (c) => DIA[c]).replace(/[^a-z0-9%]+/g, " ").trim();

function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, cur[j]); }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Czy fraza występuje w tekście z tolerancją błędów OCR (ok. 1 błąd na 4 litery, łącznie ze sklejonymi słowami). */
export function fuzzyHas(text, phrase) {
  const t = norm(text), p = norm(phrase);
  if (!p) return false;
  if (t.includes(p)) return true;
  const tw = t.split(" "), n = p.split(" ").length, max = Math.max(1, Math.floor(p.replace(/ /g, "").length / 4));
  for (let k = Math.max(1, n - 1); k <= n + 1; k++)
    for (let i = 0; i + k <= tw.length; i++) if (lev(tw.slice(i, i + k).join(" "), p, max) <= max) return true;
  return false;
}

// Kotwice: frazy, które występują na prawie każdej etykiecie. Porównanie dokładne vs rozmyte = miara jakości odczytu.
const ANCHORS = ["składniki", "może zawierać", "wartość odżywcza", "wartość energetyczna", "tłuszcz", "nasycone", "węglowodany", "cukry", "białko", "sól", "najlepiej spożyć przed", "należy spożyć do", "przechowywać", "temperaturze", "kraj pochodzenia", "masa netto", "nr partii", "data produkcji", "zamrożono dnia", "produkt"];

/**
 * Ocena jakości odczytu.
 * @param {string} text tekst etykiety (z OCR albo wpisany)
 * @param {number|null} conf średnia pewność OCR 0–100 z przeglądarki (Tesseract), jeśli jest
 * @returns {{level:"dobra"|"słaba"|"nieczytelna", score:number, conf:number|null, exact:number, fuzzy:number, garbage:number}}
 */
export function ocrQuality(text, conf = null) {
  // „Dokładnie” = bez względu na polskie znaki (tekst wpisany ręcznie bez ogonków nie jest błędem odczytu).
  const raw = String(text || ""), nt = ` ${norm(raw)} `;
  let exact = 0, fuzzy = 0;
  for (const a of ANCHORS) { const e = nt.includes(` ${norm(a)} `); const f = e || fuzzyHas(raw, a); if (e) exact++; if (f) fuzzy++; }
  // Śmieci: „słowa” z ≥4 liter bez samogłoski albo z cyframi w środku liter.
  const words = raw.split(/\s+/).filter((w) => /[\p{L}]{4,}/u.test(w));
  const bad = words.filter((w) => !/[aąeęioóuy]/i.test(w) || /[\p{L}]\d[\p{L}]/u.test(w)).length;
  const garbage = words.length ? bad / words.length : 1;
  const ratio = fuzzy ? exact / fuzzy : 0;
  const c = conf == null || conf === "" || !Number.isFinite(Number(conf)) ? null : Number(conf);
  let level = "dobra";
  if (fuzzy < 3 || ratio < 0.5 || (c != null && c < 45) || garbage > 0.25) level = "nieczytelna";
  else if (ratio < 0.85 || garbage > 0.1 || (c != null && c < 75)) level = "słaba";
  return { level, score: Math.round(ratio * 100) / 100, conf: c, exact, fuzzy, garbage: Math.round(garbage * 100) / 100 };
}
