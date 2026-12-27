// Moduł „Alerty RASFF dla branży”: podział na branże, filtr, terminy wysyłki, wiadomość, raport i płatność. Uruchom: node --experimental-strip-types tests/rasff.mjs  Autor: MT
import assert from "node:assert"; import crypto from "node:crypto"; import { Readable } from "node:stream";
process.env.TELEGRAM_BOT_TOKEN = "t"; process.env.STRIPE_WEBHOOK_SECRET = "whsec_t";
const { branchesOf, hazardsOf, day, fromDetail } = await import("../supabase/functions/rasff-alerty/klasy.ts");
const { termin, czasPl, polnoc, nowe, wiadomosc, raportPdf, zgloszen, opisFiltra, rasffHandler, rasffCron, nadawca } = await import("../lib/rasff.js");
const R = globalThis.JBRasff;
// Branże
const MEAT = "meat and meat products (other than poultry)";
assert.deepEqual(branchesOf(MEAT, "food", "Salmonella in pork neck"), ["wieprzowina"]);
assert.deepEqual(branchesOf(MEAT, "food", "STEC in roast beef").sort(), ["wolowina"]);
assert.deepEqual(branchesOf(MEAT, "food", "Listeria in raw sausage").sort(), ["mieso_inne", "wieprzowina", "wolowina"]);
assert.deepEqual(branchesOf(MEAT, "food", "residues in sheep meat"), ["mieso_inne"]);
assert.deepEqual(branchesOf("poultry meat and poultry meat products", "food", "x"), ["drob"]);
assert.deepEqual(branchesOf("food contact materials", "food contact material", "x"), ["opakowania"]);
assert.deepEqual(branchesOf("", "food", "x"), ["inne"]);
assert(branchesOf("prepared dishes and snacks", "food", "Salmonella in chicken nuggets").includes("drob"));
assert.deepEqual(hazardsOf([{ name: "Salmonella Enteritidis", type: "pathogenic micro-organisms" }, { name: "chlorpyrifos", type: "pesticide residues" }], ""), ["salmonella", "pestycydy"]);
assert.deepEqual(hazardsOf([], "Glass fragments in jar"), ["ciala_obce"]);
assert.equal(day("24-12-2026 17:27:34"), "2026-12-24T16:27:34.000Z"); assert.equal(day("01-07-2026 00:30:00"), "2026-06-30T22:30:00.000Z"); assert.equal(day("x"), null);
const pl = fromDetail({ product: { description: "p", findings: [] }, organizationFlags: [{ organization: { code: "PL" }, notificationFlags: [{ flagType: "FOR_ATTENTION" }] }] }, { subject: "s", category: "", product_type: "food", origins: ["DE"] });
assert.equal(pl.poland, false); assert.deepEqual(pl.origins, ["DE"]);
assert.deepEqual(hazardsOf([], "Soda drink from Thailand veterinary controls in Border Control Post"), ["oznakowanie"]);
for (const f of ["klasy"]) { const src = (await import("node:fs")).readFileSync(`supabase/functions/rasff-alerty/${f}.ts`, "utf8"); const keys = new Set([...src.matchAll(/: \["([a-z_]+)"\]|, "([a-z_]+)"\]/g)].map((m) => m[1] || m[2])); for (const k of keys) assert(k in R.BRANZE || k in R.ZAGROZENIA, "brak nazwy: " + k); }
// Filtr
const r = (o) => ({ id: 1, reference: "2026.1", subject: "Salmonella in chicken from Brazil", product: "chicken", findings: [], branches: ["drob"], hazards: ["salmonella"], risk: "serious", border: false, origins: ["BR"], notifier: "NL", poland: false, alert_date: "2026-12-20T10:00:00.000Z", details_at: "2026-12-20T10:10:00.000Z", ...o });
const F = (o) => R.czysc({ branze: ["drob"], ...o });
assert(R.pasuje(r(), F())); assert(!R.pasuje(r({ branches: ["ryby"] }), F())); assert(!R.pasuje(r({ border: true }), F())); assert(R.pasuje(r({ border: true }), F({ granica: true })));
assert(!R.pasuje(r(), F({ zakres: "pl" }))); assert(R.pasuje(r({ poland: true }), F({ zakres: "pl" }))); assert(R.pasuje(r(), F({ zakres: "wybrane", kraje: ["BR"] }))); assert(!R.pasuje(r(), F({ zakres: "wybrane", kraje: ["TR"] })));
assert(!R.pasuje(r({ risk: "not serious" }), F({ powaga: "powazne" }))); assert(!R.pasuje(r(), F({ zagrozenia: ["listeria"] })));
assert(R.pasuje(r({ branches: ["zboza"], title_pl: "Aflatoksyny w nasionach sezamu" }), F({ slowa: "sezam" }))); assert(!R.gotowe(R.czysc({}))); assert(R.gotowe(R.czysc({ slowa: "kmin" })));
assert.deepEqual(R.czysc({ branze: ["drob", "<x>", "constructor"], kraje: ["PL", "xx"], zakres: "zle", slowa: "<b>" }).branze, ["drob"]);
// Terminy: godzina 7 czasu polskiego, zima i lato
assert.equal(czasPl(new Date("2026-12-28T06:05:00Z")).godz, 7); assert.equal(polnoc("2026-12-01"), "2026-11-30T23:00:00.000Z"); assert.equal(polnoc("2026-07-01"), "2026-06-30T22:00:00.000Z");
const S = (frequency, last_run_day) => ({ frequency, last_run_day, cursor_at: "2026-12-20T00:00:00.000Z" }), at = (s) => new Date(s);
assert(termin(S("codziennie", null), at("2026-12-28T06:05:00Z")).start); assert.equal(termin(S("codziennie", "2026-12-27"), at("2026-12-28T05:55:00Z")), null);
assert.equal(termin(S("codziennie", "2026-12-27"), at("2026-12-28T06:05:00Z")).kind, "codziennie"); assert.equal(termin(S("codziennie", "2026-12-28"), at("2026-12-28T09:00:00Z")), null);
assert.equal(termin(S("tydzien", "2026-12-23"), at("2026-12-27T09:00:00Z")), null); assert.equal(termin(S("tydzien", "2026-12-23"), at("2026-12-28T09:00:00Z")).kind, "tydzien"); assert.equal(termin(S("tydzien", "2026-12-23"), at("2026-12-29T09:00:00Z")).kind, "tydzien");
const m = termin(S("miesiac", "2026-12-27"), at("2027-01-01T06:30:00Z")); assert.equal(m.from, "2026-11-30T23:00:00.000Z"); assert.equal(m.to, "2026-12-31T23:00:00.000Z"); assert.equal(termin(S("miesiac", "2027-01-01"), at("2027-01-15T09:00:00Z")), null);
assert.equal(termin(S("od_razu", null), at("2026-12-28T01:00:00Z")).kind, "od_razu");
assert.equal(nowe([r(), r({ alert_date: "2026-10-01T00:00:00.000Z" })], "2026-12-20T10:00:00.000Z", "2026-12-21T00:00:00.000Z").length, 1);
assert.deepEqual([1, 2, 5, 12, 22, 0].map(zgloszen), ["1 zgłoszenie", "2 zgłoszenia", "5 zgłoszeń", "12 zgłoszeń", "22 zgłoszenia", "0 zgłoszeń"]);
// Wiadomość
const o = { filters: F(), from: "2026-12-14T06:00:00.000Z", to: "2026-12-21T06:00:00.000Z", token: "a".repeat(48) };
const w = wiadomosc([r({ title_pl: 'Salmonella <b>"x"</b>', poland: true })], { ...o, kind: "tydzien" }); assert(w.html.includes("&lt;b&gt;") && w.html.includes("Dotyczy Polski") && w.temat === "RASFF: 1 zgłoszenie dla Twojej branży" && w.stop.includes("a=wypisz"));
const w0 = wiadomosc([], { ...o, kind: "tydzien", en: true }); assert(/no new notifications/.test(w0.temat) && /evidence/.test(w0.html)); assert(!/[ąćęłńśźż]/i.test(w0.html), "polskie znaki w angielskiej wiadomości");
assert(!/[ąćęłńśźż]/i.test(wiadomosc([r({ poland: true, border: true })], { ...o, filters: F({ zagrozenia: Object.keys(R.ZAGROZENIA), branze: Object.keys(R.BRANZE), zakres: "pl", granica: true, powaga: "powazne" }), kind: "miesiac", en: true }).html));
for (const en of [false, true]) assert((await raportPdf([r(), r({ risk: "x", origins: [] })], { ...o, en })).slice(0, 4).toString() === "%PDF"); assert((await raportPdf([], o)).length > 5000);
assert.equal(nadawca().own, false); process.env.ALERTS_SMTP_USER = "u"; process.env.ALERTS_SMTP_PASS = "p"; assert.equal(nadawca().adres, "alerty@jembezpiecznie.com"); delete process.env.ALERTS_SMTP_USER;
// API i płatność na atrapie bazy
let calls = [], state = { access: { ok: false }, settings: null, mails: [] };
globalThis.fetch = async (u, q = {}) => {
  const b = JSON.parse(q.body || "{}"); calls.push([String(u), b]);
  const data = b.action === "state" ? state : b.action === "list" ? [r({ alert_date: new Date().toISOString() })] : b.action === "due" ? [] : b.action === "untitled" ? [] : b.action === "resolve_quality_stripe_checkout_intent" ? { telegram_user_id: 7, purchase_kind: "addon", purchase_reference: "rasff" } : {};
  return new Response(JSON.stringify({ ok: true, data }), { status: 200 });
};
const res = () => ({ code: 0, h: {}, setHeader(k, v) { this.h[k] = v; }, status(c) { this.code = c; return this; }, json(d) { this.d = d; return this; }, end(d) { this.d = d; return this; } });
const call = async (q, body, headers = {}, method = body ? "POST" : "GET") => { const x = res(); await rasffHandler({ method, query: q, body, headers }, x); return x; };
let x = await call({ a: "podglad" }, { filters: { branze: ["drob"] } }); assert.equal(x.code, 200); assert.equal(x.d.pasuje, 1); assert.equal(x.d.branze.drob, 1);
assert.equal((await call({ a: "stan" })).d.zalogowany, false); for (const a of ["zapisz", "lista", "pdf", "proba"]) assert.equal((await call({ a }, {})).code, 401);
assert.equal((await call({ a: "cron" }, {})).code, 401); assert.equal((await call({ a: "cron" }, {}, { "x-bot-secret": crypto.createHash("sha256").update("t").digest("hex") })).code, 200);
assert.equal((await call({ a: "wypisz", t: "zly" })).code, 400); calls = []; assert.equal((await call({ a: "wypisz", t: "a".repeat(48) })).code, 200); assert.equal(calls.length, 0, "GET nie wypisuje"); await call({ a: "wypisz", t: "a".repeat(48) }, {}); assert.equal(calls[0][1].action, "stop");
const { default: hook } = await import("../api/stripe-webhook.js");
const send = async (type, object) => { calls = []; const raw = JSON.stringify({ type, data: { object } }), ts = Math.floor(Date.now() / 1000), sig = crypto.createHmac("sha256", "whsec_t").update(`${ts}.${raw}`).digest("hex"); const q = Readable.from([Buffer.from(raw)]); q.method = "POST"; q.headers = { "stripe-signature": `t=${ts},v1=${sig}` }; const y = res(); await hook(q, y); return [y.code, calls.map((c) => [c[0].split("/").pop(), c[1].action])]; };
const meta = { quality_app: "quality_assurance_support", quality_kind: "addon", quality_ref: "rasff" };
assert.deepEqual(await send("checkout.session.completed", { id: "cs_1", payment_status: "paid", client_reference_id: "qa_" + "b".repeat(48), metadata: meta, amount_total: 1599, currency: "eur", subscription: "sub_1" }), [200, [["creator-platform-gw", "resolve_quality_stripe_checkout_intent"], ["rasff-alerty", "paid"]]].map((v, i) => (i ? v : v)));
assert.deepEqual((await send("invoice.paid", { id: "in_1", parent: { subscription_details: { subscription: "sub_1", metadata: meta } }, lines: { data: [{ period: { start: 1, end: 2 } }] } }))[1], [["rasff-alerty", "sync"]]);
assert.deepEqual((await send("customer.subscription.deleted", { id: "sub_1", metadata: meta }))[1], [["rasff-alerty", "sync"]]); assert.equal(calls[0][1].status, "canceled");
assert((await send("customer.subscription.updated", { id: "sub_2", metadata: { ...meta, quality_kind: "plan", quality_ref: "vip" } }))[1][0][1] === "sync_quality_stripe_subscription");
console.log("OK, rasff");
