// Testy kreatora etykiety – node tests/kreator.mjs
import assert from "node:assert/strict";
import "../public/quality/etykieta/kreator.js";
const K = globalThis.JBKreator;
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const card = {
  name: "Kiełbasa wieprzowa parzona", brand: "Darilo", markets: ["PL", "DE", "CZ"], role: "producent",
  operator: { name: "Przykład Sp. z o.o.", address: "ul. Polna 1, 00-001 Warszawa" },
  lossPct: 10,
  ingredients: [
    { name: "mięso wieprzowe", names: { de: "Schweinefleisch" }, mass: 800, quid: true, nutr: { fat: 20, sat: 7, carb: 0, sugar: 0, protein: 18, salt: 0.1 } },
    { name: "woda", names: { de: "Wasser" }, mass: 150, isWater: true, nutr: { fat: 0, carb: 0, protein: 0, salt: 0 } },
    { name: "sól", names: { de: "Salz" }, mass: 20, nutr: { fat: 0, carb: 0, protein: 0, salt: 100 } },
    { name: "gorczyca", names: { de: "Senf" }, mass: 10, allergens: ["gorczyca"], nutr: { fat: 30, carb: 30, protein: 25, salt: 0 } },
    { name: "askorbinian sodu", names: { de: "Natriumascorbat" }, mass: 1, isAdditive: true, function: "przeciwutleniacz", functions: { de: "Antioxidationsmittel" }, nutr: { fat: 0, carb: 0, protein: 0, salt: 0.3 } },
  ],
  namesI18n: { de: "Brühwurst aus Schweinefleisch" },
  process: { map: true, meat: true },
  durability: { type: "useby", where: "data na boku opakowania", storage: "w temperaturze od 0 °C do 4 °C" },
  net: { value: "300", unit: "g", e: true }, pack: { areaCm2: 60 },
  mayContain: ["seler"], mayContainRisk: true, lotByDate: true,
  origin: { country: "Polska" },
};
const pl = K.build(card, "pl");
console.log(pl.text);
ok(/^Składniki: MIĘSO WIEPRZOWE|Składniki: mięso wieprzowe \(\d+/.test(pl.blocks.ingredients) || pl.blocks.ingredients.startsWith("Składniki: mięso wieprzowe"), "kolejność malejąca – mięso pierwsze");
ok(/mięso wieprzowe \((\d+)%\)/.test(pl.blocks.ingredients), "QUID mięsa");
ok(Number(pl.blocks.ingredients.match(/mięso wieprzowe \((\d+)%\)/)[1]) === 91, "QUID przy ubytku masy liczony do produktu gotowego (800/882 = 91%)");
ok(/woda/.test(pl.blocks.ingredients), "woda dodana > 5% po ubytku jest w wykazie");
ok(/GORCZYCA/.test(pl.blocks.ingredients), "alergen wyróżniony");
ok(/przeciwutleniacz: askorbinian sodu/.test(pl.blocks.ingredients), "dodatek z kategorią funkcjonalną");
ok(pl.blocks.mayContain === "Może zawierać: seler.", "może zawierać");
ok(pl.blocks.date === "Należy spożyć do: data na boku opakowania", "formuła daty");
ok(pl.blocks.lot === "Data jest jednocześnie numerem partii.", "data jako partia przy dniu i miesiącu");
ok(pl.blocks.statements.includes("Pakowano w atmosferze ochronnej."), "MAP");
ok(pl.blocks.nutrition && /kJ/.test(pl.blocks.nutrition.rows[0][1]), "tabela wartości odżywczej");
const N = K.nutrition(card).raw;
ok(Math.abs(N.fat - (800 * 0.2 + 10 * 0.3) / 882.9 * 100) < 0.01, "tłuszcz z receptury z ubytkiem masy");
ok(K.roundNut("salt", 0.005) === "0" && K.roundNut("salt", 0.5) === "0,50" && K.roundNut("fat", 12.4) === "12" && K.roundNut("fat", 4.26) === "4,3" && K.roundNut("sat", 0.08) === "0", "zaokrąglenia KE");
const de = K.build(card, "de");
ok(de.blocks.ingredients.startsWith("Zutaten: Schweinefleisch"), "wersja niemiecka");
ok(/Zu verbrauchen bis/.test(de.blocks.date), "formuła daty po niemiecku");
const chk = K.check(card);
ok(chk.some((x) => x.st === "brak" && /czeski: brak tłumaczenia/.test(x.msg)), "brak czeskiego tłumaczenia wykryty");
ok(chk.some((x) => /0,9 mm/.test(x.msg)), "powierzchnia < 80 cm² → 0,9 mm");
ok(chk.some((x) => /cyfry ilości nominalnej co najmniej 4 mm/.test(x.msg)), "300 g → cyfry 4 mm");
ok(!chk.some((x) => x.st === "brak" && /pochodzenia|chowu/.test(x.msg)), "mięso z krajem pochodzenia – bez braku");
const bad = { ...card, mayContain: ["gorczyca"], mayContainRisk: false, lotByDate: true, durability: { type: "min", months: 12 } };
const cb = K.check(bad);
ok(cb.some((x) => /oceny ryzyka/.test(x.msg)) && cb.some((x) => /już składnikiem/.test(x.msg)) && cb.some((x) => /dyr. 2011\/91/.test(x.law)), "błędy: może zawierać bez oceny ryzyka, alergen w składzie, data jako partia przy 12 mies.");
ok(K.build(bad, "pl").blocks.date.startsWith("Najlepiej spożyć przed końcem"), "12 miesięcy → „przed końcem”");
const cmp = K.compare("Kiełbasa wieprzowa parzona\nSkładniki: mięso wieprzowe, sól\n300 g\nPrzykład Sp. z o.o., ul. Polna 1", pl);
ok(cmp.find((x) => x.what === "Data" && !x.ok) && cmp.find((x) => x.what === "Wykaz składników" && x.ok), "tryb C: brak daty wykryty, wykaz jest");
// Tłumaczenie z serwera (tr) i język rosyjski
const tc = { ...card, labelLangs: ["pl", "en", "ru", "uk"], tr: {
  ru: { name: "Колбаса варёная свиная", ingredients: [{ name: "свинина" }, { name: "вода" }, { name: "соль" }, { name: "горчица" }, { name: "аскорбинат натрия", function: "антиоксидант" }], storage: "при температуре от 0 °C до 4 °C", where: "дата на боковой стороне упаковки", may: { seler: "сельдерей" } },
  uk: { name: "Ковбаса варена свиняча", ingredients: [{ name: "свинина" }, { name: "вода" }, { name: "сіль" }, { name: "гірчиця", compound: "**гірчиця**, оцет" }, { name: "аскорбат натрію", function: "антиоксидант" }], phrases: { ing: "Склад", may: "Може містити", ub: "Вжити до" }, may: { seler: "селера" } } } };
const ru = K.build(tc, "ru");
ok(ru.blocks.ingredients.startsWith("Состав: свинина (91%)") && /ГОРЧИЦА/.test(ru.blocks.ingredients) && /антиоксидант: аскорбинат натрия/.test(ru.blocks.ingredients), "rosyjski: formuły wbudowane + tłumaczenie z serwera, alergen wyróżniony");
ok(ru.blocks.mayContain === "Может содержать: сельдерей." && /^Употребить до: дата на боковой/.test(ru.blocks.date), "rosyjski: może zawierać i data");
const uk = K.build(tc, "uk");
ok(uk.blocks.ingredients.startsWith("Склад: свинина") && /ГІРЧИЦЯ, оцет/.test(uk.blocks.ingredients) && uk.blocks.mayContain === "Може містити: селера.", "ukraiński: formuły od tłumacza, znaczniki alergenów **");
const ck = K.check(tc);
ok(ck.some((x) => /rosyjski: tłumaczenie automatyczne/.test(x.msg)) && ck.some((x) => /TR TS 022/.test(x.msg)) && ck.some((x) => /angielski: brak tłumaczenia/.test(x.msg)) && ck.some((x) => /Niemcy: etykieta musi mieć treść w języku: niemiecki/.test(x.msg)), "kontrola języków etykiety i rynków");
console.log(`OK – ${n} sprawdzeń`);
