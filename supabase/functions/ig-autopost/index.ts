// ig-autopost: automatyczne publikowanie na Instagramie @jem_bezpiecznie (Windsor.ai i Graph API), bez Railway.
// Uruchamia go pg_cron. Tryby (body.mode):
//   plan     – post albo rolka dnia z planu 30-dniowego (qasupport.jembezpiecznie.com/ig/plan.json) + relacja
//   recall   – nowe wycofanie od razu, gdy wystąpi (cron co 15 min): post w siatce + relacja (pionowy film
//              z lektorem albo karta) oraz relacja strony na Facebooku (post na FB publikuje fb-autopost)
//   carousel – karuzela 3 grafik z planu (Graph API, aplikacja Meta JB Social)
//   dry      – pokaż, co by zostało opublikowane, bez publikowania
// Każdy post i rolka dostaje opis pod zasięgi (hak, CTA, link, 5 trafnych hashtagów) – caption.ts.
// Autoryzacja: nagłówek x-autopost-key = sha256(klucza Windsor z Vault). Autor: MT
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { planCaption, recallCaption } from "./caption.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ACCOUNT = "17841452533483595"; // jem_bezpiecznie
const PLAN_URL = "https://qasupport.jembezpiecznie.com/ig/plan.json";
// Zapasowy adres planu (ten sam projekt Vercel) – gdy domena jembezpiecznie.com nie działa.
const PLAN_FALLBACK = "https://supermarioofbot-iron-war.vercel.app/ig/plan.json";
const NOTIFY_API = "https://qasupport.jembezpiecznie.com/api/community?mode=ig_notify";
async function getPlan() {
  let last: unknown = null;
  for (const u of [PLAN_URL, PLAN_FALLBACK]) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
      if (r.ok) return await r.json();
      last = new Error(`plan ${new URL(u).host}: HTTP ${r.status}`);
    } catch (e) { last = e; }
  }
  throw last instanceof Error ? last : new Error("plan niedostępny");
}
const MAX_RECALLS = 6;
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json" } });

async function sha256Hex(v: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
  return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// --- minimalny klient MCP Windsor.ai (Streamable HTTP, odpowiedzi SSE) ---
async function mcp(key: string, session: string | null, body: unknown) {
  const headers: Record<string, string> = { authorization: `Bearer ${key}`, "content-type": "application/json", accept: "application/json, text/event-stream" };
  if (session) headers["mcp-session-id"] = session;
  const r = await fetch("https://mcp.windsor.ai/", { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(120000) });
  const text = await r.text();
  const sid = r.headers.get("mcp-session-id") || session;
  const msgs = text.split("\n").filter((l) => l.startsWith("data:")).map((l) => { try { return JSON.parse(l.slice(5)); } catch { return null; } }).filter(Boolean);
  if (!msgs.length && text.trim().startsWith("{")) msgs.push(JSON.parse(text));
  if (!r.ok) throw new Error(`windsor http ${r.status}: ${text.slice(0, 300)}`);
  return { sid, msg: msgs.find((m: any) => m.id !== undefined) };
}
async function windsorAction(key: string, action: string, params: Record<string, unknown>) {
  const init = await mcp(key, null, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "ig-autopost", version: "1" } } });
  await mcp(key, init.sid, { jsonrpc: "2.0", method: "notifications/initialized" }).catch(() => {});
  const res = await mcp(key, init.sid, { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "execute_action", arguments: { connector: "instagram", account: ACCOUNT, action, params } } });
  const m: any = res.msg;
  if (!m) throw new Error("windsor: brak odpowiedzi");
  if (m.error) throw new Error("windsor: " + JSON.stringify(m.error).slice(0, 400));
  const text = (m.result?.content || []).map((c: any) => c.text || "").join("\n");
  if (m.result?.isError) throw new Error("windsor: " + text.slice(0, 400));
  // Windsor potrafi zwrócić błąd jako zwykły tekst – wtedy to NIE jest publikacja.
  if (/error calling tool|write action failed|error validating access token|session has been invalidated|reads are paused|not your real numbers/i.test(text)) throw new Error("windsor: " + text.slice(0, 400));
  return text.slice(0, 1500);
}

// --- Graph API (token systemowy aplikacji Meta JB Social z platform_config.ig_token) ---
const GRAPH_FB = "https://graph.facebook.com/v23.0";
async function graphToken() {
  const { data } = await db.from("platform_config").select("value").eq("key", "ig_token").maybeSingle();
  const t = (data?.value as any)?.token as string | undefined;
  if (!t) throw new Error("brak tokenu Graph (ig_token)");
  return t;
}
async function gPost(tok: string, path: string, params: Record<string, unknown>) {
  const r = await fetch(`${GRAPH_FB}/${path}`, { method: "POST", headers: { authorization: `Bearer ${tok}`, "content-type": "application/json" }, body: JSON.stringify(params), signal: AbortSignal.timeout(60000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("graph: " + (d?.error?.message || r.status));
  return d;
}
async function gReady(tok: string, id: string, tries = 15) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(`${GRAPH_FB}/${id}?fields=status_code`, { headers: { authorization: `Bearer ${tok}` }, signal: AbortSignal.timeout(15000) });
    const d = await r.json().catch(() => ({}));
    if (d.status_code === "FINISHED") return;
    if (d.status_code === "ERROR" || d.status_code === "EXPIRED") throw new Error(`graph: kontener ${d.status_code}`);
    await new Promise((res) => setTimeout(res, 3000));
  }
  throw new Error("graph: kontener nie jest gotowy");
}

// Dziennik z kluczem idempotencji: każdy post najwyżej raz, także przy powtórce crona.
async function once(key: string, kind: string, request: unknown, run: () => Promise<string>) {
  const { error } = await db.from("ig_autopost_log").insert({ key, kind, request, status: "started" });
  if (error) return { key, skipped: "już było" };
  try {
    const result = await run();
    await db.from("ig_autopost_log").update({ status: "published", result: { text: result }, updated_at: new Date().toISOString() }).eq("key", key);
    return { key, published: true };
  } catch (e) {
    // błąd: usuwamy wpis, żeby następny przebieg spróbował ponownie
    await db.from("ig_autopost_log").delete().eq("key", key);
    await db.from("ig_autopost_log").upsert({ key: `error:${key}:${Date.now()}`, kind: "error", request, status: "error", result: { error: String((e as Error).message) } });
    return { key, error: String((e as Error).message).slice(0, 300) };
  }
}

const warsawDate = () => new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Warsaw" })).toISOString().slice(0, 10);

async function planPost(dry: boolean) {
  const plan = await getPlan();
  const today = warsawDate();
  if ((plan.skip_dates || []).includes(today)) return { skipped: "dzień pominięty w planie" };
  const days = Math.floor((Date.parse(today) - Date.parse(plan.start)) / 864e5);
  const day = ((days % plan.cycle) + plan.cycle) % plan.cycle + 1;
  const p = (plan.posts || []).find((x: any) => x.day === day);
  if (!p) return { skipped: `brak posta na dzień ${day}` };
  const caption = planCaption(p.caption, p.type === "reel" ? "reel" : "image");
  const feed = p.type === "reel"
    ? { action: "create_video_post", params: { video_url: p.video_url, caption, share_to_feed: true } }
    : { action: "create_image_post", params: { image_url: p.image_url, caption } };
  if (dry) return { day, feed, story: p.story_image_url || null };
  const key = (await db.rpc("ig_windsor_key")).data as string;
  const out = [await once(`plan:${today}:feed`, "plan", feed, () => windsorAction(key, feed.action, feed.params))];
  if (p.story_image_url) out.push(await once(`plan:${today}:story`, "story", { image_url: p.story_image_url }, () => windsorAction(key, "create_story", { image_url: p.story_image_url })));
  return { day, out };
}

// Karuzela: 3 kolejne grafiki z planu (przesunięte o 7 dni względem posta dnia, żeby się nie powtarzały).
async function carouselPost(dry: boolean) {
  const plan = await getPlan();
  const today = warsawDate();
  const imgs = (plan.posts || []).filter((x: any) => x.type === "image" && x.image_url);
  if (imgs.length < 2) return { skipped: "za mało grafik w planie" };
  const n = Math.floor((Date.parse(today) - Date.parse(plan.start)) / 864e5) + 7;
  const start = ((n % imgs.length) + imgs.length) % imgs.length;
  const pick = [0, 1, 2].map((i) => imgs[(start + i) % imgs.length]);
  const urls = [...new Set(pick.map((p: any) => p.image_url))].slice(0, 10);
  if (urls.length < 2) return { skipped: "za mało różnych grafik" };
  const caption = planCaption(String(pick[0].caption || ""), "image");
  if (dry) return { urls, caption };
  return once(`carousel:${today}`, "carousel", { urls }, async () => {
    const tok = await graphToken();
    const children: string[] = [];
    for (const url of urls) {
      const c = await gPost(tok, `${ACCOUNT}/media`, { image_url: url, is_carousel_item: true });
      await gReady(tok, c.id);
      children.push(c.id);
    }
    const box = await gPost(tok, `${ACCOUNT}/media`, { media_type: "CAROUSEL", children: children.join(","), caption });
    await gReady(tok, box.id);
    const pub = await gPost(tok, `${ACCOUNT}/media_publish`, { creation_id: box.id });
    return `Published carousel to Instagram account ${ACCOUNT}. Media id: ${pub.id}`;
  });
}

// Relacja na Instagramie: pionowy film z lektorem (jeśli jest), inaczej karta wycofania.
async function igStory(d: any) {
  const tok = await graphToken();
  const video = d.tt_video_vo || d.tt_video;
  const c = video
    ? await gPost(tok, `${ACCOUNT}/media`, { media_type: "STORIES", video_url: String(video).split("?")[0] })
    : await gPost(tok, `${ACCOUNT}/media`, { media_type: "STORIES", image_url: d.ig_image });
  await gReady(tok, c.id, video ? 40 : 15);
  const pub = await gPost(tok, `${ACCOUNT}/media_publish`, { creation_id: c.id });
  return `story ${video ? "video" : "image"} media id: ${pub.id}`;
}

// Facebook: strona z platform_config.fb_page { id, token } (token strony z aplikacji JB Social).
// Dopóki strony nie ma, kroki Facebooka są pomijane i dogonią się same po podłączeniu.
async function fbPage(): Promise<{ id: string; token: string } | null> {
  const { data } = await db.from("platform_config").select("value").eq("key", "fb_page").maybeSingle();
  const v = data?.value as any;
  return v?.id && v?.token ? { id: String(v.id), token: String(v.token) } : null;
}
async function fbStory(page: { id: string; token: string }, d: any) {
  const photo = await gPost(page.token, `${page.id}/photos`, { url: d.ig_image, published: false });
  const r = await gPost(page.token, `${page.id}/photo_stories`, { photo_id: photo.id });
  return `fb story ${r.post_id || r.id || "ok"}`;
}

async function notify(items: unknown[]) {
  const { data: cfg } = await db.from("platform_config").select("value").eq("key", "bot_auth").maybeSingle();
  const bs = cfg?.value?.secret_hash;
  if (!bs || !items.length) return;
  await fetch(NOTIFY_API, { method: "POST", headers: { "content-type": "application/json", "x-bot-secret": bs }, body: JSON.stringify({ items }), signal: AbortSignal.timeout(20000) }).catch(() => {});
}

// Wycofania: każde nowe od razu (cron co 15 min). Dla każdego raportu z ostatnich 36 godzin dogrywa brakujące kroki:
// post IG, relacja IG, relacja FB. Klucze idempotencji: recall:<id>, recall:<id>:story, recall:<id>:fbstory.
async function recallPost(dry: boolean) {
  const today = warsawDate();
  const since = new Date(Date.now() - 36 * 3600e3).toISOString();
  const { data: reps } = await db.from("quality_market_reports").select("id,data,published_at").eq("status", "published").gte("published_at", since).order("published_at", { ascending: true }).limit(30);
  const { data: done } = await db.from("ig_autopost_log").select("key").like("key", "recall:%");
  const posted = new Set((done || []).map((x: any) => x.key));
  const page = await fbPage();
  const steps = page ? ["", ":story", ":fbstory"] : ["", ":story"];
  const todo = (reps || []).filter((r: any) => r.data?.ig_image && steps.some((s) => !posted.has(`recall:${r.id}${s}`)));
  if (!todo.length) return { skipped: "brak nowych wycofań" };
  if (dry) return { recalls: todo.map((r: any) => r.id) };
  const { count } = await db.from("ig_autopost_log").select("key", { count: "exact", head: true }).eq("kind", "recall").eq("status", "published").gte("created_at", today);
  let left = MAX_RECALLS - (count || 0);
  const key = (await db.rpc("ig_windsor_key")).data as string;
  const out: unknown[] = [];
  for (const r of todo) {
    const d = r.data;
    if (!posted.has(`recall:${r.id}`)) {
      if (left <= 0) { out.push({ id: r.id, skipped: "dzienny limit postów" }); continue; }
      const params = { image_url: d.ig_image, caption: recallCaption(d) };
      const res: any = await once(`recall:${r.id}`, "recall", params, () => windsorAction(key, "create_image_post", params));
      out.push(res);
      if (res.error) continue;
      left--;
      await notify([{ kind: "info", text: `🚨 Wycofanie opublikowane na Instagramie: ${String(d.title || "").slice(0, 120)}. Dodaj relację do Wyróżnionych „🚨 Wycofania GIS” (Profil → relacja → Wyróżnij).` }]);
    }
    out.push(await once(`recall:${r.id}:story`, "story", { recall: r.id }, () => igStory(d)));
    if (page) {
      out.push(await once(`recall:${r.id}:fbstory`, "fb_story", { recall: r.id }, () => fbStory(page, d)));
    }
  }
  return { out, facebook: page ? "podłączony" : "brak strony – pominięto" };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false }, 405);
  const key = (await db.rpc("ig_windsor_key")).data as string | null;
  if (!key || req.headers.get("x-autopost-key") !== (await sha256Hex(key))) return json({ ok: false, error: "unauthorized" }, 401);
  const body = await req.json().catch(() => ({}));
  const dry = body.dry === true;
  try {
    if (body.mode === "plan") return json({ ok: true, plan: await planPost(dry) });
    if (body.mode === "carousel") return json({ ok: true, carousel: await carouselPost(dry) });
    if (body.mode === "recall") return json({ ok: true, recall: await recallPost(dry) });
    return json({ ok: false, error: "mode" }, 400);
  } catch (e) { return json({ ok: false, error: String((e as Error).message).slice(0, 400) }, 500); }
});
