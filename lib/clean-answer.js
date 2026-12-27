// Porządkuje odpowiedź asystenta przed pokazaniem użytkownikowi: usuwa robocze notatki modelu (zwykle po angielsku),
// osierocone przypisy [1] i powtórzoną drugą wersję odpowiedzi oraz nie urywa tekstu w połowie zdania. Autor: MT

const EN = new Set("the and that this with from for are was were have has will would should about which their there these those based therefore however search results user answer question provide information my is of to in on it by as not be can or an explain advise recommend mention final".split(" "));
const words = (s) => (String(s).toLowerCase().match(/[\p{L}]+/gu) || []);
/** Czy fragment jest po angielsku (notatki modelu), a nie po polsku. */
export function isEnglish(s) {
  const plain = String(s).replace(/"[^"]*"|„[^”]*”|https?:\/\/\S+/g, " "), w = words(plain);
  if (w.length < 4) return false;
  const en = w.filter((x) => EN.has(x)).length / w.length, pl = (plain.match(/[ąćęłńóśźż]/gi) || []).length;
  return en >= 0.2 && pl <= Math.max(1, w.length / 25);
}
const split = (s) => String(s).split(/(?<=[.!?:])(?=\s|[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]{2,})|\n+/).map((x) => x).filter((x) => x && x.trim());

/** Ucina na końcu zdania, nigdy w połowie. */
export function cutAtSentence(s, max) {
  const t = String(s).trim();
  if (t.length <= max) return t;
  const part = t.slice(0, max), end = Math.max(part.lastIndexOf(". "), part.lastIndexOf(".\n"), part.lastIndexOf("! "), part.lastIndexOf("? "));
  return (end > max * 0.4 ? part.slice(0, end + 1) : part.replace(/\s+\S*$/, "") + "…").trim();
}

export function cleanAnswer(text, max = 3000, lang = "pl") {
  const en = lang === "en"; // po angielsku nie wycinamy angielskich zdań jako notatek modelu
  let s = String(text || "").replace(/\r/g, "").replace(/[\u00a0\u202f\u2009]/g, " ").replace(/\u2011/g, "-").replace(/\b(\d{2}) (\d{2}) (20\d{2})\b/g, "$1.$2.$3").replace(/\*\*/g, "").trim();
  // źródła osobno, żeby nie zginęły przy skracaniu
  const urls = [...new Set((s.match(/https?:\/\/[^\s)\]>"'„”]+/g) || []).map((u) => u.replace(/[.,;:]+$/, "")))];
  // druga wersja tej samej odpowiedzi po linii „Źródła:”
  const parts = s.split(/\n?\s*(?:Źródła|Sources)\s*:/i);
  s = parts[0].trim() || (parts[1] || "").trim();
  if (!en && (isEnglish(s.slice(0, 700)) || split(s).some(isEnglish))) {
    // Usuwamy wszystko do ostatniego angielskiego zdania włącznie, jeśli dalej jest pełna polska odpowiedź.
    const list = split(s); let last = -1;
    list.forEach((x, i) => { if (isEnglish(x)) last = i; });
    const rest = list.slice(last + 1).join("").trim();
    s = rest.length >= 80 ? rest : list.filter((x) => !isEnglish(x)).join("").trim();
  }
  s = s.replace(/\s*\[(?:\d+(?:\s*,\s*\d+)*)\]/g, "").replace(/^\s*\*\s+/gm, "• ").replace(/[ \t]+\n/g, "\n").replace(/ {2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  s = cutAtSentence(s, max);
  return { text: s, urls, ok: s.length >= 20 && (en || !isEnglish(s)) && (en || !/(?<![\p{L}„"])(even|however|therefore|should|because|which)(?!\p{L})/iu.test(s)) && /[.!?…”)]$/.test(s) && /^[„"•(\-–\s]*(\p{Lu}|\d+[.)] )/u.test(s) };
}

// Linki do aktów, które odpowiedź wymienia z nazwy lub numeru (stałe adresy ELI i ISAP).
const ACTS = [
  [/1169\/2011/, "https://eur-lex.europa.eu/eli/reg/2011/1169/oj"], [/178\/2002/, "https://eur-lex.europa.eu/eli/reg/2002/178/oj"], [/1333\/2008/, "https://eur-lex.europa.eu/eli/reg/2008/1333/oj"],
  [/852\/2004/, "https://eur-lex.europa.eu/eli/reg/2004/852/oj"], [/1924\/2006/, "https://eur-lex.europa.eu/eli/reg/2006/1924/oj"], [/828\/2014/, "https://eur-lex.europa.eu/eli/reg_impl/2014/828/oj"], [/2023\/2108/, "https://eur-lex.europa.eu/eli/reg/2023/2108/oj"], [/2073\/2005/, "https://eur-lex.europa.eu/eli/reg/2005/2073/oj"],
  [/ustaw\p{L}* o bezpieczeństwie żywności/iu, "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20061711225"], [/ustaw\p{L}* o prawach konsumenta/iu, "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20140000827"],
];
export function actLinks(text) {
  const t = String(text || ""), out = ACTS.filter(([r]) => r.test(t)).map(([, u]) => u);
  if (/\bE ?\d{3,4}[a-z]?\b/.test(t) && !out.includes(ACTS[2][1])) out.push(ACTS[2][1]);   // numery E: rozporządzenie o dodatkach
  return out;
}
