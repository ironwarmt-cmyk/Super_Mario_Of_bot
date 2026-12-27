// Kolejka zadań VIP: dokumenty dedykowane i odpowiedzi Quality Copilota pisze Bielik na telefonie. Autor: MT
// Klient od razu dostaje komunikat "w przygotowaniu", a po zakończeniu powiadomienie (Telegram / aplikacja).
// Limit czasu dla Bielika liczony jest z historii: średnia + 2 odchylenia standardowe z ostatnich 50 zadań danego rodzaju.
// Po przekroczeniu limitu zadanie przejmuje AI w chmurze, żeby nic nie utknęło.
import { askPhone } from "./bielik.js";
import { DOC_TYPES, DOC_TYPES_EN, clip, briefFor, companyOf, OUTLINE_PROMPT, SECTION_PROMPT, parseJson, isUsable, cloudDocument, buildDocx, fileNameFor } from "./company-docs.js";
import { objectInEnglish } from "./tlumacz.js";
import { inEnglish, looksPolish } from "./jezyk.js";
import { createQualityJob, listQualityJobs, getQualityJob, claimQualityJob, saveQualityJob, qualityJobStats, getQualityMembership, useQualityCustomDoc, listQualityAssistantMessages, saveQualityAssistantMessage } from "./db.js";
import { buildQualityAgentInstructions } from "./quality-agents.js";
import { sendMessage } from "./telegram.js";
import { GROUPS, ruleFindings, bielikPrompt, parseBielik, mergeFindings, lawRefs, verdict, cleanCtx, ocrQuality } from "./label-law.js";
import { buildReport } from "./label-report.js";
import { aiText } from "./ai-call.js";
import { SOURCES_RULE, WEB_SEARCH_TOOL, keepTrusted } from "./trusted-sources.js";
import { applyLessons } from "./label-learning.js";
import { listLabelLessons } from "./db.js";

const PUBLIC_URL = (process.env.QUALITY_PUBLIC_URL || "https://qasupport.jembezpiecznie.com").replace(/\/$/, "");
const MIN_SAMPLES = 5;                                  // poniżej tej liczby pomiarów używamy wartości startowych
const DEFAULT_LIMIT = { document: 20 * 60, answer: 3 * 60 };
const FLOOR = { document: 5 * 60, answer: 60 };          // limit nigdy krótszy niż
const CAP = { document: 60 * 60, answer: 15 * 60 };      // limit nigdy dłuższy niż
const STEP_MAX_MS = 50000;                              // jedno wywołanie telefonu (funkcja Vercel ma 60 s)

export const NOTICE = {
  document: "Twój dokument jest w przygotowaniu. Nasz Copilot opracowuje go dla Twojej firmy i powiadomi Cię, gdy skończy. Możesz zamknąć tę stronę – gotowy plik znajdziesz w „Moich dokumentach”.",
  label: "Etykieta przyjęta do analizy. Wynik zwykle w 2–5 minut – możesz zamknąć tę stronę, raport znajdziesz w „Moich analizach”.",
  answer: "Twoja odpowiedź jest w przygotowaniu. Nasz Copilot powiadomi Cię, gdy skończy – odpowiedź pojawi się w tej rozmowie.",
};

/** Limit czasu (s): średnia + 2σ z historii Bielika, min. 1,25 × średnia, w granicach FLOOR..CAP. */
export function limitFor(kind, s) {
  if (!s || s.n < MIN_SAMPLES) return DEFAULT_LIMIT[kind];
  const raw = Math.max(s.mean + 2 * s.sd, s.mean * 1.25);
  return Math.round(Math.min(CAP[kind], Math.max(FLOOR[kind], raw)));
}
/** Szacowany czas dla klienta (s): średnia, gdy jest dość pomiarów. */
export const etaFor = (kind, s) => (s && s.n >= MIN_SAMPLES ? s.mean : null);

const isVip = (m) => m && m.status === "active" && (!m.period_end || Date.parse(m.period_end) > Date.now()) && Number(m.quality_plans?.tier_rank) === 3;

// ---------- Przyjęcie zamówienia ----------

export async function enqueueDocument({ telegramUserId, unlimited, input }) {
  const company = companyOf(input);
  const type = String(input.doc_type || "");
  const typeLabel = DOC_TYPES[type];
  const topic = clip(input.topic, 300);
  if (!company.name || !typeLabel || !topic) return { status: 400, body: { ok: false, error: "Podaj nazwę firmy, rodzaj dokumentu i temat." } };

  if (!unlimited) {
    const m = await getQualityMembership(telegramUserId);
    if (!isVip(m)) return { status: 402, body: { ok: false, code: "plan", error: "Dokumenty przygotowane pod Twoją firmę są w pakiecie VIP. W Twoim pakiecie masz gotowe wzory dokumentów w Bibliotece." } };
    const limit = Number(m.quality_plans?.included_custom_docs || 0);
    const pending = (await listQualityJobs(telegramUserId, "document", 50) || []).filter((j) => j.status === "queued" || j.status === "working").length;
    if (Number(m.custom_docs_used || 0) + pending >= limit) return { status: 429, body: { ok: false, code: "limit", error: `Wykorzystano ${limit} dokumentów w tym okresie (wliczając dokumenty w przygotowaniu).` } };
  }

  const clean = { doc_type: type, standard: clip(input.standard, 80), topic, details: clip(input.details, 2500), lang: input.lang === "en" ? "en" : "pl", company_name: company.name, company_address: company.address, company_profile: company.profile, products: company.products, processes: company.processes, size: company.size, _unlimited: Boolean(unlimited) };
  const job = await createQualityJob(telegramUserId, "document", `${typeLabel.split(" (")[0]}: ${topic}`, clean);
  const stats = await qualityJobStats().catch(() => null);
  return { status: 202, body: { ok: true, queued: true, job, notice: NOTICE.document, eta_seconds: etaFor("document", stats?.document) } };
}

/** Copilot: najpierw krótka próba u Bielika (sync). Gdy telefon nie zdąży, zadanie idzie do kolejki. */
export async function answerOrQueue({ telegramUserId, specialist, locale, message, history, syncMs = 18000 }) {
  const job = await createQualityJob(telegramUserId, "answer", clip(message, 120), { specialist, locale, message });
  const out = await askPhone(answerPrompt(specialist, locale, history, message), { timeoutMs: syncMs });
  if (out && out.text.length > 20) {
    await saveQualityAssistantMessage(telegramUserId, specialist, "assistant", out.text, { engine: "bielik", job_id: job.id });
    await saveQualityJob(job.id, { status: "done", engine: "bielik", result: { text: out.text }, finished_at: new Date().toISOString(), notified_at: new Date().toISOString() });
    return { queued: false, answer: out.text, engine: "bielik" };
  }
  const stats = await qualityJobStats().catch(() => null);
  return { queued: true, job_id: job.id, notice: NOTICE.answer, eta_seconds: etaFor("answer", stats?.answer) };
}

function answerPrompt(specialist, locale, history, message) {
  const past = (history || []).slice(-8).filter((m) => m.content !== message)
    .map((m) => `${m.role === "assistant" ? "Copilot" : "Klient"}: ${clip(m.content, 1200)}`).join("\n");
  return `${buildQualityAgentInstructions(specialist, locale || "pl")}\n\nOdpowiadasz klientowi pakietu VIP. Odpowiedz konkretnie, po ${locale === "en" ? "angielsku" : "polsku"}, bez wymyślania przepisów i numerów norm, których nie jesteś pewien.` +
    (past ? `\n\nDotychczasowa rozmowa:\n${past}` : "") + `\n\nPytanie klienta:\n${message}`;
}


// ---------- Weryfikacja etykiety (VIP, tylko Bielik, bez AI w chmurze) ----------

// Analizy etykiet w miesiącu kalendarzowym według pakietu (od BASIC w górę).
export const LABEL_LIMITS = { 1: 3, 2: 10, 3: 30 };
const tierOf = (m) => (m && m.status === "active" && (!m.period_end || Date.parse(m.period_end) > Date.now()) ? Number(m.quality_plans?.tier_rank || 0) : 0);
const LABEL_MAX_AGE = 24 * 3600;                                  // po dobie bez żadnego modelu: wynik z samych reguł
const LABEL_PHONE_WAIT = 10 * 60;                                 // po 10 min bez odpowiedzi Bielika część robi model w chmurze
// Formułki filtra telefonu (odmowa bez analizy) – nie czekamy, przechodzimy od razu na model w chmurze.
const PHONE_REFUSAL = /pytanie medyczne|nie udzielam takich porad|Odpowiadam tylko na podstawie przepisów|^Nie wiem\.|Nie znalazłem tego w mojej bazie/i;
const monthStart = () => { const d = new Date(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); };

export async function labelQuota(telegramUserId) {
  const [jobs, m] = await Promise.all([listQualityJobs(telegramUserId, "label", 50).catch(() => []), getQualityMembership(telegramUserId).catch(() => null)]);
  const used = (jobs || []).filter((j) => Date.parse(j.created_at) >= monthStart() && j.status !== "failed").length;
  const tier = tierOf(m);
  return { used, limit: LABEL_LIMITS[tier] || 0, tier, plan: m?.quality_plans?.name_pl || "FREE" };
}

export async function enqueueLabel({ telegramUserId, unlimited, input, mail }) {
  const product = clip(input.product, 200), process = clip(input.process, 2500), text = String(input.label_text || "").replace(/\r/g, "").trim().slice(0, 8000);
  if (product.length < 2) return { status: 400, body: { ok: false, error: "Podaj, jaki to produkt." } };
  if (process.length < 40) return { status: 400, body: { ok: false, error: "Opisz proces technologiczny własnymi słowami (co najmniej kilka zdań: surowce, obróbka, pakowanie, przechowywanie)." } };
  if (text.length < 30) return { status: 400, body: { ok: false, error: "Brak tekstu etykiety. Dodaj zdjęcie lub skan i zatwierdź odczytany tekst." } };
  if (!unlimited) {
    const q = await labelQuota(telegramUserId);
    if (!q.tier) return { status: 402, body: { ok: false, code: "plan", error: "Weryfikacja etykiety względem przepisów jest dostępna od pakietu BASIC." } };
    if (q.used >= q.limit) return { status: 429, body: { ok: false, code: "limit", error: `Wykorzystano ${q.limit} analiz etykiet w tym miesiącu.` } };
  }
  const ctx = cleanCtx(input.ctx || {});
  const ocrConf = Number.isFinite(Number(input.ocr_conf)) && input.ocr_conf !== null && input.ocr_conf !== "" ? Math.max(0, Math.min(100, Number(input.ocr_conf))) : null;
  const ocr = ocrQuality(text, ocrConf);
  const rules = ruleFindings({ text, product, process, ctx });
  const job = await createQualityJob(telegramUserId, "label", `Etykieta: ${product}`, { product, process, label_text: text, lang: input.lang === "en" ? "en" : "pl", label_version: clip(input.label_version, 80), ctx, ocr_conf: ocrConf, _unlimited: Boolean(unlimited) });
  // mail: { email, img } – raport PDF na e-mail po zakończeniu; zdjęcie trzymane tylko do wysyłki, potem kasowane.
  await saveQualityJob(job.id, { state: { rules, parts: {}, tries: {}, ...(mail?.email ? { mail: { email: String(mail.email).slice(0, 200), img: typeof mail.img === "string" && mail.img.length <= 3_500_000 ? mail.img : null } } : {}) } }).catch(() => {});
  return { status: 202, body: { ok: true, queued: true, job, notice: NOTICE.label, preview: rules.filter((r) => r.st !== "ok").length, ocr } };
}

export async function labelJob(telegramUserId, jobId, lang = "pl") {
  const job = await getQualityJob(telegramUserId, jobId);
  if (!job || job.kind !== "label") return { status: 404, body: { ok: false, error: "Nie znaleziono analizy." } };
  const { id, status, title, created_at, finished_at, engine, input, result, state } = job;
  const done = GROUPS.filter((g) => state?.by?.[g.key]).length;
  const progress = { done, total: GROUPS.length, stage: status === "done" ? 4 : status === "failed" ? 0 : 3 };   // reguły liczone od razu przy przyjęciu
  // Raport według procedury: zapisany przy zakończeniu analizy; dla starszych analiz liczony przy odczycie (bez zmiany wyniku).
  let res = result || null;
  if (res && status === "done" && !res.report) {
    try {
      const ocr = ocrQuality(input?.label_text || "", input?.ocr_conf ?? null);
      const fresh = mergeFindings(input?.label_text || "", [ruleFindings({ text: input?.label_text, product: input?.product, process: input?.process, ctx: input?.ctx }), ...GROUPS.map((g) => state?.parts?.[g.key] || [])], { ocr });
      res = { ...res, findings: fresh, laws: lawRefs(fresh), report: buildReport({ findings: fresh, labelVersion: input?.label_version, text: input?.label_text, product: input?.product, process: input?.process, ctx: input?.ctx, date: res.date || finished_at, jobId: id, bielikParts: res.bielik_parts, cloudParts: res.cloud_parts, bielikTotal: res.bielik_total, ocr }) };
    } catch (e) { console.error("label_report_failed", e?.message || e); }
  }
  if (lang === "en" && res && status === "done") res = await labelInEnglish(id, res).catch((e) => { console.error("label_en_failed", e?.message); return res; });
  return { status: 200, body: { ok: true, job: { id, status, title, created_at, finished_at, engine, product: input?.product, process: input?.process, ctx: input?.ctx || null, label_text: input?.label_text, result: res, progress } } };
}

// Raport po angielsku: ustalenia i opisy tłumaczymy raz i zapisujemy (translations_en). Kody, fragmenty etykiety i pola techniczne zostają.
const KEEP_KEYS = new Set(["frag", "law", "src", "st", "worst", "key", "wynik", "waga", "id", "u", "url", "link", "number", "code", "version", "date", "rola", "kanal", "opak", "pow", "rynek", "labelVersion", "owalRaw", "ean", "lot"]);
export const labelInEnglish = (jobId, res) => objectInEnglish(`label:${jobId}`, res, (path) => KEEP_KEYS.has(path.split(".").pop()));

// Lekcje z ocen użytkowników – pobierane raz na 5 minut (uczenie się systemu).
let lessonCache = { at: 0, data: [] };
async function lessons() {
  if (Date.now() - lessonCache.at < 5 * 60 * 1000) return lessonCache.data;
  const data = await listLabelLessons({ limit: 120 }).catch(() => null);
  lessonCache = { at: Date.now(), data: Array.isArray(data) ? data : lessonCache.data };
  return lessonCache.data;
}

async function stepLabel(job, timeoutMs) {
  const t0 = Date.now();
  const L = await lessons();
  const { product, process, label_text: text, ctx } = job.input || {};
  const state = job.state || {};
  const rules = state.rules || ruleFindings({ text, product, process, ctx });
  const parts = state.parts || {}, tries = state.tries || {}, by = state.by || {};
  let cloud = !!state.cloud;
  const ageSec = (Date.now() - Date.parse(job.created_at)) / 1000;
  // Część uznana za zrobioną tylko, gdy model zwrócił poprawny wynik (by[część] = "bielik" | "cloud").
  const next = GROUPS.find((g) => !by[g.key]);
  const mail = state.mail || null;
  const save = (extra = {}) => saveQualityJob(job.id, { ...extra, state: { rules, parts, tries, by, cloud, ...(mail ? { mail } : {}) } });

  if (next && ageSec <= LABEL_MAX_AGE) {
    const prompt = bielikPrompt({ group: next, product, process, text, rules, ctx, lessons: L });
    let out = null, engine = null;
    if (!cloud && ageSec <= LABEL_PHONE_WAIT) {
      // Bielik dostaje jedną próbę na każdą część. Brak odpowiedzi lub odmowa = cała reszta analizy w chmurze w tym samym kroku
      // (bez ponawiania co minutę – każde zapytanie do telefonu to też powiadomienie na Telegramie).
      const ph = await askPhone(prompt, { timeoutMs: Math.min(timeoutMs - 20000, 30000) });
      if (ph && !PHONE_REFUSAL.test(ph.text)) { out = ph; engine = "bielik"; }
      else cloud = true;
    }
    const left = timeoutMs - (Date.now() - t0);
    if (!out && cloud && left < 25000) { await save(); return { step: "chmura w następnym kroku" }; }
    if (!out && (cloud || ageSec > LABEL_PHONE_WAIT)) {
      const c = await aiText({ instructions: "Jesteś ekspertem ds. prawa żywnościowego i znakowania żywności w Polsce i UE. Wykonujesz dokładnie polecenie użytkownika i odpowiadasz wyłącznie tablicą JSON w podanym formacie. Przestrzegasz ZASAD OCENY z polecenia – w szczególności nie zgłaszasz braku elementów obecnych w tekście ani błędów odczytu OCR." + SOURCES_RULE + "\nAdresy źródeł możesz dopisać w polu „opis”.", input: prompt, tools: WEB_SEARCH_TOOL, timeoutMs: Math.max(15000, timeoutMs - (Date.now() - t0) - 5000) }).catch(() => null);
      if (c?.text) { out = { text: c.text }; engine = "cloud"; }
    }
    if (!out) { await save({ attempts: Number(job.attempts || 0) + 1 }); return { waiting: cloud ? "chmura" : "bielik" }; }
    const found = parseBielik(out.text, text, next);
    tries[next.key] = (tries[next.key] || 0) + 1;
    if (!found && tries[next.key] < 3) { await save(); return { waiting: `${engine}:${next.key} (format)` }; }
    // Adresy w uwagach modelu: tylko źródła prawne i naukowe.
    if (found) { parts[next.key] = found.map((f) => ({ ...f, msg: keepTrusted(f.msg), src: engine === "bielik" ? "Bielik" : "AI (chmura)" })); by[next.key] = engine; }
    else { parts[next.key] = []; by[next.key] = "brak"; }
    if (GROUPS.some((g) => !by[g.key])) { await save(); return { step: `label ${Object.keys(by).length}/${GROUPS.length}` }; }
    // Raport PDF i e-mail w osobnym kroku, jeśli w tym zostało za mało czasu (limit funkcji 60 s).
    if (timeoutMs - (Date.now() - t0) < 20000) { await save(); return { step: "raport w następnym kroku" }; }
  }

  const bielikDone = GROUPS.filter((g) => by[g.key] === "bielik").length, cloudDone = GROUPS.filter((g) => by[g.key] === "cloud").length;
  const ocr = ocrQuality(text, job.input?.ocr_conf ?? null);
  const findings = mergeFindings(text, [applyLessons(rules, L), ...GROUPS.map((g) => applyLessons(parts[g.key] || [], L))], { ocr });
  const date = new Date().toISOString();
  const report = buildReport({ findings, labelVersion: job.input?.label_version, text, product, process, ctx, date, jobId: job.id, bielikParts: bielikDone, cloudParts: cloudDone, bielikTotal: GROUPS.length, ocr });
  const result = { findings, verdict: verdict(findings), ocr, ctx: cleanCtx(ctx), laws: lawRefs(findings), bielik_parts: bielikDone, cloud_parts: cloudDone, bielik_total: GROUPS.length, date, report };
  let mailed = null;
  if (mail?.email) {
    let why = null;
    const { mailReport } = await import("./label-pdf.js");
    for (let i = 0; i < 2 && mailed !== "sent" && mailed !== "unavailable"; i++) {
      try { mailed = (await mailReport({ email: mail.email, report: job.input?.lang === "en" ? await labelInEnglish(job.id, { ...result, report }).then((x) => x.report).catch(() => report) : report, photo: i ? null : mail.img, jobId: job.id, lang: job.input?.lang })) ? "sent" : "unavailable"; }
      catch (e) { mailed = "error"; why = clip(e?.message || e, 300); console.error("label_mail_failed", why); }
    }
    result.mail = { status: mailed, at: new Date().toISOString(), ...(why && mailed !== "sent" ? { error: why } : {}) };
  }
  // Zdjęcie usuwamy ze stanu zadania zaraz po wysyłce.
  await saveQualityJob(job.id, { status: "done", engine: bielikDone ? "bielik" : cloudDone ? "cloud" : "rules", state: { rules, parts, tries, by, cloud, ...(mail?.email ? { mail: { email: mail.email, img: null, status: mailed } } : {}) }, result, finished_at: new Date().toISOString() });
  await notify({ ...job, result }, true);
  return { done: bielikDone ? "bielik" : cloudDone ? "chmura" : "reguły" };
}

// ---------- Lista, status, plik ----------

export async function jobsFor(telegramUserId, kind) {
  const [jobs, stats] = await Promise.all([listQualityJobs(telegramUserId, kind, 20), qualityJobStats().catch(() => null)]);
  return { jobs: jobs || [], eta_seconds: { document: etaFor("document", stats?.document), answer: etaFor("answer", stats?.answer) } };
}

export async function jobFile(telegramUserId, jobId) {
  const job = await getQualityJob(telegramUserId, jobId);
  if (!job || job.kind !== "document") return { status: 404, body: { ok: false, error: "Nie znaleziono dokumentu." } };
  if (job.status !== "done" || !job.result?.doc) return { status: 409, body: { ok: false, error: "Dokument jest jeszcze w przygotowaniu." } };
  const { doc } = job.result;
  const buf = await buildDocx(doc, companyOf(job.input), { typeLabel: (job.input.lang === "en" ? DOC_TYPES_EN : DOC_TYPES)[job.input.doc_type] || (job.input.lang === "en" ? "Document" : "Dokument"), date: job.result.date, lang: job.input.lang });
  return { status: 200, body: { ok: true, file_name: fileNameFor(doc, job.input.topic), file_base64: Buffer.from(buf).toString("base64"), title: doc.title, code: doc.code } };
}

// ---------- Worker (cron co minutę) ----------

export async function processJobs({ cloudAnswer, budgetMs = 50000 }) {
  const deadline = Date.now() + budgetMs, done = [], skip = [];
  while (deadline - Date.now() > 15000) {
    const claimed = await claimQualityJob(skip, 75).catch(() => null);
    if (!claimed?.job) break;
    const { job, stats } = claimed;
    try {
      const r = await stepJob(job, stats, deadline, cloudAnswer);
      done.push({ id: job.id, ...r });
      if (r.waiting) skip.push(job.id);            // telefon nie odpowiedział – spróbujemy w kolejnej minucie
    } catch (e) {
      skip.push(job.id);
      const attempts = Number(job.attempts || 0) + 1;
      const failed = attempts >= 5;
      await saveQualityJob(job.id, { attempts, error: clip(e?.message || e, 300), ...(failed ? { status: "failed", finished_at: new Date().toISOString() } : {}) }).catch(() => {});
      if (failed) await notify(job, false).catch(() => {});
      done.push({ id: job.id, error: clip(e?.message || e, 120) });
    }
  }
  return done;
}

async function stepJob(job, stats, deadline, cloudAnswer) {
  if (job.kind === "label") return stepLabel(job, Math.min(STEP_MAX_MS, deadline - Date.now() - 2000));
  const limit = job.limit_seconds || limitFor(job.kind, stats);
  const ageSec = (Date.now() - Date.parse(job.created_at)) / 1000;
  const useCloud = ageSec > limit || (job.input?.lang || job.input?.locale) === "en";   // po angielsku pisze model w chmurze
  const timeoutMs = Math.min(STEP_MAX_MS, deadline - Date.now() - 2000);
  return job.kind === "answer" ? stepAnswer(job, limit, useCloud, timeoutMs, cloudAnswer) : stepDocument(job, limit, useCloud, timeoutMs);
}

async function stepAnswer(job, limit, useCloud, timeoutMs, cloudAnswer) {
  const { specialist, locale, message } = job.input;
  const history = await listQualityAssistantMessages(job.telegram_user_id, specialist).catch(() => []);
  let text = "", engine = "bielik", sources = [];
  if (!useCloud) {
    const out = await askPhone(answerPrompt(specialist, locale, history, message), { timeoutMs });
    if (!out || out.text.length <= 20) { await saveQualityJob(job.id, { limit_seconds: limit, attempts: Number(job.attempts || 0) + 1 }); return { waiting: "bielik" }; }
    text = out.text;
  } else {
    const ai = await cloudAnswer({ specialist, locale, history: history.filter((m) => m.content !== message), message });
    text = locale === "en" ? await inEnglish(ai.text).catch(() => ai.text) : ai.text; sources = ai.sources || []; engine = "cloud";
  }
  await saveQualityAssistantMessage(job.telegram_user_id, specialist, "assistant", text, { engine, job_id: job.id, sources });
  await saveQualityJob(job.id, { status: "done", engine, limit_seconds: limit, result: { text }, finished_at: new Date().toISOString() });
  await notify(job, true);
  return { done: engine };
}

async function stepDocument(job, limit, useCloud, timeoutMs) {
  const brief = briefFor(job.input);
  const state = job.state || {};
  let doc = null, engine = "bielik";

  if (useCloud) {
    doc = await cloudDocument(brief, Math.min(50000, timeoutMs));
    engine = "cloud";
    if (!isUsable(doc)) throw new Error("Dokument z chmury niekompletny");
    if (job.input?.lang === "en" && looksPolish((doc.sections || []).map((x) => `${x.heading} ${(x.paragraphs || []).join(" ")}`).join(" ").slice(0, 6000))) throw new Error("Dokument miał być po angielsku");
  } else if (!state.outline) {
    const out = await askPhone(OUTLINE_PROMPT(brief), { timeoutMs });
    let outline = null;
    try { outline = out && parseJson(out.text); } catch { outline = null; }
    if (!outline?.sections?.length) { await saveQualityJob(job.id, { limit_seconds: limit, attempts: Number(job.attempts || 0) + 1 }); return { waiting: "bielik:outline" }; }
    outline.sections = outline.sections.slice(0, 10).map((s) => ({ heading: clip(s.heading || s, 160) }));
    await saveQualityJob(job.id, { limit_seconds: limit, title: clip(`${outline.code || ""} ${outline.title || job.title}`, 200), state: { outline, filled: [] } });
    return { step: "outline" };
  } else {
    const { outline } = state, filled = state.filled || [];
    const i = filled.length;
    if (i < outline.sections.length) {
      const heading = outline.sections[i].heading;
      const out = await askPhone(SECTION_PROMPT(brief, outline, heading), { timeoutMs });
      let sec = null;
      try { sec = out && parseJson(out.text); } catch { sec = null; }
      if (!sec || !(sec.paragraphs?.length || sec.steps?.length || sec.table?.columns?.length)) { await saveQualityJob(job.id, { attempts: Number(job.attempts || 0) + 1 }); return { waiting: `bielik:section ${i + 1}` }; }
      filled.push({ heading, paragraphs: sec.paragraphs || [], steps: sec.steps || [], ...(sec.table?.columns?.length ? { table: sec.table } : {}) });
      if (filled.length < outline.sections.length) { await saveQualityJob(job.id, { state: { outline, filled } }); return { step: `section ${filled.length}/${outline.sections.length}` }; }
    }
    doc = { ...outline, sections: filled };
    if (!isUsable(doc)) throw new Error("Dokument od Bielika niekompletny");
  }

  // Zakończenie: zużycie limitu VIP dopiero teraz, zapis wyniku, powiadomienie.
  if (!job.input._unlimited) {
    const m = await getQualityMembership(job.telegram_user_id).catch(() => null);
    const lim = Number(m?.quality_plans?.included_custom_docs || 0);
    if (lim > 0) await useQualityCustomDoc(job.telegram_user_id, lim).catch(() => null);
  }
  const date = new Date().toLocaleDateString(job.input.lang === "en" ? "en-GB" : "pl-PL", { timeZone: "Europe/Warsaw" });
  const title = clip(`${doc.code || ""} ${doc.title || job.title}`, 200);
  await saveQualityJob(job.id, { status: "done", engine, title, limit_seconds: limit, result: { doc, date }, finished_at: new Date().toISOString() });
  await notify({ ...job, title }, true);
  return { done: engine };
}

async function notify(job, ok) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const uid = Number(job.telegram_user_id);
  if (token && uid > 0) {
    const isDoc = job.kind === "document", isLabel = job.kind === "label";
    const url = isLabel ? `${PUBLIC_URL}/quality/etykieta/?job=${encodeURIComponent(job.id)}` : isDoc ? `${PUBLIC_URL}/quality/documents/` : `${PUBLIC_URL}/quality/assistant/?specialist=${encodeURIComponent(job.input?.specialist || "other")}`;
    const text = ok
      ? (isLabel ? labelNote(job) : isDoc ? `📄 <b>Twój dokument jest gotowy</b>\n${esc(job.title)}\n\nPobierzesz go w „Moich dokumentach”.` : `💬 <b>Quality Copilot odpowiedział</b>\nNa pytanie: ${esc(job.title)}`)
      : `⚠️ Nie udało się przygotować: ${esc(job.title)}. Limit nie został pobrany – spróbuj ponownie.`;
    await sendMessage(token, uid, text, { inline_keyboard: [[{ text: isLabel ? "Otwórz analizę" : isDoc ? "Otwórz Moje dokumenty" : "Otwórz rozmowę", url }]] }).catch(() => {});
  }
  // Konta ze strony (ujemne ID): strona sama sprawdza status i pokazuje powiadomienie w przeglądarce.
  await saveQualityJob(job.id, { notified_at: new Date().toISOString() }).catch(() => {});
}

/** Jedna wiadomość po zakończeniu analizy etykiety – ten sam układ co nagłówek raportu i e-mail. */
function labelNote(job) {
  const r = job.result?.report, c = r?.counts || {}, m = job.result?.mail;
  const mail = m?.status === "sent" ? "\n📧 Raport PDF wysłany na e-mail konta." : m && m.status !== "sent" ? "\n⚠️ E-mail nie wyszedł – pobierz PDF w module." : "";
  return `🏷️ <b>Analiza etykiety zakończona</b>\n${esc(job.title)}` + (r ? `\nRaport nr ${esc(r.number)}\n\nWerdykt: <b>${esc(r.verdict.label)}</b>\nKrytyczne: ${c.krytyczna || 0} · średnie: ${c.srednia || 0} · do weryfikacji: ${c.weryfikacja || 0} · zgodne: ${c.zgodne || 0}` : "") + mail;
}

const esc = (s) => String(s || "").replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
