// ============================================================
//  QASUPPORT – społeczność na Telegramie, zarządzana przez @MT_Social_Control_bot
//  Wejście: /api/community?mode=...  (rewrite do /api/telegram?channel=community)
//  Tryby (?mode=):
//    status  – (strona/portal, Bearer) pakiet, nick i grupy zalogowanego użytkownika
//    link    – (strona/portal, Bearer) jednorazowy link do bota, który łączy konto z Telegramem
//    webhook – aktualizacje od Telegrama (wiadomości, prośby o dołączenie)
//    sweep   – codzienny cron: pilnuje, żeby każdy był tylko w grupach swojego pakietu
//    setup   – jednorazowo: zapis hasha tokenu, webhook i komendy bota
// ============================================================
import crypto from "node:crypto";
import { resolveQualityIdentity } from "./quality-auth.js";
import { PUBLIC_URL, SITE_URL } from "./brand.js";
import { structureReport } from "./market-agent.js";
import { aiText } from "./ai-call.js";
import { analyzeLabel, labelText } from "./label-agent.js";
import { planFor, writePosts, alertsDigest } from "./community-daily.js";
import { collectSources, composeIssue, renderEmail, sendIssue, sendTest, smtpReady } from "./newsletter.js";
import { SOURCES_RULE, WEB_SEARCH_TOOL, isTrustedUrl } from "./trusted-sources.js";
import { actLinks, cleanAnswer } from "./clean-answer.js";
import { emergency, factsFor, knownLinks, onlyKnownDates } from "./food-facts.js";
import { matchesRecall } from "./recall-match.js";
import nodemailer from "nodemailer";
import { answerIn, inEnglish, reqLang } from "./jezyk.js";
import { recallsInEnglish } from "./tlumacz.js";

// Formularz oceny testera (public/opinia/): odpowiedzi idą do administratorów w bocie i mailem na skrzynkę Jem Bezpiecznie.
const FB_LABELS = {
  r_strona: "Strona jembezpiecznie.com", r_rejestracja: "Rejestracja i logowanie", t_pierwsze: "Pierwsze wrażenie",
  r_plan: "Kreator planu", r_zakupy: "Lista zakupów i ceny", r_lodowka: "Lodówka i skan paragonu", r_etykiety: "Zdjęcie etykiety",
  r_wycofania: "Alerty o wycofaniach", r_asystent: "Asystent", t_app: "Czego brakuje w aplikacji",
  r_przepisy: "QA: Biblioteka przepisów", r_analiza: "QA: Analiza etykiety", r_copilot: "QA: Quality Copilot", r_akademia: "QA: Akademia",
  r_dokumenty: "QA: Dokumenty dla firmy", t_qa: "Zmiany w QA Support", t_bledy: "Błędy", s_urzadzenie: "Urządzenie",
  nps: "Poleci znajomym (0–10)", s_cena: "Gotów płacić miesięcznie", t_strona: "Zmienić na stronie najpierw", t_top3: "Top 3 do dodania/poprawy",
  t_inne: "Coś jeszcze", c_kontakt: "Zgoda na kontakt",
};
function feedbackText(k, a) {
  const lines = [`📝 Ocena testera${k ? ` (${k})` : ""}`];
  for (const [key, label] of Object.entries(FB_LABELS)) {
    const v = a[key]; if (v === undefined || v === "" || v === null) continue;
    const val = key.startsWith("r_") ? (v === "nd" ? "nie korzystał" : `${v}/5`) : key === "c_kontakt" ? (v ? "tak" : "nie") : String(v).slice(0, 1500);
    const kom = a[key + "_k"] ? ` – ${String(a[key + "_k"]).slice(0, 400)}` : "";
    lines.push(`• ${label}: ${val}${kom}`);
  }
  return lines.join("\n");
}

const BOT_USERNAME = "MT_Social_Control_bot";
const CHAT_HITS = new Map();
// Asystent dla konsumentów: najpierw modele z dobrą polszczyzną i wyszukiwarką.
const CHAT_MODELS = ["google/gemini-2.5-flash", "google/gemini-3-flash", "openai/gpt-5.6-luna", "deepseek/deepseek-v3.2"];
// Limity analiz etykiet: gość – 1 analiza na adres IP (na stałe); konto – miesięcznie wg pakietu.
export const LABEL_LIMITS = { guest: 1, regular: 1, basic: 3, pro: 10, vip: 30 };
const LIMITS_TEXT = "konto FREE – 1 analiza w miesiącu, BASIC – 3, PRO – 10, VIP – 30";
const monthKey = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" }).slice(0, 7);
const CHAT_INSTRUCTIONS = `Jesteś asystentem serwisu Jem Bezpiecznie (bezpieczeństwo żywności w Polsce). Odpowiadasz konsumentom po polsku, krótko (do 8 zdań), prostym językiem.
Tematy: etykiety i skład (dodatki E, alergeny, daty trwałości, oświadczenia), bezpieczne przechowywanie i przygotowanie żywności, prawa konsumenta (reklamacja, zgłoszenie do sanepidu/UOKiK).
Zasady: opieraj się na prawie UE i polskim (np. rozporządzenie 1169/2011, 1333/2008, 178/2002) tylko gdy jesteś pewien; nie zmyślaj numerów przepisów ani danych. Gdy nie wiesz, powiedz to i wskaż oficjalne źródło (gov.pl/web/gis, uokik.gov.pl, eur-lex.europa.eu).
Nie udzielasz porad medycznych ani indywidualnych porad prawnych – przy objawach zdrowotnych odsyłasz do lekarza. Nie udajesz człowieka: zapytany wprost, mówisz, że jesteś asystentem AI. Bez formatowania Markdown.
Alergie: przy alergii odradzaj produkt z napisem „może zawierać” ten alergen. Duszność, obrzęk twarzy lub gardła, omdlenie po jedzeniu: każ natychmiast dzwonić pod 112.
Produktu po dacie nie wolno sprzedawać, także po „najlepiej spożyć przed” (art. 52 ustawy o bezpieczeństwie żywności i żywienia). Po „najlepiej spożyć przed” można go zjeść w domu, jeśli nie ma oznak zepsucia. Taką sprzedaż zgłasza się do powiatowej stacji sanitarno-epidemiologicznej, a w sklepie można złożyć reklamację. Reklamacja żywności: ustawa o prawach konsumenta (niezgodność towaru z umową), sklep odpowiada w 14 dni, a brak odpowiedzi oznacza uznanie reklamacji. Nie podawaj terminu 3 dni na reklamację, bo pochodzi z uchylonych przepisów.
Nazwy urzędów: GIS to Główny Inspektorat Sanitarny, IJHARS to Inspekcja Jakości Handlowej Artykułów Rolno-Spożywczych. Nie twórz innych nazw. Gdy podajesz partie i daty wycofania, przepisz je dokładnie ze SPRAWDZONYCH ALERTÓW; nie dodawaj partii z innych stron.
Zwracasz tylko gotową odpowiedź po polsku: bez notatek, planu, opisu wyszukiwania i bez numerów przypisów w nawiasach.`;

// Odpowiedź asystenta: sprawdzone alerty z naszej bazy jako kontekst, porządkowanie tekstu, jedna poprawka, gdy tekst jest niepełny.
async function chatAnswer(message, history, lang = "pl") {
  const en = lang === "en";
  const q = message.replace(/^\[[^\]]*\]\s*/, "");
  const sos = emergency(q, lang); if (sos) return sos;
  const facts = factsFor(q);
  const raw = await edge("reports_published", { limit: 30 }).catch(() => []);
  const rows = en ? (await recallsInEnglish(raw.map((r) => ({ id: r.id, ...(r.data || {}) }))).catch(() => [])).map((d) => ({ data: d })) : raw;
  const hits = rows.map((r) => r.data || {}).filter((d) => d.title && matchesRecall(q, d)).slice(0, 3);
  const base = hits.length ? `\n\nSPRAWDZONE ALERTY JEM BEZPIECZNIE (użyj, jeśli dotyczą pytania; podaj partie i daty dokładnie):\n${hits.map((d) => JSON.stringify({ tytul: d.title, produkt: d.what, partia_i_data_trwalosci: d.batch, firma: d.firm, powod: d.why, co_zrobic: d.todo, data_komunikatu: d.date, zrodlo: d.src })).join("\n")}` : "";
  const known = facts.text ? `\n\nSPRAWDZONE FAKTY (pierwszeństwo przed Twoją wiedzą i wynikami wyszukiwania; nie zaprzeczaj im, użyj tylko tych, które dotyczą pytania):\n${facts.text}` : "";
  const t0 = Date.now();
  const { text, urls: found } = await aiText({ instructions: CHAT_INSTRUCTIONS + SOURCES_RULE + answerIn(lang), input: (history ? `Wcześniej:\n${history}\n\n` : "") + `Pytanie: ${message}${known}${base}${en ? "\n\nWrite the whole answer in English." : ""}`, tools: WEB_SEARCH_TOOL, prefer: CHAT_MODELS, timeoutMs: 38000 });
  let a = cleanAnswer(text, 2400, lang);
  if (en) a.text = await inEnglish(a.text);
  if (!en && !a.ok && Date.now() - t0 < 40000) {
    const fix = await aiText({ instructions: "Przepisujesz roboczy tekst na gotową odpowiedź dla konsumenta. Po polsku, do 8 pełnych zdań, bez Markdown, bez notatek i przypisów. Zachowaj fakty, daty, numery partii i przepisy. Niczego nie dodawaj.", input: `Pytanie: ${q}\n\nTekst roboczy:\n${String(text).slice(0, 6000)}`, timeoutMs: 14000 }).catch(() => null);
    if (fix) { const b = cleanAnswer(fix.text, 2400); if (b.ok) a = { ...b, urls: a.urls }; }
  }
  if (hits.length) {
    // Pytanie o wycofany produkt: daty i kody tylko z komunikatu. Gdy po czyszczeniu nic nie zostaje, pokazujemy sam alert.
    a.text = onlyKnownDates(a.text, JSON.stringify(hits) + q + facts.text);
    if (a.text.length < 80) a.text = hits.map((d) => en ? `${d.title_en || d.title}. Product: ${d.what_en || d.what}. Batch and date: ${d.batch_en || d.batch}. ${d.todo_en || d.todo || ""}` : `${d.title}. Produkt: ${d.what}. Partia i data: ${d.batch}. ${d.todo || ""}`).join("\n\n");
    // Odpowiedź o wycofaniu bez żadnej daty i partii jest niepełna: dopisujemy je z komunikatu.
    const d0 = hits[0], batch = (en && d0.batch_en) || d0.batch;
    const marks = String(d0.batch || "").match(/\d{2}\.\d{2}\.\d{4}|\d{6,}/g) || [];
    if (batch && marks.length && !marks.some((m) => a.text.includes(m))) a.text += en ? `\n\n${d0.title_en || d0.title}. Batch and date: ${batch}` : `\n\n${d0.title}. Partia i data: ${batch}`;
  }
  if (!a.text || a.text.length < 20) throw new Error("empty answer");
  const urls = [...new Set([...hits.map((d) => d.src).filter(Boolean), ...facts.urls.slice(0, 3), ...knownLinks(a.urls, found), ...actLinks(a.text)])].filter(isTrustedUrl).slice(0, 4);
  if (en) return a.text + (urls.length ? `\n\nSources:\n${urls.join("\n")}` : "\n\nWe have no official link for this answer. Before you decide, check eur-lex.europa.eu or the food authority in your country.");
  return a.text + (urls.length ? `\n\nŹródła:\n${urls.join("\n")}` : "\n\nNie mamy linku urzędowego do tej odpowiedzi. Zanim podejmiesz decyzję, sprawdź informację na gov.pl/web/gis albo eur-lex.europa.eu.");
}
// Zaproszenia listowne dla firm (public/zaproszenie/): treść zgód musi być taka sama jak na stronie.
export const INVITE_CONSENTS = {
  email: "Zgadzam się na otrzymywanie na podany adres e-mail informacji handlowych o QA Support: o bezpłatnym teście, ofercie i terminie rozmowy.",
  phone: "Zgadzam się na kontakt telefoniczny pod podanym numerem w celu przedstawienia informacji handlowych o QA Support: o bezpłatnym teście, ofercie i terminie rozmowy."
};
const INVITE_HITS = new Map();
export const NEWSLETTER_CONSENT_EN = "I agree to receive the Jem Bezpiecznie newsletter (in Polish) at the address given. I can withdraw my consent at any time.";
export const NEWSLETTER_CONSENT = "Zgadzam się na otrzymywanie newslettera Jem Bezpiecznie na podany adres. Zgodę mogę wycofać w każdej chwili.";
const EDGE_URL = "https://ixivedtgqgryawxsxnqd.supabase.co/functions/v1/quality-community-db";
const WEBHOOK_BASE = (process.env.PUBLIC_BASE_URL || "https://supermarioofbot-iron-war.vercel.app").replace(/\/$/, "");
const ALLOWED_ORIGINS = [SITE_URL, "https://www.jembezpiecznie.com", PUBLIC_URL];

export const TIERS = {
  regular: { rank: 0, label: "FREE",  dot: "⚪", title: "QASUPPORT Społeczność" },
  basic:   { rank: 1, label: "BASIC", dot: "🟢", title: "QASUPPORT BASIC" },
  pro:     { rank: 2, label: "PRO",   dot: "🔵", title: "QASUPPORT PRO" },
  vip:     { rank: 3, label: "VIP",   dot: "🟣", title: "QASUPPORT VIP" }
};

// Wątki tematyczne tworzone automatycznie w każdej grupie (forum).
export const TOPICS = {
  regular: [
    ["welcome", "👋 Powitalnia", "Przedstaw się. Witamy tu każdego nowego członka."],
    ["news", "📢 Ogłoszenia", "Nowości QASUPPORT i Jem Bezpiecznie. Piszą tylko administratorzy."],
    ["alerts", "🚨 Alerty GIS i wycofania", "Wycofania z rynku i ostrzeżenia GIS, opracowane przez redakcję Jem Bezpiecznie."],
    ["general", "💬 Pytania ogólne", "Pytania o bezpieczeństwo żywności i etykiety."],
    ["game", "🎮 Myszka Audytorka", "Wyniki, porady i wyzwania z gry audytowej."]
  ],
  basic: [
    ["welcome", "👋 Powitalnia BASIC", "Start w grupie BASIC."],
    ["docs", "📄 Dokumenty i wzory", "Praca z dokumentami z biblioteki BASIC."],
    ["haccp", "🧪 HACCP w praktyce", "Analiza zagrożeń, CCP, GMP/GHP."],
    ["training", "🎓 Szkolenia podstawowe", "Pytania do szkoleń z Akademii Jakości."],
    ["qa", "❓ Pytania BASIC", "Pytania do społeczności i moderatorów."]
  ],
  pro: [
    ["welcome", "👋 Powitalnia PRO", "Start w grupie PRO."],
    ["brcgs", "🏆 BRCGS", "Wymagania BRCGS Food Safety, interpretacje, przygotowanie."],
    ["ifs", "🛡 IFS Food", "Wymagania IFS, KO, scoring."],
    ["audits", "🔍 Audyty i niezgodności", "Przebieg audytów, typowe niezgodności, odwołania."],
    ["capa", "🛠 CAPA", "Analiza przyczyn i działania korygujące."],
    ["suppliers", "🤝 Dostawcy i reklamacje", "Ocena dostawców, reklamacje klientów."],
    ["labels", "🏷 Etykiety i prawo", "Rozporządzenie 1169/2011, oświadczenia, dodatki."]
  ],
  vip: [
    ["welcome", "👋 Powitalnia VIP", "Start w strefie VIP."],
    ["expert", "💎 Strefa ekspercka", "Scenariusze eksperckie i trudne przypadki."],
    ["playbook", "📘 Quality Manager Playbook", "Praca z playbookiem VIP."],
    ["cases", "🧭 Konsultacje i case study", "Omówienia przypadków z zakładów."],
    ["emergency", "🚑 Emergency – audyt za chwilę", "Szybka pomoc przed audytem."],
    ["briefs", "📈 Briefy branżowe", "Zmiany w prawie i standardach, trendy."]
  ]
};

const rank = (t) => TIERS[t]?.rank ?? 0;
const token = () => process.env.MT_SOCIAL_BOT_TOKEN || "";
const sha = (v) => crypto.createHash("sha256").update(v).digest("hex");
export function memberTag(tier, nick) {
  // Tag członka w Telegramie: max 16 znaków, bez emoji, np. "VIP Mario".
  return `${TIERS[tier]?.label || "FREE"} ${String(nick || "").replace(/\p{Extended_Pictographic}/gu, "")}`.trim().slice(0, 16);
}

async function edge(action, payload = {}) {
  const r = await fetch(EDGE_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-community-secret": sha(token()) },
    body: JSON.stringify({ action, ...payload }),
    signal: AbortSignal.timeout(8000)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.ok) { const e = new Error(d.error || `HTTP ${r.status}`); e.status = r.status; throw e; }
  return d.data;
}

async function tg(method, body, attempt = 0) {
  const r = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}),
    signal: AbortSignal.timeout(8000)
  });
  const d = await r.json().catch(() => ({}));
  // Telegram ogranicza tempo (429): krótkie odczekanie i jedna ponowna próba.
  const wait = Number(d?.parameters?.retry_after || 0);
  if (!d.ok && wait && wait <= 4 && attempt === 0) { await new Promise((ok) => setTimeout(ok, wait * 1000 + 200)); return tg(method, body, 1); }
  if (!d.ok) throw new Error(`${method}: ${d.description || r.status}`);
  return d.result;
}
const say = (chat_id, text, extra = {}) =>
  tg("sendMessage", { chat_id, text, parse_mode: "HTML", disable_web_page_preview: true, ...extra }).catch((e) => console.error(e.message));
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Zdjęcie z Telegrama jako data URL (do analizy obrazu). Największy wariant zdjęcia albo obraz wysłany jako plik.
const imageFileId = (msg) => msg.photo?.at(-1)?.file_id || (/^image\//.test(msg.document?.mime_type || "") ? msg.document.file_id : null);
async function telegramImage(fileId) {
  const f = await tg("getFile", { file_id: fileId });
  if (!f?.file_path || (f.file_size || 0) > 8e6) throw new Error("Zdjęcie jest za duże");
  const r = await fetch(`https://api.telegram.org/file/bot${token()}/${f.file_path}`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`Pobranie zdjęcia: HTTP ${r.status}`);
  const ext = String(f.file_path).split(".").pop().toLowerCase();
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return `data:${mime};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
}

// Ustala, kogo liczymy: konto (web_user_id + pakiet) albo gościa po skrócie adresu IP.
async function labelSubject(req) {
  const identity = await resolveQualityIdentity(req).catch(() => null);
  if (identity?.telegramUserId) {
    const st = await edge("member_status", { web_user_id: identity.telegramUserId }).catch(() => ({ tier: "regular" }));
    const tier = TIERS[st.tier] ? st.tier : "regular";
    return { scope: "account", tier, subject: `user:${identity.telegramUserId}`, period: monthKey(), limit: LABEL_LIMITS[tier] };
  }
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  return { scope: "guest", tier: null, subject: `ip:${sha("jem-label|" + ip + "|" + token())}`, period: "all", limit: LABEL_LIMITS.guest };
}
const quotaOut = (q, used) => ({ scope: q.scope, tier: q.tier, label: q.tier ? TIERS[q.tier].label : null, used, limit: q.limit, left: Math.max(0, q.limit - used) });
function limitMessage(q) {
  if (q.scope === "guest") return `Bezpłatna analiza bez konta została już wykorzystana. Więcej analiz jest dostępnych po zalogowaniu: ${LIMITS_TEXT}. Załóż konto albo zaloguj się w Portalu członka.`;
  return `W tym miesiącu wykorzystałeś wszystkie analizy etykiet w pakiecie ${TIERS[q.tier].label} (${q.limit}). Limit odnawia się 1. dnia miesiąca. Wyższy pakiet daje więcej analiz: ${LIMITS_TEXT}.`;
}

async function runLabel(chatId, fileId, note, quota) {
  await tg("sendChatAction", { chat_id: chatId, action: "typing" }).catch(() => {});
  try {
    const a = await analyzeLabel({ image: await telegramImage(fileId), note });
    let text = labelText(a, esc);
    if (quota) text += `\n\nAnalizy w tym miesiącu: ${quota.used} z ${quota.limit} (pakiet ${TIERS[quota.tier].label}).`;
    if (a.issues.length || a.allergens.some((x) => x.emphasized === false)) text += "\n\nWidzisz problem z tym produktem na półce? Zgłoś go: wyślij zdjęcie z podpisem /zgloszenie i opisem (sklep, miasto, partia).";
    return say(chatId, text.slice(0, 4000));
  } catch (e) {
    console.error("label", e.message);
    if (quota) await edge("label_release", { subject: quota.subject, period: quota.period }).catch(() => {});
    return say(chatId, "Nie udało się teraz przeanalizować zdjęcia. Spróbuj ponownie za chwilę albo wyślij ostrzejsze zdjęcie składu.");
  }
}

function cors(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "content-type, authorization");
    res.setHeader("Access-Control-Max-Age", "600");
  }
}

// ---------------- grupy i zaproszenia ----------------
async function sendInvites(chatId, member) {
  const groups = (await edge("list_groups")).filter((g) => g.telegram_chat_id && rank(g.tier) <= rank(member.tier))
    .sort((a, b) => rank(a.tier) - rank(b.tier));
  const t = TIERS[member.tier] || TIERS.regular;
  if (!groups.length) {
    return say(chatId, `${t.dot} Twój pakiet: <b>${t.label}</b>, nick: <b>${esc(member.nickname)}</b>.\n\nGrupy są właśnie przygotowywane. Dam ci znać, gdy ruszą.`);
  }
  const rows = [];
  for (const g of groups) {
    try {
      const link = await tg("createChatInviteLink", {
        chat_id: g.telegram_chat_id, creates_join_request: true,
        name: `${member.nickname}`.slice(0, 32), expire_date: Math.floor(Date.now() / 1000) + 3600
      });
      rows.push([{ text: `${TIERS[g.tier].dot} ${TIERS[g.tier].title}`, url: link.invite_link }]);
    } catch (e) { console.error("invite", g.tier, e.message); }
  }
  return say(chatId,
    `${t.dot} Pakiet: <b>${t.label}</b> · nick: <b>${esc(member.nickname)}</b>\n\n` +
    `Masz dostęp do ${groups.length === 1 ? "tej grupy" : "tych grup"}. Kliknij i poproś o dołączenie, a ja od razu cię wpuszczę i nadam tag <b>${esc(memberTag(member.tier, member.nickname))}</b>.\n` +
    `Linki są ważne godzinę. Nowe dostaniesz komendą /grupy.`,
    { reply_markup: { inline_keyboard: rows } });
}

async function applyTag(chatId, userId, tier, nick) {
  try { await tg("setChatMemberTag", { chat_id: chatId, user_id: userId, tag: memberTag(tier, nick) }); }
  catch (e) { console.error("tag", e.message); }
}

async function setupGroup(msg, tier) {
  const chat = msg.chat;
  const existing = (await edge("list_groups")).find((g) => Number(g.telegram_chat_id) === Number(chat.id) && g.tier === tier);
  const topics = { ...(existing?.topics || {}) };
  if (chat.is_forum) {
    for (const [key, name, desc] of TOPICS[tier]) {
      if (topics[key]) continue;
      try {
        const topic = await tg("createForumTopic", { chat_id: chat.id, name });
        topics[key] = topic.message_thread_id;
        const m = await tg("sendMessage", { chat_id: chat.id, message_thread_id: topic.message_thread_id, text: `${name}\n\n${desc}` });
        await tg("pinChatMessage", { chat_id: chat.id, message_id: m.message_id, disable_notification: true }).catch(() => {});
      } catch (e) { console.error("topic", name, e.message); }
    }
  }
  await edge("set_group", { tier, telegram_chat_id: chat.id, title: chat.title || TIERS[tier].title, topics });
  return say(chat.id,
    `Ta grupa to teraz <b>${TIERS[tier].title}</b> (${TIERS[tier].dot} ${TIERS[tier].label}).\n` +
    (chat.is_forum ? `Utworzyłem wątki: ${TOPICS[tier].map((x) => x[1]).join(", ")}.` :
      "Włącz w ustawieniach grupy „Tematy” (Topics) i wpisz komendę jeszcze raz, żeby utworzyć wątki."));
}

// ---------------- zgłoszenia z rynku -> agent -> strona ----------------
// Praca w tle po odpowiedzi do Telegrama (Vercel waitUntil); poza Vercel po prostu czekamy.
function background(promise) {
  const ctx = globalThis[Symbol.for("@vercel/request-context")]?.get?.();
  if (ctx?.waitUntil) { ctx.waitUntil(promise.catch((e) => console.error("bg", e.message))); return null; }
  return promise.catch((e) => console.error("bg", e.message));
}
const URL_RE = /https?:\/\/[^\s<>"]+/i;
const isAdmin = (id) => edge("is_admin", { telegram_user_id: id }).catch(() => false);

export function reportText(d, kind) {
  const head = kind === "report" && !d.official ? `📣 <b>Zgłoszenie z rynku</b> (od członka społeczności${d.verified ? ", sprawdzone przez redakcję" : ""})` : `🚨 <b>${esc(d.sev || "Wycofanie")}</b> · ${esc(d.date || "")}`;
  const rows = [["Produkt", d.what], ["Partia", d.batch], ["Firma", d.firm], ["Powód", d.why]].filter((r) => r[1]).map((r) => `<b>${r[0]}:</b> ${esc(r[1])}`);
  return `${head}\n<b>${esc(d.title)}</b>\n\n${rows.join("\n")}${d.todo ? `\n\n✅ <b>Co zrobić:</b> ${esc(d.todo)}` : ""}${d.src ? `\n\n<a href="${esc(d.src)}">Źródło</a>` : ""}`;
}

async function submitReport({ msg, kind, text, admin }) {
  const url = (String(text).match(URL_RE) || [])[0] || null;
  let report;
  try {
    report = await edge("report_create", {
      kind, source_text: text, source_url: url, photo_file_id: msg.photo?.at(-1)?.file_id || null,
      submitted_by: msg.from.id, submitted_name: [msg.from.first_name, msg.from.last_name].filter(Boolean).join(" ") || msg.from.username || "",
      submitted_admin: admin, chat_id: msg.chat.id, message_id: msg.message_id
    });
  } catch (e) { if (e.status === 409) return; throw e; }
  if (msg.chat.type === "private") await say(msg.chat.id, "Dziękujemy! Przyjęliśmy zgłoszenie. Opracujemy raport i opublikujemy go na jembezpiecznie.com oraz w wątku 🚨 Alerty. Damy ci znać.");
  return background(processReport(report.id));
}

export async function processReport(id) {
  const r = await edge("report_get", { id });
  if (!r) return;
  let d;
  const image = r.photo_file_id ? await telegramImage(r.photo_file_id).catch(() => null) : null;
  try { d = await structureReport({ text: r.source_text, url: r.source_url, kind: r.kind, submittedAt: r.created_at, image }); }
  catch (e) {
    await edge("report_set", { id, status: "error", error: e.message });
    for (const a of await edge("list_admins").catch(() => [])) await say(a, `⚠️ Nie udało się opracować zgłoszenia (${esc(e.message)}).\n\n${esc(r.source_text.slice(0, 600))}`);
    return;
  }
  if (!d.relevant) {
    await edge("report_set", { id, status: "rejected", data: d, error: "not_relevant" });
    if (r.submitted_by && !r.submitted_admin) await say(r.submitted_by, "Zgłoszenie nie dotyczy bezpieczeństwa żywności, więc go nie publikujemy. Jeśli to pomyłka, opisz problem dokładniej: produkt, sklep, partia, co jest nie tak.");
    return;
  }
  // Weryfikacja: automatycznie publikujemy tylko zgłoszenia administratora albo potwierdzone w oficjalnym źródle
  // (GIS, RASFF). Pozostałe czekają na decyzję administratora i nie są publiczne.
  const confirmed = d.official && /gov\.pl|europa\.eu|rasff|gis\./i.test(d.src || "");
  const missing = [];
  if (!d.what && !d.title) missing.push("nazwa produktu");
  if (!d.firm) missing.push("producent lub marka");
  if (!d.batch && !r.photo_file_id) missing.push("numer partii albo zdjęcie etykiety");
  if (r.submitted_admin || confirmed) {
    const ok = await publishReport({ ...r, data: d }, null);
    if (!ok || r.submitted_admin) return;
    const kb = { inline_keyboard: [[{ text: "🗑 Usuń z publikacji", callback_data: `ru:${id}` }]] };
    for (const a of await edge("list_admins").catch(() => [])) {
      await say(a, `✅ Opublikowano zgłoszenie od: ${esc(r.submitted_name || "członek")} – potwierdzone w oficjalnym źródle.\n\n${reportText(d, r.kind)}\n\n<i>Oryginał:</i> ${esc(r.source_text.slice(0, 500))}`, { reply_markup: kb });
    }
    return;
  }
  await edge("report_set", { id, status: "pending_review", data: d });
  if (r.submitted_by) {
    await say(r.submitted_by, "Dziękujemy! Zgłoszenie trafiło do weryfikacji. Opublikujemy je po sprawdzeniu danych i damy Ci znać." +
      (missing.length ? `\n\nPomoże nam, jeśli doślesz przez /zgloszenie: ${missing.join(", ")}.` : ""));
  }
  const kb = { inline_keyboard: [[{ text: "✅ Publikuj", callback_data: `rp:${id}` }, { text: "❌ Odrzuć", callback_data: `rr:${id}` }]] };
  for (const a of await edge("list_admins").catch(() => [])) {
    await say(a, `🔎 Zgłoszenie do weryfikacji od: ${esc(r.submitted_name || "członek")}\nBrak potwierdzenia w GIS/RASFF.${missing.length ? `\nBrakuje: ${esc(missing.join(", "))}.` : ""}\n\n${reportText(d, r.kind)}\n\n<i>Oryginał:</i> ${esc(r.source_text.slice(0, 500))}`, { reply_markup: kb });
  }
}

async function publishReport(r, reviewer) {
  if (reviewer && !r.data?.official) r = { ...r, data: { ...r.data, verified: true } };
  const done = await edge("report_set", { id: r.id, status: "published", data: r.data, reviewed_by: reviewer, only_if_status: ["processing", "pending_review"] });
  if (!done) return false;
  const free = (await edge("list_groups")).find((g) => g.tier === "regular");
  if (free?.telegram_chat_id) {
    const extra = free.topics?.alerts ? { message_thread_id: free.topics.alerts } : {};
    const posted = await say(free.telegram_chat_id, reportText(r.data, r.kind) + `\n\nWięcej: ${SITE_URL}`, extra);
    if (posted?.message_id) await edge("report_set", { id: r.id, data: { ...r.data, tg_chat: free.telegram_chat_id, tg_msg: posted.message_id } }).catch(() => {});
  }
  if (r.submitted_by && !r.submitted_admin) await say(r.submitted_by, `Twoje zgłoszenie „${esc(r.data.title)}” zostało opublikowane na jembezpiecznie.com. Dziękujemy!`);
  return true;
}

async function onCallback(cb) {
  const ig = String(cb.data || "").match(/^(ih|ix):(\d{5,30})$/);
  if (ig) {
    if (!(await isAdmin(cb.from.id))) return tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Tylko administrator." }).catch(() => {});
    let note;
    try { await igControl(ig[1] === "ih" ? "hide" : "delete", { comment_id: ig[2] }); note = ig[1] === "ih" ? "Ukryto komentarz 🙈" : "Usunięto komentarz 🗑"; }
    catch (e) { note = "Nie udało się: " + String(e.message).slice(0, 80); }
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: note }).catch(() => {});
    if (cb.message) await tg("editMessageReplyMarkup", { chat_id: cb.message.chat.id, message_id: cb.message.message_id, reply_markup: { inline_keyboard: [[{ text: note, callback_data: "noop" }]] } }).catch(() => {});
    return;
  }
  const m = String(cb.data || "").match(/^(rp|rr|ru):([0-9a-f-]{36})$/);
  if (!m) return tg("answerCallbackQuery", { callback_query_id: cb.id }).catch(() => {});
  if (!(await isAdmin(cb.from.id))) return tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Tylko administrator." }).catch(() => {});
  const r = await edge("report_get", { id: m[2] });
  let note = "Już rozpatrzone.";
  if (r && m[1] === "ru" && r.status === "published") {
    await edge("report_set", { id: r.id, status: "rejected", reviewed_by: cb.from.id, only_if_status: ["published"] });
    if (r.data?.tg_chat && r.data?.tg_msg) await tg("deleteMessage", { chat_id: r.data.tg_chat, message_id: r.data.tg_msg }).catch(() => {});
    note = "Usunięto z publikacji 🗑";
  } else if (r && m[1] !== "ru" && ["pending_review", "processing"].includes(r.status)) {
    if (m[1] === "rp") { note = (await publishReport(r, cb.from.id)) ? "Opublikowano ✅" : note; }
    else {
      await edge("report_set", { id: r.id, status: "rejected", reviewed_by: cb.from.id, only_if_status: ["pending_review", "processing"] });
      if (r.submitted_by) await say(r.submitted_by, "Dziękujemy za zgłoszenie. Po sprawdzeniu nie opublikowaliśmy go. Jeśli masz więcej informacji (zdjęcie etykiety, numer partii, sklep), wyślij je przez /zgloszenie.");
      note = "Odrzucono ❌";
    }
  }
  await tg("answerCallbackQuery", { callback_query_id: cb.id, text: note }).catch(() => {});
  if (cb.message) await tg("editMessageReplyMarkup", { chat_id: cb.message.chat.id, message_id: cb.message.message_id, reply_markup: { inline_keyboard: [[{ text: note, callback_data: "noop" }]] } }).catch(() => {});
}


// ---------------- Instagram @jem_bezpiecznie: komentarze i odpowiedzi sterowane z bota ----------------
const IG_FN = "https://ixivedtgqgryawxsxnqd.supabase.co/functions/v1/ig-replies";
const igSecret = () => (process.env.TELEGRAM_BOT_TOKEN ? sha(process.env.TELEGRAM_BOT_TOKEN) : "");
async function igControl(action, payload = {}) {
  const r = await fetch(IG_FN, { method: "POST", headers: { "content-type": "application/json", "x-bot-secret": igSecret() }, body: JSON.stringify({ action, ...payload }), signal: AbortSignal.timeout(action === "run" ? 280000 : 60000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.ok) throw new Error(d.error || `HTTP ${r.status}`);
  return d;
}
export async function igNotify(item) {
  if (item.kind === "tt") return ttNotify(item);
  if (item.kind === "info") {
    for (const a of await edge("list_admins").catch(() => [])) await say(a, esc(String(item.text || "")));
    return;
  }
  if (item.kind === "dm") {
    const h = item.replied ? "✉️ <b>Instagram DM: odpowiedziałem</b>" : item.error ? "⚠️ <b>Instagram DM: nie udało się odpowiedzieć</b>" : "✉️ <b>Instagram DM</b> (bez automatycznej odpowiedzi)";
    const l = [h, "", `<b>@${esc(item.username || "użytkownik")}</b>: ${esc(String(item.comment || "").slice(0, 900))}`];
    if (item.reply) l.push("", `↩️ <i>${esc(String(item.reply).slice(0, 900))}</i>`);
    if (item.error) l.push("", `Błąd: ${esc(String(item.error).slice(0, 200))}`);
    l.push("", `<i>Odpowiedz na tę wiadomość w Telegramie, a wyślę to jako DM na Instagramie.</i> [dm:${esc(String(item.sender || ""))}]`);
    for (const a of await edge("list_admins").catch(() => [])) await say(a, l.join("\n"), { disable_notification: Boolean(item.skipped) });
    return;
  }
  const head = item.replied ? "💬 <b>Instagram: odpowiedziałem na komentarz</b>" : item.skipped ? "🚫 <b>Instagram: pominięty komentarz</b> (spam/obraźliwy/bez treści)" : "⚠️ <b>Instagram: nie udało się odpowiedzieć</b>";
  const lines = [head, "", `<b>@${esc(item.username || "?")}</b>: ${esc(String(item.comment || "").slice(0, 700))}`];
  if (item.reply) lines.push("", `↩️ <i>${esc(String(item.reply).slice(0, 900))}</i>`);
  if (item.error) lines.push("", `Błąd: ${esc(String(item.error).slice(0, 200))}`);
  const id = String(item.comment_id || "");
  const kb = /^\d{5,30}$/.test(id) ? { inline_keyboard: [[{ text: "🙈 Ukryj komentarz", callback_data: `ih:${id}` }, { text: "🗑 Usuń komentarz", callback_data: `ix:${id}` }]] } : undefined;
  for (const a of await edge("list_admins").catch(() => [])) await say(a, lines.join("\n"), { ...(kb ? { reply_markup: kb } : {}), disable_notification: Boolean(item.skipped) });
}
async function igCommand(chatId, cmd) {
  try {
    if (cmd === "/ig_polacz") {
      const { igConnectUrl } = await import("./ig-dm.js");
      const url = igConnectUrl();
      if (!url) return say(chatId, "Brakuje danych aplikacji Meta (IG_APP_ID i IG_APP_SECRET). Wklej je w rozmowie z Claude, a połączenie zadziała.");
      return say(chatId, "Kliknij, zaloguj się na @jem_bezpiecznie i zatwierdź dostęp. Od tej chwili odpowiadam automatycznie na komentarze, oznaczenia i wiadomości.", { reply_markup: { inline_keyboard: [[{ text: "🔗 Połącz Instagram", url }]] } });
    }
    if (cmd === "/ig_pauza") { await igControl("pause"); return say(chatId, "⏸ Odpowiedzi na komentarze na Instagramie wstrzymane. Wznów: /ig_wznow"); }
    if (cmd === "/ig_wznow") { await igControl("resume"); return say(chatId, "▶️ Odpowiedzi na komentarze wznowione. Bot sprawdza Instagram co 10 minut."); }
    if (cmd === "/ig_teraz") {
      await say(chatId, "🔎 Sprawdzam komentarze na Instagramie…");
      const d = await igControl("run", { force: true });
      return say(chatId, d.new ? `Gotowe: nowych komentarzy ${d.new}. Szczegóły przyszły w osobnych wiadomościach.` : "Brak nowych komentarzy do obsłużenia.");
    }
    const d = await igControl("status");
    const st = d.status || {};
    const last = (st.last || []).map((x) => `• @${esc(x.username || "?")}: ${esc(String(x.comment || "").slice(0, 60))} → ${x.status === "replied" ? "odpowiedziano" : x.status === "skipped" ? "pominięto" : esc(x.status)}`).join("\n");
    return say(chatId, [`<b>Instagram @jem_bezpiecznie</b>`, `Stan: ${st.paused ? "⏸ wstrzymane" : "▶️ działa (co 10 min)"}`, `Połączenie z Instagramem: ${st.connected ? "✅ pełne (komentarze, oznaczenia, wiadomości)" : "tylko komentarze przez Windsor – /ig_polacz"}`, `Odpowiedzi: dziś ${st.today ?? 0}, łącznie ${st.total ?? 0}`, last ? `\nOstatnie:\n${last}` : "", "", "/ig_teraz – sprawdź teraz", st.paused ? "/ig_wznow – wznów" : "/ig_pauza – wstrzymaj", "", (process.env.IG_ACCESS_TOKEN && process.env.IG_APP_SECRET ? "Wiadomości prywatne (DM): ▶️ automatyczne odpowiedzi włączone" : "Wiadomości prywatne (DM): czekają na podłączenie aplikacji Meta")].filter((x) => x !== null).join("\n"));
  } catch (e) { return say(chatId, `Nie udało się: ${esc(e.message)}`); }
}

// ---------------- TikTok @jembezpiecznie: szkice bez lektora, dźwięk z biblioteki TikToka dobierany w aplikacji ----------------
const TT_FN = "https://ixivedtgqgryawxsxnqd.supabase.co/functions/v1/tiktok-autopost";
async function ttControl(mode, payload = {}) {
  const r = await fetch(TT_FN, { method: "POST", headers: { "content-type": "application/json", "x-bot-secret": igSecret() }, body: JSON.stringify({ mode, ...payload }), signal: AbortSignal.timeout(120000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.ok) throw new Error(d.error || `HTTP ${r.status}`);
  return d;
}
async function ttNotify(item) {
  const admins = await edge("list_admins").catch(() => []);
  if (item.error) {
    for (const a of admins) await say(a, `⚠️ <b>TikTok: nie udało się wrzucić szkicu</b> (${esc(item.what || "")})\n\nBłąd: ${esc(String(item.error).slice(0, 300))}`);
    return;
  }
  const priv = { PUBLIC_TO_EVERYONE: "publicznie", MUTUAL_FOLLOW_FRIENDS: "znajomi", FOLLOWER_OF_CREATOR: "obserwujący", SELF_ONLY: "prywatnie (tylko Ty – TikTok jeszcze nie zatwierdził aplikacji)" }[item.privacy] || item.privacy || "";
  const l = item.direct
    ? [`🎬 <b>TikTok: opublikowano</b> (${esc(item.what || "")}) – ${esc(priv)}`, "", `<b>Opis:</b>\n${esc(String(item.title || "").slice(0, 1500))}`]
    : [`🎵 <b>TikTok: nowy szkic w skrzynce</b> (${esc(item.what || "")})`, "",
      "1. Otwórz TikTok i stuknij powiadomienie o szkicu (Skrzynka).",
      "2. Film ma już polskiego lektora – możesz od razu opublikować.",
      "3. Wklej opis poniżej i opublikuj jako <b>Wszyscy</b>.", "",
      `<b>Opis do wklejenia:</b>\n<code>${esc(String(item.title || "").slice(0, 2000))}</code>`];
  if (item.video) l.push("", `<a href="${esc(item.video)}">Podgląd filmu</a>`);
  for (const a of admins) await say(a, l.join("\n"), { disable_web_page_preview: true });
}
async function ttCommand(chatId, cmd) {
  try {
    if (cmd === "/tt_polacz") {
      const d = await ttControl("connect");
      return say(chatId, "Kliknij, zaloguj się na TikToka @jembezpiecznie i zatwierdź dostęp. Link działa jednorazowo.", { reply_markup: { inline_keyboard: [[{ text: "🔗 Połącz TikTok", url: d.url }]] } });
    }
    if (cmd === "/tt_teraz") {
      await say(chatId, "⏳ Wysyłam dzisiejszy film z planu na TikToka…");
      const d = await ttControl("plan", { force: true });
      const p = d.plan || {};
      return (p.draft || p.post) ? null : say(chatId, p.error ? `Nie udało się: ${esc(p.error)}` : `Pominięto: ${esc(p.skipped || "?")}`);
    }
    const st = (await ttControl("status")).status || {};
    const last = (st.last || []).map((x) => `• ${esc(String(x.created_at || "").slice(0, 16).replace("T", " "))} ${x.kind === "tt_recall" ? "wycofanie" : x.kind === "tt_plan" ? "plan dnia" : "błąd"}: ${x.status === "published" ? "szkic wysłany" : esc(String(x.result?.error || x.status).slice(0, 80))}`).join("\n");
    return say(chatId, [`<b>TikTok @jembezpiecznie</b>`,
      `Połączenie: ${st.connected ? `✅ połączony${st.name ? " (" + esc(st.name) + ")" : ""}` : "❌ niepołączony – /tt_polacz"}`,
      `Tryb: ${st.direct ? "🎬 publikuje sam (z polskim lektorem)" : "szkice do skrzynki – dla pełnej automatyki wpisz /tt_polacz"}`,
      "Harmonogram: plan dnia 11:00, wycofania 9:00 / 14:00 / 19:00 (max 3 dziennie).",
      last ? `\nOstatnie:\n${last}` : "", "", "/tt_teraz – opublikuj dzisiejszy film teraz", "/tt_polacz – połącz konto TikTok"].join("\n"));
  } catch (e) { return say(chatId, `Nie udało się: ${esc(e.message)}`); }
}

// ---------------- codzienne posty w wątkach ----------------
export async function runDaily(tier, date = new Date()) {
  const group = (await edge("list_groups")).find((g) => g.tier === tier && g.telegram_chat_id);
  if (!group) return { tier, posted: 0, reason: "no_group" };
  let posted = 0;
  if (tier === "regular" && group.topics?.alerts) {
    const reports = await edge("reports_published", { limit: 20 }).catch(() => []);
    if (await say(group.telegram_chat_id, alertsDigest(reports), { message_thread_id: group.topics.alerts })) posted++;
  }
  const posts = await writePosts(tier, planFor(tier, group.topics, date));
  for (const p of posts) {
    const res = await say(group.telegram_chat_id, p.text, { message_thread_id: p.thread });
    if (res) posted++;
    await new Promise((ok) => setTimeout(ok, 1200));
  }
  return { tier, posted };
}

// ---------------- newsletter (wtorek i piątek) ----------------
export async function runNewsletter({ send = true } = {}) {
  const reports = await edge("reports_published", { limit: 30 }).catch(() => []);
  const src = await collectSources({ reports });
  const issue = await composeIssue(src);
  const dateLabel = new Date().toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });
  if (!send) return { issue, src, html: renderEmail(issue, { unsubscribeUrl: `${PUBLIC_URL}/api/community?mode=unsubscribe&t=podglad`, dateLabel }) };
  const admins = await edge("list_admins").catch(() => []);
  const summary = `${issue.subject}\n\n${issue.sections.map((x) => `• ${x.title}: ${x.items.length}`).join("\n")}`;
  if (!smtpReady()) {
    for (const a of admins) await say(a, `📰 Wydanie newslettera gotowe, ale wysyłka z JemBezpiecznie@yahoo.com nie jest jeszcze skonfigurowana (brak hasła aplikacji Yahoo w ustawieniach).\n\n${esc(summary)}`);
    await edge("newsletter_log", { subject: issue.subject, sent: 0, failed: 0, mode: "no_smtp" }).catch(() => {});
    return { ok: false, reason: "no_smtp", subject: issue.subject };
  }
  const subs = await edge("newsletter_active");
  const r = await sendIssue(issue, subs, { dateLabel });
  await edge("newsletter_log", { subject: issue.subject, ...r, mode: "sent" }).catch(() => {});
  for (const a of admins) await say(a, `📰 Newsletter wysłany: ${r.sent} adresów${r.failed ? `, błędy: ${r.failed}` : ""}. Kopia jest na JemBezpiecznie@yahoo.com.\n\n${esc(summary)}`, { disable_notification: true });
  return { ok: true, subject: issue.subject, ...r };
}

// ---------------- obsługa aktualizacji ----------------
async function onPrivate(msg) {
  const chatId = msg.chat.id, userId = msg.from.id;
  const text = String(msg.text || msg.caption || "").trim();
  const [cmdRaw, ...args] = text.split(/\s+/);
  const cmd = cmdRaw.startsWith("/") ? cmdRaw.split("@")[0].toLowerCase() : "";

  if (cmd === "/start" && /^[a-f0-9]{24}$/.test(args[0] || "")) {
    try {
      const { member } = await edge("consume_link_token", { token: args[0], telegram_user_id: userId });
      if (!member.nickname) {
        return say(chatId, "Konto QASUPPORT połączone ✅\n\nWybierz <b>nick</b>, pod którym będą cię widzieć inni członkowie (2–10 znaków: litery, cyfry, spacja, kropka, myślnik). Napisz go teraz w wiadomości.");
      }
      return sendInvites(chatId, member);
    } catch (e) {
      return say(chatId, `Link wygasł albo był już użyty. Zaloguj się na <a href="${SITE_URL}/#portal">jembezpiecznie.com</a> i kliknij jeszcze raz „Dołącz do grupy”.`);
    }
  }

  const photoId = imageFileId(msg);
  const dmTo = String(msg.reply_to_message?.text || "").match(/\[dm:(\d{5,30})\]/);
  if (dmTo && text && !cmd) {
    if (!(await isAdmin(userId))) return;
    try { const { sendIgDm } = await import("./ig-dm.js"); await sendIgDm(dmTo[1], text); return say(chatId, "✅ Wysłano odpowiedź na Instagramie."); }
    catch (e) { return say(chatId, `Nie udało się wysłać DM: ${esc(e.message)}`); }
  }
  if (/^\/ig(_pauza|_wznow|_teraz|_polacz)?$/.test(cmd)) {
    if (!(await isAdmin(userId))) return say(chatId, "Ta komenda jest tylko dla administratora.");
    return igCommand(chatId, cmd);
  }
  if (/^\/akcja(_ig)?$/.test(cmd)) {
    if (!(await isAdmin(userId))) return say(chatId, "Ta komenda jest tylko dla administratora.");
    try {
      const { akcjaCall } = await import("./jb.js");
      if (cmd === "/akcja_ig") {
        const d = await akcjaCall("admin_ig");
        return say(chatId, `✅ Zapisano laureata z Instagrama (miejsce ${d.place}: ${d.prize === "premium" ? "Premium" : "Pro"}). Wolne miejsca: ${d.left}.\nPlan włącz mu ręcznie po adresie e-mail konta.`);
      }
      const d = await akcjaCall("admin_list");
      const rows = (d.entries || []).map((e, i) => `${i + 1}. ${e.platform === "tiktok" ? "TikTok" : "IG"} ${esc(e.nick || "?")} – ${e.prize === "premium" ? "Premium" : "Pro"} – „${esc(String(e.answer).slice(0, 60))}”`);
      return say(chatId, [`<b>Akcja „10 miejsc”</b>`, `Wolne: ${d.status.left} z ${d.status.total} · ${d.status.active ? "▶️ trwa" : "⏹ zakończona"}`, `Laureaci z Instagrama wpisani ręcznie: ${d.manual_taken}`, "", rows.length ? rows.join("\n") : "Brak zgłoszeń z TikToka.", "", "/akcja_ig – dopisz laureata z Instagrama (zajmuje kolejne miejsce)"].join("\n"));
    } catch (e) { return say(chatId, `Nie udało się: ${esc(e.message)}`); }
  }
  if (/^\/tt(_teraz|_polacz)?$/.test(cmd)) {
    if (!(await isAdmin(userId))) return say(chatId, "Ta komenda jest tylko dla administratora.");
    return ttCommand(chatId, cmd);
  }
  if (cmd === "/etykieta" || (photoId && !cmd)) {
    const admin = await isAdmin(userId);
    const linked = admin || (await edge("get_member", { telegram_user_id: userId }).catch(() => null));
    if (!linked) return say(chatId, `Analiza etykiet jest dla członków społeczności: ${LIMITS_TEXT}. Połącz konto w portalu na <a href="${SITE_URL}/#portal">jembezpiecznie.com</a>.`);
    if (!photoId) return say(chatId, "Wyślij zdjęcie etykiety albo składu produktu. Możesz dodać podpis z pytaniem, np. „czy to jest bez glutenu?”. Zrób zdjęcie z bliska, przy dobrym świetle, tak żeby skład był ostry.");
    let quota = null;
    if (!admin) {
      const tier = TIERS[linked.tier] ? linked.tier : "regular";
      quota = { scope: "account", tier, subject: `user:${linked.web_user_id}`, period: monthKey(), limit: LABEL_LIMITS[tier] };
      const c = await edge("label_consume", { subject: quota.subject, period: quota.period, limit: quota.limit }).catch(() => null);
      if (!c) return say(chatId, "Nie udało się teraz sprawdzić limitu analiz. Spróbuj za chwilę.");
      if (!c.allowed) return say(chatId, limitMessage(quota) + `\n\nZmiana pakietu: <a href="${SITE_URL}/#portal">jembezpiecznie.com</a>.`);
      quota.used = c.used;
    }
    background(runLabel(chatId, photoId, cmd ? args.join(" ") : text, quota));
    return;
  }

  if (cmd === "/wycofanie" || cmd === "/zgloszenie") {
    const body = args.join(" ").trim();
    const admin = await isAdmin(userId);
    const linked = admin || (await edge("get_member", { telegram_user_id: userId }).catch(() => null));
    if (!linked) return say(chatId, `Zgłoszenia przyjmuję od członków społeczności. Połącz konto w portalu na <a href="${SITE_URL}/#portal">jembezpiecznie.com</a> i spróbuj ponownie.`);
    if (body.length < 15) return say(chatId, cmd === "/wycofanie"
      ? "Napisz po komendzie treść komunikatu albo wklej link, np.\n/wycofanie GIS: Listeria w salami 250 g, partia 11061 https://www.gov.pl/web/gis/..."
      : "Opisz, co zauważyłeś: produkt, sklep i miasto, numer partii, co jest nie tak. Możesz dołączyć zdjęcie z podpisem zaczynającym się od /zgloszenie.");
    return submitReport({ msg, kind: cmd === "/wycofanie" ? "recall" : "report", text: body, admin });
  }

  const member = await edge("get_member", { telegram_user_id: userId }).catch(() => null);
  if (!member) {
    return say(chatId,
      "Cześć! Tu <b>QASUPPORT Społeczność</b>.\n\n" +
      `Żeby dołączyć do grupy: zaloguj się w portalu na <a href="${SITE_URL}/#portal">jembezpiecznie.com</a> (albo załóż darmowe konto) i kliknij „Dołącz do grupy na Telegramie”. Sprawdzę twój pakiet i wpuszczę cię do właściwych grup.`);
  }

  if (member.state === "await_nick" && !cmd) {
    try {
      const updated = await edge("set_nickname", { telegram_user_id: userId, nickname: text });
      return sendInvites(chatId, { ...updated, tier: member.tier });
    } catch (e) {
      return say(chatId, e.status === 409 ? "Ten nick jest już zajęty. Wybierz inny." : "Nick musi mieć 2–10 znaków: litery, cyfry, spacja, kropka lub myślnik. Spróbuj jeszcze raz.");
    }
  }

  if (cmd === "/nick") {
    const nick = args.join(" ");
    try {
      const updated = await edge("set_nickname", { telegram_user_id: userId, nickname: nick });
      for (const c of member.joined_chats || []) await applyTag(c, userId, member.tier, updated.nickname);
      return say(chatId, `Nowy nick: <b>${esc(updated.nickname)}</b>. Tag w grupach: <b>${esc(memberTag(member.tier, updated.nickname))}</b>.`);
    } catch (e) {
      return say(chatId, e.status === 409 ? "Ten nick jest już zajęty." : "Użycie: /nick NowyNick (2–10 znaków).");
    }
  }

  if (cmd === "/grupy" || cmd === "/status" || cmd === "/start") return sendInvites(chatId, member);

  return say(chatId,
    "Komendy:\n/grupy – linki do twoich grup\n/status – twój pakiet i tag\n/nick NowyNick – zmiana nicku\n/etykieta – analiza etykiety ze zdjęcia (albo po prostu wyślij zdjęcie składu)\n/zgloszenie opis – zgłoś problem z produktem na rynku\n/wycofanie treść lub link – przekaż komunikat o wycofaniu\n\n" +
    `Zmiana pakietu: portal na <a href="${SITE_URL}/#portal">jembezpiecznie.com</a>. Po zakupie wpisz /grupy.`);
}

async function onJoinRequest(req) {
  const chatId = req.chat.id, userId = req.from.id;
  const groups = await edge("list_groups");
  const group = groups.find((g) => Number(g.telegram_chat_id) === Number(chatId));
  const member = await edge("get_member", { telegram_user_id: userId }).catch(() => null);
  const dm = req.user_chat_id || userId;
  if (!group) return;
  if (!member || !member.nickname || rank(member.tier) < rank(group.tier)) {
    await tg("declineChatJoinRequest", { chat_id: chatId, user_id: userId }).catch(() => {});
    return say(dm, member
      ? `Grupa <b>${TIERS[group.tier].title}</b> jest dla pakietu ${TIERS[group.tier].label} i wyższych. Twój pakiet: ${TIERS[member.tier].label}. Zmienisz go w portalu na <a href="${SITE_URL}/#portal">jembezpiecznie.com</a>.`
      : `Najpierw połącz konto: portal na <a href="${SITE_URL}/#portal">jembezpiecznie.com</a> → „Dołącz do grupy na Telegramie”.`);
  }
  await tg("approveChatJoinRequest", { chat_id: chatId, user_id: userId });
  await applyTag(chatId, userId, member.tier, member.nickname);
  const joined = Array.from(new Set([...(member.joined_chats || []).map(Number), Number(chatId)]));
  await edge("set_joined", { telegram_user_id: userId, joined_chats: joined }).catch(() => {});
  const t = TIERS[member.tier];
  const thread = group.topics?.welcome;
  await say(chatId, `Witamy <b>${esc(member.nickname)}</b> ${t.dot} ${t.label} 👋`, thread ? { message_thread_id: thread } : {});
}

async function onGroupMessage(msg) {
  const text = String(msg.text || msg.caption || "").trim();
  if (!msg.from?.is_bot && msg.message_thread_id && text.length >= 25 && !text.startsWith("/")) {
    const free = (await edge("list_groups")).find((g) => g.tier === "regular" && Number(g.telegram_chat_id) === Number(msg.chat.id));
    if (free && Number(free.topics?.alerts) === Number(msg.message_thread_id) && (await isAdmin(msg.from.id))) {
      return submitReport({ msg, kind: "recall", text, admin: true });
    }
  }
  const m = text.match(/^\/ustaw(?:@\w+)?\s+(free|regular|basic|pro|vip)$/i);
  if (!m) return;
  if (!(await isAdmin(msg.from.id))) return;
  const tier = m[1].toLowerCase() === "free" ? "regular" : m[1].toLowerCase();
  return setupGroup(msg, tier);
}

// ---------------- codzienne sprzątanie ----------------
async function sweep() {
  const groups = (await edge("list_groups")).filter((g) => g.telegram_chat_id);
  const members = await edge("list_members_for_sweep");
  let removed = 0, retagged = 0;
  for (const m of members) {
    const joined = [];
    for (const g of groups) {
      let status = "left";
      try { status = (await tg("getChatMember", { chat_id: g.telegram_chat_id, user_id: m.telegram_user_id })).status; } catch { /* brak */ }
      if (!["member", "restricted"].includes(status)) { if (["administrator", "creator"].includes(status)) joined.push(Number(g.telegram_chat_id)); continue; }
      if (rank(g.tier) > rank(m.tier)) {
        await tg("banChatMember", { chat_id: g.telegram_chat_id, user_id: m.telegram_user_id, until_date: Math.floor(Date.now() / 1000) + 60 }).catch(() => {});
        await tg("unbanChatMember", { chat_id: g.telegram_chat_id, user_id: m.telegram_user_id, only_if_banned: true }).catch(() => {});
        removed++;
      } else {
        joined.push(Number(g.telegram_chat_id));
        if (m.previous_tier !== m.tier) { await applyTag(g.telegram_chat_id, m.telegram_user_id, m.tier, m.nickname); retagged++; }
      }
    }
    await edge("set_joined", { telegram_user_id: m.telegram_user_id, joined_chats: joined }).catch(() => {});
    if (m.previous_tier !== m.tier) {
      const t = TIERS[m.tier];
      await say(m.telegram_user_id, rank(m.tier) > rank(m.previous_tier)
        ? `Twój pakiet to teraz ${t.dot} <b>${t.label}</b>. Wpisz /grupy, żeby dołączyć do nowych grup.`
        : `Twój pakiet zmienił się na ${t.dot} <b>${t.label}</b>. Dostęp do grup wyższych pakietów został zamknięty. Przedłużysz go w portalu na ${SITE_URL}.`);
    }
  }
  return { checked: members.length, removed, retagged };
}

// ---------------- handler ----------------
export async function communityHandler(req, res) {
  cors(req, res);
  if (req.method === "OPTIONS") return res.status(204).end();
  const mode = String(req.query?.mode || "");
  if (!token()) return res.status(503).json({ ok: false, error: "MT_SOCIAL_BOT_TOKEN is not configured" });

  // Powiadomienie z funkcji ig-replies (nowy komentarz na Instagramie i odpowiedź bota) → administratorzy w bocie.
  if (mode === "ig_notify") {
    if (req.method !== "POST") return res.status(405).json({ ok: false });
    const sup = String(req.headers["x-bot-secret"] || ""), exp = igSecret();
    if (!exp || sup.length !== exp.length || !crypto.timingSafeEqual(Buffer.from(sup), Buffer.from(exp))) return res.status(401).json({ ok: false });
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 20) : [];
    for (const it of items) await igNotify(it);
    return res.status(200).json({ ok: true, sent: items.length });
  }

  // Asystent na stronie: odpowiedź z serwera, gdy telefon jest wyłączony.
  if (mode === "chat") {
    if (req.method !== "POST") return res.status(405).json({ ok: false });
    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
    const now = Date.now(), hits = (CHAT_HITS.get(ip) || []).filter((t) => now - t < 3600e3);
    if (hits.length >= 20) return res.status(429).json({ ok: false, error: "Limit pytań na godzinę został wykorzystany. Spróbuj później." });
    hits.push(now); CHAT_HITS.set(ip, hits);
    const b = req.body || {};
    const message = String(b.message || "").trim().slice(0, 1500);
    if (message.length < 2) return res.status(400).json({ ok: false, error: "Napisz pytanie." });
    const history = (Array.isArray(b.history) ? b.history : []).slice(-6)
      .map((m) => `${m?.role === "assistant" ? "Asystent" : "Użytkownik"}: ${String(m?.content || "").slice(0, 800)}`).join("\n");
    try {
      return res.status(200).json({ ok: true, reply: await chatAnswer(message, history, reqLang(req)), engine: "cloud" });
    } catch (e) { return res.status(503).json({ ok: false, error: "Asystent jest chwilowo niedostępny. Spróbuj ponownie za chwilę." }); }
  }

  // Analiza etykiety ze zdjęcia (strona jembezpiecznie.com, zakładka Asystent).
  // Gość: 1 analiza na adres IP. Zalogowany: limit miesięczny wg pakietu (LABEL_LIMITS).
  if (mode === "label_quota" || mode === "label") {
    if (req.method !== "POST") return res.status(405).json({ ok: false });
    let q;
    try { q = await labelSubject(req); } catch { return res.status(503).json({ ok: false, error: "Nie udało się sprawdzić limitu. Spróbuj za chwilę." }); }
    if (mode === "label_quota") {
      const u = await edge("label_usage", { subject: q.subject, period: q.period }).catch(() => null);
      if (!u) return res.status(503).json({ ok: false, error: "Nie udało się sprawdzić limitu." });
      return res.status(200).json({ ok: true, quota: quotaOut(q, u.used), limits: LABEL_LIMITS });
    }
    const b = req.body || {};
    const image = String(b.image || "");
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]{2000,}$/.test(image)) return res.status(400).json({ ok: false, error: "Dodaj zdjęcie etykiety (JPG, PNG lub WEBP)." });
    if (image.length > 4.2e6) return res.status(413).json({ ok: false, error: "Zdjęcie jest za duże. Spróbuj mniejszego." });
    const c = await edge("label_consume", { subject: q.subject, period: q.period, limit: q.limit }).catch(() => null);
    if (!c) return res.status(503).json({ ok: false, error: "Nie udało się sprawdzić limitu. Spróbuj za chwilę." });
    if (!c.allowed) return res.status(403).json({ ok: false, limited: true, error: limitMessage(q), quota: quotaOut(q, c.used), limits: LABEL_LIMITS });
    try {
      const a = await analyzeLabel({ image, note: String(b.note || "").slice(0, 500), lang: reqLang(req) });
      delete a.model;
      return res.status(200).json({ ok: true, analysis: a, quota: quotaOut(q, c.used) });
    } catch (e) {
      console.error("label", e.message);
      await edge("label_release", { subject: q.subject, period: q.period }).catch(() => {});
      return res.status(503).json({ ok: false, error: "Analiza jest chwilowo niedostępna. Spróbuj ponownie za chwilę. Limit nie został zużyty." });
    }
  }

  // Newsletter Jem Bezpiecznie: zapis z formularza na stronie (ze zgodą RODO) i wypisanie z linku.
  if (mode === "newsletter") {
    if (req.method !== "POST") return res.status(405).json({ ok: false });
    const b = req.body || {};
    if (b.website) return res.status(200).json({ ok: true });            // pułapka na automaty
    if (b.consent !== true) return res.status(400).json({ ok: false, error: "Zaznacz zgodę na otrzymywanie newslettera." });
    const email = String(b.email || "").trim();
    if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(email)) return res.status(400).json({ ok: false, error: "Podaj prawidłowy adres e-mail." });
    try {
      const r = await edge("newsletter_subscribe", { email, source: reqLang(req) === "en" ? "jembezpiecznie.com/en" : "jembezpiecznie.com", consent_text: reqLang(req) === "en" ? NEWSLETTER_CONSENT_EN : NEWSLETTER_CONSENT });
      if (r.created) for (const a of await edge("list_admins").catch(() => [])) await say(a, `📬 Nowy zapis do newslettera Jem Bezpiecznie. Łącznie zapisanych: ${r.total}.`, { disable_notification: true });
      return res.status(200).json({ ok: true });
    } catch (e) { return res.status(e.status === 400 ? 400 : 500).json({ ok: false, error: e.status === 400 ? "Podaj prawidłowy adres e-mail." : "Nie udało się zapisać adresu. Spróbuj ponownie za chwilę." }); }
  }
  if (mode === "feedback") {
    if (req.method !== "POST") return res.status(405).json({ ok: false });
    const b = req.body || {};
    if (b.website) return res.status(200).json({ ok: true });
    const a = b.answers && typeof b.answers === "object" ? b.answers : {};
    if (JSON.stringify(a).length > 40000) return res.status(413).json({ ok: false, error: "Odpowiedzi są za długie." });
    const filled = Object.values(a).filter((v) => v !== "" && v !== null && v !== false).length;
    if (!filled) return res.status(400).json({ ok: false, error: "Formularz jest pusty." });
    const k = String(b.k || "").replace(/[^\w-]/g, "").slice(0, 40);
    const text = feedbackText(k, a);
    let delivered = 0;
    try { for (const adm of await edge("list_admins").catch(() => [])) { for (let i = 0; i < text.length; i += 3500) await say(adm, text.slice(i, i + 3500)); delivered++; } } catch (e) { console.error("feedback_tg", e?.message || e); }
    try {
      if (process.env.NEWSLETTER_SMTP_PASS) {
        const from = process.env.NEWSLETTER_SMTP_USER || "JemBezpiecznie@yahoo.com";
        await nodemailer.createTransport({ host: process.env.NEWSLETTER_SMTP_HOST || "smtp.mail.yahoo.com", port: Number(process.env.NEWSLETTER_SMTP_PORT || 465), secure: true, auth: { user: from, pass: process.env.NEWSLETTER_SMTP_PASS } })
          .sendMail({ from: `"Jem Bezpiecznie" <${from}>`, to: from, subject: `Ocena testera${k ? ` ${k}` : ""} – Jem Bezpiecznie`, text: text + "\n\n" + JSON.stringify(a, null, 1) });
        delivered++;
      }
    } catch (e) { console.error("feedback_mail", e?.message || e); }
    // Zapis w bazie, gdy tabela jb_feedback istnieje (tylko dopisywanie).
    try { const K = "sb_publishable_4pWh6yauXpFbcTquaEvcsw_BAsUTu1Q"; await fetch("https://ixivedtgqgryawxsxnqd.supabase.co/rest/v1/jb_feedback", { method: "POST", headers: { apikey: K, Authorization: `Bearer ${K}`, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ tester_key: k || null, answers: a, nps: Number.isInteger(a.nps) ? a.nps : null }) }); } catch {}
    return delivered ? res.status(200).json({ ok: true }) : res.status(503).json({ ok: false, error: "Nie udało się teraz przekazać oceny." });
  }
  // Zgłoszenie z listu do firmy: zgody osobno na e-mail i telefon; zapis zgody (treść, data) idzie na skrzynkę i do administratorów.
  if (mode === "invite") {
    if (req.method !== "POST") return res.status(405).json({ ok: false });
    const b = req.body || {};
    if (b.website) return res.status(200).json({ ok: true });            // pułapka na automaty
    const clip = (v, n) => String(v || "").replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, n);
    const d = { firma: clip(b.firma, 160), osoba: clip(b.osoba, 120), stanowisko: clip(b.stanowisko, 120), email: clip(b.email, 200), telefon: clip(b.telefon, 30), termin: clip(b.termin, 200), kod: clip(b.kod, 20).replace(/[^\w-]/g, "") };
    const okMail = b.zgoda_email === true, okTel = b.zgoda_telefon === true;
    if (!d.firma || !d.osoba) return res.status(400).json({ ok: false, error: "Podaj nazwę firmy oraz imię i nazwisko." });
    if (!okMail && !okTel) return res.status(400).json({ ok: false, error: "Zaznacz zgodę na co najmniej jeden sposób kontaktu." });
    if (okMail && !/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(d.email)) return res.status(400).json({ ok: false, error: "Podaj prawidłowy adres e-mail." });
    if (okTel && d.telefon.replace(/\D/g, "").length < 9) return res.status(400).json({ ok: false, error: "Podaj prawidłowy numer telefonu." });
    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
    const now = Date.now(), hits = (INVITE_HITS.get(ip) || []).filter((t) => now - t < 3600e3);
    if (hits.length >= 5) return res.status(429).json({ ok: false, error: "Zbyt wiele zgłoszeń. Spróbuj ponownie za godzinę." });
    hits.push(now); INVITE_HITS.set(ip, hits);
    const when = new Date(now).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" });
    const text = [`✉️ Odpowiedź na list: ${d.firma}`, `Osoba: ${d.osoba}${d.stanowisko ? `, ${d.stanowisko}` : ""}`,
      okMail ? `E-mail: ${d.email}` : "", okTel ? `Telefon: ${d.telefon}` : "", d.termin ? `Dogodny termin: ${d.termin}` : "", d.kod ? `Kod z listu: ${d.kod}` : "", "",
      `Zgoda na e-mail: ${okMail ? "TAK" : "NIE"}${okMail ? ` – „${INVITE_CONSENTS.email}”` : ""}`,
      `Zgoda na telefon: ${okTel ? "TAK" : "NIE"}${okTel ? ` – „${INVITE_CONSENTS.phone}”` : ""}`,
      `Data zgody: ${when} (strona /zaproszenie/)`].filter((l, i) => l || i === 6).join("\n");
    // Dowód zgody trafia do bazy (tabela qa_invite_consents, tylko dopisywanie). Mail i bot to powiadomienia; gdy baza nie odpowie, wystarczy mail.
    let saved = false;
    try {
      const K = "sb_publishable_4pWh6yauXpFbcTquaEvcsw_BAsUTu1Q";
      const r = await fetch("https://ixivedtgqgryawxsxnqd.supabase.co/rest/v1/qa_invite_consents", { method: "POST", signal: AbortSignal.timeout(10000), headers: { apikey: K, Authorization: `Bearer ${K}`, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ kod: d.kod || null, firma: d.firma, osoba: d.osoba, stanowisko: d.stanowisko || null, email: okMail ? d.email : null, telefon: okTel ? d.telefon : null, termin: d.termin || null, zgoda_email: okMail ? INVITE_CONSENTS.email : null, zgoda_telefon: okTel ? INVITE_CONSENTS.phone : null }) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      saved = true;
    } catch (e) { console.error("invite_db", e?.message || e); }
    try { for (const adm of await edge("list_admins").catch(() => [])) await say(adm, esc(text).slice(0, 3900)); } catch (e) { console.error("invite_tg", e?.message || e); }
    try {
      if (!process.env.NEWSLETTER_SMTP_PASS) throw new Error("smtp_not_configured");
      const from = process.env.NEWSLETTER_SMTP_USER || "JemBezpiecznie@yahoo.com";
      await nodemailer.createTransport({ host: process.env.NEWSLETTER_SMTP_HOST || "smtp.mail.yahoo.com", port: Number(process.env.NEWSLETTER_SMTP_PORT || 465), secure: true, connectionTimeout: 10000, auth: { user: from, pass: process.env.NEWSLETTER_SMTP_PASS } })
        .sendMail({ from: `"QA Support" <${from}>`, to: from, ...(okMail ? { replyTo: d.email } : {}), subject: `Zgoda na kontakt – ${d.firma}`, text });
      saved = true;
    } catch (e) { console.error("invite_mail", e?.message || e); }
    if (!saved) return res.status(503).json({ ok: false, error: "Nie udało się teraz wysłać zgłoszenia. Napisz na JemBezpiecznie@yahoo.com." });
    return res.status(200).json({ ok: true });
  }
  if (mode === "unsubscribe") {
    let done = false;
    try { done = (await edge("newsletter_unsubscribe", { token: String(req.query?.t || "") })).done; } catch { done = false; }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).end(`<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Newsletter Jem Bezpiecznie</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#070a22;color:#eef1ff;font:17px/1.6 system-ui,sans-serif"><main style="max-width:520px;padding:32px;text-align:center"><h1 style="font-weight:600">${done ? "Wypisano z newslettera" : "Link jest nieaktualny"}</h1><p>${done ? "Nie będziemy już wysyłać newslettera na ten adres. Możesz zapisać się ponownie w każdej chwili." : "Ten link do wypisania jest nieprawidłowy albo został już użyty."}</p><p><a style="color:#4ff0e0" href="${SITE_URL}">Wróć na jembezpiecznie.com</a></p></main></body></html>`);
  }

  // Publiczny kanał raportów dla strony jembezpiecznie.com (tylko opublikowane, bez danych zgłaszających).
  if (mode === "recalls") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    // Bez cache na brzegu CDN, żeby każde wejście na stronę trafiło do licznika (przeglądarka trzyma 60 s).
    res.setHeader("Cache-Control", "public, max-age=60");
    await countSiteVisit(req);
    try {
      const rows = await edge("reports_published", { limit: 30 });
      const day = (d) => { const m = String(d.date || "").match(/(\d{2})\.(\d{2})\.(\d{4})/); return m ? `${m[3]}${m[2]}${m[1]}` : ""; };
      const limit = Math.min(30, Math.max(1, Number(req.query?.limit) || 12));
      // Najnowsza data komunikatu na górze (nie kolejność wpisania do bazy).
      let items = rows.map((r) => { const { fixed, agent, ...d } = r.data || {}; return { id: r.id, ...d, kind: r.kind, published_at: r.published_at }; }).filter((d) => d.title)
        .sort((a, b) => day(b).localeCompare(day(a)) || String(b.published_at).localeCompare(String(a.published_at))).slice(0, limit);
      if (reqLang(req) === "en") items = await recallsInEnglish(items).catch(() => items);
      return res.status(200).json({ ok: true, items });
    } catch (e) { return res.status(200).json({ ok: false, items: [] }); }
  }

  try {
    if (mode === "status" || mode === "link") {
      if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });
      const identity = await resolveQualityIdentity(req);
      if (!identity?.telegramUserId) return res.status(401).json({ ok: false, error: "Zaloguj się do QASUPPORT." });
      const data = await edge(mode === "link" ? "create_link_token" : "member_status", { web_user_id: identity.telegramUserId });
      const out = { ok: true, email: identity.email || null, tier: data.tier, label: TIERS[data.tier].label, period_end: data.period_end,
        nickname: data.member?.nickname || null, groups_joined: (data.member?.joined_chats || []).length };
      if (mode === "link") out.url = `https://t.me/${BOT_USERNAME}?start=${data.token}`;
      return res.status(200).json(out);
    }

    if (mode === "webhook") {
      if (req.headers["x-telegram-bot-api-secret-token"] !== sha(token()).slice(0, 64)) return res.status(401).json({ ok: false });
      const u = req.body || {};
      if (u.message?.chat?.type === "private") await onPrivate(u.message);
      else if (u.message && ["group", "supergroup"].includes(u.message.chat?.type)) await onGroupMessage(u.message);
      else if (u.chat_join_request) await onJoinRequest(u.chat_join_request);
      else if (u.callback_query) await onCallback(u.callback_query);
      return res.status(200).json({ ok: true });
    }

    if (mode === "sweep") {
      const secret = process.env.CRON_SECRET;
      const okCron = secret ? req.headers.authorization === `Bearer ${secret}` : /vercel-cron/i.test(req.headers["user-agent"] || "");
      if (!okCron) return res.status(401).json({ ok: false });
      return res.status(200).json({ ok: true, ...(await sweep()) });
    }

    if (mode === "newsletter_test") {
      if (req.headers["x-daily-secret"] !== sha(token())) return res.status(401).json({ ok: false });
      const to = String(req.query?.to || "");
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(to)) return res.status(400).json({ ok: false, error: "bad address" });
      const reports = await edge("reports_published", { limit: 30 }).catch(() => []);
      const issue = await composeIssue(await collectSources({ reports }));
      const dateLabel = new Date().toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });
      return res.status(200).json({ ok: true, subject: issue.subject, ...(await sendTest(issue, to, { dateLabel })) });
    }

    if (mode === "newsletter_run" || mode === "newsletter_preview") {
      if (req.headers["x-daily-secret"] !== sha(token())) return res.status(401).json({ ok: false });
      const out = await runNewsletter({ send: mode === "newsletter_run" });
      if (mode === "newsletter_preview") { res.setHeader("Content-Type", "text/html; charset=utf-8"); return res.status(200).end(out.html + `<!-- sources: ${JSON.stringify({ gis: out.src.gis.length, newActs: out.src.law.newActs.length, upcoming: out.src.law.upcoming.length, ours: out.src.ours.length, lawSource: out.src.law.sourceOk })} -->`); }
      return res.status(200).json(out);
    }

    if (mode === "daily") {
      const tier = String(req.query?.tier || "");
      if (tier) {
        if (req.headers["x-daily-secret"] !== sha(token())) return res.status(401).json({ ok: false });
        return res.status(200).json({ ok: true, ...(await runDaily(tier)) });
      }
      const secret = process.env.CRON_SECRET;
      const okCron = secret ? req.headers.authorization === `Bearer ${secret}` : /vercel-cron/i.test(req.headers["user-agent"] || "");
      if (!okCron) return res.status(401).json({ ok: false });
      // osobne wywołanie na każdą grupę, żeby każda miała pełny limit czasu
      const calls = Object.keys(TIERS).map((t) => fetch(`${WEBHOOK_BASE}/api/telegram?channel=community&mode=daily&tier=${t}`, {
        headers: { "x-daily-secret": sha(token()) }, signal: AbortSignal.timeout(58000)
      }).then((r) => r.json()).catch((e) => ({ tier: t, error: e.message })));
      // newsletter: wtorek (2) i piątek (5)
      if ([2, 5].includes(new Date().getUTCDay())) calls.push(fetch(`${WEBHOOK_BASE}/api/telegram?channel=community&mode=newsletter_run`, {
        headers: { "x-daily-secret": sha(token()) }, signal: AbortSignal.timeout(58000)
      }).then((r) => r.json()).catch((e) => ({ newsletter: true, error: e.message })));
      return res.status(200).json({ ok: true, results: await Promise.all(calls) });
    }

    if (mode === "setup") {
      const boot = await fetch(EDGE_URL, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "bootstrap", bot_token: token(), rotate: true }) }).then((r) => r.json()).catch((e) => ({ ok: false, error: e.message }));
      const hook = await tg("setWebhook", {
        url: `${WEBHOOK_BASE}/api/telegram?channel=community&mode=webhook`, secret_token: sha(token()).slice(0, 64),
        allowed_updates: ["message", "chat_join_request", "callback_query"], drop_pending_updates: false
      });
      await tg("setMyCommands", { commands: [
        { command: "grupy", description: "Linki do twoich grup" },
        { command: "status", description: "Twój pakiet i tag" },
        { command: "nick", description: "Zmiana nicku" },
        { command: "etykieta", description: "Analiza etykiety ze zdjęcia" },
        { command: "zgloszenie", description: "Zgłoś problem z produktem na rynku" },
        { command: "wycofanie", description: "Przekaż komunikat o wycofaniu" }
      ] });
      await tg("setMyDescription", { description: "QASUPPORT Społeczność i Jem Bezpiecznie. Po połączeniu konta w portalu jembezpiecznie.com sprawdzamy pakiet (FREE, BASIC, PRO, VIP), nadajemy nick i tag oraz dajemy dostęp do grup twojego pakietu. Wyślij zdjęcie etykiety, a sprawdzimy skład, alergeny i dodatki. Komendy: /grupy, /status, /nick, /etykieta, /zgloszenie, /wycofanie." }).catch(() => {});
      return res.status(200).json({ ok: true, database: boot.ok ? "ok" : boot.error, webhook: hook });
    }

    return res.status(400).json({ ok: false, error: "Unknown mode" });
  } catch (e) {
    console.error("community", mode, e.message);
    return res.status(mode === "webhook" ? 200 : 500).json({ ok: false, error: e.message });
  }
}


// Niewidoczny licznik odwiedzin jembezpiecznie.com: strona przy każdym wejściu pobiera /api/community?mode=recalls.
// Zapisujemy tylko: stronę, ścieżkę z nagłówka Referer i czas. Bez IP, bez ciasteczek, bez identyfikatorów.
const PV_URL = "https://ixivedtgqgryawxsxnqd.supabase.co/rest/v1/jb_pageviews";
const PV_KEY = "sb_publishable_4pWh6yauXpFbcTquaEvcsw_BAsUTu1Q";
async function countSiteVisit(req) {
  try {
    const ref = String(req.headers?.referer || req.headers?.origin || "");
    let u; try { u = new URL(ref); } catch { return; }
    if (!/(^|\.)jembezpiecznie\.com$/i.test(u.hostname) || u.hostname.startsWith("qasupport.") || u.hostname.startsWith("app.")) return;
    if (/bot|crawl|spider|preview|headless/i.test(String(req.headers?.["user-agent"] || ""))) return;
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1500);
    await fetch(PV_URL, { method: "POST", signal: ctl.signal, headers: { apikey: PV_KEY, Authorization: `Bearer ${PV_KEY}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ site: "www", path: (u.pathname || "/").slice(0, 200), referrer_host: null }) }).catch(() => {});
    clearTimeout(t);
  } catch {}
}
