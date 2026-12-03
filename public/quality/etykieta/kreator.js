// Kreator etykiety QA Support – silnik (przeglądarka + testy w Node). Autor: MT, 03.12.2026
// Treść etykiety powstaje z karty produktu według rozp. (UE) 1169/2011 i przepisów krajowych kraju sprzedaży.
// Nie zastępuje decyzji podmiotu odpowiedzialnego (art. 8) – wynik przechodzi analizę prawną przed drukiem.
(function (G) {
  "use strict";

  // ---------- Kraje UE i języki urzędowe (art. 15: język łatwo zrozumiały; państwo może wymagać języka urzędowego) ----------
  const EU = {
    AT: ["Austria", ["de"]], BE: ["Belgia", ["nl", "fr", "de"]], BG: ["Bułgaria", ["bg"]], HR: ["Chorwacja", ["hr"]], CY: ["Cypr", ["el"]],
    CZ: ["Czechy", ["cs"]], DK: ["Dania", ["da"]], EE: ["Estonia", ["et"]], FI: ["Finlandia", ["fi", "sv"]], FR: ["Francja", ["fr"]],
    DE: ["Niemcy", ["de"]], GR: ["Grecja", ["el"]], HU: ["Węgry", ["hu"]], IE: ["Irlandia", ["en"]], IT: ["Włochy", ["it"]],
    LV: ["Łotwa", ["lv"]], LT: ["Litwa", ["lt"]], LU: ["Luksemburg", ["fr", "de"]], MT: ["Malta", ["mt", "en"]], NL: ["Holandia", ["nl"]],
    PL: ["Polska", ["pl"]], PT: ["Portugalia", ["pt"]], RO: ["Rumunia", ["ro"]], SK: ["Słowacja", ["sk"]], SI: ["Słowenia", ["sl"]],
    ES: ["Hiszpania", ["es"]], SE: ["Szwecja", ["sv"]],
  };
  const LANG_NAME = { pl: "polski", en: "angielski", de: "niemiecki", cs: "czeski", sk: "słowacki", fr: "francuski", nl: "niderlandzki", it: "włoski", es: "hiszpański", pt: "portugalski", hu: "węgierski", ro: "rumuński", bg: "bułgarski", hr: "chorwacki", sl: "słoweński", lt: "litewski", lv: "łotewski", et: "estoński", fi: "fiński", sv: "szwedzki", da: "duński", el: "grecki", mt: "maltański" };

  // ---------- Alergeny z zał. II rozp. 1169/2011 ----------
  const ALLERGENS = [
    ["gluten", "zboża zawierające gluten", "cereals containing gluten", "glutenhaltiges Getreide", "obiloviny obsahující lepek", "obilniny obsahujúce lepok", "céréales contenant du gluten", /pszen|żyt|jęczmie|owies|owsian|orkisz|gluten|kamut|bułk|chleb|pšen|oves|žit|ječm|jačm|wheat|oat|barley|rye|weizen|hafer|roggen|gerste|blé|avoine|seigle/i],
    ["skorupiaki", "skorupiaki", "crustaceans", "Krebstiere", "korýši", "kôrovce", "crustacés", /skorupia|krewet|krab|homar|langust/i],
    ["jaja", "jaja", "eggs", "Eier", "vejce", "vajcia", "œufs", /jaj|jajk|vejc|vajc|vaj[ií]|eggs?\b|eier?\b|œuf/i],
    ["ryby", "ryby", "fish", "Fisch", "ryby", "ryby", "poissons", /ryb|łoso|dorsz|tuńczyk|śledź|makrel|sardyn|anchois/i],
    ["orzeszki_ziemne", "orzeszki ziemne (arachidowe)", "peanuts", "Erdnüsse", "podzemnice olejná (arašídy)", "arašidy", "arachides", /orzesz\w* ziemn|arachid|arašíd|arašid|peanut|erdnuss/i],
    ["soja", "soja", "soybeans", "Soja", "sója", "sója", "soja", /soj|soi\b|sój|sóji|soy/i],
    ["mleko", "mleko (w tym laktoza)", "milk (including lactose)", "Milch (einschließlich Laktose)", "mléko (včetně laktózy)", "mlieko (vrátane laktózy)", "lait (y compris le lactose)", /mlek|mlecz|śmietan|masł|ser\b|serw|jogurt|kefir|laktoz|serwatk|kazein|mlék|mléč|mliek|mlieč|másl|masl|smetan|sýr|milk|butter|cream|cheese|milch|sahne|käse|lait|beurre|crème|fromage/i],
    ["orzechy", "orzechy", "nuts", "Schalenfrüchte", "skořápkové plody", "orechy", "fruits à coque", /migdał|orzech|nerkowc|pekan|pistacj|makadami|brazylij|laskow|włosk|lísk|ořech|orech|lieskov|mandl|hazelnut|almond|walnut|haselnuss|walnuss|noisette|amande|noix/i],
    ["seler", "seler", "celery", "Sellerie", "celer", "zeler", "céleri", /seler/i],
    ["gorczyca", "gorczyca", "mustard", "Senf", "hořčice", "horčica", "moutarde", /gorczy|musztard/i],
    ["sezam", "nasiona sezamu", "sesame seeds", "Sesamsamen", "sezamová semena", "sezamové semená", "graines de sésame", /sezam|sesam|sésam/i],
    ["siarczyny", "dwutlenek siarki i siarczyny (powyżej 10 mg/kg lub 10 mg/l w przeliczeniu na SO₂)", "sulphur dioxide and sulphites", "Schwefeldioxid und Sulphite", "oxid siřičitý a siřičitany", "oxid siričitý a siričitany", "anhydride sulfureux et sulfites", /siarczyn|dwutlenek siarki|disiarczyn|e ?22[0-8]/i],
    ["lubin", "łubin", "lupin", "Lupinen", "vlčí bob (lupina)", "vlčí bôb", "lupin", /łubin/i],
    ["mieczaki", "mięczaki", "molluscs", "Weichtiere", "měkkýši", "mäkkýše", "mollusques", /mięczak|małż|ostryg|kalmar|ośmiorni|ślimak/i],
  ];
  const AL_IDX = { pl: 1, en: 2, de: 3, cs: 4, sk: 5, fr: 6 };
  const allergenName = (key, lang) => { const a = ALLERGENS.find((x) => x[0] === key); return a ? a[AL_IDX[lang] || 1] : key; };

  // ---------- Sformułowania prawne (wersje obce – do weryfikacji przez osobę znającą język i przepisy kraju) ----------
  const P = {
    pl: { ing: "Składniki", may: "Może zawierać", bb: "Najlepiej spożyć przed", bbe: "Najlepiej spożyć przed końcem", ub: "Należy spożyć do", store: "Przechowywać", net: "Masa netto", vol: "Objętość netto", drained: "Masa netto po odsączeniu", nut: "Wartość odżywcza w 100 g", nutml: "Wartość odżywcza w 100 ml", energy: "Wartość energetyczna", fat: "Tłuszcz", sat: "w tym kwasy tłuszczowe nasycone", carb: "Węglowodany", sugar: "w tym cukry", fibre: "Błonnik", protein: "Białko", salt: "Sól", op: "Producent", imp: "Importer", lot: "Partia", origin: "Kraj pochodzenia", map: "Pakowano w atmosferze ochronnej.", sweet: "Zawiera substancję słodzącą.", sweets: "Zawiera substancje słodzące.", sugsweet: "Zawiera cukier i substancję słodzącą.", aspart: "Zawiera źródło fenyloalaniny.", polyol: "Nadmierne spożycie może mieć efekty przeczyszczające.", caffeine: "Wysoka zawartość kofeiny. Nie zaleca się spożywania przez dzieci i kobiety w ciąży lub karmiące piersią.", azo: "może mieć szkodliwy wpływ na aktywność i skupienie uwagi u dzieci", thawed: "rozmrożony", deep: "produkt głęboko mrożony", refreeze: "Nie zamrażać ponownie po rozmrożeniu.", frozenOn: "Zamrożono dnia", water: "woda", useBy: "Sposób użycia", afterOpen: "Po otwarciu", lotByDate: "Data jest jednocześnie numerem partii.", dateWhere: "data na opakowaniu" },
    en: { ing: "Ingredients", may: "May contain", bb: "Best before", bbe: "Best before end", ub: "Use by", store: "Store", net: "Net weight", vol: "Net volume", drained: "Drained net weight", nut: "Nutrition declaration per 100 g", nutml: "Nutrition declaration per 100 ml", energy: "Energy", fat: "Fat", sat: "of which saturates", carb: "Carbohydrate", sugar: "of which sugars", fibre: "Fibre", protein: "Protein", salt: "Salt", op: "Manufacturer", imp: "Importer", lot: "Lot", origin: "Country of origin", map: "Packaged in a protective atmosphere.", sweet: "With sweetener.", sweets: "With sweeteners.", sugsweet: "With sugar and sweetener.", aspart: "Contains a source of phenylalanine.", polyol: "Excessive consumption may produce laxative effects.", caffeine: "High caffeine content. Not recommended for children or pregnant or breast-feeding women.", azo: "may have an adverse effect on activity and attention in children", thawed: "defrosted", deep: "quick-frozen", refreeze: "Do not refreeze after defrosting.", frozenOn: "Frozen on", water: "water", useBy: "Instructions for use", afterOpen: "Once opened", lotByDate: "The date is also the lot number.", dateWhere: "see pack" },
    de: { ing: "Zutaten", may: "Kann enthalten", bb: "Mindestens haltbar bis", bbe: "Mindestens haltbar bis Ende", ub: "Zu verbrauchen bis", store: "Lagerung", net: "Nettofüllmenge", vol: "Nettofüllmenge", drained: "Abtropfgewicht", nut: "Nährwertdeklaration pro 100 g", nutml: "Nährwertdeklaration pro 100 ml", energy: "Brennwert", fat: "Fett", sat: "davon gesättigte Fettsäuren", carb: "Kohlenhydrate", sugar: "davon Zucker", fibre: "Ballaststoffe", protein: "Eiweiß", salt: "Salz", op: "Hersteller", imp: "Importeur", lot: "Los", origin: "Ursprungsland", map: "Unter Schutzatmosphäre verpackt.", sweet: "Mit Süßungsmittel.", sweets: "Mit Süßungsmitteln.", sugsweet: "Mit Zucker und Süßungsmittel.", aspart: "Enthält eine Phenylalaninquelle.", polyol: "Kann bei übermäßigem Verzehr abführend wirken.", caffeine: "Erhöhter Koffeingehalt. Für Kinder und schwangere oder stillende Frauen nicht empfohlen.", azo: "kann Aktivität und Aufmerksamkeit bei Kindern beeinträchtigen", thawed: "aufgetaut", deep: "tiefgefroren", refreeze: "Nach dem Auftauen nicht wieder einfrieren.", frozenOn: "Eingefroren am", water: "Wasser", useBy: "Gebrauchsanleitung", afterOpen: "Nach dem Öffnen", lotByDate: "Das Datum ist zugleich die Losnummer.", dateWhere: "siehe Packung" },
    cs: { ing: "Složení", may: "Může obsahovat", bb: "Minimální trvanlivost do", bbe: "Minimální trvanlivost do konce", ub: "Spotřebujte do", store: "Skladování", net: "Čistá hmotnost", vol: "Čistý objem", drained: "Hmotnost pevného podílu", nut: "Výživové údaje na 100 g", nutml: "Výživové údaje na 100 ml", energy: "Energetická hodnota", fat: "Tuky", sat: "z toho nasycené mastné kyseliny", carb: "Sacharidy", sugar: "z toho cukry", fibre: "Vláknina", protein: "Bílkoviny", salt: "Sůl", op: "Výrobce", imp: "Dovozce", lot: "Šarže", origin: "Země původu", map: "Baleno v ochranné atmosféře.", sweet: "Obsahuje sladidlo.", sweets: "Obsahuje sladidla.", sugsweet: "Obsahuje cukr a sladidlo.", aspart: "Obsahuje zdroj fenylalaninu.", polyol: "Nadměrná konzumace může mít projímavé účinky.", caffeine: "S vysokým obsahem kofeinu. Není vhodné pro děti a těhotné nebo kojící ženy.", azo: "může nepříznivě ovlivňovat činnost a pozornost dětí", thawed: "rozmražený", deep: "hluboce zmrazený", refreeze: "Po rozmrazení znovu nezmrazujte.", frozenOn: "Zmrazeno dne", water: "voda", useBy: "Návod k použití", afterOpen: "Po otevření", lotByDate: "Datum je zároveň číslem šarže.", dateWhere: "viz obal" },
    sk: { ing: "Zloženie", may: "Môže obsahovať", bb: "Minimálna trvanlivosť do", bbe: "Minimálna trvanlivosť do konca", ub: "Spotrebujte do", store: "Skladovanie", net: "Čistá hmotnosť", vol: "Čistý objem", drained: "Hmotnosť pevného podielu", nut: "Výživové údaje na 100 g", nutml: "Výživové údaje na 100 ml", energy: "Energetická hodnota", fat: "Tuky", sat: "z toho nasýtené mastné kyseliny", carb: "Sacharidy", sugar: "z toho cukry", fibre: "Vláknina", protein: "Bielkoviny", salt: "Soľ", op: "Výrobca", imp: "Dovozca", lot: "Šarža", origin: "Krajina pôvodu", map: "Balené v ochrannej atmosfére.", sweet: "Obsahuje sladidlo.", sweets: "Obsahuje sladidlá.", sugsweet: "Obsahuje cukor a sladidlo.", aspart: "Obsahuje zdroj fenylalanínu.", polyol: "Nadmerná konzumácia môže mať laxatívne účinky.", caffeine: "Vysoký obsah kofeínu. Neodporúča sa pre deti a tehotné alebo dojčiace ženy.", azo: "môže nepriaznivo ovplyvňovať činnosť a pozornosť detí", thawed: "rozmrazený", deep: "hlboko zmrazený", refreeze: "Po rozmrazení opätovne nezmrazovať.", frozenOn: "Zmrazené dňa", water: "voda", useBy: "Návod na použitie", afterOpen: "Po otvorení", lotByDate: "Dátum je zároveň číslom šarže.", dateWhere: "pozri obal" },
    fr: { ing: "Ingrédients", may: "Peut contenir", bb: "À consommer de préférence avant le", bbe: "À consommer de préférence avant fin", ub: "À consommer jusqu'au", store: "Conservation", net: "Poids net", vol: "Volume net", drained: "Poids net égoutté", nut: "Déclaration nutritionnelle pour 100 g", nutml: "Déclaration nutritionnelle pour 100 ml", energy: "Énergie", fat: "Matières grasses", sat: "dont acides gras saturés", carb: "Glucides", sugar: "dont sucres", fibre: "Fibres alimentaires", protein: "Protéines", salt: "Sel", op: "Fabricant", imp: "Importateur", lot: "Lot", origin: "Pays d'origine", map: "Conditionné sous atmosphère protectrice.", sweet: "Avec édulcorant.", sweets: "Avec édulcorants.", sugsweet: "Avec sucre et édulcorant.", aspart: "Contient une source de phénylalanine.", polyol: "Une consommation excessive peut avoir des effets laxatifs.", caffeine: "Teneur élevée en caféine. Déconseillé aux enfants et aux femmes enceintes ou allaitantes.", azo: "peut avoir des effets indésirables sur l'activité et l'attention chez les enfants", thawed: "décongelé", deep: "surgelé", refreeze: "Ne pas recongeler un produit décongelé.", frozenOn: "Congelé le", water: "eau", useBy: "Mode d'emploi", afterOpen: "Après ouverture", lotByDate: "La date sert de numéro de lot.", dateWhere: "voir emballage" },
  };
  const LANGS_WITH_PHRASES = Object.keys(P);

  // ---------- Pomocnicze ----------
  const num = (v) => { const t = String(v ?? "").replace(",", ".").trim(); if (!t) return null; const n = Number(t); return Number.isFinite(n) ? n : null; };
  const fmt = (n, d) => (Math.round(n * 10 ** d) / 10 ** d).toFixed(d).replace(".", ",");
  const nameIn = (ing, lang) => (lang === "pl" ? ing.name : (ing.names && ing.names[lang]) || "");
  const MEAT_ORIGIN = /wieprz|świni|baran|owc|koz|drob|drób|kurcz|indy|kacz|gęś/i;

  // Zaokrąglenia wartości odżywczej wg wytycznych KE z grudnia 2012 (tolerancje i zaokrąglenia).
  function roundNut(key, v) {
    if (v == null) return null;
    if (key === "energyKj" || key === "energyKcal") return String(Math.round(v));
    if (key === "salt") return v >= 1 ? fmt(v, 1) : v > 0.0125 ? fmt(v, 2) : "0";
    if (key === "sat") return v >= 10 ? String(Math.round(v)) : v > 0.1 ? fmt(v, 1) : "0";
    return v >= 10 ? String(Math.round(v)) : v > 0.5 ? fmt(v, 1) : "0";
  }

  /** Masa w chwili użycia, masa produktu gotowego (po ubytku), udziały. */
  function masses(card) {
    const ings = (card.ingredients || []).filter((i) => (i.name || "").trim() && num(i.mass) > 0);
    const total = ings.reduce((s, i) => s + num(i.mass), 0);
    const loss = Math.min(90, Math.max(0, num(card.lossPct) || 0)) / 100;
    return { ings, total, final: total * (1 - loss), loss };
  }

  /** Wartość odżywcza na 100 g produktu gotowego z receptury (gdy każdy składnik ma dane) albo z danych laboratoryjnych. */
  function nutrition(card) {
    const man = card.nutrManual || {};
    const keys = ["fat", "sat", "carb", "sugar", "fibre", "protein", "salt"];
    let v = null, source = "";
    if (keys.some((k) => num(man[k]) != null)) { v = {}; keys.forEach((k) => (v[k] = num(man[k]))); source = "dane laboratoryjne lub wpisane ręcznie"; }
    else {
      const { ings, final } = masses(card);
      if (ings.length && final > 0 && ings.every((i) => i.nutr && ["fat", "carb", "protein", "salt"].every((k) => num(i.nutr[k]) != null))) {
        v = {}; keys.forEach((k) => (v[k] = k === "fibre" && !ings.some((i) => num(i.nutr?.fibre) != null) ? null : ings.reduce((s, i) => s + (num(i.nutr?.[k]) || 0) * num(i.mass) / 100, 0) / final * 100)); source = "wyliczenie z receptury (z uwzględnieniem ubytku masy)";
      }
    }
    if (!v) return null;
    // Zał. XIV: białko 17 kJ / 4 kcal, węglowodany 17/4, tłuszcz 37/9, błonnik 8/2 na 1 g.
    const kj = 17 * (v.protein || 0) + 17 * (v.carb || 0) + 37 * (v.fat || 0) + 8 * (v.fibre || 0);
    const kcal = 4 * (v.protein || 0) + 4 * (v.carb || 0) + 9 * (v.fat || 0) + 2 * (v.fibre || 0);
    v.energyKj = num(man.energyKj) ?? kj; v.energyKcal = num(man.energyKcal) ?? kcal;
    const warn = [];
    if (v.sugar != null && v.carb != null && v.sugar > v.carb + 0.05) warn.push("Cukry są większe niż węglowodany.");
    if (v.sat != null && v.fat != null && v.sat > v.fat + 0.05) warn.push("Kwasy nasycone są większe niż tłuszcz.");
    if (num(man.energyKj) != null && Math.abs(num(man.energyKj) - kj) > Math.max(20, kj * 0.1)) warn.push(`Wartość energetyczna podana (${Math.round(num(man.energyKj))} kJ) różni się od wyliczonej z zał. XIV (${Math.round(kj)} kJ).`);
    const rounded = {}; ["energyKj", "energyKcal", ...keys].forEach((k) => (rounded[k] = roundNut(k, v[k])));
    return { raw: v, rounded, source, warn, perMl: card.net?.unit === "ml" || card.net?.unit === "l" };
  }

  /** QUID (zał. VIII): % masy w chwili użycia; przy ubytku masy – względem produktu gotowego; ponad 100% → g na 100 g. */
  function quid(ing, m) {
    const mass = num(ing.mass);
    if (!(mass > 0) || !(m.total > 0)) return "";
    const pct = m.loss > 0 ? mass / m.final * 100 : mass / m.total * 100;
    if (pct > 100) return `${Math.round(pct)} g na 100 g produktu`;
    return `${pct >= 10 ? Math.round(pct) : fmt(pct, 1)}%`;
  }

  // Wyróżnienie alergenów: w tekście – WIELKIE LITERY (rozpoznawane przez analizę), w podglądzie – pogrubienie.
  function emphasize(text, keys, html) {
    let out = String(text || ""), hit = false;
    for (const [key, , , , , , , rx] of ALLERGENS) {
      if (keys && keys.length && !keys.includes(key)) continue;
      const g = new RegExp("(?<![\\p{L}])(?:" + rx.source + ")[\\p{L}]*", "giu");
      out = out.replace(g, (w) => { hit = true; return html ? `<b>${w}</b>` : w.toLocaleUpperCase("pl"); });
    }
    return { text: out, hit };
  }

  /** Wykaz składników w danym języku. */
  function ingredientList(card, lang, html) {
    const m = masses(card), t = P[lang] || P.pl, miss = [];
    const rows = [...m.ings].sort((a, b) => num(b.mass) - num(a.mass));
    const parts = [];
    for (const i of rows) {
      let name = nameIn(i, lang);
      if (!name) { miss.push(i.name); name = `[${i.name} – brak tłumaczenia]`; }
      if (i.isWater) {
        const lostWater = m.total - m.final, rest = num(i.mass) - lostWater;
        if (!(rest / m.final > 0.05)) continue;                     // zał. VII cz. A pkt 1: woda dodana ≤ 5% – nie podaje się
      }
      let label = i.isAdditive && (i.function || "").trim() ? `${(lang === "pl" ? i.function : i.functions?.[lang] || i.function).trim()}: ${name}` : name;
      const keys = i.allergens || [];
      const emph = emphasize(label, keys.length ? keys : null, html);
      label = emph.text;
      if (keys.length && !emph.hit) label = html ? `<b>${label}</b>` : label.toLocaleUpperCase("pl");
      if (i.quid) label += ` (${quid(i, m)})`;
      const sub = lang === "pl" ? i.compound : i.compounds?.[lang];
      if ((sub || "").trim()) label += ` (${emphasize(sub.trim(), null, html).text})`;
      parts.push(label);
    }
    return { text: parts.length ? `${t.ing}: ${parts.join(", ")}.` : "", missing: miss };
  }

  /** Wszystkie bloki etykiety w jednym języku. */
  function build(card, lang = "pl", { html = false } = {}) {
    const t = P[lang] || P.pl, b = {}, warn = [], missing = [];
    const nm = lang === "pl" ? card.name : card.namesI18n?.[lang];
    if (!nm) missing.push("nazwa w tym języku");
    const proc = card.process || {};
    const state = proc.frozen === "thawed" ? `, ${t.thawed}` : proc.frozen === "deep" ? `, ${t.deep}` : "";
    b.name = (nm || `[${card.name || "nazwa"} – brak tłumaczenia]`) + state;
    const il = ingredientList(card, lang, html); b.ingredients = il.text; missing.push(...il.missing.map((x) => `składnik „${x}”`));
    const may = (card.mayContain || []).map((k) => allergenName(k, lang));
    if (may.length) b.mayContain = `${t.may}: ${may.join(", ")}.`;
    // Ilość netto
    const n = card.net || {};
    if (num(n.value) != null) {
      const liquid = n.unit === "ml" || n.unit === "l";
      b.net = `${liquid ? t.vol : t.net}: ${String(n.value).replace(".", ",")} ${n.unit}${n.e ? " ℮" : ""}` + (num(n.drained) != null ? ` · ${t.drained}: ${String(n.drained).replace(".", ",")} g` : "");
    }
    // Data (zał. X): do 3 mies. dzień+miesiąc, 3–18 mies. miesiąc+rok, ponad 18 mies. rok.
    const d = card.durability || {}, where = (lang === "pl" ? d.where : d.wheres?.[lang]) || t.dateWhere;
    if (d.type === "useby") b.date = `${t.ub}: ${where}`;
    else if (d.type === "min") b.date = `${num(d.months) != null && num(d.months) < 3 ? t.bb : t.bbe}: ${where}`;
    const st = lang === "pl" ? d.storage : d.storages?.[lang];
    if ((st || "").trim()) b.storage = `${t.store}: ${st.trim()}`;
    const ao = lang === "pl" ? d.afterOpening : d.afterOpenings?.[lang];
    if ((ao || "").trim()) b.storage = `${b.storage ? b.storage + " " : ""}${t.afterOpen}: ${ao.trim()}`;
    const us = lang === "pl" ? d.usage : d.usages?.[lang];
    if ((us || "").trim()) b.usage = `${t.useBy}: ${us.trim()}`;
    // Partia (dyr. 2011/91/UE art. 5: data zastępuje partię tylko z dniem i miesiącem)
    if (card.lotByDate && d.type && (d.type === "useby" || num(d.months) < 3)) b.lot = t.lotByDate;
    else b.lot = `${t.lot}: ${(card.lotWhere || "").trim() || "L…"}`;
    // Podmiot
    const op = card.operator || {};
    if ((op.name || "").trim()) b.operator = `${t.op}: ${op.name.trim()}${op.address ? ", " + op.address.trim() : ""}`;
    const im = card.importer || {};
    if ((im.name || "").trim()) b.importer = `${t.imp}: ${im.name.trim()}${im.address ? ", " + im.address.trim() : ""}`;
    // Pochodzenie
    const o = card.origin || {};
    if ((o.country || "").trim()) b.origin = `${t.origin}: ${o.country.trim()}${o.primary && o.primaryOrigin ? `. ${o.primary}: ${o.primaryOrigin}` : ""}`;
    // Napisy wymagane procesem i składem (zał. III, art. 10)
    const s = [];
    if (proc.map) s.push(t.map);
    if (proc.sweetener) s.push(proc.sugars ? t.sugsweet : proc.sweeteners > 1 ? t.sweets : t.sweet);
    if (proc.aspartame) s.push(t.aspart);
    if (proc.polyolsOver10) s.push(t.polyol);
    if (num(proc.caffeineMgL) > 150) s.push(`${t.caffeine} (${Math.round(num(proc.caffeineMgL) / 10)} mg/100 ml)`);
    for (const az of proc.azo || []) if (az.trim()) s.push(`${az.trim()}: ${t.azo}.`);
    if (proc.frozen === "deep") s.push(t.refreeze);
    if (proc.frozenMeat) s.push(`${t.frozenOn}: …`);
    b.statements = s;
    const nut = nutrition(card);
    if (nut) {
      const r = nut.rounded, L = (k) => r[k] ?? "–";
      b.nutrition = { head: nut.perMl ? t.nutml : t.nut, rows: [[t.energy, `${L("energyKj")} kJ / ${L("energyKcal")} kcal`], [t.fat, `${L("fat")} g`], [t.sat, `${L("sat")} g`], [t.carb, `${L("carb")} g`], [t.sugar, `${L("sugar")} g`], ...(nut.raw.fibre != null ? [[t.fibre, `${L("fibre")} g`]] : []), [t.protein, `${L("protein")} g`], [t.salt, `${L("salt")} g`]], source: nut.source };
      warn.push(...nut.warn);
    }
    return { lang, blocks: b, text: toText(b), warn, missing };
  }

  function toText(b) {
    const L = [b.name, b.ingredients, b.mayContain, ...(b.statements || []), b.net, b.date, b.storage, b.usage, b.lot, b.origin, b.operator, b.importer];
    if (b.nutrition) L.push(`${b.nutrition.head}\n${b.nutrition.rows.map((r) => `${r[0]} ${r[1]}`).join("\n")}`);
    return L.filter(Boolean).join("\n");
  }

  /** Minimalna wysokość litery „x” (art. 13 ust. 2–3, zał. IV) i cyfr ilości nominalnej (rozp. MG, zał. 2). */
  function minSizes(card) {
    const area = num(card.pack?.areaCm2), n = card.net || {};
    let grams = num(n.value); if (grams != null && (n.unit === "kg" || n.unit === "l")) grams *= 1000;
    return {
      xHeight: area != null && area < 80 ? 0.9 : 1.2,
      digits: grams == null ? null : grams <= 50 ? 2 : grams <= 200 ? 3 : grams <= 1000 ? 4 : 6,
      eSign: n.e ? 3 : null,
      area,
    };
  }

  /** Kontrola karty względem wymagań UE i rynków (lista: brak / błąd / uwaga / ok). */
  function check(card) {
    const out = [], add = (st, msg, law) => out.push({ st, msg, law });
    const m = masses(card), proc = card.process || {}, d = card.durability || {};
    const markets = (card.markets || ["PL"]).filter((c) => EU[c]);
    if (!(card.name || "").trim()) add("brak", "Podaj nazwę prawną, zwyczajową lub opisową produktu – nie samą markę.", "rozp. 1169/2011 art. 9 ust. 1 lit. a, art. 17");
    else if ((card.brand || "").trim() && card.name.trim().toLowerCase() === card.brand.trim().toLowerCase()) add("błąd", "Nazwa produktu jest taka sama jak marka – marka nie zastępuje nazwy.", "art. 17 ust. 4");
    const single = m.ings.length === 1 && (card.name || "").toLowerCase().includes(String(m.ings[0]?.name || "").toLowerCase());
    if (!m.ings.length) add("brak", "Dodaj składniki receptury z masą w chwili użycia.", "art. 18");
    else if (single) add("ok", "Produkt jednoskładnikowy o nazwie zgodnej ze składnikiem – wykaz składników nie jest wymagany (możesz go zostawić).", "art. 19 ust. 1 lit. e");
    else add("ok", `Wykaz składników: ${m.ings.length} poz., w kolejności malejącej masy w chwili użycia.`, "art. 18");
    const algs = new Set(m.ings.flatMap((i) => i.allergens || []));
    for (const i of m.ings) { const hidden = ALLERGENS.filter(([k, , , , , , , rx]) => !algs.has(k) && rx.test(`${i.name} ${i.compound || ""}`)); hidden.forEach(([k, pl]) => add("uwaga", `„${i.name}” wygląda na składnik z alergenem (${pl}), a nie jest oznaczony jako alergen. Sprawdź specyfikację surowca.`, "art. 21, zał. II")); }
    if ((card.mayContain || []).length && !card.mayContainRisk) add("błąd", "„Może zawierać” tylko na podstawie oceny ryzyka zanieczyszczenia krzyżowego – zaznacz, że ją masz, albo usuń informację.", "art. 36; BRCGS 5.3.6");
    for (const k of card.mayContain || []) if (algs.has(k)) add("błąd", `„Może zawierać: ${allergenName(k, "pl")}” – ten alergen jest już składnikiem. Usuń go z „może zawierać”.`, "art. 7, art. 36");
    const nameL = (card.name || "").toLowerCase();
    for (const i of m.ings) if (!i.quid && m.ings.length > 1 && !i.isWater && !i.isAdditive && String(i.name || "").toLowerCase().split(/\s+/).some((w) => w.length >= 4 && nameL.includes(w.slice(0, 5)))) add("uwaga", `Składnik „${i.name}” występuje w nazwie – wymagane podanie ilości (QUID). Zaznacz „QUID” przy składniku.`, "art. 22, zał. VIII");
    for (const i of m.ings) if (i.isAdditive && !(i.function || "").trim()) add("brak", `Dodatek „${i.name}” bez nazwy kategorii funkcjonalnej (np. przeciwutleniacz, emulgator).`, "zał. VII cz. C");
    const n = card.net || {};
    if (num(n.value) == null) add("brak", "Podaj ilość netto.", "art. 23, zał. IX");
    else if (proc.liquid && !(n.unit === "ml" || n.unit === "l")) add("błąd", "Produkt płynny: ilość netto w jednostkach objętości (ml, l).", "zał. IX pkt 2");
    if (!d.type) add("brak", "Wybierz rodzaj daty: data minimalnej trwałości albo termin przydatności do spożycia.", "art. 24, zał. X");
    if (d.type === "useby" && !(d.storage || "").trim()) add("błąd", "Przy „Należy spożyć do” podaj warunki przechowywania.", "zał. X pkt 2");
    if (d.type === "min" && num(d.months) == null) add("uwaga", "Podaj okres trwałości w miesiącach – od niego zależy formuła daty (dzień i miesiąc / miesiąc i rok / rok).", "zał. X pkt 1 lit. c");
    if (card.lotByDate && !(d.type === "useby" || num(d.months) < 3)) add("błąd", "Data może zastąpić numer partii tylko, gdy zawiera co najmniej dzień i miesiąc. Przy trwałości od 3 miesięcy podaj osobny numer partii.", "dyr. 2011/91/UE art. 5");
    if (!card.lotByDate && !(card.lotWhere || "").trim()) add("brak", "Podaj, gdzie i jak oznaczasz partię (np. „L” + data produkcji obok daty) albo zaznacz, że data jest numerem partii.", "dyr. 2011/91/UE art. 3–5");
    const op = card.operator || {};
    if (!(op.name || "").trim() || !(op.address || "").trim()) add("brak", "Podaj nazwę i adres podmiotu odpowiedzialnego za informację o żywności.", "art. 8, art. 9 ust. 1 lit. h");
    if (card.role === "importer" && !(card.importer?.name || "").trim()) add("brak", "Produkt spoza UE: podaj nazwę i adres importera w UE.", "art. 8 ust. 1");
    const nut = nutrition(card);
    if (!nut && !card.nutritionExempt) add("brak", "Brak wartości odżywczej: uzupełnij dane na 100 g przy każdym składniku (tłuszcz, węglowodany, białko, sól) albo wpisz wynik badań. Jeśli produkt jest zwolniony (zał. V), zaznacz zwolnienie.", "art. 30, zał. V");
    if (nut) nut.warn.forEach((w) => add("błąd", w, "art. 31, zał. XIV"));
    if (proc.frozen === "deep" && !(d.storage || "").match(/-?18/)) add("uwaga", "Produkt głęboko mrożony: podaj okres i temperaturę przechowywania u konsumenta (np. w zamrażarce ***, -18 °C).", "PL: produkty głęboko mrożone");
    if (MEAT_ORIGIN.test(`${card.name} ${m.ings.map((i) => i.name).join(" ")}`) && proc.meat && !(card.origin?.country || "").trim()) add("brak", "Mięso wieprzowe, baranina, kozina lub drób: obowiązkowe oznaczenie miejsca chowu i uboju.", "art. 26 ust. 2 lit. b, rozp. wyk. 1337/2013");
    if (card.origin?.country && card.origin?.primary && !card.origin?.primaryOrigin) add("uwaga", "Podano kraj pochodzenia: jeśli składnik podstawowy pochodzi z innego kraju, trzeba to wskazać.", "art. 26 ust. 3, rozp. wyk. 2018/775");
    const sz = minSizes(card);
    add("uwaga", `Na projekcie do druku: mała litera „x” co najmniej ${String(sz.xHeight).replace(".", ",")} mm${sz.digits ? `, cyfry ilości nominalnej co najmniej ${sz.digits} mm` : ""}${sz.eSign ? ", znak ℮ co najmniej 3 mm" : ""}; nazwa i ilość netto w jednym polu widzenia.`, "art. 13, zał. IV; PL rozp. MG (towary paczkowane)");
    // Języki rynków
    for (const c of markets) {
      const langs = EU[c][1];
      const have = langs.filter((l) => l === "pl" || (card.namesI18n?.[l] && m.ings.every((i) => i.names?.[l])));
      if (!have.length) add("brak", `${EU[c][0]}: brak tłumaczenia nazwy i składników na język: ${langs.map((l) => LANG_NAME[l]).join(" / ")}.`, "art. 15");
      const noPh = langs.filter((l) => !LANGS_WITH_PHRASES.includes(l));
      if (noPh.length && !have.some((l) => LANGS_WITH_PHRASES.includes(l))) add("uwaga", `${EU[c][0]}: kreator nie ma jeszcze sformułowań prawnych dla języka: ${noPh.map((l) => LANG_NAME[l]).join(" / ")} – nagłówki i formuły trzeba przetłumaczyć ręcznie.`, "art. 15");
      if (c !== "PL") add("uwaga", `${EU[c][0]}: sprawdź przepisy krajowe (język urzędowy, oznaczenia sektorowe i krajowe). Kreator stosuje wymagania UE i polskie.`, "art. 15 ust. 2, art. 39");
    }
    return out;
  }

  /** Tryb C: porównanie tekstu wgranego wzoru z treścią wygenerowaną z karty – czego brakuje i co wstawić. */
  function compare(labelText, built) {
    const lt = String(labelText || "").toLowerCase().replace(/\s+/g, " ");
    const has = (s) => s && lt.includes(String(s).toLowerCase().replace(/\s+/g, " ").slice(0, 18));
    const b = built.blocks, t = P[built.lang] || P.pl, out = [];
    const want = [
      ["Nazwa", b.name, b.name && lt.includes(String(b.name).toLowerCase().split(",")[0].slice(0, 14))],
      ["Wykaz składników", b.ingredients, lt.includes(t.ing.toLowerCase())],
      ["Może zawierać", b.mayContain, !b.mayContain || lt.includes(t.may.toLowerCase())],
      ["Ilość netto", b.net, b.net && /\d+([.,]\d+)?\s?(g|kg|ml|l)\b/i.test(labelText)],
      ["Data", b.date, lt.includes(t.ub.toLowerCase()) || lt.includes(t.bb.toLowerCase())],
      ["Warunki przechowywania", b.storage, !b.storage || /przechowyw|store|lager|sklad|conserv/i.test(lt)],
      ["Partia", b.lot, /partia|\blot\b|\bl ?\d|šarž|los\b|numerem partii/i.test(lt)],
      ["Podmiot", b.operator, b.operator && has((b.operator.split(":")[1] || "").trim())],
      ["Importer", b.importer, !b.importer || has((b.importer.split(":")[1] || "").trim())],
      ["Kraj pochodzenia", b.origin, !b.origin || /pochodzen|origin|ursprung|původ|pôvod/i.test(lt)],
      ["Wartość odżywcza", b.nutrition ? `${b.nutrition.head}: ${b.nutrition.rows.map((r) => `${r[0]} ${r[1]}`).join("; ")}` : "", !b.nutrition || /wartość energetyczna|energy|brennwert|energetick/i.test(lt)],
      ...(b.statements || []).map((s) => ["Napis obowiązkowy", s, has(s)]),
    ];
    for (const [what, text, ok] of want) if (text) out.push({ what, text: typeof text === "string" ? text : "", ok: !!ok });
    return out;
  }

  const API = { EU, LANG_NAME, ALLERGENS: ALLERGENS.map((a) => ({ key: a[0], pl: a[1] })), LANGS_WITH_PHRASES, build, check, compare, nutrition, minSizes, roundNut, masses };
  if (typeof module === "object" && module.exports) module.exports = API;
  G.JBKreator = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
