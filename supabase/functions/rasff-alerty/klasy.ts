// Podział zgłoszeń RASFF na branże i zagrożenia. Nazwy polskie są w public/quality/rasff/dane.js (te same klucze). Autor: MT

const CAT: Record<string, string[]> = {
  "fruits and vegetables": ["owoce_warzywa"], "poultry meat and poultry meat products": ["drob"], "nuts, nut products and seeds": ["orzechy"],
  "dietetic foods, food supplements and fortified foods": ["suplementy"], "feed materials": ["pasze"], "compound feeds": ["pasze"], "feed additives": ["pasze"], "feed premixtures": ["pasze"], "pet food": ["pasze"], "animal by-products": ["pasze"],
  "fish and fish products": ["ryby"], "bivalve molluscs and products thereof": ["ryby"], "crustaceans and products thereof": ["ryby"], "cephalopods and products thereof": ["ryby"], "gastropods": ["ryby"],
  "meat and meat products (other than poultry)": [], "cereals and bakery products": ["zboza"], "herbs and spices": ["przyprawy"], "prepared dishes and snacks": ["dania"], "soups, broths, sauces and condiments": ["dania"],
  "confectionery": ["slodycze"], "ices and desserts": ["slodycze"], "cocoa and cocoa preparations, coffee and tea": ["kawa_kakao"], "food contact materials": ["opakowania"],
  "milk and milk products": ["nabial"], "eggs and egg products": ["jaja"], "non-alcoholic beverages": ["napoje"], "alcoholic beverages": ["napoje"], "wine": ["napoje"], "water": ["napoje"], "natural mineral waters": ["napoje"],
  "fats and oils": ["tluszcze"], "food additives and flavourings": ["dodatki"], "honey and royal jelly": ["miod"],
};
const has = (r: RegExp, t: string) => r.test(t);
const POULTRY = /\b(poultry|chicken|broiler|turkey|duck|goose|geese|hens?|kebab z kurcz|kurcz\w*|drobi\w*|indyk\w*|kacz\w*|poulet|dinde|volaille|h[aä]hnchen|geflügel|pollo|tacchino)\b/i;
const PORK = /\b(pork|pigs?|piglets?|swine|ham|bacon|porc|schwein\w*|wieprz\w*|suino|cerdo|mangalica)\b/i;
const BEEF = /\b(beef|bovine|veal|cattle|cows?|calf|calves|boeuf|bœuf|rind\w*|wo[łl]ow\w*|cielęc\w*|vacuno|manzo|bovino)\b/i;

const OTHER_MEAT = /\b(sheep|lamb|mutton|ovin\w*|goat|caprin\w*|horse|equine|deer|venison|game|boar|rabbit|hare|kangaroo|ostrich|reindeer|jagni\w*|baran\w*|dziczyzn\w*|koni\w*)\b/i;
// „other food product / mixed”: branża z nazwy produktu.
const MIXED: [RegExp, string][] = [
  [/juice|drink|beverage|water\b/i, "napoje"], [/berr(y|ies)|fruit|mushroom|vegetable|seaweed|tofu/i, "owoce_warzywa"], [/dairy|milk|cheese/i, "nabial"], [/\bfish|seafood/i, "ryby"], [/flour|yeast|noodle|bread|pasta/i, "zboza"], [/snack|sauce|soup|crisps|chips/i, "dania"], [/candy|sweets|chocolate|cookies/i, "slodycze"],
];

export function branchesOf(category: string, productType: string, text: string): string[] {
  const c = String(category || "").toLowerCase().trim(), t = ` ${text} `;
  const out = new Set<string>(CAT[c] || []);
  if (/contact/i.test(productType)) return ["opakowania"];
  if (/^feed/i.test(productType)) return ["pasze"];
  const meat = /^meat and meat/.test(c), dish = /^prepared dishes|^soups|^other food/.test(c);
  if (meat || dish) {
    if (has(POULTRY, t)) out.add("drob");
    if (has(PORK, t)) out.add("wieprzowina");
    if (has(BEEF, t)) out.add("wolowina");
  }
  if (meat && !out.has("wieprzowina") && !out.has("wolowina")) {
    out.add("mieso_inne");
    // Gatunek nieznany (np. „raw sausage”): zgłoszenie dostają też branże wieprzowina i wołowina, żeby nic nie umknęło.
    if (!out.has("drob") && !OTHER_MEAT.test(t)) { out.add("wieprzowina"); out.add("wolowina"); }
  }
  if (/^other food/.test(c)) for (const [r, k] of MIXED) if (r.test(t)) out.add(k);
  if (!out.size) out.add("inne");
  return [...out];
}

// Zagrożenie: najpierw nazwa badania, potem jego rodzaj z RASFF, na końcu tytuł zgłoszenia.
const NAME: [RegExp, string][] = [
  [/salmonell/i, "salmonella"], [/listeria/i, "listeria"], [/escherichia|\be\.? ?coli|shiga|\bstec\b/i, "ecoli"],
  [/aflatoxin|ochratoxin|patulin|deoxynivalenol|zearalen|fumonisin|mycotoxin|\bt-2\b|ergot/i, "mykotoksyny"],
  [/undeclared|allergen|gluten/i, "alergeny"], [/glass|metal (fragment|piece|strip|wire|foreign)|plastic (fragment|piece)|foreign bod/i, "ciala_obce"],
];
const TYPE: [RegExp, string][] = [
  [/^pathogenic micro|biological contam|microbial|non-pathogenic|parasitic|tses/i, "mikro"], [/pesticide/i, "pestycydy"], [/mycotoxin/i, "mykotoksyny"], [/^metals|heavy metal/i, "metale"], [/veterinary/i, "leki"],
  [/natural toxin/i, "toksyny"], [/allergen/i, "alergeny"], [/foreign bod/i, "ciala_obce"], [/additives and flavour|composition/i, "sklad"], [/novel food|genetically/i, "nowa_zywnosc"], [/migration/i, "migracja"],
  [/labelling|documentation|adulteration|organoleptic|packaging/i, "oznakowanie"], [/industrial|environmental|chemical|process contam|radiation/i, "chemiczne"],
];
const SUBJECT: [RegExp, string][] = [
  ...NAME, [/foreign (object|material|matter)|(metal|plastic|bone|wood|rubber) (and|in|fragment|piece)|fragments|physical contamination/i, "ciala_obce"], [/specified risk material|\bMSR\b|weevil|infest|pasteuri|agricultural pest/i, "mikro"], [/abrus precatorius/i, "toksyny"], [/novel ?food/i, "nowa_zywnosc"], [/apramycin/i, "leki"],
  [/certification|official control|veterin\w+ control|border control post|skipped|illegally|unauthori[sz]ed animal|public health guarantee|organoleptic|sensory|packaging defect/i, "oznakowanie"], [/prohibited substance|not authori[sz]ed|niedopuszczon|niedozwolon/i, "sklad"], [/traces of/i, "alergeny"], [/campylobacter|norovirus|hepatitis|bacillus|clostridium|cronobacter|staphylococc|vibrio|mou?ld|enterobacter|pathogen|cereulide|parasit|anisakis|insects?|larva/i, "mikro"],
  [/chlorpyrifos|pesticide|acetamiprid|imidacloprid|fipronil|dimethoate|ethylene oxide|carbendazim|prochloraz|chlorate|\bMRL\b|unauthorised substance [a-z]*(phos|thrin|pyr|conazole|carb)/i, "pestycydy"],
  [/lead|cadmium|mercury|arsenic|nickel|chromium|aluminium/i, "metale"], [/doxycycline|nitrofuran|chloramphenicol|antibiotic|enrofloxacin|sulfa|veterinary (medic|drug|residue)|leucomalachite|malachite/i, "leki"],
  [/histamine|alkaloid|tropane|atropine|scopolamine|cyanide|hydrocyanic|marine biotoxin|lectin/i, "toksyny"], [/novel food|cannabidiol|\bCBD\b|\bTHC\b|genetically|\bGMO?\b/i, "nowa_zywnosc"],
  [/migration|bisphenol|formaldehyde|melamine|amines|phthalate|bamboo/i, "migracja"], [/label|documentation|certificate|health claim|adulterat|fraud|illegal (import|trade)|expiry/i, "oznakowanie"],
  [/additive|colou?r|E ?\d{3}|sulph?ite|sulfur dioxide|sildenafil|caffeine|vitamin|unauthori[sz]ed (ingredient|substance)|too high content/i, "sklad"], [/PFAS|dioxin|mineral oil|MOAH|MOSH|3-mcpd|acrylamide|polycyclic|benzo|cleaning|chemical/i, "chemiczne"],
];
export function hazardsOf(findings: { name: string; type: string }[], subject: string): string[] {
  const out = new Set<string>();
  for (const f of findings) {
    const n = NAME.find(([r]) => r.test(f.name))?.[1];
    if (n) { out.add(n); continue; }
    const t = TYPE.find(([r]) => r.test(f.type))?.[1];
    if (t) out.add(t);
  }
  if (!out.size) { const s = SUBJECT.find(([r]) => r.test(subject))?.[1]; out.add(s || "inne"); }
  return [...out];
}

export const day = (s: string): string | null => {   // „24-12-2026 17:27:34” (czas brukselski) → ISO
  const m = /^(\d\d)-(\d\d)-(\d{4})(?: (\d\d):(\d\d):(\d\d))?/.exec(String(s || ""));
  if (!m) return null;
  const guess = Date.UTC(+m[3], +m[2] - 1, +m[1], +(m[4] || 12), +(m[5] || 0), +(m[6] || 0));
  const shown = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Brussels", hour: "2-digit", hourCycle: "h23" }).format(new Date(guess));
  let off = Number(shown) - new Date(guess).getUTCHours(); if (off < 0) off += 24;
  return new Date(guess - off * 3600000).toISOString();
};
const d = (x: any): string => String((x && typeof x === "object" ? x.description : x) ?? "").trim();

/** Wiersz z listy zgłoszeń (bez szczegółów). */
export function fromList(n: any) {
  const subject = d(n.subject), category = d(n.productCategory), ptype = d(n.productType), cls = d(n.notificationClassification);
  return {
    id: Number(n.notifId), reference: d(n.reference), alert_date: day(n.ecValidationDate), subject: subject.slice(0, 500), category, product_type: ptype, classification: cls, border: /border rejection/i.test(cls),
    risk: d(n.riskDecision).toLowerCase() || "undecided", notifier: String(n.notifyingCountry?.isoCode || "").toUpperCase() || null,
    origins: (n.originCountries || []).map((o: any) => String(o?.isoCode || "").toUpperCase()).filter(Boolean),
    branches: branchesOf(category, ptype, subject), hazards: hazardsOf([], subject),
  };
}
/** Uzupełnienie ze strony szczegółów: produkt, badania, Polska, ostateczne ryzyko. */
export function fromDetail(n: any, row: any) {
  const prods = [n?.product, ...(n?.product?.relatedProducts || [])].filter(Boolean);
  const finds = prods.flatMap((p: any) => p.findings || []).map((f: any) => ({ name: d(f?.name) || d(f?.findingCatalogue), type: String(f?.findingCatalogue?.findingType || "") })).filter((f: any) => f.name);
  const product = prods.map((p: any) => d(p)).filter(Boolean).join("; ").slice(0, 300);
  const poland = (n?.organizationFlags || []).some((o: any) => o?.organization?.code === "PL" && (o.notificationFlags || []).some((x: any) => x.flagType === "ORIGIN" || x.flagType === "DISTRIBUTION"));
  const origins = (n?.organizationFlags || []).filter((o: any) => (o.notificationFlags || []).some((x: any) => x.flagType === "ORIGIN")).map((o: any) => String(o.organization?.code || "").toUpperCase()).filter(Boolean);
  const subject = row.subject;
  return {
    product, findings: [...new Set(finds.map((f: any) => f.name.replace(/\s+/g, " ").slice(0, 120)))].slice(0, 12), poland, origins: origins.length ? [...new Set(origins)] : row.origins,
    risk: String(n?.risk?.riskDecision || row.risk || "undecided").toLowerCase(), branches: branchesOf(row.category, row.product_type, `${subject} ${product}`), hazards: hazardsOf(finds, subject),
  };
}
