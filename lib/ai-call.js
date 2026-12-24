// Wspólne wywołanie modelu dla agentów społeczności (raporty, codzienne posty).
// Próbuje kolejnych modeli: przydatne na darmowym planie Vercel AI Gateway,
// gdzie część modeli zwraca 403 (RestrictedModelsError). Zapamiętuje działający model.
import { getVercelOidcToken } from "@vercel/oidc";

const GATEWAY_MODELS = [
  process.env.COMMUNITY_AI_MODEL,
  "google/gemini-2.5-flash",
  "openai/gpt-oss-120b",
  "deepseek/deepseek-v3.2",
  "minimax/minimax-m3",
  "openai/gpt-5.6-luna",
  "google/gemini-3-flash"
].filter(Boolean);
// Modele, które czytają obrazy (analiza zdjęcia etykiety).
const VISION_MODELS = [
  process.env.COMMUNITY_VISION_MODEL,
  "google/gemini-2.5-flash",
  "google/gemini-3-flash",
  "openai/gpt-5.6-luna"
].filter(Boolean);
let workingModel = null, workingVision = null;
const PAUSED = new Map();   // model → do kiedy go pomijać (brak dostępu: 6 h, chwilowy błąd lub limit: 1 min)

async function auth(vision = false, prefer = []) {
  const key = String(process.env.OPENAI_API_KEY || "").trim();
  if (key) return { url: "https://api.openai.com/v1/responses", token: key, models: [process.env.COMMUNITY_AI_MODEL_OPENAI || "gpt-5.6-luna"] };
  const gw = String(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || "").trim() || String(await getVercelOidcToken().catch(() => "") || "").trim();
  if (!gw) throw new Error("AI_UNAVAILABLE");
  const list = vision ? VISION_MODELS : [...new Set([...prefer, ...GATEWAY_MODELS])], last = vision ? workingVision : workingModel;
  // Zawsze wracamy do pierwszego (najlepszego) modelu z listy; pomijamy tylko te, które przed chwilą odmówiły.
  const free = list.filter((m) => !(PAUSED.get(m) > Date.now()));
  const models = free.length ? free : last ? [last, ...list.filter((m) => m !== last)] : list;
  return { url: "https://ai-gateway.vercel.sh/v1/responses", token: gw, models };
}

export function extractText(payload) {
  if (typeof payload?.output_text === "string" && payload.output_text) return payload.output_text;
  const out = [];
  for (const item of payload?.output || []) {
    if (item?.type !== "message") continue;
    for (const part of item.content || []) if (part?.type === "output_text" && part.text) out.push(part.text);
  }
  // Przy wyszukiwaniu w internecie model potrafi zwrócić kilka wiadomości (szkic, potem odpowiedź). Bierzemy ostatnią pełną.
  // Gdy ostatnia zaczyna się w środku zdania (np. „52 ustawy…”), to dalszy ciąg, a nie nowa wersja: wtedy łączymy całość.
  const last = out[out.length - 1] || "", whole = /^\s*[„"•*-]?\s*\p{Lu}/u.test(last);
  return (out.length > 1 && whole && last.trim().length >= 80 ? last : out.join(whole ? "\n" : "")).trim();
}
/** Adresy, które model rzeczywiście dostał z wyszukiwarki (przypisy url_citation i źródła wyszukiwania). */
export function searchUrls(payload) {
  const out = new Set();
  for (const item of payload?.output || []) {
    for (const part of item?.content || []) for (const a of part?.annotations || []) if (a?.url) out.add(a.url);
    for (const s of item?.action?.sources || []) if (s?.url) out.add(s.url);
  }
  return [...out];
}

// tools: opcjonalne (np. web_search); przy błędzie 400 ponawiamy bez narzędzi.
// images: opcjonalne obrazy (data URL lub https) – wtedy używamy tylko modeli, które czytają obrazy.
export async function aiText({ instructions, input, tools, images, prefer, timeoutMs = 45000 }) {
  const vision = Array.isArray(images) && images.length > 0;
  if (vision) input = [{ role: "user", content: [{ type: "input_text", text: String(input) }, ...images.map((image_url) => ({ type: "input_image", image_url }))] }];
  const a = await auth(vision, prefer);
  const deadline = Date.now() + timeoutMs;
  let lastErr = "AI error";
  for (const model of a.models) {
    const left = deadline - Date.now();
    if (left < 6000) break;
    const variants = tools ? [{ tools, tool_choice: "auto" }, {}] : [{}];
    for (const extra of variants) {
      let r, d;
      try {
        r = await fetch(a.url, { method: "POST", headers: { Authorization: `Bearer ${a.token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model, instructions, input, ...extra }), signal: AbortSignal.timeout(Math.max(5000, Math.min(deadline - Date.now(), prefer ? 17000 : Infinity))) });   // asystent: jeden wolny model nie zużywa całego czasu
        d = await r.json().catch(() => ({}));
      } catch (e) { lastErr = e.message; if (prefer) PAUSED.set(model, Date.now() + 60e3); break; }
      if (r.ok) { const text = extractText(d); if (text) { if (vision) workingVision = model; else workingModel = model; return { text, model, urls: searchUrls(d) }; } lastErr = "empty"; break; }
      lastErr = d?.error?.message || `HTTP ${r.status}`;
      if ([401, 403, 404].includes(r.status)) PAUSED.set(model, Date.now() + 6 * 3600e3); else if (r.status === 429 || r.status >= 500) PAUSED.set(model, Date.now() + 60e3);
      if (r.status === 400 && extra.tools) continue;   // spróbuj bez narzędzi
      break;                                            // 401/403/404/429/5xx: następny model
    }
  }
  throw new Error(lastErr);
}
