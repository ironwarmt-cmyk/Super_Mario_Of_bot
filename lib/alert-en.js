// Alerty RASFF powstają z szablonów (supabase/functions/recall-ingest/rasff.ts), więc szablony tłumaczymy słownikiem,
// bez modelu: szybko i zawsze tak samo. Modelowi zostają tylko nazwy produktów i opisy z GIS. Autor: MT
import TEKSTY from "./alert-en-teksty.js";
const S = {
  "RASFF nie podaje publicznie numeru partii.": "RASFF does not publish the batch number.",
  "Sprawdź, czy sprzedawca lub producent ogłosił wycofanie.": "Check whether the seller or manufacturer has announced a recall.",
  "Sprawdź numery partii i daty w komunikacie GIS (link poniżej).": "Check the batch numbers and dates in the GIS notice (link below).",
  "Nazwa firmy jest w komunikacie GIS (link poniżej).": "The company name is in the GIS notice (link below).",
  "Szczegóły w źródle": "Details in the source",
  "Produkt jest wycofywany także od konsumentów.": "The product is also being recalled from consumers.",
  "Jeśli go masz, nie jedz go i zwróć do sklepu.": "If you have it, do not eat it and return it to the shop.",
  "Jeśli go masz, nie używaj go do żywności i zwróć do sklepu.": "If you have it, do not use it for food and return it to the shop.",
  "Produkt jest wycofywany ze sprzedaży.": "The product is being withdrawn from sale.",
  "Jeśli go masz, nie jedz go i zapytaj sprzedawcę o partię.": "If you have it, do not eat it and ask the seller about the batch.",
  "Jeśli go masz, nie używaj go do żywności i zapytaj sprzedawcę o partię.": "If you have it, do not use it for food and ask the seller about the batch.",
  "Według RASFF produktu prawdopodobnie nie ma już w sprzedaży.": "According to RASFF the product is probably no longer on sale.",
  "Sprawdź zapasy w domu, także zamrażarkę.": "Check your supplies at home, including the freezer.",
  "RASFF ocenił ryzyko jako niepoważne.": "RASFF assessed the risk as not serious.",
  "W razie wątpliwości zapytaj sprzedawcę o partię.": "If in doubt, ask the seller about the batch.",
  "Jeśli masz ten produkt, nie jedz go, dopóki sprzedawca nie potwierdzi, że Twoja partia nie jest objęta zgłoszeniem.": "If you have this product, do not eat it until the seller confirms that your batch is not covered by the notification.",
  "Jeśli masz ten produkt, nie używaj go do żywności, dopóki sprzedawca nie potwierdzi, że Twoja partia nie jest objęta zgłoszeniem.": "If you have this product, do not use it for food until the seller confirms that your batch is not covered by the notification.",
  "Można go zwrócić do sklepu.": "It can be returned to the shop.",
  "Polska jest wśród krajów, których dotyczy zgłoszenie.": "Poland is among the countries concerned by the notification.",
  "Ostrzeżenie GIS": "GIS warning", "Aktualizacja GIS": "GIS update",
  "Nie należy spożywać partii produktu określonej w tym komunikacie.": "Do not eat or drink the product batch specified in this notice.",
  "Nie należy spożywać wskazanej w komunikacie partii produktów.": "Do not eat the product batch indicated in the notice.",
  "Nie należy spożywać wskazanych w komunikacie partii produktów.": "Do not consume the product batches indicated in the notice."
};
const W = {
  "Alergen spoza etykiety": "Undeclared allergen", "Norowirus": "Norovirus", "Wirus zapalenia wątroby": "Hepatitis virus", "Kanabidiol (CBD)": "Cannabidiol (CBD)", "THC i CBD": "THC and CBD", "Ołów": "Lead", "Kadm": "Cadmium",
  "Rtęć": "Mercury", "Arsen": "Arsenic", "Nikiel": "Nickel", "Glin": "Aluminium", "Bisfenol A": "Bisphenol A", "Wielopierścieniowe węglowodory aromatyczne (WWA)": "Polycyclic aromatic hydrocarbons (PAH)",
  "Doksycyklina (antybiotyk)": "Doxycycline (antibiotic)", "Tlenek etylenu": "Ethylene oxide", "Chlorpiryfos": "Chlorpyrifos", "Fragmenty szkła": "Glass fragments", "Fragmenty metalu": "Metal fragments",
  "Fragmenty plastiku": "Plastic fragments", "Cyjanowodór": "Hydrogen cyanide", "Pleśń": "Mould", "Alkaloidy pirolizydynowe": "Pyrrolizidine alkaloids", "gluten": "gluten", "mleko": "milk", "jaja": "eggs", "ryby": "fish",
  "skorupiaki": "crustaceans", "mięczaki": "molluscs", "orzeszki ziemne": "peanuts", "soja": "soybeans", "orzechy": "nuts", "seler": "celery", "gorczyca": "mustard", "sezam": "sesame", "łubin": "lupin", "siarczyny": "sulphites",
  "drobnoustroje chorobotwórcze": "pathogenic microorganisms", "pozostałości pestycydów": "pesticide residues", "pozostałości leków weterynaryjnych": "residues of veterinary medicines", "naturalne toksyny": "natural toxins",
  "mykotoksyny": "mycotoxins", "metale ciężkie": "heavy metals", "przenikanie z wyrobu do żywności": "migration from the article into food", "zanieczyszczenia środowiskowe": "environmental contaminants",
  "niezadeklarowany alergen": "undeclared allergen", "nowa żywność bez zezwolenia": "unauthorised novel food", "niedozwolony skład": "unauthorised composition", "ciała obce": "foreign bodies", "dodatki do żywności": "food additives",
  "błędne oznakowanie": "incorrect labelling", "ryzyko ocenione jako niepoważne": "risk assessed as not serious", "ryzyko potencjalnie poważne": "potentially serious risk", "ryzyko poważne": "serious risk", "brak ryzyka": "no risk", "ryzyko w ocenie": "risk under assessment",
  "Alert RASFF": "RASFF alert", "Zgłoszenie RASFF nr": "RASFF notification no."
};
const KEYS = Object.keys(W).sort((a, b) => b.length - a.length), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE = new RegExp(`(?<![\\p{L}])(${KEYS.map(esc).join("|")})(?![\\p{L}])`, "gu");
const words = (s) => s.replace(RE, (m) => W[m]);
const LEFT = /[ąćęłńóśźż]/i;
const COUNTRY = (() => {
  const pl = new Intl.DisplayNames(["pl"], { type: "region" }), en = new Intl.DisplayNames(["en"], { type: "region" }), m = {};
  for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const c = String.fromCharCode(a, b); try { const p = pl.of(c), e = en.of(c); if (p && p !== c) m[p] = e; } catch {} }
  return m;
})();
const country = (s) => s.split(",").map((x) => COUNTRY[x.trim()] || x.trim()).join(", ");

/** Zwraca angielski tekst, gdy cały pochodzi z szablonu, w innym razie null. */
export function fixedAlertText(field, text) {
  const t = String(text || "").trim();
  if (!t) return "";
  if (S[t] || TEKSTY[t]) return S[t] || TEKSTY[t];
  if (field === "sev") { const x = words(t); return x !== t && !LEFT.test(x) ? x : null; }
  if (field === "firm") {
    const m = t.match(/^kraj pochodzenia: (.+?); zgłosił: (.+)$/);
    return m ? `country of origin: ${country(m[1])}; notified by: ${country(m[2])}` : /[;:]/.test(t) || /\b(importer|dystrybutor|producent)\b/i.test(t) ? null : t; // nazwa i adres firmy bez zmian
  }
  if (field === "why" && /Zgłoszenie RASFF nr/.test(t)) { const x = words(t); return LEFT.test(x) ? null : x; }
  if (field === "batch" || field === "todo") {
    const al = /^Osoby z alergią lub nietolerancją(?: \(([^)]+)\))? nie powinny jeść tego produktu\./;
    let rest = t, head = "";
    const m = t.match(al);
    if (m) { head = `People with an allergy or intolerance${m[1] ? ` (${words(m[1])})` : ""} should not eat this product.`; rest = t.slice(m[0].length).trim(); }
    const out = rest ? rest.split(/(?<=\.)\s+(?=[A-ZŁŚŻ])/).map((x) => S[x]) : [];
    if (out.every(Boolean) && (out.length || head)) return [head, ...out].filter(Boolean).join(" ");
    if (field === "batch" && !/[a-ząćęłńóśźż]{3}/i.test(t.replace(/\b(data|EAN)\b/gi, ""))) return t.replace(/\bdata:/g, "date:");
  }
  return null;
}
/** Tytuł „Zagrożenie: produkt” → angielskie zagrożenie; produkt zostaje do przetłumaczenia. */
export function splitAlertTitle(title) {
  const m = String(title || "").match(/^([^:]{3,60}): (.+)$/);
  if (!m) return null;
  const h = words(m[1]);
  return LEFT.test(h) || (h === m[1] && !/^(Salmonella|Listeria monocytogenes|Escherichia coli|Clostridium|Campylobacter|Bacillus cereus|THC|Aflatoks|Ochratoks|Histamin)/.test(h)) ? null : { hazard: h, product: m[2] };
}
