// recall-ingest: agent na telefonie (botnatel) publikuje wycofania GIS/RASFF na jembezpiecznie.com.
// Raporty trafiają do quality_market_reports (status published), skąd czytają je strona (mode=recalls),
// przegląd alertów w Telegramie, newsletter, ig-autopost (Instagram), fb-autopost i tiktok-autopost.
// Autoryzacja: nagłówek x-ingest-secret; w platform_config.recall_ingest_auth jest tylko jego sha256.
// Od 24.12.2026 każdy alert RASFF jest sprawdzany w źródle przed publikacją (rasff.ts), a co godzinę (cron
// recall_recheck, akcja "recheck", nagłówek x-autopost-key) sprawdzane są zmiany z ostatnich 30 dni.
// data.fixed = poprawki redakcji; agent ich nie nadpisuje. Autor: MT
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { gisFields, isPlaceholder, RASFF_API, RASFF_ID, rasffFacts, type RasffFacts } from "./rasff.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const FIELDS = ["date", "sev", "title", "what", "batch", "firm", "why", "todo"] as const;
const MAX = { date: 20, sev: 60, title: 200, what: 400, batch: 300, firm: 300, why: 600, todo: 400 } as Record<string, number>;
const NOTIFY_API = "https://qasupport.jembezpiecznie.com/api/community?mode=ig_notify";
// Tylko oficjalne źródła.
const OFFICIAL = /^https:\/\/(www\.gov\.pl\/web\/gis\/|webgate\.ec\.europa\.eu\/rasff-window\/)/;

async function sha256Hex(v: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
  return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function clean(item: any) {
  const src = String(item?.src || "");
  if (!OFFICIAL.test(src) || src.length > 500) return null;
  const d: Record<string, unknown> = { src, official: true, agent: "botnatel" };
  for (const f of FIELDS) d[f] = String(item?.[f] ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, MAX[f]);
  if (String(d.title).length < 8) return null;
  if (item?.source === "RASFF" || item?.source === "GIS") d.source = item.source;
  return d;
}
async function notify(text: string) {
  const { data: cfg } = await db.from("platform_config").select("value").eq("key", "bot_auth").maybeSingle();
  const bs = (cfg?.value as any)?.secret_hash;
  if (!bs) return;
  await fetch(NOTIFY_API, { method: "POST", headers: { "content-type": "application/json", "x-bot-secret": bs }, body: JSON.stringify({ items: [{ kind: "info", text }] }), signal: AbortSignal.timeout(20000) }).catch(() => {});
}
async function rasff(src: string): Promise<RasffFacts | null> {
  const id = src.match(RASFF_ID)?.[1];
  if (!id) return null;
  try {
    const r = await fetch(RASFF_API(id), { headers: { accept: "application/json" }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) return null;
    const n = await r.json();
    return Number(n?.id) === Number(id) ? rasffFacts(n) : null;
  } catch { return null; }
}
/** Dane końcowe: agent < fakty ze źródła < poprawki redakcji. */
function compose(d: Record<string, any>, facts: RasffFacts | null) {
  const base = facts ? { ...d, ...facts.fields, verified: { risk: facts.risk, updated: facts.updated } } : { ...d, ...(RASFF_ID.test(String(d.src)) ? {} : gisFields(d)) };
  return { ...base, ...(d.fixed || {}) } as Record<string, any>;
}
const same = (a: unknown, b: unknown) => { const k = (o: any): any => o && typeof o === "object" && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((x) => [x, k(o[x])])) : o; return JSON.stringify(k(a)) === JSON.stringify(k(b)); };

// Ponowna kontrola: zmiana ryzyka, odrzucenie na granicy, alerty czekające na potwierdzenie.
async function recheck(days: number) {
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const { data: rows } = await db.from("quality_market_reports").select("id,status,data,source_url,published_at").eq("kind", "recall").in("status", ["published", "pending_review"]).like("source_url", "%rasff-window%").gte("created_at", since).limit(60);
  const out: unknown[] = [];
  for (const r of rows || []) {
    const facts = await rasff(String(r.source_url));
    if (!facts) { out.push({ id: r.id, result: "brak odpowiedzi RASFF" }); continue; }
    const now = new Date().toISOString();
    if (facts.decision === "reject") {
      await db.from("quality_market_reports").update({ status: "rejected", error: facts.reason, updated_at: now }).eq("id", r.id);
      if (r.status === "published") await notify(`⚠️ Alert zdjęty ze strony: ${String(r.data?.title || "").slice(0, 120)}.\nPowód: ${facts.reason}.\nSprawdź, czy nie trzeba usunąć posta w mediach społecznościowych.`);
      out.push({ id: r.id, result: "rejected", reason: facts.reason }); continue;
    }
    const next = compose(r.data || {}, facts);
    if (r.status === "pending_review") {
      await db.from("quality_market_reports").update({ status: "published", error: null, data: next, published_at: now, updated_at: now }).eq("id", r.id);
      out.push({ id: r.id, result: "published" }); continue;
    }
    if (same(next, r.data)) { out.push({ id: r.id, result: "same" }); continue; }
    const before = r.data?.verified?.risk;
    await db.from("quality_market_reports").update({ data: next, updated_at: now }).eq("id", r.id);
    if (before && before !== facts.risk) await notify(`ℹ️ RASFF zmienił ocenę ryzyka: ${String(next.title || "").slice(0, 120)}.\nTeraz: ${String(next.sev || "")}. Strona i aplikacja są już poprawione.`);
    out.push({ id: r.id, result: "updated", risk: facts.risk });
  }
  return out;
}

// Pliki karty: obrazek (Instagram) i filmik 9:16 (TikTok), w wyglądzie karty ze strony.
const MEDIA: Record<string, { field: string; ext: string; type: string; max: number; magic: (b: Uint8Array) => boolean }> = {
  image: { field: "ig_image", ext: "jpg", type: "image/jpeg", max: 3_000_000, magic: (b) => b[0] === 0xff && b[1] === 0xd8 },
  video: { field: "tt_video", ext: "mp4", type: "video/mp4", max: 12_000_000, magic: (b) => String.fromCharCode(b[4], b[5], b[6], b[7]) === "ftyp" },
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  const autoKey = req.headers.get("x-autopost-key") || "";
  if (autoKey) {
    const key = (await db.rpc("ig_windsor_key")).data as string | null;
    if (!key || autoKey !== (await sha256Hex(key))) return json({ ok: false, error: "unauthorized" }, 401);
    const b = await req.json().catch(() => ({}));
    if (b.action !== "recheck") return json({ ok: false, error: "action" }, 400);
    return json({ ok: true, results: await recheck(Math.min(90, Math.max(1, Number(b.days) || 30))) });
  }
  const { data: cfg } = await db.from("platform_config").select("value").eq("key", "recall_ingest_auth").maybeSingle();
  const expected = (cfg?.value as { secret_hash?: string } | null)?.secret_hash;
  const supplied = req.headers.get("x-ingest-secret") || "";
  if (!expected || !supplied || (await sha256Hex(supplied)) !== expected) return json({ ok: false, error: "unauthorized" }, 401);
  const body = await req.json().catch(() => ({}));

  if (body.action === "publish") {
    const items = Array.isArray(body.items) ? body.items.slice(0, 40) : [];
    const out: unknown[] = [];
    for (const raw of items) {
      const d = clean(raw);
      if (!d) { out.push({ src: raw?.src || null, result: "invalid" }); continue; }
      const isRasff = RASFF_ID.test(String(d.src));
      const { data: existing } = await db.from("quality_market_reports").select("id,status,data").eq("source_url", d.src).limit(1).maybeSingle();
      if (existing) {
        if (existing.status !== "published") { out.push({ src: d.src, result: "kept_" + existing.status }); continue; }
        const old = (existing.data || {}) as Record<string, any>;
        const merged: Record<string, any> = { ...old, ...d };
        if (old.verified) for (const f of ["sev", "title", "what", "batch", "why", "todo"]) merged[f] = old[f];   // sprawdzone w RASFF; zmiany wprowadza recheck
        for (const f of ["batch", "firm"]) if (isPlaceholder(merged[f]) && !isPlaceholder(old[f])) merged[f] = old[f];
        const next = isRasff ? { ...merged, ...(old.fixed || {}) } : compose(merged, null);
        if (!same(next, old)) {
          await db.from("quality_market_reports").update({ data: next, updated_at: new Date().toISOString() }).eq("id", existing.id);
          out.push({ src: d.src, result: "updated", id: existing.id });
        } else out.push({ src: d.src, result: "same", id: existing.id });
        continue;
      }
      const facts = isRasff ? await rasff(String(d.src)) : null;
      const status = !isRasff ? "published" : !facts ? "pending_review" : facts.decision === "reject" ? "rejected" : "published";
      const data = compose(d, facts);
      const now = new Date().toISOString();
      const { data: row, error } = await db.from("quality_market_reports").insert({
        kind: "recall", status, source_text: `${data.title}\n${data.why}`.slice(0, 6000), source_url: d.src,
        submitted_name: "Agent Jem Bezpiecznie (telefon)", submitted_admin: true, data, error: facts?.reason || null, published_at: status === "published" ? now : null
      }).select("id").single();
      if (!error && status === "published" && !isRasff && isPlaceholder(data.batch)) await notify(`⚠️ Alert GIS bez numeru partii: ${String(data.title).slice(0, 140)}.\nUzupełnij partię i datę z komunikatu: ${d.src}`);
      out.push(error ? { src: d.src, result: "error", error: error.message } : { src: d.src, result: status === "published" ? "created" : status, id: row.id, reason: facts?.reason || undefined });
    }
    return json({ ok: true, results: out });
  }

  if (body.action === "image" || body.action === "video") {
    const m = MEDIA[body.action];
    const src = String(body.src || "");
    const b64 = String(body.data_base64 || body.jpeg_base64 || "");
    if (!OFFICIAL.test(src) || !b64 || b64.length > m.max * 1.4) return json({ ok: false, error: "bad file" }, 400);
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    if (!m.magic(bytes)) return json({ ok: false, error: "bad type" }, 400);
    const { data: rep } = await db.from("quality_market_reports").select("id,status,data").eq("source_url", src).limit(1).maybeSingle();
    if (!rep || rep.status !== "published") return json({ ok: false, error: "report not published" }, 404);
    const path = `recall/${rep.id}.${m.ext}`;
    const { error } = await db.storage.from("ig").upload(path, bytes, { contentType: m.type, upsert: true });
    if (error) return json({ ok: false, error: error.message }, 500);
    const url = `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/public/ig/${path}?v=${Date.now()}`;
    const { data: fresh } = await db.from("quality_market_reports").select("data").eq("id", rep.id).single();
    await db.from("quality_market_reports").update({ data: { ...(fresh?.data || {}), [m.field]: url }, updated_at: new Date().toISOString() }).eq("id", rep.id);
    return json({ ok: true, url });
  }
  if (body.action === "ping") return json({ ok: true });
  return json({ ok: false, error: "action" }, 400);
});
