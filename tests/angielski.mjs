// Wersja angielska i waluty: spójność cen (lib/ceny.js ↔ public/i18n/i18n.js), słowniki, kursy, wzory dla gastronomii. Autor: MT
import assert from "node:assert"; import fs from "node:fs"; import vm from "node:vm";
import { JB_PRICES, QA_PRICES, jbPlanFromAmount } from "../lib/ceny.js";
await import("../public/i18n/i18n.js"); await import("../public/i18n/d-core.js"); await import("../public/i18n/d-etykieta.js");
const src = fs.readFileSync("public/i18n/i18n.js", "utf8"), P = vm.runInNewContext("(" + src.match(/var PRICES = (\{[\s\S]*?\n  \});/)[1] + ")");
const PLN = { basic: "49.99", pro: "149.99", vip: "399.99", document: "50", training: "500", emergency: "199" };
for (const m of ["gb", "eu"]) {
  for (const k in PLN) assert.equal(P[m][PLN[k]], QA_PRICES[m][k], `QA ${m} ${k}`);
  for (const k in JB_PRICES.pl) assert.equal(P[m][String(JB_PRICES.pl[k])], JB_PRICES[m][k], `JB ${m} ${k}`);
}
// Euro = złote × 1,6 / 4,4388 (NBP 23.12.2026), zaokrąglone do x,x9.
for (const [pl, eu] of [...Object.keys(PLN).map((k) => [Number(PLN[k]), QA_PRICES.eu[k]]), ...Object.keys(JB_PRICES.pl).map((k) => [JB_PRICES.pl[k], JB_PRICES.eu[k]])]) assert(Math.abs(eu - pl * 1.6 / 4.4388) <= 0.1, `${pl} zł → ${eu} €`);
assert.equal(jbPlanFromAmount(899, "eur"), "pro"); assert.equal(jbPlanFromAmount(12939, "eur"), "premium");
const t = globalThis.JBI18n.translator();
assert.equal(t("Masz 3 z 14 dokumentów"), "You have 3 of 14 documents"); assert.equal(t("Zapisz"), "Save"); assert.equal(t("5 stycznia 2027"), "5 January 2027");
const D = "public/quality/training/course/data/", shape = (v) => (Array.isArray(v) ? v.map(shape) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v === "string" ? "s" : v);
for (const f of fs.readdirSync(D).filter((x) => x.endsWith(".js"))) {
  const run = (p) => { const w = {}; vm.runInNewContext(fs.readFileSync(p, "utf8"), { window: w }); return w; };
  assert.deepEqual(JSON.stringify(shape(run(D + f))), JSON.stringify(shape(run(D + "en/" + f))), "kurs " + f);
}
for (const f of fs.readdirSync("content/quality/pl").filter((x) => x.startsWith("GA-"))) assert(fs.readdirSync("content/quality/en").some((x) => x.startsWith(f.slice(0, 7))), "brak wersji angielskiej " + f);
const a = JSON.parse(fs.readFileSync("public/quality/przepisy/dane.json")), b = JSON.parse(fs.readFileSync("public/quality/przepisy/dane.en.json"));
assert.equal(a.R.length, b.R.length); a.R.forEach((r, i) => assert.deepEqual([r.b, r.x], [b.R[i].b, b.R[i].x]));
console.log("OK – ceny, słowniki, kursy i przepisy po angielsku");
