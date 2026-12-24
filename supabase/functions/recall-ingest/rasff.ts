// Kontrola alertów RASFF ze źródłem: rodzaj zgłoszenia, dystrybucja w Polsce, decyzja o ryzyku, podjęte działania.
// Zasada: na stronę trafia tylko to, co potwierdza RASFF. Odrzucenia na granicy nie są wycofaniem ze sprzedaży. Autor: MT

export const RASFF_ID = /rasff-window\/screen\/notification\/(\d+)/;
export const RASFF_API = (id: string) => `https://webgate.ec.europa.eu/rasff-window/backend/public/notification/view/id/${id}/en/`;
export const NO_BATCH_RASFF = "RASFF nie podaje publicznie numeru partii. Sprawdź, czy sprzedawca lub producent ogłosił wycofanie.";
export const NO_BATCH_GIS = "Sprawdź numery partii i daty w komunikacie GIS (link poniżej).";
export const NO_FIRM_GIS = "Nazwa firmy jest w komunikacie GIS (link poniżej).";
const PLACEHOLDER = /szczegóły w źródle|partie podaje|w komunikacie gis \(link|rasff nie podaje publicznie/i;
export const isPlaceholder = (v: unknown) => !String(v ?? "").trim() || PLACEHOLDER.test(String(v));

// Nazwy zagrożeń po polsku (początek nazwy z RASFF, małe litery).
const HAZARDS: [RegExp, string][] = [
  [/^listeria/i, "Listeria monocytogenes"], [/^salmonella/i, "Salmonella"], [/^escherichia|^e\. ?coli|shiga/i, "Bakterie E. coli"],
  [/^campylobacter/i, "Campylobacter"], [/^bacillus/i, "Bacillus cereus"], [/^clostridium/i, "Clostridium"], [/^norovirus/i, "Norowirus"], [/^hepatitis/i, "Wirus zapalenia wątroby"],
  [/^pyrrolizidine/i, "Alkaloidy pirolizydynowe"], [/^tropane|^atropine/i, "Alkaloidy tropanowe"], [/^aflatoxin/i, "Aflatoksyny"], [/^ochratoxin/i, "Ochratoksyna A"], [/^patulin/i, "Patulina"], [/^histamine/i, "Histamina"],
  [/^tetrahydrocan/i, "THC"], [/^cannabidiol/i, "Kanabidiol (CBD)"], [/^lead\b/i, "Ołów"], [/^cadmium/i, "Kadm"], [/^mercury/i, "Rtęć"], [/^arsenic/i, "Arsen"], [/^nickel/i, "Nikiel"], [/^aluminium/i, "Glin"],
  [/sulfur dioxide|sulphite|sulfite/i, "Dwutlenek siarki (E220)"], [/^bisphenol/i, "Bisfenol A"], [/^formaldehyde/i, "Formaldehyd"], [/primary aromatic amines/i, "Aminy aromatyczne"],
  [/^polycyclic|^benzo/i, "Wielopierścieniowe węglowodory aromatyczne (WWA)"], [/^doxycycline/i, "Doksycyklina (antybiotyk)"], [/^ethylene oxide/i, "Tlenek etylenu"], [/^chlorpyrifos/i, "Chlorpiryfos"],
  [/^glass/i, "Fragmenty szkła"], [/^metal/i, "Fragmenty metalu"], [/^plastic/i, "Fragmenty plastiku"], [/^cyanide|hydrocyanic/i, "Cyjanowodór"], [/^mould|^mold/i, "Pleśń"],
];
const ALLERGENS: [RegExp, string][] = [
  [/gluten|wheat|barley|rye/i, "gluten"], [/milk|lactose|casein/i, "mleko"], [/\begg/i, "jaja"], [/fish/i, "ryby"], [/crustacean|shrimp/i, "skorupiaki"], [/mollus/i, "mięczaki"], [/peanut/i, "orzeszki ziemne"],
  [/soy/i, "soja"], [/almond|hazelnut|walnut|cashew|pistachio|\bnuts?\b/i, "orzechy"], [/celery/i, "seler"], [/mustard/i, "gorczyca"], [/sesame/i, "sezam"], [/lupin/i, "łubin"], [/sulfur dioxide|sulphite|sulfite/i, "siarczyny"],
];
const TYPES: [RegExp, string][] = [
  [/pathogenic micro/i, "drobnoustroje chorobotwórcze"], [/pesticide/i, "pozostałości pestycydów"], [/veterinary/i, "pozostałości leków weterynaryjnych"], [/natural toxins/i, "naturalne toksyny"], [/mycotoxin/i, "mykotoksyny"],
  [/heavy metal|metals/i, "metale ciężkie"], [/migration/i, "przenikanie z wyrobu do żywności"], [/environmental/i, "zanieczyszczenia środowiskowe"], [/allergen/i, "niezadeklarowany alergen"], [/novel food/i, "nowa żywność bez zezwolenia"],
  [/composition/i, "niedozwolony skład"], [/foreign/i, "ciała obce"], [/additive/i, "dodatki do żywności"], [/labelling/i, "błędne oznakowanie"],
];
const desc = (x: any): string => String((x && typeof x === "object" ? x.description : x) ?? "").trim();
/** Z nazwy „polska // angielska” bierze pierwszą część. */
export const firstName = (s: string) => {
  const p = String(s || "").split(/\s*\/{2,3}\s*|\s+\/\s+/)[0].trim(), i = p.lastIndexOf("/");
  return i > 6 && /\b(raw|and|of|with|from|meat|minced|fresh|dried|frozen)\b/i.test(p.slice(i + 1)) ? p.slice(0, i).trim() : p;
};

export interface RasffFacts { decision: "publish" | "reject"; reason: string; risk: string; updated: string; fields: Record<string, string>; }

export function rasffFacts(n: any): RasffFacts {
  const prods = [n?.product, ...(n?.product?.relatedProducts || [])].filter(Boolean);
  const cls = desc(n?.notificationClassification).toLowerCase(), basis = desc(n?.notificationBasis).toLowerCase();
  const dist = prods.map((p: any) => desc(p.distributionStatus).toLowerCase()).filter(Boolean);
  const actions = prods.flatMap((p: any) => (p.measures || []).map((m: any) => desc(m.actionTaken).toLowerCase())).filter(Boolean);
  const risk = String(n?.risk?.riskDecision || "undecided").toLowerCase();
  const flagsPL = (Array.isArray(n?.organizationFlags) ? n.organizationFlags : []).filter((f: any) => f?.organization?.code === "PL" || f?.organization?.countryNetworkOrganizationId === 5028)
    .flatMap((f: any) => (f.notificationFlags || []).map((x: any) => x.flagType));
  const inPL = flagsPL.includes("DISTRIBUTION") || flagsPL.includes("ORIGIN");
  const border = /border rejection/.test(cls) || /^border control/.test(basis);
  const neverSold = dist.length > 0 && dist.every((d: string) => /not \(yet\) placed on the market|under customs seals/.test(d));
  const updated = String(n?.lastUpdate || "").slice(0, 10).replace(/-/g, ".");

  const riskPl = risk === "serious" ? "ryzyko poważne" : risk === "potentially serious" ? "ryzyko potencjalnie poważne" : risk === "not serious" ? "ryzyko ocenione jako niepoważne" : risk === "no risk" ? "brak ryzyka" : "ryzyko w ocenie";
  const recall = actions.some((a: string) => /recall from consumer|public warning/.test(a)), withdrawn = actions.some((a: string) => /withdrawal from the market|sales ban/.test(a));
  const gone = dist.some((d: string) => /no longer on the market/.test(d));
  const fcm = /contact/.test(desc(n?.productType).toLowerCase()) || /contact/.test(desc(n?.product?.productCategory).toLowerCase());
  const avoid = fcm ? "nie używaj go do żywności" : "nie jedz go";
  const todo = [
    recall ? `Produkt jest wycofywany także od konsumentów. Jeśli go masz, ${avoid} i zwróć do sklepu.`
      : withdrawn ? `Produkt jest wycofywany ze sprzedaży. Jeśli go masz, ${avoid} i zapytaj sprzedawcę o partię.`
      : gone ? `Według RASFF produktu prawdopodobnie nie ma już w sprzedaży. Sprawdź zapasy w domu, także zamrażarkę.`
      : risk === "not serious" ? "RASFF ocenił ryzyko jako niepoważne. W razie wątpliwości zapytaj sprzedawcę o partię."
      : `Jeśli masz ten produkt, ${avoid}, dopóki sprzedawca nie potwierdzi, że Twoja partia nie jest objęta zgłoszeniem.`,
    "Polska jest wśród krajów, których dotyczy zgłoszenie.",
  ].join(" ");

  const finds = prods.flatMap((p: any) => p.findings || []);
  const names = [...new Set(finds.map((f: any) => {
    const raw = String(f?.name || "");
    if (/undeclared/i.test(raw) && /allergen/i.test(raw)) { const a = ALLERGENS.find(([r]) => r.test(raw)); return a ? `Alergen spoza etykiety (${a[1]})` : ""; }
    return HAZARDS.find(([r]) => r.test(raw.trim()))?.[1] || "";
  }).filter(Boolean))] as string[];
  const subject = String(n?.subject || "");
  if (!names.length && /undeclared allergen|niezad?deklarowany alergen|niezdeklarowany alergen/i.test(subject)) { const a = ALLERGENS.find(([r]) => r.test(subject)); names.push(a ? `Alergen spoza etykiety (${a[1]})` : "Alergen spoza etykiety"); }
  const types = [...new Set(finds.map((f: any) => TYPES.find(([r]) => r.test(String(f?.name || "")))?.[1]).filter(Boolean))] as string[];

  const fields: Record<string, string> = { sev: `Alert RASFF · ${riskPl}`, todo, batch: NO_BATCH_RASFF };
  const product = firstName(desc(n?.product));
  if (names.length && product) fields.title = `${names[0]}: ${product}`;
  if (names.length) fields.why = `${names.join(", ")}${types.length && !names[0].startsWith("Alergen") ? ` (${types.join(", ")})` : ""}. Zgłoszenie RASFF nr ${n?.reference || "?"}.`;
  if (product) fields.what = product;
  const al = names.find((x) => x.startsWith("Alergen"));
  if (al) { const m = al.match(/\(([^)]+)\)/); fields.todo = `Osoby z alergią lub nietolerancją${m ? ` (${m[1]})` : ""} nie powinny jeść tego produktu. ${recall ? "Można go zwrócić do sklepu. " : ""}Polska jest wśród krajów, których dotyczy zgłoszenie.`; }

  if (border || neverSold) return { decision: "reject", reason: `odrzucenie na granicy lub towar niedopuszczony do sprzedaży (${cls || basis})`, risk, updated, fields };
  if (!inPL) return { decision: "reject", reason: "RASFF nie wskazuje dystrybucji ani pochodzenia w Polsce", risk, updated, fields };
  if (risk === "no risk") return { decision: "reject", reason: "RASFF: brak ryzyka", risk, updated, fields };
  return { decision: "publish", reason: "", risk, updated, fields };
}

/** GIS: bez zaślepek „Szczegóły w źródle”. Firma jest czasem w opisie, więc próbujemy ją odczytać. */
export function gisFields(d: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  if (isPlaceholder(d.batch)) out.batch = NO_BATCH_GIS;
  if (isPlaceholder(d.firm)) {
    const m = String(d.why || "").match(/(?:firmę|firmy|producenta|dystrybutora|importera|spółkę)\s+([A-ZĄĆĘŁŃÓŚŹŻ][^,()„”]{1,60}?\s(?:S\.\s?A\.|[Ss]p\. z o\. ?o\.(?: sp\. (?:k|j)\.)?|[Ss]p\. (?:j|k)\.))/);
    out.firm = m ? m[1].trim() : NO_FIRM_GIS;
  }
  return out;
}
