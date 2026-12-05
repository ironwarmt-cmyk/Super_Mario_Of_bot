// caption.ts – opis i hashtagi pod zasięgi dla każdej rolki, posta, filmiku i wycofania. Autor: MT
// Zasady: pierwsza linia = hak (widać ją przed „więcej”), wartość, wezwanie do działania, link,
// na końcu 5 trafnych hashtagów (ogólny + niszowe tematyczne + markowy) zamiast długiej listy.

const BRAND = "#jembezpiecznie";

// temat → hashtagi (od najbardziej trafnego)
const TOPICS: [RegExp, string[]][] = [
  [/salmonell/i, ["#salmonella"]],
  [/listeri/i, ["#listeria"]],
  [/e\.?\s?coli|stec/i, ["#ecoli"]],
  [/aflatoksyn|mykotoksyn|pleśń/i, ["#aflatoksyny"]],
  [/alergen|alergi|gluten|laktoz|orzech|sezam/i, ["#alergie", "#alergiapokarmowa"]],
  [/wycofan|rasff|gis|ostrzeżen|alert/i, ["#wycofanie", "#gis", "#ostrzezenie"]],
  [/cen|gazetk|promocj|tani|taniej|oszczęd|budżet|koszyk/i, ["#oszczedzanie", "#zakupyspozywcze", "#promocje"]],
  [/plan posiłk|przepis|kcal|kalori|makro|diet/i, ["#planposilkow", "#zdroweodzywianie"]],
  [/lodówk|paragon|termin|marnowan/i, ["#zerowaste", "#niemarnujjedzenia"]],
  [/etykiet|skład|e-?\d{3}|dodatk/i, ["#etykiety", "#skladproduktu"]],
  [/haccp|brc|ifs|audyt|jakoś/i, ["#haccp", "#jakosczywnosci"]],
  [/mięs|kiełbas|wędlin|salsiccia/i, ["#mieso"]],
  [/aplikacj|app\./i, ["#aplikacja"]],
];
const BASE = ["#bezpieczenstwozywnosci", "#zywnosc"];

export function hashtags(text: string, max = 5): string {
  const out: string[] = [];
  const add = (t: string) => { if (!out.includes(t) && out.length < max - 1) out.push(t); };
  for (const [re, tags] of TOPICS) if (re.test(text)) tags.forEach(add);
  BASE.forEach(add);
  return [...out, BRAND].join(" ");
}

const stripTags = (s: string) => s.replace(/(^|\s)#[\p{L}\p{N}_]+/gu, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
const CTA_RE = /zapisz|udostępnij|komentarz|napisz/i;

// Opis do posta/rolki z planu: zostawia treść, dokłada brakujące CTA i link, podmienia hashtagi na zestaw pod zasięgi.
export function planCaption(raw: string, kind: "reel" | "image" = "reel"): string {
  let body = stripTags(String(raw || ""));
  if (!/jembezpiecznie\.com/i.test(body)) body += "\n\n👉 jembezpiecznie.com (link w bio)";
  if (!CTA_RE.test(body)) {
    body += kind === "reel"
      ? "\n\n💾 Zapisz na później i wyślij komuś, kto robi zakupy w Twoim domu\n💬 Masz pytanie? Napisz w komentarzu 👇"
      : "\n\n💾 Zapisz, żeby mieć pod ręką\n💬 Napisz w komentarzu, co chcesz sprawdzić następne 👇";
  }
  return `${body}\n\n${hashtags(raw)}`.slice(0, 2150);
}

// Opis do wycofania (Instagram, Facebook i TikTok): hak z zagrożeniem i produktem, konkret, co zrobić,
// prośba o udostępnienie i informacja, gdzie szukać wszystkich alertów.
export function recallCaption(d: any, short = false): string {
  const name = String(d.title || "").replace(/^[^:]+:\s*/, "").trim() || String(d.what || "produkt");
  const hazard = /:/.test(String(d.title || "")) ? String(d.title).split(":")[0].trim() : "";
  const hook = hazard ? `🚨 ${hazard} – ${name}. Sprawdź, czy masz to w domu!` : `🚨 ${d.title || "Wycofanie produktu"} – sprawdź, czy masz to w domu!`;
  const lines = [hook, "", `${d.sev || "Wycofanie"}${d.date ? " · " + d.date : ""}`];
  if (!short && d.what) lines.push(`Produkt: ${d.what}`);
  if (!short && d.batch && !/szczegóły w źródle|partie podaje/i.test(d.batch)) lines.push(`Partia: ${d.batch}`);
  if (d.todo) lines.push("", `✅ Co zrobić: ${d.todo}`);
  lines.push("", "🔁 Udostępnij bliskim – to może ich ochronić", "📌 Wszystkie alerty: Wyróżnione „🚨 Wycofania GIS” na profilu i jembezpiecznie.com (link w bio)");
  const tags = hashtags([d.title, d.what, d.sev, d.source].join(" "));
  return `${lines.join("\n")}\n\n${tags}`.slice(0, 2150);
}
