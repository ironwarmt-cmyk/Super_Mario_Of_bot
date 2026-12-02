// Testy regresji weryfikacji etykiet – przypadek z raportu JB-ETY-20261129-18367B (rumsztyk wołowy, Janex).
// Uruchom: node tests/label-regression.mjs
import fs from "node:fs";
import assert from "node:assert/strict";
import { ruleFindings, mergeFindings, parseBielik, GROUPS, ocrQuality, extractMeta, bielikPrompt } from "../lib/label-law.js";
import { buildReport } from "../lib/label-report.js";

const dir = new URL("./fixtures/", import.meta.url);
const good = fs.readFileSync(new URL("rumsztyk-dobry.txt", dir), "utf8");
const bad = fs.readFileSync(new URL("rumsztyk-ocr-zly.txt", dir), "utf8");
const product = "Produkt miesny", process = "Przygotowanie, naparzanie pieczenie weryfikacja temp, pieczenie pakowanie etykietowanie";
const ctx = { rola: "dystrybutor", kanal: "detal", opak: "opakowany", pow: "duza", rynek: "pl" };

// Odpowiedź modelu odtworzona z fałszywych ustaleń raportu z 29.11.2026.
const modelOut = JSON.stringify([
  { fragment: "", status: "brak", waga: "krytyczna", opis: "Nie znaleziono daty minimalnej trwałości ani terminu przydatności do spożycia.", podstawa: "FIC-24" },
  { fragment: "", status: "błąd", waga: "krytyczna", opis: "Wykaz składników jest nieczytelny i zawiera błędy typograficzne/garbling.", podstawa: "FIC-18" },
  { fragment: "", status: "błąd", waga: "krytyczna", opis: "Alergeny są wymienione w osobnym bloku tekstu, a nie w wykazie składników z wyróżnieniem.", podstawa: "FIC-21" },
  { fragment: "", status: "brak", waga: "średnia", opis: "Brak znaku ℮ przy ilości nominalnej.", podstawa: "PL-PACZ" },
  { fragment: "", status: "brak", waga: "średnia", opis: "Brak informacji o kraju pochodzenia mięsa wołowego.", podstawa: "FIC-26" },
  { fragment: "", status: "błąd", waga: "krytyczna", opis: "Wartość energetyczna musi być wyrażona zarówno w kJ, jak i kcal.", podstawa: "FIC-32" },
  { fragment: "", status: "brak", waga: "krytyczna", opis: "Nie znaleziono adresu podmiotu.", podstawa: "FIC-9H" },
  { fragment: "Hłuszczowe", status: "błąd", waga: "średnia", opis: "Błąd pisowni w nazwie składnika odżywczego 'tłuszczowe'.", podstawa: "FIC-30" },
  { fragment: "100g", status: "błąd", waga: "średnia", opis: "Brak spacji między wartością liczbową a jednostką miary.", podstawa: "RED" },
  { fragment: "24 godzin", status: "błąd", waga: "średnia", opis: "Błąd fleksji: poprawnie 24 godziny.", podstawa: "RED" },
]);

function run(text) {
  const ocr = ocrQuality(text);
  const rules = ruleFindings({ text, product, process, ctx });
  const model = GROUPS.map((g) => parseBielik(modelOut, text, g) || []);
  const findings = mergeFindings(text, [rules, ...model], { ocr });
  return { ocr, findings, report: buildReport({ findings, text, product, process, ctx, ocr }) };
}
let passed = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); passed++; };

// ---- Dobry odczyt (tekst z oryginalnej etykiety) ----
{
  const { ocr, findings, report } = run(good);
  const R = report.findings, crit = R.filter((f) => f.cls === "krytyczna");
  ok(ocr.level === "dobra", `jakość odczytu dobrej etykiety: ${ocr.level}`);
  ok(extractMeta(good, product).name === "Rumsztyk wołowy or 100g*5szt=0,5kg", `nazwa: ${extractMeta(good, product).name}`);
  ok(R.some((f) => f.law === "FIC-17" && f.frag === "or"), "kod „or” w nazwie wykryty");
  ok(!R.some((f) => f.law === "FIC-17" && f.frag === "e"), "brak fałszywego kodu „e”");
  for (const law of ["FIC-24", "FIC-9H", "FIC-26", "FIC-32", "PL-PACZ", "FIC-18"]) ok(!R.some((f) => f.law === law && (f.cls === "krytyczna" || f.cls === "srednia") && !f.frag), `brak fałszywego „braku” ${law}`);
  ok(!R.some((f) => f.law === "FIC-21" && f.cls === "krytyczna"), "alergeny: „może zawierać” nie jest mylone ze składem");
  ok(!R.some((f) => f.law === "RED" && f.cls !== "weryfikacja" && f.cls !== "zgodne"), "redakcja tylko jako uwaga");
  ok(!R.some((f) => /24 godzin/.test(f.frag) && f.cls !== "zgodne"), "„max. 24 godzin” nie jest błędem");
  ok(R.some((f) => f.law === "FIC-30" && f.frag.includes("-g")), "cukry „-g” wykryte");
  ok(crit.length === 1 && crit[0].law === "FIC-30", `jedyna krytyczna to cukry „-g”: ${crit.map((f) => f.law + ":" + f.frag).join(", ")}`);
  ok(R.some((f) => f.law === "FIC-Z6A7"), "produkt formowany – uwaga o „z połączonych kawałków mięsa”");
  ok(R.some((f) => f.law === "FIC-Z8-4" && /Sprzeczność/.test(f.msg)), "sprzeczność proces (pieczenie) vs „spożyć po obróbce termicznej”");
  ok(!R.some((f) => f.law === "H853-T" && f.cls === "krytyczna"), "+6 °C nie jest krytyczne przy wyrobie pieczonym (do weryfikacji)");
  ok(R.some((f) => f.law === "FIC-Z6A1" && f.cls === "srednia"), "„głęboko mrożony” przy nazwie – uchybienie średnie");
  ok(R.some((f) => f.law === "FIC-34" && f.cls === "srednia"), "układ liniowy – uchybienie średnie");
  const keys = R.map((f) => `${f.law}|${f.cls}|${f.msg.slice(0, 40)}`); ok(new Set(keys).size === keys.length, "brak duplikatów");
  ok(/ZASADY OCENY/.test(bielikPrompt({ group: GROUPS[0], product, process, text: good, rules: ruleFindings({ text: good, product, process, ctx }), ctx })), "polecenie dla Bielika zawiera zasady oceny");
}

// ---- Zły odczyt OCR (jak w raporcie z 29.11.2026) ----
{
  const { ocr, report } = run(bad);
  const R = report.findings;
  ok(ocr.level !== "dobra", `zły odczyt rozpoznany: ${ocr.level}`);
  ok(!R.some((f) => f.cls === "krytyczna" && !f.frag), "żadnej krytycznej „bez fragmentu” przy złym odczycie");
  ok(!R.some((f) => f.law === "FIC-17" && f.frag === "e"), "brak fałszywego kodu „e”");
  ok(!R.some((f) => /Hłuszczowe/.test(f.frag) && f.cls !== "weryfikacja"), "literówka OCR nie jest błędem etykiety");
  ok(R[0] && /odczyt/i.test(R.find((f) => f.law === "FIC-13-1" && /odczyt/i.test(f.msg))?.msg || ""), "raport ostrzega o jakości odczytu");
  ok(report.ocr.level === ocr.level && /odczyt/i.test(report.verdict.text + report.verdict.label), "werdykt mówi o jakości odczytu");
}
console.log(`OK – ${passed} sprawdzeń`);
