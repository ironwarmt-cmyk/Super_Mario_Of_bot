// rasff-alerty: wszystkie zgłoszenia RASFF z UE dla modułu „Alerty RASFF dla branży” w QA Support: pobieranie, ustawienia, dostęp i dziennik wysyłek.
// Wysyłkę wiadomości robi lib/rasff.js na Vercel. Dostęp: nagłówek x-bot-secret. Autor: MT
import { createClient } from "npm:@supabase/supabase-js@2.117.2";
import { fromDetail, fromList } from "./klasy.ts";

const API = "https://webgate.ec.europa.eu/rasff-window/backend/public/notification";
const H = { "Content-Type": "application/json", Accept: "application/json" };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
// Kwota dodatku w groszach i centach. Te same: lib/ceny.js (RASFF_PRICES) i Stripe.
const PRICE: Record<string, number> = { pln: 1599, eur: 1599 };
const COLS = "id,reference,alert_date,subject,product,title_pl,title_en,category,branches,hazards,findings,classification,border,risk,origins,notifier,poland,details_at";

function admin() {
  let key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (raw) { try { key = JSON.parse(raw).default || key; } catch { /* */ } }
  return createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function page(n: number, size: number) {
  const nulls = Object.fromEntries(["notificationReference", "subject", "notifyingCountry", "originCountry", "distributionCountry", "notificationType", "notificationStatus", "notificationClassification", "notificationBasis", "productCategory", "actionTaken", "hazardCategory", "riskDecision"].map((k) => [k, null]));
  const r = await fetch(`${API}/search/consolidated/en/`, { method: "POST", headers: H, body: JSON.stringify({ parameters: { pageNumber: n, itemsPerPage: size }, ...nulls }), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`RASFF HTTP ${r.status}`);
  const j = await r.json();
  if (!Array.isArray(j?.notifications)) throw new Error("RASFF: inny układ danych");
  return j.notifications;
}
async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  const q = [...items];
  await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()!); }));
}

async function ingest(db: any, b: any) {
  const pages = Math.min(20, Math.max(1, Number(b.pages) || 1)), from = Math.max(1, Number(b.from) || 1), maxDetails = Math.min(250, Number(b.details) || 120), now = () => new Date().toISOString();
  let added = 0, detailed = 0, failed = 0;
  for (let p = from; p < from + pages; p++) {
    const rows = (await page(p, 100)).map(fromList).filter((x: any) => x.id && x.alert_date && x.subject);
    if (!rows.length) break;
    const { data: have, error: he } = await db.from("rasff_alerts").select("id,risk,classification").in("id", rows.map((x: any) => x.id));
    if (he) throw he;
    const known = new Map((have || []).map((x: any) => [Number(x.id), x]));
    const fresh = rows.filter((x: any) => !known.has(x.id));
    if (fresh.length) { const { error } = await db.from("rasff_alerts").insert(fresh); if (error) throw error; added += fresh.length; }
    // Zmiana oceny ryzyka lub rodzaju zgłoszenia w RASFF: odśwież wiersz.
    for (const x of rows) { const o: any = known.get(x.id); if (o && (o.risk !== x.risk || o.classification !== x.classification)) await db.from("rasff_alerts").update({ risk: x.risk, classification: x.classification, border: x.border, updated_at: now() }).eq("id", x.id); }
  }
  const { data: todo } = await db.from("rasff_alerts").select("id,subject,category,product_type,origins,risk,detail_tries").is("details_at", null).lt("detail_tries", 6).order("alert_date", { ascending: false }).limit(maxDetails);
  await pool(todo || [], 6, async (row: any) => {
    try {
      const r = await fetch(`${API}/view/id/${row.id}/en/`, { headers: H, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(String(r.status));
      const { error } = await db.from("rasff_alerts").update({ ...fromDetail(await r.json(), row), details_at: now(), updated_at: now() }).eq("id", row.id);
      if (error) throw error;
      detailed++;
    } catch { failed++; await db.from("rasff_alerts").update({ detail_tries: row.detail_tries + 1 }).eq("id", row.id); }
  });
  await db.from("platform_config").upsert({ key: "rasff_alerty", value: { last_ok: now(), added, detailed, failed }, updated_at: now() });
  return { added, detailed, failed };
}

async function access(db: any, uid: number) {
  const now = Date.now();
  const [{ data: m }, { data: a }] = await Promise.all([
    db.from("quality_memberships").select("status,period_end,quality_plans(tier_rank)").eq("telegram_user_id", uid).maybeSingle(),
    db.from("rasff_access").select("status,period_end,cancel_at_period_end,subscription_id").eq("telegram_user_id", uid).maybeSingle(),
  ]);
  const vip = Boolean(m && m.status === "active" && Number((m as any).quality_plans?.tier_rank || 0) >= 3 && (!m.period_end || Date.parse(m.period_end) > now));
  // Dwa dni zapasu na odnowienie płatności w Stripe.
  const addon = Boolean(a && ["active", "trialing", "past_due"].includes(a.status) && (!a.period_end || Date.parse(a.period_end) + 2 * 86400000 > now));
  return { ok: vip || addon, vip, addon, period_end: addon ? a.period_end : null, cancel_at_period_end: Boolean(addon && a.cancel_at_period_end) };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);
  let b: any = {};
  try { b = await req.json(); } catch { /* */ }
  const db = admin();
  const { data: cfg } = await db.from("platform_config").select("value").eq("key", "bot_auth").maybeSingle();
  const sup = req.headers.get("x-bot-secret") || "";
  if (!sup || sup !== cfg?.value?.secret_hash) return json({ ok: false, error: "Unauthorized" }, 401);
  const uid = Number(b.telegram_user_id), user = Number.isSafeInteger(uid) && uid !== 0, now = new Date().toISOString();
  try {
    switch (b.action) {
      case "ingest": return json({ ok: true, data: await ingest(db, b) });

      case "list": {   // zgłoszenia z okresu; filtr branżowy jest w lib/rasff.js
        const out: any[] = [];
        for (let i = 0; i < 6; i++) {
          let q = db.from("rasff_alerts").select(COLS).order("alert_date", { ascending: false }).order("id", { ascending: false }).range(i * 1000, i * 1000 + 999);
          if (b.from) q = q.gte("alert_date", b.from);
          if (b.to) q = q.lt("alert_date", b.to);
          if (b.ready_from) q = q.gt("details_at", b.ready_from);
          if (b.ready_to) q = q.lte("details_at", b.ready_to);
          const { data, error } = await q; if (error) throw error;
          out.push(...(data || [])); if ((data || []).length < 1000) break;
        }
        return json({ ok: true, data: out });
      }
      case "untitled": {
        const { data, error } = await db.from("rasff_alerts").select("id,subject,product,findings").is("title_pl", null).not("details_at", "is", null).order("alert_date", { ascending: false }).limit(Math.min(60, Number(b.limit) || 25));
        if (error) throw error; return json({ ok: true, data });
      }
      case "save_titles": {
        let n = 0;
        for (const r of (Array.isArray(b.rows) ? b.rows : []).slice(0, 60)) {
          if (!Number(r?.id) || !r.pl) continue;
          const { error } = await db.from("rasff_alerts").update({ title_pl: String(r.pl).slice(0, 300), title_en: r.en ? String(r.en).slice(0, 300) : null }).eq("id", Number(r.id));
          if (!error) n++;
        }
        return json({ ok: true, data: n });
      }

      case "state": {
        if (!user) return json({ ok: false, error: "Invalid user" }, 400);
        const [a, { data: s }, { data: mails }, { data: tgm }, { data: st }] = await Promise.all([
          access(db, uid), db.from("rasff_settings").select("filters,frequency,by_email,by_telegram,enabled,lang,last_sent_at").eq("telegram_user_id", uid).maybeSingle(),
          db.from("rasff_mails").select("sent_at,kind,alert_ids").eq("telegram_user_id", uid).order("sent_at", { ascending: false }).limit(10),
          db.from("quality_community_members").select("telegram_user_id").eq("web_user_id", uid).maybeSingle(),
          db.from("platform_config").select("value").eq("key", "rasff_alerty").maybeSingle(),
        ]);
        return json({ ok: true, data: { access: a, settings: s, telegram: Boolean(tgm?.telegram_user_id), mails: (mails || []).map((x: any) => ({ at: x.sent_at, kind: x.kind, n: x.alert_ids.length })), checked_at: st?.value?.last_ok || null } });
      }
      case "save": {
        if (!user) return json({ ok: false, error: "Invalid user" }, 400);
        const { data: old } = await db.from("rasff_settings").select("cursor_at,enabled").eq("telegram_user_id", uid).maybeSingle();
        const row: any = { telegram_user_id: uid, auth_user_id: b.auth_user_id || null, email: b.email || null, lang: b.lang === "en" ? "en" : "pl", filters: b.filters || {}, frequency: b.frequency, by_email: Boolean(b.by_email), by_telegram: Boolean(b.by_telegram), enabled: Boolean(b.enabled), updated_at: now };
        if (!old || (!old.enabled && row.enabled)) row.cursor_at = now;
        const { data, error } = await db.from("rasff_settings").upsert(row, { onConflict: "telegram_user_id" }).select("filters,frequency,by_email,by_telegram,enabled,lang").single();
        if (error) throw error; return json({ ok: true, data });
      }
      case "due": {   // wszyscy z włączoną wysyłką i prawem do modułu
        const { data, error } = await db.from("rasff_settings").select("*").eq("enabled", true).limit(2000);
        if (error) throw error;
        const out: any[] = [];
        for (const s of data || []) {
          const a = await access(db, Number(s.telegram_user_id));
          // Bez dostępu znacznik idzie do przodu, żeby po zakupie nie przyszły zaległości.
          if (!a.ok) { if (Date.now() - Date.parse(s.cursor_at) > 86400000) await db.from("rasff_settings").update({ cursor_at: now }).eq("telegram_user_id", s.telegram_user_id); continue; }
          let chat = null;
          if (s.by_telegram) { const { data: t } = await db.from("quality_community_members").select("telegram_user_id").eq("web_user_id", s.telegram_user_id).maybeSingle(); chat = t?.telegram_user_id || null; }
          out.push({ ...s, chat });
        }
        return json({ ok: true, data: out });
      }
      case "sent": {
        const patch: any = { updated_at: now, last_error: b.error ? String(b.error).slice(0, 300) : null };
        if (!b.error) { if (b.cursor_at) patch.cursor_at = b.cursor_at; if (b.day) patch.last_run_day = b.day; if (b.kind) patch.last_sent_at = now; }
        const { error } = await db.from("rasff_settings").update(patch).eq("telegram_user_id", uid); if (error) throw error;
        if (!b.error && b.kind) { const { error: e2 } = await db.from("rasff_mails").insert({ telegram_user_id: uid, kind: b.kind, period_from: b.from || null, period_to: b.to || null, alert_ids: b.ids || [] }); if (e2) throw e2; }
        return json({ ok: true, data: true });
      }
      case "stop": {   // wyłączenie wysyłki z linku w wiadomości
        const t = String(b.token || ""); if (!/^[a-f0-9]{48}$/.test(t)) return json({ ok: false, error: "Invalid token" }, 400);
        const { data, error } = await db.from("rasff_settings").update({ enabled: false, updated_at: now }).eq("token", t).select("telegram_user_id"); if (error) throw error;
        return json({ ok: true, data: (data || []).length });
      }

      case "intent": {   // rozpoczęcie zakupu dodatku
        const token = String(b.token || ""); if (!user || !/^[a-f0-9]{48}$/.test(token)) return json({ ok: false, error: "Invalid checkout" }, 400);
        const { error } = await db.from("quality_stripe_checkout_intents").insert({ token, telegram_user_id: uid, purchase_kind: "addon", purchase_reference: "rasff", expires_at: new Date(Date.now() + 2 * 3600000).toISOString() });
        if (error) throw error; return json({ ok: true, data: true });
      }
      case "paid": {
        const p = b.payment || {}, cur = String(p.currency || "").toLowerCase();
        if (!user || !/^cs_/.test(String(p.checkout_session_id || ""))) return json({ ok: false, error: "Invalid Stripe payment" }, 400);
        if (Number(p.amount_total) !== PRICE[cur]) return json({ ok: false, error: `RASFF addon amount mismatch (${p.amount_total} ${cur})` }, 400);
        const { data: dup } = await db.from("rasff_access").select("checkout_session_id").eq("checkout_session_id", p.checkout_session_id).maybeSingle();
        if (dup) return json({ ok: true, data: { duplicate: true } });
        const { error } = await db.from("rasff_access").upsert({ telegram_user_id: uid, status: "active", subscription_id: p.subscription_id || null, customer_id: p.customer_id || null, checkout_session_id: p.checkout_session_id, amount: p.amount_total, currency: cur,
          period_end: p.period_end || new Date(Date.now() + 31 * 86400000).toISOString(), cancel_at_period_end: false, updated_at: now }, { onConflict: "telegram_user_id" });
        if (error) throw error;
        await db.from("rasff_settings").update({ cursor_at: now, enabled: true, updated_at: now }).eq("telegram_user_id", uid);
        return json({ ok: true, data: { duplicate: false } });
      }
      case "sync": {
        const sub = String(b.subscription_id || ""); if (!sub) return json({ ok: false, error: "Subscription required" }, 400);
        const patch: any = { updated_at: now }; if (b.status) patch.status = b.status; if (b.period_end) patch.period_end = b.period_end; if (typeof b.cancel_at_period_end === "boolean") patch.cancel_at_period_end = b.cancel_at_period_end;
        const { data, error } = await db.from("rasff_access").update(patch).eq("subscription_id", sub).select("telegram_user_id"); if (error) throw error;
        return json({ ok: true, data: { matched: (data || []).length > 0 } });
      }
    }
    return json({ ok: false, error: "Unknown action" }, 400);
  } catch (e) { console.error("rasff-alerty", b.action, (e as any)?.message || e); return json({ ok: false, error: String((e as any)?.message || e).slice(0, 200) }, 500); }
});
