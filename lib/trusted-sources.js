// Zasada źródeł dla wszystkich asystentów Jem Bezpiecznie / QA Support, które mogą szukać w internecie.
// Decyzja MT (29.11.2026): w razie wątpliwości szukać w internecie, ale tylko w źródłach prawnych i naukowych,
// i opierać się wyłącznie na faktach.
// Autor: MT

export const LEGAL_DOMAINS = [
  "eur-lex.europa.eu", "isap.sejm.gov.pl", "dziennikustaw.gov.pl", "monitorpolski.gov.pl", "legislacja.gov.pl",
  "gov.pl (GIS, IJHARS, GIW, MRiRW, MZ, UOKiK, PIORiN)", "food.ec.europa.eu", "webgate.ec.europa.eu/rasff-window",
  "fao.org/fao-who-codexalimentarius", "curia.europa.eu", "orzeczenia.nsa.gov.pl",
];
export const SCIENCE_DOMAINS = [
  "efsa.europa.eu", "pubmed.ncbi.nlm.nih.gov", "who.int", "ncez.pzh.gov.pl", "pzh.gov.pl", "fao.org",
  "recenzowane czasopisma naukowe (np. sciencedirect.com, nature.com, mdpi.com – tylko artykuły naukowe)",
];

export const SOURCES_RULE = `

ŹRÓDŁA I FAKTY (zasada obowiązkowa):
- Opierasz się wyłącznie na faktach. Nie zgadujesz, nie uzupełniasz luk z pamięci, nie podajesz liczb, dat ani numerów przepisów, których nie potwierdzisz.
- Gdy masz jakąkolwiek wątpliwość albo fakt mógł się zmienić (przepis, data wejścia w życie, limit, wycofanie produktu, stan wiedzy naukowej), wyszukaj w internecie.
- Szukaj i powołuj się TYLKO na źródła prawne: ${LEGAL_DOMAINS.join(", ")}; oraz naukowe: ${SCIENCE_DOMAINS.join(", ")}.
- Nie używaj jako podstawy blogów, forów, sklepów, portali poradnikowych, mediów, Wikipedii ani materiałów marketingowych.
- Każde twierdzenie oparte na wyszukiwaniu opatrz źródłem: nazwa aktu lub publikacji i adres strony.
- Każdą odpowiedź merytoryczną (przepis, limit, data, fakt naukowy) zakończ linią „Źródła:” z bezpośrednimi adresami stron z listy powyżej, które potwierdzają odpowiedź (np. strona aktu w EUR-Lex lub ISAP). Nie podawaj adresów, których nie sprawdziłeś.
- Jeśli w tych źródłach nie ma potwierdzenia, napisz wprost: „Nie znalazłem potwierdzenia w źródłach prawnych ani naukowych” – i nie dawaj odpowiedzi zastępczej.`;

export const WEB_SEARCH_TOOL = [{ type: "web_search" }];
