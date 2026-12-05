// jb-akcja: akcja „10 miejsc. Miesiąc za darmo” w JB (wejście z TikToka przez logowanie jednym kliknięciem).
// Wywołuje tylko serwer JB (x-bot-secret). Kolejność i nagrody liczy baza (jb_akcja_claim, blokada transakcyjna).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);
  const { data: cfg } = await db.from("platform_config").select("value").eq("key", "bot_auth").maybeSingle();
  const expected = cfg?.value?.secret_hash;
  if (!expected || req.headers.get("x-bot-secret") !== expected) return json({ ok: false, error: "Unauthorized" }, 401);
  const b = await req.json().catch(() => ({}));
  const userId = b.user_id && UUID.test(String(b.user_id)) ? String(b.user_id) : null;

  if (b.action === "status") {
    const { data, error } = await db.rpc("jb_akcja_status", { p_user: userId });
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, data });
  }
  if (b.action === "claim") {
    if (!userId) return json({ ok: false, error: "Invalid user" }, 400);
    const answer = String(b.answer || "").trim();
    if (answer.length < 1 || answer.length > 500) return json({ ok: false, error: "Invalid answer" }, 400);
    const { data: link } = await db.from("jb_tiktok_accounts").select("display_name").eq("user_id", userId).maybeSingle();
    if (!link) return json({ ok: true, data: { status: "not_tiktok" } });
    const platform = "tiktok";
    const { data, error } = await db.rpc("jb_akcja_claim", { p_user: userId, p_answer: answer, p_platform: platform, p_nick: link?.display_name || "" });
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, data: { ...data, nick: link?.display_name || null } });
  }
  if (b.action === "admin_ig") {
    const { data, error } = await db.rpc("jb_akcja_admin_ig");
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, data });
  }
  if (b.action === "admin_list") {
    const [{ data: status }, { data: entries }, { data: cfg2 }] = await Promise.all([
      db.rpc("jb_akcja_status", { p_user: null }),
      db.from("jb_akcja_entries").select("platform,nick,answer,prize,note,created_at").order("created_at"),
      db.from("platform_config").select("value").eq("key", "akcja_jb").maybeSingle(),
    ]);
    return json({ ok: true, data: { status, entries: entries || [], manual_taken: cfg2?.value?.manual_taken ?? 0 } });
  }
  return json({ ok: false, error: "Unknown action" }, 400);
});
