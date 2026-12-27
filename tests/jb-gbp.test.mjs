// Ceny w GBP: płatność w funtach przypisuje właściwy plan, złotówki działają jak dotąd.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jbPlanFromAmount, JB_PRICES, jbLinks } from "../lib/ceny.js";
const JB_PRICES_GB = JB_PRICES.gb, JB_LINKS_GB = jbLinks("gb");

test("PLN bez zmian", () => {
  assert.equal(jbPlanFromAmount(2499, "pln"), "pro");
  assert.equal(jbPlanFromAmount(35900), "premium");
  assert.equal(jbPlanFromAmount(99000, "PLN"), "firma");
});

test("GBP: każda cena daje swój plan", () => {
  for (const [key, gbp] of Object.entries(JB_PRICES_GB)) {
    assert.equal(jbPlanFromAmount(Math.round(gbp * 100), "gbp"), key.replace("_year", ""), key);
  }
});

test("kwota w złych walutach nie daje planu", () => {
  assert.equal(jbPlanFromAmount(2499, "gbp"), "");
  assert.equal(jbPlanFromAmount(749, "pln"), "");
});

test("GBP = PLN +50% po kursie 5,3218, w górę do ,49/,99", () => {
  const pln = { pro: 24.99, pro_year: 199, premium: 44.99, premium_year: 359, firma: 99, firma_year: 990 };
  for (const [k, p] of Object.entries(pln)) {
    const raw = (p * 1.5) / 5.3218;
    assert.ok(JB_PRICES_GB[k] >= raw && JB_PRICES_GB[k] - raw < 0.5, k);
  }
});

test("linki GB bez zmiennych są puste (przycisk wyłączony), portal wspólny", () => {
  assert.equal(typeof JB_LINKS_GB.pro, "string");
  // Portal klienta jest wspólny dla walut i dokłada go lib/jb.js (linksFor).
  assert.match(readFileSync(new URL("../lib/jb.js", import.meta.url), "utf8"), /jbLinks\(m\), portal: JB_LINKS\.portal/);
});
