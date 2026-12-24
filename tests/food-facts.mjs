// Test reguł asystenta: node tests/food-facts.mjs. Autor: MT
import assert from "node:assert/strict";
import { emergency, factsFor, knownLinks } from "../lib/food-facts.js";
import { extractText } from "../lib/ai-call.js";
import { cleanAnswer } from "../lib/clean-answer.js";
for (const q of ["Zjadłem orzechy i puchnie mi język, trudno mi oddychać. Co robić?", "Syn zjadł ciastko i się dusi, ma obrzęk twarzy", "Duszę się po zjedzeniu krewetek"]) assert.ok(emergency(q).startsWith("Zadzwoń teraz"), q);
for (const q of ["Co to jest wstrząs anafilaktyczny?", "Czy mogę zjeść jogurt po terminie?", "duszone mięso: jak długo w lodówce?", "Jakie są objawy anafilaksji po orzechach?", "spuchnięte wieczko jogurtu, czy to bezpieczne?"]) assert.equal(emergency(q), "", q);
assert.match(factsFor("W ilu dniach sklep musi odpowiedzieć na reklamację?").text, /UZNAŁ/);
assert.match(factsFor("Zawartość truskawek w jogurcie truskawkowym").text, /OBOWIĄZKOWY/);
assert.equal(factsFor("kawa mielona").text, "");
assert.deepEqual(knownLinks(["https://isap.sejm.gov.pl/isap.nsf/download.xsp/WDU20141.pdf", "https://www.gov.pl/web/gis/a/", "https://europa.eu"], ["https://gov.pl/web/gis/a", "https://europa.eu/"]), ["https://www.gov.pl/web/gis/a/"]);
const m = (...t) => ({ output: t.map((text) => ({ type: "message", content: [{ type: "output_text", text }] })) });
const L = "ustawy o bezpieczeństwie żywności i żywienia mówi, że produktów po dacie nie wolno sprzedawać w sklepie.";
assert.equal(extractText(m("Data dotyczy jakości. Art. ", "52 " + L)), "Data dotyczy jakości. Art. 52 " + L);
assert.equal(extractText(m("Szkic.", "Artykuł 52 " + L)), "Artykuł 52 " + L);
assert.equal(cleanAnswer("52 " + L).ok, false); assert.equal(cleanAnswer("E330 to kwas cytrynowy, dodatek do żywności.").ok, true);
console.log("OK");
assert.equal(cleanAnswer("Ser z surowego mleka nie jest zalecany w ciąży. Even ser z mleka pasteryzowanego należy podgrzać.").ok, false);
assert.equal(cleanAnswer("Sklep odpowiada w 14\u202fdniach od reklamacji.").text, "Sklep odpowiada w 14 dniach od reklamacji.");
