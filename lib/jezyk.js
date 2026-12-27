import { aiText } from "./ai-call.js";
// Język odpowiedzi serwera: ?lang=, pole lang w treści albo ciasteczko jb_lang (wspólne dla całej domeny). Autor: MT
export function reqLang(req, fallback = "pl") {
  const b = req?.body && typeof req.body === "object" ? req.body : {};
  const v = req?.query?.lang || b.lang || b.locale || (/(?:^|;\s*)jb_lang=(pl|en)/.exec(String(req?.headers?.cookie || "")) || [])[1];
  return v === "en" || v === "pl" ? v : fallback === "en" ? "en" : "pl";
}

/** Dopisek do instrukcji modelu: instrukcje są po polsku, a odpowiedź ma być po angielsku. */
export const EN_ANSWER = `

LANGUAGE (this overrides every earlier instruction about the language):
- The user uses the English version. Write the WHOLE answer in English, including headings, notes and error texts.
- Head the source list with "Sources:" instead of "Źródła:". If nothing confirms the claim, write "I found no confirmation in legal or scientific sources" instead of the Polish sentence.
- Translate the verified facts given in Polish. Keep names of Polish acts and authorities in English with the Polish name in brackets once.
- The user may live outside Poland. Say when a rule applies to Poland only, and tell them to check with the food authority in their own country. EU regulations apply in all EU countries. Do not give Polish shops, prices or offices as if they were local to the user.`;
export const answerIn = (lang) => (lang === "en" ? EN_ANSWER : "");
export const jsonIn = (lang) => (lang === "en" ? "\n\nLANGUAGE: the keys and the fixed values of the JSON stay exactly as described above, but every free-text value for the user (names, descriptions, the \"error\" text) must be written in English." : "");

// Model czasem odpowiada po polsku mimo instrukcji. Rozpoznajemy to po polskich literach i słowach.
const PL_WORDS = /(?<!\p{L})(jest|nie|się|oraz|który|która|które|przez|może|należy|dla|lub|jako|tego|żywności|produkt|zgodnie|przy|także|jeśli)(?!\p{L})/giu;
export function looksPolish(text) {
  const t = String(text || "").replace(/https?:\/\/\S+/g, " ").replace(/\([^)]*\)|"[^"]*"|“[^”]*”|„[^”]*”/g, " ");
  const n = (t.match(/\p{L}+/gu) || []).length; if (n < 4) return false;
  return (t.match(PL_WORDS) || []).length / n > 0.04 || (t.match(/[ąćęłńóśźż]/gi) || []).length / n > 0.12;
}
/** Gwarancja języka: polską odpowiedź tłumaczymy, a gdy się nie uda, zgłaszamy błąd zamiast pokazać polski tekst. */
export async function inEnglish(text) {
  if (!looksPolish(text)) return text;
  for (let i = 0; i < 2; i++) {
    const r = await aiText({ instructions: "You are a translator. Translate the text from Polish to plain British English. Keep every number, date, batch number, legal reference, URL and line break exactly. Add nothing, remove nothing. Return only the translation.", input: String(text), timeoutMs: 14000 }).catch(() => null);
    if (r?.text && !looksPolish(r.text)) return r.text.trim();
  }
  throw new Error("answer not in English");
}

/** Tłumaczy na angielski tylko te krótkie pola wyniku, które model napisał po polsku. Pola: [obiekt, klucz]. Bez zmian, gdy się nie uda. */
export async function fieldsInEnglish(fields) {
  const pl = fields.filter(([o, k]) => typeof o?.[k] === "string" && looksPolish(o[k]));
  if (!pl.length) return 0;
  const r = await aiText({ instructions: "Translate each string of the JSON array from Polish to plain British English. Keep numbers, dates and legal references. Return only a JSON array with the same number of strings in the same order.", input: JSON.stringify(pl.map(([o, k]) => o[k])), timeoutMs: 14000 }).catch(() => null);
  try { const out = JSON.parse(/\[[\s\S]*\]/.exec(r?.text || "")[0]); if (out.length !== pl.length) return 0; pl.forEach(([o, k], i) => { if (out[i]) o[k] = String(out[i]); }); return pl.length; } catch { return 0; }
}
