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
