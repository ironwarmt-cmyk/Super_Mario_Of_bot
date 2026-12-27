// Alerty RASFF dla branży: branże, zagrożenia i filtr. Jedno źródło dla strony i serwera (lib/rasff.js). Autor: MT
// Klucze nadaje przy pobieraniu funkcja rasff-alerty (supabase/functions/rasff-alerty/klasy.ts).
(function (root) {
  const GRUPY = [
    ["Mięso, ryby, nabiał", [["drob", "Drób"], ["wieprzowina", "Wieprzowina"], ["wolowina", "Wołowina"], ["mieso_inne", "Inne mięso i wędliny"], ["ryby", "Ryby i owoce morza"], ["nabial", "Mleko i nabiał"], ["jaja", "Jaja"]]],
    ["Rośliny i produkty suche", [["owoce_warzywa", "Owoce i warzywa"], ["orzechy", "Orzechy i nasiona"], ["zboza", "Zboża i piekarnia"], ["przyprawy", "Przyprawy i zioła"], ["kawa_kakao", "Kawa, herbata, kakao"], ["slodycze", "Słodycze i lody"], ["miod", "Miód"], ["tluszcze", "Oleje i tłuszcze"]]],
    ["Pozostałe", [["napoje", "Napoje"], ["dania", "Dania gotowe, zupy, sosy"], ["suplementy", "Suplementy diety"], ["dodatki", "Dodatki i aromaty"], ["opakowania", "Opakowania i wyroby do kontaktu z żywnością"], ["pasze", "Pasze i karma"], ["inne", "Inne produkty"]]]
  ];
  const BRANZE = Object.fromEntries(GRUPY.flatMap((g) => g[1]));
  const ZAGROZENIA = {
    salmonella: "Salmonella", listeria: "Listeria", ecoli: "Bakterie E. coli", mikro: "Inne drobnoustroje i szkodniki", alergeny: "Alergeny", ciala_obce: "Ciała obce", pestycydy: "Pestycydy",
    mykotoksyny: "Mykotoksyny", toksyny: "Naturalne toksyny", metale: "Metale ciężkie", leki: "Leki weterynaryjne", chemiczne: "Zanieczyszczenia chemiczne", migracja: "Przenikanie z opakowań",
    sklad: "Skład i dodatki", nowa_zywnosc: "Nowa żywność i GMO", oznakowanie: "Oznakowanie i dokumenty", inne: "Inne zagrożenie"
  };
  const RYZYKO = { serious: "ryzyko poważne", "potentially serious": "ryzyko potencjalnie poważne", "potential risk": "potencjalne ryzyko", "not serious": "ryzyko niepoważne", "no risk": "brak ryzyka", undecided: "ryzyko w ocenie" };
  const CZESTOTLIWOSC = { od_razu: "Od razu", codziennie: "Raz dziennie rano", tydzien: "Raz w tygodniu, w poniedziałek", miesiac: "Raz w miesiącu, z raportem PDF" };
  const lista = (v, ok, max) => [...new Set((Array.isArray(v) ? v : []).map(String).filter(ok))].slice(0, max);
  const jeden = (v, l, d) => (l.includes(v) ? v : d);

  function czysc(f) {
    f = f && typeof f === "object" ? f : {};
    return {
      branze: lista(f.branze, (k) => Object.hasOwn(BRANZE, k), 40), zagrozenia: lista(f.zagrozenia, (k) => Object.hasOwn(ZAGROZENIA, k), 40),
      zakres: jeden(f.zakres, ["ue", "pl", "wybrane"], "ue"), kraje: lista(f.kraje, (k) => /^[A-Z]{2}$/.test(k), 60),
      powaga: jeden(f.powaga, ["wszystkie", "powazne"], "wszystkie"), granica: f.granica === true, slowa: String(f.slowa || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 300)
    };
  }
  const plaski = (s) => String(s || "").toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const slowa = (f) => plaski(f.slowa).split(/[,;\n]+/).map((x) => x.trim()).filter((x) => x.length > 2);
  // Rdzeń słowa, żeby „sezam” znalazł „sezamu”, a „kiełbasa” znalazła „kiełbasy”.
  const rdzen = (w) => (w.length > 5 ? w.slice(0, -1) : w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function trafione(r, f) {
    const l = slowa(f); if (!l.length) return [];
    const t = plaski([r.title_pl, r.title_en, r.subject, r.product, ...(r.findings || [])].join(" "));
    return l.filter((w) => w.split(/\s+/).every((x) => new RegExp("(^|[^a-z0-9])" + rdzen(x)).test(t)));
  }
  /** Czy zgłoszenie pasuje do ustawień. Własne słowo działa zawsze, także poza wybraną branżą i krajem. */
  function pasuje(r, f, bezBranzy) {
    if (r.border && !f.granica) return false;
    if (f.powaga === "powazne" && ["not serious", "no risk"].includes(r.risk)) return false;
    if (!bezBranzy && trafione(r, f).length) return true;
    if (!bezBranzy && !r.branches.some((b) => f.branze.includes(b))) return false;
    if (f.zagrozenia.length && !r.hazards.some((h) => f.zagrozenia.includes(h))) return false;
    if (f.zakres === "pl" && !r.poland) return false;
    if (f.zakres === "wybrane" && !r.origins.some((k) => f.kraje.includes(k))) return false;
    return true;
  }
  const gotowe = (f) => f.branze.length > 0 || slowa(f).length > 0;
  const nazwy = {};
  function kraj(k, lang) {
    if (k === "UO" || k === "XX") return lang === "en" ? "unknown" : "nieznane"; // RASFF: unknown origin
    try { nazwy[lang] = nazwy[lang] || new Intl.DisplayNames([lang === "en" ? "en-GB" : "pl"], { type: "region" }); return nazwy[lang].of(k) || k; } catch (e) { return k; }
  }
  const link = (id) => "https://webgate.ec.europa.eu/rasff-window/screen/notification/" + id;
  root.JBRasff = { GRUPY, BRANZE, ZAGROZENIA, RYZYKO, CZESTOTLIWOSC, czysc, pasuje, trafione, gotowe, kraj, link };
})(typeof window !== "undefined" ? window : globalThis);
