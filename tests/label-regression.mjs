// Testy regresji weryfikacji etykiet – przypadek z raportu JB-ETY-20261129-18367B (rumsztyk wołowy, Janex).
// Uruchom: node tests/label-regression.mjs
import fs from "node:fs";
import assert from "node:assert/strict";
import { ruleFindings, mergeFindings, parseBielik, GROUPS, ocrQuality, extractMeta, bielikPrompt } from "../lib/label-law.js";
import { buildReport } from "../lib/label-report.js";
import { applyLessons, lessonsPrompt, signature } from "../lib/label-learning.js";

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
// ---- Olej rzepakowy rafinowany (raporty JB-ETY-20261203-CD7EE2 i -D5DC95, odczyt OCR 77%) ----
{
  const text = fs.readFileSync(new URL("olej-darilo-ocr.txt", dir), "utf8");
  const p2 = "Olej rzepakowy rafinowany", c2 = { pow: "duza", opak: "opakowany", rola: "paczkujacy", kanal: "b2b", rynek: "pl" };
  const ocr = ocrQuality(text, 77);
  const rules = ruleFindings({ text, product: p2, process: "Olej rzepakowy 100% konfekcjonowany do butelek pet o pojemności 5 litrów", ctx: c2 });
  const report = buildReport({ findings: mergeFindings(text, [rules], { ocr }), text, product: p2, process: "x", ctx: c2, ocr });
  const R = report.findings;
  ok(!R.some((f) => f.law === "FIC-17" && f.frag === "md"), "szum OCR „md” nie jest kodem w nazwie");
  ok(/Olej rzepakowy rafinowany/.test(report.title), "tytuł z nazwy podanej przy zleceniu, nie z szumu OCR");
  ok(!R.some((f) => f.law === "FIC-23" && f.cls === "zgodne" && /0\s?g/.test(f.frag)), "„0g” z tabeli nie jest ilością netto");
  ok(R.some((f) => f.law === "FIC-24" && f.cls === "zgodne"), "odesłanie „data na górnej części butelki” uznane");
  ok(R.some((f) => f.law === "UE-PARTIA" && /art\. 5/.test(f.msg)), "data jako oznaczenie partii – warunek dzień i miesiąc");
  ok(R.some((f) => f.law === "PL-GMO") && !R.some((f) => f.law === "GMO-13"), "„bez GMO” oceniane według ustawy z 2019, nie rozp. 1829/2003");
  ok(R.some((f) => f.law === "FIC-7" && /pierwszego tłoczenia/i.test(f.msg)), "rafinowany + „z pierwszego tłoczenia” zawsze zgłaszane");
  ok(report.nutrition.length > 0 && !R.some((f) => f.law === "FIC-32"), "tabela odżywcza wykryta mimo braku nagłówka i „100 9”");
  ok(report.counts.krytyczna === 0, "brak fałszywych niezgodności krytycznych");
}
// ---- Uczenie się z ocen użytkowników ----
{
  const model = { st: "brak", law: "FIC-26", src: "AI (chmura)", frag: "", msg: "Brak wskazania kraju lub miejsca pochodzenia oleju rzepakowego. Do zrobienia: dodać kraj pochodzenia." };
  const similarModel = { ...model, msg: "Brak informacji o kraju pochodzenia oleju słonecznikowego – dodać kraj pochodzenia." };
  const rule = { st: "uwaga", law: "FIC-13-2", src: "reguła", frag: "", msg: "Sprawdź na projekcie do druku wysokość małej litery „x” – co najmniej 1,2 mm." };
  const lesson = (f, o = {}) => ({ law: f.law, signature: signature(f), example_msg: f.msg, status: "auto", action: f.src === "reguła" ? "downgrade" : "drop", votes_false: 1, votes_true: 0, comments: ["nieobowiązkowe dla oleju"], ...o });
  const one = applyLessons([model], [lesson(model)]);
  ok(one.length === 1 && one[0].st === "uwaga" && /wcześniej oceniane jako błędne/.test(one[0].msg), "1 ocena „błędne” → ustalenie modelu obniżone do weryfikacji");
  ok(applyLessons([similarModel], [lesson(model, { votes_false: 2 })]).length === 0, "2 oceny „błędne” → podobne ustalenie modelu odrzucone");
  ok(applyLessons([model], [lesson(model, { votes_false: 2, votes_true: 3 })]).length === 1, "więcej ocen „trafne” niż „błędne” → lekcja nie działa");
  ok(applyLessons([model], [lesson(model, { votes_false: 5, status: "rejected" })]).length === 1, "odrzucona lekcja nie działa");
  ok(applyLessons([rule], [lesson(rule, { votes_false: 5 })])[0].msg === rule.msg, "reguła automatu bez zatwierdzenia – bez zmian");
  ok(applyLessons([rule], [lesson(rule, { status: "approved", action: "drop" })]).length === 0, "zatwierdzona lekcja usuwa ustalenie reguły");
  ok(/NIE zgłaszaj/.test(lessonsPrompt([lesson(model)], ["FIC-26"])) && lessonsPrompt([lesson(model)], ["FIC-30"]) === "", "lekcje trafiają do polecenia właściwej części analizy");
  ok(/LEKCJE Z OCEN/.test(bielikPrompt({ group: GROUPS[1], product: "x", process: "x", text: "Składniki: woda", rules: [], ctx: {}, lessons: [lesson(model)] })), "polecenie dla modelu zawiera lekcje");
}
console.log(`OK – ${passed} sprawdzeń`);
