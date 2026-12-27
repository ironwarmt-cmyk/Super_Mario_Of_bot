// Dopasowanie wycofań (GIS, RASFF) do produktów i alergii użytkownika JB – ta sama logika co w aplikacji
// (src/recallMatch.ts, src/allergens.ts). Autor: MT
export const fold = (s) => String(s || "").toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

const STOP = new Set("oraz dla bez lub the and with produkt produkty partia partii data kategoria kategorii sztuk szt opakowanie opakowania gram kg ml litr naturalny naturalna swiezy swieza polska polski kraj pochodzenia zglosil ryzyko powazne alert rasff gis ostrzezenie mozliwa obecnosc jednej jednego".split(" "));
const tokens = (s) => fold(s).split(" ").filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w));
const near = (a, b) => { const n = Math.min(a.length, b.length, 5); return n >= 4 ? a.slice(0, n) === b.slice(0, n) : a === b; };

export function matchesRecall(productName, recall) {
  const p = tokens(productName);
  if (!p.length) return false;
  const r = tokens(`${recall.title} ${recall.what || ""} ${recall.title_en || ""} ${recall.what_en || ""}`);
  if (!r.length) return false;
  const hits = p.filter((w) => r.some((x) => near(w, x))).length;
  if (p.length === 1) return hits === 1 && p[0].length >= 6;
  return hits >= 2;
}

// Słowa alergenów po polsku i angielsku (komunikaty RASFF są często po angielsku).
const ALLERGEN_TERMS = {
  gluten: ["gluten", "pszen", "wheat", "zyto", "jeczmie", "barley", "owies", "oats"],
  skorupiaki: ["skorupiak", "krewet", "crustacean", "shrimp", "prawn"],
  jaja: ["jaja", "jajka", "jajek", "egg"],
  ryby: ["ryby", "ryba", "fish"],
  orzeszki: ["orzeszki ziemne", "arachid", "peanut", "groundnut"],
  soja: ["soja", "soi", "soy"],
  mleko: ["mleko", "mleka", "laktoz", "milk", "lactose", "dairy"],
  orzechy: ["orzech", "migdal", "nuts", "almond", "hazelnut", "cashew", "pistachio", "walnut"],
  seler: ["seler", "celery"],
  gorczyca: ["gorczyc", "musztard", "mustard"],
  sezam: ["sezam", "sesame"],
  siarczyny: ["siarczyn", "dwutlenek siarki", "sulphite", "sulfite", "sulfur dioxide", "sulphur dioxide", "e220"],
  lubin: ["lubin", "lupin"],
  mieczaki: ["mieczak", "mollusc", "mussel", "squid"]
};
export const ALLERGEN_LABEL = { gluten: "gluten", skorupiaki: "skorupiaki", jaja: "jaja", ryby: "ryby", orzeszki: "orzeszki ziemne", soja: "soję", mleko: "mleko", orzechy: "orzechy", seler: "seler", gorczyca: "gorczycę", sezam: "sezam", siarczyny: "siarczyny", lubin: "łubin", mieczaki: "mięczaki" };

/** Alergeny, o które chodzi w wycofaniu (tylko gdy wycofanie dotyczy niezadeklarowanego alergenu). */
export function recallAllergens(recall) {
  const all = fold(`${recall.title} ${recall.what || ""} ${recall.why || ""}`);
  if (!/alergen|niezadeklar|undeclared|allergen|nieoznakow|brak informacji o/.test(all)) return [];
  return Object.entries(ALLERGEN_TERMS).filter(([, terms]) => terms.some((t) => all.includes(fold(t)))).map(([k]) => k);
}

export const recallId = (r) => fold(r.src || `${r.title} ${r.date}`).slice(0, 180);

/** Powód, dla którego wycofanie dotyczy użytkownika, albo null. */
export function personalReason(recall, products, allergies) {
  const p = products.find((name) => matchesRecall(name, recall));
  if (p) return { kind: "product", text: `masz „${p}” w lodówce lub na liście zakupów` };
  const a = recallAllergens(recall).filter((k) => allergies.includes(k));
  if (a.length) return { kind: "allergen", text: `niezadeklarowany alergen: ${a.map((k) => ALLERGEN_LABEL[k] || k).join(", ")} – w Twoim profilu` };
  return null;
}
