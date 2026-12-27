// Rozpoznawanie języka odpowiedzi i linki w euro. node tests/jezyk-ceny.mjs
import assert from "node:assert"; import { looksPolish } from "../lib/jezyk.js"; import { JB_PRICES, QA_PRICES, jbLinks, jbPlanFromAmount, qaLinks } from "../lib/ceny.js";
assert(looksPolish("E330 to kod oznaczający kwas cytrynowy, który jest powszechnym dodatkiem do żywności."));
assert(looksPolish("Nie znaleziono wykazu składników na etykiecie."));
assert(!looksPolish("E330 is citric acid, a common food additive. The Chief Sanitary Inspectorate (Główny Inspektorat Sanitarny) warns about recalls."));
assert(!looksPolish("Bitter apricot kernels Tola: 250 g. Returns: BIOSHI S.A., ul. Łąkowa 3, 89-620 Chojnice. Do not eat them and return the pack to the shop."));
const jb = jbLinks("eu"), qa = qaLinks("eu");
for (const k of ["pro", "pro_year", "premium", "premium_year"]) { assert(/^https:\/\/buy\.stripe\.com\//.test(jb[k]), k); assert.equal(jbPlanFromAmount(Math.round(JB_PRICES.eu[k] * 100), "eur"), k.replace("_year", "")); }
for (const k of Object.keys(QA_PRICES.eu)) assert(/^https:\/\/buy\.stripe\.com\//.test(qa[k]), k);
assert.equal(new Set([...Object.values(jb), ...Object.values(qa)].filter(Boolean)).size, 10); console.log("jezyk-ceny OK");
// VAT: Wielka Brytania bez rejestracji w HMRC nie sprzedaje planów konsumentom, a po ustawieniu zmiennej sprzedaje.
process.env.JB_LINK_GB_PRO = "https://buy.stripe.com/test"; delete process.env.UK_VAT_REGISTERED;
assert.equal(jbLinks("gb").pro, ""); process.env.UK_VAT_REGISTERED = "1"; assert.equal(jbLinks("gb").pro, "https://buy.stripe.com/test"); assert(jbLinks("eu").pro); console.log("vat OK");
