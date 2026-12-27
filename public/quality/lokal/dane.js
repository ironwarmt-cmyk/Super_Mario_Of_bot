// „Otwieram lokal” – kroki, dokumenty i terminy dla gastronomii. Wspólne dla strony i PDF na serwerze.
// Podstawa: ustawa o bezpieczeństwie żywności i żywienia (t.j. Dz.U. 2026 poz. 1399), rozporządzenie (WE) 852/2004,
// materiały powiatowych stacji sanitarnych. Stan sprawdzony 27.12.2026. Autor: MT
(function (g) {
  var UST = "https://api.sejm.gov.pl/eli/acts/DU/2026/1399/text.pdf";
  var HIG = "https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:32004R0852";
  var ETY = "https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:32011R1169";
  var LODZ = "https://www.gov.pl/attachment/ce793a07-bce6-4a07-8ddc-a3033f0c4067";
  var TRZEB = "https://www.gov.pl/attachment/7deec450-2b32-40dd-9582-645775629a68";
  var ALK = "https://warszawa19115.pl/pl/-/zezwolenie-na-sprzedaz-napojow-alkoholowych-przeznaczonych-do-spozycia-w-miejscu-sprzedazy-gastronomia-";

  var TYPY = {
    restauracja: "Restauracja lub bar",
    kawiarnia: "Kawiarnia, cukiernia, lody",
    mala: "Pizzeria, kebab, mała gastronomia",
    truck: "Food truck lub przyczepa",
    catering: "Catering z własnej kuchni",
    dom: "Gotuję w domu na sprzedaż"
  };

  // Czy wystarczy sam wpis do rejestru (art. 63 ust. 2 pkt 14: żywność przygotowywana w domu prywatnym).
  function samWpis(a) { return a.typ === "dom"; }
  function wniosekNazwa(a) { return samWpis(a) ? "wniosek o wpis do rejestru zakładów" : "wniosek o zatwierdzenie zakładu i wpis do rejestru"; }

  function kroki(a) {
    var dom = a.typ === "dom", truck = a.typ === "truck", k = [];
    k.push({
      id: "lokal", t: dom ? "Sprawdź kuchnię w domu" : truck ? "Sprawdź pojazd i miejsce postoju" : "Sprawdź lokal", dni: 120,
      s: dom ? "Dom też musi spełnić zasady higieny, ale są one prostsze niż w restauracji."
        : truck ? "Pojazd musi mieć wodę, miejsce do mycia rąk i chłodzenie."
        : "Zanim podpiszesz umowę, upewnij się, że w tym miejscu wolno i da się gotować.",
      zrob: dom ? ["Czysta woda pitna i miejsce do mycia rąk", "Osobne miejsce w lodówce na produkty na sprzedaż", "Powierzchnie, które łatwo umyć", "Zwierzęta z dala od kuchni w czasie pracy"]
        : truck ? ["Zbiornik na czystą wodę i osobny na ścieki", "Umywalka do rąk z ciepłą wodą", "Lodówka i miejsce na odpady", "Zgoda na postój od właściciela terenu lub gminy", "Zapytaj sanepid, czy potrzebujesz zaplecza (bazy), gdzie przygotujesz i umyjesz sprzęt"]
        : ["Przeznaczenie: lokal użytkowy. Jeśli nie, zapytaj w urzędzie o zmianę sposobu użytkowania", "Woda i kanalizacja", "Wentylacja i komin, także zgoda na wyciąg z kuchni", "Toaleta dla gości i zaplecze dla pracowników", "Miejsce na odpady i osobna droga dla brudnych naczyń"],
      dok: ["lokal"], prawo: [dom || truck ? "Rozporządzenie 852/2004, załącznik II, rozdział III" : "Rozporządzenie 852/2004, załącznik II, rozdziały I i II", HIG], link: dom || truck ? null : ["Wskazówki sanepidu dla gastronomii", TRZEB]
    });
    if (a.lokal === "przejmuje" && !dom && !truck) k.push({
      id: "przejecie", t: "Przejmij działający lokal", dni: 100,
      s: "Gdy lokal ma już decyzję sanepidu, zmiana właściciela to osobny wniosek.",
      zrob: ["Poproś poprzednika o kopię decyzji sanepidu i zakres działalności", "Złóż wniosek o zmianę danych w ciągu 30 dni od przejęcia", "Zapytaj w sanepidzie, czy Twoje menu mieści się w starej decyzji. Jeśli nie, przejdź dalsze kroki"],
      dok: [], prawo: ["Ustawa o bezpieczeństwie żywności, art. 64 ust. 1b", UST]
    });
    if (!dom) k.push({
      id: "projekt", t: truck ? "Rozrysuj wnętrze" : "Zaplanuj kuchnię", dni: 100,
      s: "Prosty rysunek pokazuje, że brudne nie miesza się z czystym.",
      zrob: ["Narysuj rzut z ustawieniem urządzeń, umywalek i zlewów", "Pokaż drogę towaru od dostawy do talerza i drogę odpadów", "Przed remontem pokaż projekt w sanepidzie albo rzeczoznawcy. Poprawka na papierze jest tańsza niż w płytkach"],
      dok: ["projekt"], prawo: ["Rozporządzenie 852/2004, załącznik II, rozdział I", HIG], link: ["Czego oczekuje sanepid (przykład: Łódź)", LODZ]
    });
    k.push({
      id: "firma", t: "Załóż firmę", dni: 60,
      s: "Potrzebujesz numeru NIP, żeby złożyć wniosek i podpisać umowy.",
      zrob: ["Zarejestruj działalność w CEIDG albo spółkę w KRS", a.wynos === "tak" ? "Dania na wynos: zarejestruj się w BDO, zanim wydasz pierwsze opakowanie" : "Sprawdź, czy potrzebujesz wpisu do BDO (odpady i opakowania)", "Podpisz umowę na wywóz odpadów"],
      dok: a.wynos === "tak" ? ["bdo", "odpady"] : ["odpady"], prawo: ["Ustawa o bezpieczeństwie żywności, art. 64 ust. 2 (dane we wniosku)", UST], link: ["Biznes.gov.pl", "https://www.biznes.gov.pl/"], link2: ["Rejestr BDO", "https://rejestr-bdo.mos.gov.pl/"]
    });
    k.push({
      id: "dokumenty", t: "Przygotuj dokumenty higieny", dni: 45,
      s: "Zapisujesz, jak dbasz o czystość, temperatury i alergeny. Ma to pasować do Twojej kuchni, nie do cudzej.",
      zrob: ["Uzupełnij wzory: higiena ludzi, mycie, dostawy, temperatury, szkodniki i odpady", "Zrób prosty HACCP, czyli listę miejsc, gdzie jedzenie może stać się groźne", "Przygotuj tabelę alergenów do menu", "Wyślij pracowników po orzeczenia lekarskie i przeszkol ich"],
      dok: ["ghp", "haccp", "alergeny", "karty", "orzeczenia", "szkolenie"], prawo: ["Rozporządzenie 852/2004, art. 5 (HACCP) i ustawa, art. 59 (orzeczenia)", HIG]
    });
    k.push({
      id: "wniosek", t: "Złóż wniosek do sanepidu", dni: 30, ust: 14,
      s: "To " + wniosekNazwa(a) + ". Składasz go w sanepidzie dla powiatu, w którym działasz.",
      zrob: ["Pobierz aktualny wzór ze strony swojego powiatowego sanepidu (PSSE). Wzory bywają zmieniane", "Wpisz dane firmy, adres, rodzaj działalności i rodzaj żywności", "Złóż osobiście, pocztą albo elektronicznie", "Najpóźniej 14 dni przed startem. Lepiej 30, bo sanepid musi jeszcze przyjść"],
      dok: ["wniosek"], prawo: ["Ustawa o bezpieczeństwie żywności, art. 63 i 64", UST], link: ["Główny Inspektorat Sanitarny", "https://www.gov.pl/web/gis"],
      uwaga: "Za start bez wniosku grozi kara od 1000 do 5000 zł (art. 103)."
    });
    if (!samWpis(a)) k.push({
      id: "kontrola", t: "Przygotuj się na odbiór", dni: 21,
      s: "Inspektor przychodzi do lokalu, ogląda kuchnię i dokumenty.",
      zrob: ["Zrób próbny odbiór w aplikacji i popraw braki", "Ułóż dokumenty w jednej teczce", "Włącz lodówki dzień wcześniej i zapisz temperatury", "Bądź na miejscu, razem z osobą, która zna kuchnię"],
      dok: ["wentylacja", "woda", "szkodniki"], prawo: ["Ustawa o bezpieczeństwie żywności, art. 63 ust. 1", UST], link: ["Co okazać podczas kontroli (przykład: Łódź)", LODZ]
    });
    k.push({
      id: "decyzja", t: samWpis(a) ? "Odbierz zaświadczenie o wpisie" : "Odbierz decyzję", dni: 0,
      s: samWpis(a) ? "Po wpisie do rejestru możesz zacząć sprzedawać." : "Możesz otworzyć po zatwierdzeniu, także warunkowym. Warunkowe daje czas na poprawki.",
      zrob: samWpis(a) ? ["Zachowaj zaświadczenie", "Zmianę adresu lub zakresu zgłoś w ciągu 30 dni"] : ["Zatwierdzenie: otwierasz", "Warunkowe zatwierdzenie: otwierasz i usuwasz braki w terminie z decyzji", "Odmowa: popraw i złóż ponownie. Od decyzji możesz się odwołać w terminie podanym w pouczeniu", "Zmianę danych lub zakresu zgłoś w ciągu 30 dni"],
      dok: [], prawo: ["Ustawa o bezpieczeństwie żywności, art. 63–65", UST]
    });
    if (a.alkohol === "tak" && !dom) k.push({
      id: "alkohol", t: "Złóż wniosek o alkohol", dni: null,
      s: "Dopiero teraz, bo gmina wymaga decyzji sanepidu o zatwierdzeniu.",
      zrob: ["Złóż wniosek w urzędzie gminy lub miasta", "Osobno na piwo, wino i mocniejszy alkohol", "W budynku mieszkalnym dołącz zgodę właściciela lub zarządcy"],
      dok: [], prawo: ["Ustawa o wychowaniu w trzeźwości, art. 18", "https://lexlege.pl/ustawa-o-wychowaniu-w-trzezwosci-i-przeciwdzialaniu-alkoholizmowi/art-18/"], link: ["Przykład: Warszawa krok po kroku", ALK]
    });
    return k;
  }

  // jak: "prawo" = wymaga przepis, "zwykle" = zwykle prosi o to sanepid, "zalezy" = zależy od powiatu lub sytuacji
  var DOK = {
    lokal: { t: "Umowa najmu lub akt własności", s: "Pokazuje, że możesz korzystać z tego miejsca.", jak: "zwykle" },
    projekt: { t: "Rysunek lub projekt kuchni", s: "Rzut z urządzeniami, umywalkami i drogą towaru.", jak: "zalezy" },
    bdo: { t: "Numer BDO", s: "Dla lokali, które wydają dania w opakowaniach.", jak: "zalezy" },
    odpady: { t: "Umowa na wywóz odpadów", s: "Także na zużyty olej, jeśli smażysz.", jak: "zwykle" },
    ghp: { t: "Zasady higieny (GHP/GMP)", s: "Pięć krótkich instrukcji dla Twojej kuchni.", jak: "prawo", wzory: ["gastro-higiena-personelu", "gastro-mycie", "gastro-dostawy", "gastro-temperatury", "gastro-szkodniki-odpady"] },
    haccp: { t: "Prosty HACCP", s: "Gdzie jedzenie może stać się groźne i jak tego pilnujesz.", jak: "prawo", wzory: ["gastro-haccp"] },
    alergeny: { t: "Tabela alergenów do menu", s: "Gość musi mieć ją na piśmie.", jak: "prawo", wzory: ["gastro-alergeny"] },
    karty: { t: "Karty codziennych zapisów", s: "Temperatury, mycie i dostawy.", jak: "prawo", wzory: ["gastro-karty"] },
    orzeczenia: { t: "Orzeczenia lekarskie pracowników", s: "Do celów sanitarno-epidemiologicznych. Kopie trzymaj w lokalu.", jak: "prawo", prywatne: true },
    szkolenie: { t: "Potwierdzenie szkolenia pracowników", s: "Krótki instruktaż z higieny z podpisem.", jak: "prawo", wzory: ["gastro-szkolenie"] },
    wniosek: { t: "Wniosek do sanepidu", s: "Zachowaj kopię z potwierdzeniem złożenia.", jak: "prawo" },
    wentylacja: { t: "Protokół kominiarski i wentylacji", s: "Od kominiarza lub firmy od wentylacji.", jak: "zwykle" },
    woda: { t: "Woda: umowa lub wynik badania", s: "Badania wymagają nie wszystkie powiaty. Zapytaj w swoim.", jak: "zalezy" },
    szkodniki: { t: "Ochrona przed szkodnikami", s: "Umowa z firmą albo własny plan kontroli.", jak: "zwykle", wzory: ["gastro-szkodniki-odpady"] }
  };
  var JAK = { prawo: "Wymaga przepis", zwykle: "Sanepid zwykle o to prosi", zalezy: "Zależy od sytuacji" };

  function dokumenty(a) {
    var seen = {}, out = [];
    kroki(a).forEach(function (k) { (k.dok || []).forEach(function (id) { if (!seen[id] && DOK[id]) { seen[id] = 1; out.push(Object.assign({ id: id, krok: k.id }, DOK[id])); } }); });
    return out;
  }

  function dzien(iso, minus) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return null;
    var p = iso.split("-").map(Number), d = new Date(p[0], p[1] - 1, p[2]); d.setDate(d.getDate() - minus); return d;
  }
  function data(d) { return d ? d.toLocaleDateString(globalThis.JBLang==="en"?"en-GB":"pl-PL", { day: "numeric", month: "long", year: "numeric" }) : ""; }

  // Czyszczenie danych zapisanych na koncie: tylko znane pola i krótkie wartości.
  function czysc(x) {
    x = x && typeof x === "object" ? x : {}; var a = x.a || {}, z = function (v, n) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n); };
    var out = { v: 1, a: { typ: TYPY[a.typ] ? a.typ : "", lokal: ["nowy", "przejmuje", "niewiem"].indexOf(a.lokal) >= 0 ? a.lokal : "", alkohol: a.alkohol === "tak" ? "tak" : a.alkohol === "nie" ? "nie" : "", wynos: a.wynos === "tak" ? "tak" : a.wynos === "nie" ? "nie" : "", data: /^\d{4}-\d{2}-\d{2}$/.test(a.data || "") ? a.data : "", nazwa: z(a.nazwa, 80), miasto: z(a.miasto, 60) }, kroki: {}, dok: {}, probny: {}, upd: Number(x.upd) || 0 };
    Object.keys(x.kroki || {}).slice(0, 30).forEach(function (k) { if (/^[a-z]{2,20}$/.test(k) && x.kroki[k]) out.kroki[k] = 1; });
    Object.keys(x.dok || {}).slice(0, 40).forEach(function (k) { if (DOK[k] && ["mam", "nie", "nd"].indexOf(x.dok[k]) >= 0) out.dok[k] = x.dok[k]; });
    Object.keys(x.probny || {}).slice(0, 60).forEach(function (k) { if (/^o\d{1,2}$/.test(k) && ["tak", "nie", "nd"].indexOf(x.probny[k]) >= 0) out.probny[k] = x.probny[k]; });
    return out;
  }

  g.JBLokal = { TYPY: TYPY, DOK: DOK, JAK: JAK, kroki: kroki, dokumenty: dokumenty, samWpis: samWpis, wniosekNazwa: wniosekNazwa, dzien: dzien, data: data, czysc: czysc, stan: "27.12.2026" };
})(typeof globalThis !== "undefined" ? globalThis : window);
