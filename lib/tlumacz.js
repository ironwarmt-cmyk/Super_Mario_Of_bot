// Tłumaczenie na angielski treści, które powstają na bieżąco: alerty o wycofaniach i raporty etykiet.
// Wynik trafia do tabeli translations_en, więc model tłumaczy każdy tekst tylko raz. Zmiana oryginału = nowe tłumaczenie. Autor: MT
import crypto from "node:crypto";
import { aiText } from "./ai-call.js";
import { fixedAlertText, splitAlertTitle } from "./alert-en.js";
import { getTranslations, saveTranslations } from "./db.js";

const RULES = `You translate Polish food-safety texts into British English for the public and for food companies.
Input: a JSON object {"0": "text", "1": "text", ...}. Output: ONLY a JSON object with the same keys and the English texts. No comments, no Markdown.
Rules: translate faithfully, add and remove nothing. Copy batch numbers, dates, EAN codes, E numbers, article numbers, amounts, brand names, company names and addresses exactly as they are. Product names: translate the generic part, keep the brand.
Terms: wycofanie = recall; Ostrzeżenie GIS = GIS warning; GIS = Chief Sanitary Inspectorate (GIS); IJHARS = Agricultural and Food Quality Inspection (IJHARS); sanepid = sanitary inspectorate (sanepid); partia = batch; data minimalnej trwałości = best before date; termin przydatności do spożycia = use by date; rozporządzenie = Regulation; ustawa = Act; art. = Article; ust. = paragraph; lit. = point; zał. = Annex; niezgodność = non-conformity; składnik = ingredient; wartość odżywcza = nutrition declaration.`;

const PL = /[ąćęłńóśźż]|\b(nie|jest|dla|lub|oraz|partia|data|produkt|brak|kraj|ryzyko|zgłosił)\b/i;
const numbers = (s) => (String(s).match(/\d+/g) || []).sort().join(",");
export const md5 = (s) => crypto.createHash("md5").update(s).digest("hex");

/** Tablica polskich tekstów → angielskie. Tekst, w którym model zmienił liczby, zostaje po polsku. */
/** all = true: tłumacz także teksty bez polskich znaków, np. „Kmin rzymski”. */
export async function toEnglish(texts, timeoutMs = 25000, all = false) {
  const todo = [...new Set(texts.filter((t) => t && (all || PL.test(t))))], out = new Map();
  for (let i = 0; i < todo.length;) {
    const part = []; let size = 0;
    while (i < todo.length && part.length < 40 && size + todo[i].length < 7000) { size += todo[i].length; part.push(todo[i++]); }
    if (!part.length) part.push(todo[i++]);
    const r = await aiText({ instructions: RULES, input: JSON.stringify(Object.fromEntries(part.map((t, n) => [n, t]))), timeoutMs });
    const d = JSON.parse((String(r.text).match(/\{[\s\S]*\}/) || ["{}"])[0]);
    part.forEach((t, n) => { const e = String(d[n] || "").trim(); if (e && numbers(e) === numbers(t)) out.set(t, e); });
  }
  return texts.map((t) => out.get(t) || t);
}

const FIELDS = ["title", "what", "batch", "todo", "why", "firm", "sev"];
export const recallHash = (d) => md5(FIELDS.map((k) => d[k] || "").join("|"));

/** Jeden alert po angielsku. ai(teksty) tłumaczy to, czego nie ma w szablonach. */
export async function recallData(x, ai) {
  const data = {}, need = [];
  for (const k of FIELDS) { const f = fixedAlertText(k, x[k]); if (f == null) need.push(k); else data[k] = f; }
  const t = need.includes("title") ? splitAlertTitle(x.title) : null;
  const src = need.map((k) => (k === "title" && t ? t.product : x[k]));
  const en = src.map((s) => fixedAlertText("", s)), rest = src.filter((s, i) => en[i] == null);
  if (rest.length) { const got = await ai(rest); let n = 0; en.forEach((e, i) => { if (e == null) en[i] = got[n++]; }); }
  need.forEach((k, i) => { data[k] = k === "title" && t ? `${t.hazard}: ${en[i]}` : en[i]; });
  return { data, done: src.every((s, i) => en[i] !== s || !PL.test(s)) };
}

/** Dokłada pola title_en, what_en, batch_en, todo_en, why_en, firm_en, sev_en. Bez tłumaczenia tekst zostaje po polsku.
    Na jedno wejście tłumaczymy najwyżej 3 nowe alerty, równolegle i z krótkim limitem, żeby strona nie czekała. */
export async function recallsInEnglish(items) {
  const saved = new Map((await getTranslations(items.map((x) => `recall:${x.id}`)).catch(() => [])).map((r) => [r.key, r]));
  const fresh = items.filter((x) => saved.get(`recall:${x.id}`)?.hash !== recallHash(x));
  const rows = [];
  await Promise.all(fresh.map(async (x, i) => {
    let ok = true;
    const r = await recallData(x, async (t) => {
      if (i > 2) { ok = false; return t; }
      return toEnglish(t, 9000, true).catch((e) => { console.error("recall_en", e?.message); ok = false; return t; });
    });
    const row = { key: `recall:${x.id}`, hash: recallHash(x), data: r.data };
    saved.set(row.key, row);
    if (ok && r.done) rows.push(row);
  }));
  if (rows.length) await saveTranslations(rows).catch((e) => console.error("recall_en_save", e?.message));
  return items.map((x) => ({ ...x, ...Object.fromEntries(FIELDS.map((k) => [`${k}_en`, saved.get(`recall:${x.id}`)?.data?.[k] || x[k] || ""])) }));
}

/** Cały obiekt JSON (np. raport etykiety) po angielsku. keep(ścieżka) = true zostawia pole bez zmian. */
export async function objectInEnglish(key, obj, keep = () => false) {
  const hash = md5(JSON.stringify(obj));
  const hit = (await getTranslations([key]).catch(() => []))[0];
  if (hit?.hash === hash) return hit.data;
  const texts = [];
  const walk = (v, path, fn) => (typeof v === "string" ? (keep(path) ? v : fn(v)) : Array.isArray(v) ? v.map((x) => walk(x, path, fn)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, path ? `${path}.${k}` : k, fn)])) : v);
  walk(obj, "", (t) => { texts.push(t); return t; });
  const en = await toEnglish(texts, 50000);
  let i = 0;
  const data = walk(obj, "", () => en[i++]);
  if (en.filter((t, n) => t === texts[n] && PL.test(t)).length <= texts.length * 0.05) await saveTranslations([{ key, hash, data }]).catch((e) => console.error("object_en_save", e?.message));
  return data;
}
