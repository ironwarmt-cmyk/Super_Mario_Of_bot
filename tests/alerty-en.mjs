// Alerty po angielsku: szablony RASFF bez modelu, liczby i partie bez zmian. Autor: MT
import assert from "node:assert";
import { fixedAlertText, splitAlertTitle } from "../lib/alert-en.js";
import { recallData } from "../lib/tlumacz.js";
const x = { title: "Alergen spoza etykiety (gluten): Batony proteinowe z Czech", what: "Batony proteinowe (Czechy)", sev: "Alert RASFF · ryzyko poważne", batch: "RASFF nie podaje publicznie numeru partii. Sprawdź, czy sprzedawca lub producent ogłosił wycofanie.",
  todo: "Osoby z alergią lub nietolerancją (gluten) nie powinny jeść tego produktu. Można go zwrócić do sklepu. Polska jest wśród krajów, których dotyczy zgłoszenie.", why: "Alergen spoza etykiety (gluten). Zgłoszenie RASFF nr 2026.11118.", firm: "kraj pochodzenia: Czechy; zgłosił: Czechy" };
const { data, done } = await recallData(x, async () => { throw new Error("model niepotrzebny"); });
assert(done); assert.equal(data.title, "Undeclared allergen (gluten): Protein bars from Czechia"); assert.equal(data.firm, "country of origin: Czechia; notified by: Czechia");
assert.equal(data.todo, "People with an allergy or intolerance (gluten) should not eat this product. It can be returned to the shop. Poland is among the countries concerned by the notification.");
assert.equal(fixedAlertText("todo", "Nieznane zalecenie."), null, "nieznany tekst idzie do tłumacza, nie do kosza");
assert.deepEqual(splitAlertTitle("Ołów: Talerz obiadowy"), { hazard: "Lead", product: "Talerz obiadowy" });
const bad = await recallData({ ...x, title: "Salmonella: Nowy produkt", what: "Nowy produkt" }, async (t) => t);
assert.equal(bad.data.title, "Salmonella: Nowy produkt");
console.log("OK – alerty po angielsku");
