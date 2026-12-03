// Przegląd tygodniowy analizy etykiet (03.12.2026). Autor: MT
// 1) Lekcje z ocen użytkowników czekające na zatwierdzenie (zatwierdza administrator w module Etykieta).
// 2) Monitoring prawa: wyszukiwanie w EUR-Lex / ISAP / Dzienniku Ustaw zmian aktów z bazy prawnej z ostatnich 8 dni.
//    Wynik idzie do przeglądu – baza prawna zmienia się dopiero po decyzji człowieka.
import { LAW_BY_ID } from "./label-law.js";
import { lessonsDigest } from "./label-learning.js";
import { listLabelLessons } from "./db.js";
import { aiText } from "./ai-call.js";
import { SOURCES_RULE, WEB_SEARCH_TOOL, isTrustedUrl } from "./trusted-sources.js";
import { sendMessage } from "./telegram.js";

const LEGAL_HOSTS = /(^|\.)(europa\.eu|sejm\.gov\.pl|dziennikustaw\.gov\.pl|monitorpolski\.gov\.pl|gov\.pl|efsa\.europa\.eu)$/i;

/** Zmiany w aktach z bazy prawnej od podanej daty – tylko pozycje z adresem urzędowym. */
export async function lawWatch({ sinceDays = 8, timeoutMs = 45000 } = {}) {
  const acts = [...new Set(Object.values(LAW_BY_ID).map((l) => l.act))].slice(0, 40);
  const since = new Date(Date.now() - sinceDays * 864e5).toISOString().slice(0, 10);
  const r = await aiText({
    instructions: "Jesteś analitykiem prawa żywnościowego UE i Polski. Wyszukujesz wyłącznie w źródłach urzędowych i odpowiadasz tylko tablicą JSON." + SOURCES_RULE,
    input: `Sprawdź w EUR-Lex, ISAP (isap.sejm.gov.pl), Dzienniku Ustaw (dziennikustaw.gov.pl) i na stronach EFSA, czy od ${since} opublikowano: zmiany, sprostowania, nowe teksty jednolite, uchylenia albo nowe akty wykonawcze dotyczące poniższych aktów, a także nowe akty prawne o znakowaniu żywności w UE i w Polsce.
AKTY:
${acts.map((a) => "- " + a).join("\n")}
Odpowiedz WYŁĄCZNIE tablicą JSON: [{"akt":"...","zmiana":"co się zmieniło, 1–2 zdania","data":"RRRR-MM-DD","url":"bezpośredni adres w EUR-Lex/ISAP/Dz.U."}]. Gdy nic nie znalazłeś – zwróć []. Nie podawaj pozycji bez potwierdzonego adresu i daty publikacji od ${since}.`,
    tools: WEB_SEARCH_TOOL, timeoutMs,
  }).catch(() => null);
  if (!r?.text) return { ok: false, items: [], since };
  let items = [];
  try { const m = r.text.match(/\[[\s\S]*\]/); items = m ? JSON.parse(m[0]) : []; } catch { items = []; }
  items = (Array.isArray(items) ? items : []).filter((x) => x && x.url && isTrustedUrl(x.url) && (() => { try { return LEGAL_HOSTS.test(new URL(x.url).hostname); } catch { return false; } })() && String(x.data || "") >= since).slice(0, 15)
    .map((x) => ({ akt: String(x.akt || "").slice(0, 160), zmiana: String(x.zmiana || "").slice(0, 400), data: String(x.data || "").slice(0, 10), url: String(x.url) }));
  return { ok: true, items, since };
}

const esc = (s) => String(s || "").replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));

/** Buduje i wysyła przegląd tygodniowy (jedna wiadomość Telegram do administratorów + e-mail, jeśli poczta działa). */
export async function weeklyDigest({ adminIds = [], adminEmail = "", publicUrl = "" } = {}) {
  const lessons = await listLabelLessons({ limit: 200, pending: true }).catch(() => []);
  const pend = lessonsDigest(lessons || []);
  const watch = await lawWatch();
  const link = `${publicUrl.replace(/\/$/, "")}/quality/etykieta/#nauka`;
  const lines = [
    "📚 <b>Przegląd tygodniowy – analiza etykiet</b>",
    "",
    `<b>Lekcje z ocen użytkowników do zatwierdzenia: ${pend.length}</b>`,
    ...(pend.length ? pend.slice(0, 12).map(esc) : ["brak nowych ocen"]),
    "",
    `<b>Zmiany w prawie od ${watch.since}${watch.ok ? "" : " (sprawdzenie nie powiodło się)"}: ${watch.items.length}</b>`,
    ...(watch.items.length ? watch.items.map((x) => `• ${esc(x.akt)} (${esc(x.data)}): ${esc(x.zmiana)}\n${esc(x.url)}`) : [watch.ok ? "brak nowych zmian w źródłach urzędowych" : "spróbuję ponownie za tydzień"]),
    "",
    "Baza prawna zmienia się dopiero po Twojej decyzji. Lekcje zatwierdzasz w module Etykieta → Nauka systemu.",
  ];
  const text = lines.join("\n").slice(0, 3900);
  const token = process.env.TELEGRAM_BOT_TOKEN;
  let telegram = 0;
  for (const id of adminIds.filter((x) => Number(x) > 0)) {
    if (!token) break;
    await sendMessage(token, Number(id), text, { inline_keyboard: [[{ text: "Otwórz naukę systemu", url: link }]] }).then(() => telegram++).catch(() => {});
  }
  let mail = "skipped";
  if (adminEmail) {
    try { const { sendPlainMail } = await import("./label-pdf.js"); mail = (await sendPlainMail({ to: adminEmail, subject: "Przegląd tygodniowy – analiza etykiet (QA Support)", text: text.replace(/<[^>]+>/g, "") + `\n\n${link}` })) ? "sent" : "unavailable"; }
    catch (e) { mail = "error: " + String(e?.message || e).slice(0, 160); }
  }
  return { lessons_pending: pend.length, law_changes: watch.items, telegram, mail };
}
