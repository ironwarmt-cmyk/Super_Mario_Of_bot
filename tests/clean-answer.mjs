// Test porządkowania odpowiedzi asystenta (przypadki z audytu 24.12.2026): node tests/clean-answer.mjs. Autor: MT
import assert from "node:assert/strict";
import { cleanAnswer, cutAtSentence, isEnglish } from "../lib/clean-answer.js";
const PL = 'Oznaczenie "może zawierać mleko" na etykiecie oznacza, że produkt nie zawiera mleka jako składnika celowo dodanego, ale istnieje ryzyko jego obecności. Dla osoby z alergią na mleko nawet śladowe ilości mogą wywołać poważną reakcję, dlatego zaleca się unikanie takich produktów.';
const leak = `My search for "GIS może zawierać" did not directly yield specific official guidelines from GIS about the legal interpretation of these statements. However, the search results provided relevant context about Regulation (EU) No 1169/2011. From the search results, it's clear that:\n* Such statements are not explicitly regulated in terms of their wording by Regulation (EU) No 1169/2011.\nTherefore, I have enough information to answer the user's question.\n1. Explain what "może zawierać mleko" means: potential cross-contamination.\n2. Advise against consumption for someone with a milk allergy.\n4. Recommend consulting official sources for detailed legal texts.${PL}`;
const a = cleanAnswer(leak); assert.ok(a.ok, a.text); assert.ok(a.text.startsWith("Oznaczenie"), a.text); assert.ok(!/search|Regulation/.test(a.text));
const dup = cleanAnswer("Tak, GIS wydał ostrzeżenie i zalecił niespożywanie produktu.\n* Partie z datą 31.12.2027.\nŹródła:\nInspektorat Sanitarny (GIS) wydał ostrzeżenie dotyczące pestek.\n\nŹródła: https://www.gov.pl/web/gis/x");
assert.equal(dup.text, "Tak, GIS wydał ostrzeżenie i zalecił niespożywanie produktu.\n• Partie z datą 31.12.2027."); assert.deepEqual(dup.urls, ["https://www.gov.pl/web/gis/x"]);
const ref = cleanAnswer("Sprzedaż po tej dacie jest zabroniona [2, 7, 13]. Możesz złożyć reklamację [16].\n\nŹródła:\n[1]\n[8] https://eur-lex.europa.eu/a"); assert.equal(ref.text, "Sprzedaż po tej dacie jest zabroniona. Możesz złożyć reklamację."); assert.equal(ref.urls.length, 1);
assert.equal(cleanAnswer(PL).text, PL); assert.ok(!isEnglish("Listeria monocytogenes to bakteria, która rozwija się także w lodówce."));
assert.ok(cutAtSentence("Pierwsze zdanie jest tu. Drugie zdanie jest dłuższe i nie zmieści się w limicie.", 45).endsWith("tu."));
console.log("OK");
const { actLinks } = await import("../lib/clean-answer.js");
assert.equal(actLinks("Zgodnie z ustawą o bezpieczeństwie żywności i żywienia oraz 1169/2011").length, 2); assert.equal(actLinks("E330 to kwas cytrynowy").length, 1); assert.equal(actLinks("Kawa mielona").length, 0);
