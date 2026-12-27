// quality-fx: płatności QA Support w euro i funtach oraz tłumaczenia angielskie (tabela translations_en). Autor: MT
// Płatności w złotych nadal zapisuje creator-platform-db. Wybór funkcji: lib/db.js.
import { createClient } from "npm:@supabase/supabase-js@2.117.2";

// Kwoty poza Polską w pensach i centach. Te same co lib/ceny.js w repo; złote sprawdza creator-platform-db.
const FX: Record<string, Record<string, number>> = {
  gbp: { basic: 1449, pro: 4249, vip: 11299, document: 1449, training: 14099, emergency: 5649 },
  eur: { basic: 1799, pro: 5409, vip: 14419, document: 1799, training: 18019, emergency: 7169 },
};
const PAYMENTS = new Set(["record_quality_stripe_plan_payment", "record_quality_stripe_product_payment", "record_quality_emergency_purchase"]);
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const s = (v: unknown, n: number) => String(v ?? "").slice(0, n);

function admin() {
  let key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (raw) { try { key = JSON.parse(raw).default || key; } catch { /* */ } }
  return createClient(Deno.env.get("SUPABASE_URL")!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);
  let body: any = {};
  try { body = await req.json(); } catch { /* */ }
  const db = admin();
  const { data: cfg } = await db.from("platform_config").select("value").eq("key", "bot_auth").maybeSingle();
  const sup = req.headers.get("x-bot-secret") || "";
  if (!sup || sup !== cfg?.value?.secret_hash) return json({ ok: false, error: "Unauthorized" }, 401);
  const uid = Number(body?.telegram_user_id);
  const now = new Date().toISOString();
  const validUser = Number.isSafeInteger(uid) && uid !== 0;
  const cur = String(body?.payment?.currency || "").toLowerCase();

  // ---------- Płatności w euro i funtach ----------
  // Zapis taki sam jak w creator-platform-db, tylko z ceną w walucie. Kwota spoza cennika = błąd (Stripe ponowi webhook, a my zobaczymy go w logach).
  if (PAYMENTS.has(body?.action)) {
    const p = body.payment || {}, prices = FX[cur], amount = Number(p.amount_total), session = String(p.checkout_session_id || "");
    if (!validUser || !prices || !/^cs_/.test(session)) return json({ ok: false, error: "Invalid Stripe payment" }, 400);
    const { data: known, error: ue } = await db.from("telegram_users").select("telegram_user_id").eq("telegram_user_id", uid).maybeSingle();
    if (ue) return json({ ok: false, error: ue.message }, 500);
    if (!known) return json({ ok: false, error: "Shared user not found" }, 404);
    const bad = () => json({ ok: false, error: `Stripe payment amount mismatch (${amount} ${cur})` }, 400);

    if (body.action === "record_quality_stripe_plan_payment") {
      const { data: plan, error: pe } = await db.from("quality_plans").select("*").eq("slug", String(p.plan_slug || "").toLowerCase()).eq("active", true).maybeSingle();
      if (pe) return json({ ok: false, error: pe.message }, 500);
      if (!plan?.checkout_enabled) return json({ ok: false, error: "Plan unavailable" }, 404);
      if (amount !== prices[plan.slug]) return bad();
      const { data: dup, error: de } = await db.from("quality_stripe_plan_payments").select("id").eq("stripe_checkout_session_id", session).maybeSingle();
      if (de) return json({ ok: false, error: de.message }, 500);
      const { data: profile } = await db.from("quality_customer_profiles").select("company_id").eq("telegram_user_id", uid).maybeSingle();
      const t0 = new Date(), start = Date.parse(p.period_start || "") || t0.getTime();
      let end = Date.parse(p.period_end || "") || 0;
      if (end <= start) end = start + 31 * 86400000;
      const period_start = new Date(start).toISOString(), period_end = new Date(end).toISOString();
      if (!dup) {
        const { error } = await db.from("quality_stripe_plan_payments").insert({ telegram_user_id: uid, plan_id: plan.id, stripe_checkout_session_id: session, stripe_subscription_id: p.subscription_id || null,
          stripe_customer_id: p.customer_id || null, amount_paid_grosz: amount, currency: cur, status: "paid", event_kind: "checkout", period_start, period_end });
        if (error) return json({ ok: false, error: error.message }, 500);
      } else {
        const { data: membership } = await db.from("quality_memberships").select("*,quality_plans(*)").eq("telegram_user_id", uid).maybeSingle();
        if (membership?.provider_subscription_id === (p.subscription_id || null)) return json({ ok: true, data: { duplicate: true, plan, membership } });
      }
      const { data: membership, error: me } = await db.from("quality_memberships").upsert({ telegram_user_id: uid, company_id: profile?.company_id || null, plan_id: plan.id, status: "active", period_start, period_end,
        custom_docs_used: 0, chat_minutes_used: 0, assistant_seconds_used: 0, selected_training_product_id: null, telegram_subscription_charge_id: null, auto_renew: true, payment_provider: "stripe",
        provider_subscription_id: p.subscription_id || null, provider_customer_id: p.customer_id || null, updated_at: now }, { onConflict: "telegram_user_id" }).select("*,quality_plans(*),quality_companies(*)").single();
      if (me) return json({ ok: false, error: me.message }, 500);
      return json({ ok: true, data: { duplicate: false, plan, membership } });
    }

    if (body.action === "record_quality_stripe_product_payment") {
      const { data: product, error: pe } = await db.from("quality_products").select("*").eq("slug", String(p.product_slug || "").toLowerCase()).eq("active", true).maybeSingle();
      if (pe) return json({ ok: false, error: pe.message }, 500);
      if (!product?.standalone_purchase_enabled) return json({ ok: false, error: "Product unavailable" }, 404);
      if (amount !== prices[product.product_type === "training" ? "training" : "document"]) return bad();
      const { data: dup, error: de } = await db.from("quality_stripe_product_purchases").select("id").eq("telegram_user_id", uid).eq("product_id", product.id).maybeSingle();
      if (de) return json({ ok: false, error: de.message }, 500);
      if (dup) return json({ ok: true, data: { duplicate: true, product } });
      const { error } = await db.from("quality_stripe_product_purchases").insert({ telegram_user_id: uid, product_id: product.id, stripe_checkout_session_id: session, stripe_payment_intent_id: p.payment_intent_id || null,
        stripe_customer_id: p.customer_id || null, amount_paid_grosz: amount, currency: cur, status: "paid" });
      if (error) return json({ ok: false, error: error.message }, 500);
      return json({ ok: true, data: { duplicate: false, product } });
    }

    if (amount !== prices.emergency) return bad();
    const { data: dup, error: de } = await db.from("quality_emergency_entitlements").select("*").eq("stripe_checkout_session_id", session).maybeSingle();
    if (de) return json({ ok: false, error: de.message }, 500);
    if (dup) return json({ ok: true, data: { duplicate: true, entitlement: dup } });
    const { data: last } = await db.from("quality_emergency_entitlements").select("expires_at").eq("telegram_user_id", uid).eq("status", "active").gt("expires_at", now).order("expires_at", { ascending: false }).limit(1).maybeSingle();
    const from = last?.expires_at ? new Date(last.expires_at) : new Date(now);
    const { data: entitlement, error } = await db.from("quality_emergency_entitlements").insert({ telegram_user_id: uid, stripe_checkout_session_id: session, stripe_payment_intent_id: p.payment_intent_id || null, stripe_customer_id: p.customer_id || null,
      amount_paid_grosz: amount, currency: cur, status: "active", starts_at: from.toISOString(), expires_at: new Date(from.getTime() + 7 * 86400000).toISOString(), ai_budget_grosz: 2000, ai_reserved_grosz: 0, ai_spent_grosz: 0 }).select("*").single();
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, data: { duplicate: false, entitlement } });
  }

  // ---------- Tłumaczenia angielskie (tabela translations_en) ----------
  if (body.action === "get_translations") {
    const keys = (Array.isArray(body?.keys) ? body.keys : []).map(String).slice(0, 60);
    const { data, error } = await db.from("translations_en").select("key,hash,data").in("key", keys);
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, data: data || [] });
  }
  if (body.action === "save_translations") {
    const rows = (Array.isArray(body?.rows) ? body.rows : []).slice(0, 60).filter((x: any) => x?.key && x?.hash && x?.data && JSON.stringify(x.data).length < 200000)
      .map((x: any) => ({ key: s(x.key, 120), hash: s(x.hash, 64), data: x.data, updated_at: now }));
    if (!rows.length) return json({ ok: false, error: "Invalid request" }, 400);
    const { error } = await db.from("translations_en").upsert(rows, { onConflict: "key" });
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, data: rows.length });
  }

  return json({ ok: false, error: "Unknown action" }, 400);
});
