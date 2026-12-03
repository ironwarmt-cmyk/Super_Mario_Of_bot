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
- Korzystaj z NAJNOWSZYCH wersji: dla prawa UE – wersja skonsolidowana w EUR-Lex (sprawdź datę ostatniej zmiany i czy akt obowiązuje), dla prawa polskiego – aktualny tekst jednolity w ISAP lub Dzienniku Ustaw wraz z późniejszymi zmianami; dla nauki – najnowsze opinie EFSA i aktualne publikacje recenzowane (preferuj przeglądy systematyczne). Przy twierdzeniu podaj datę lub stan prawny dokumentu. Jeśli akt został zmieniony lub uchylony, opieraj się na stanie obecnym.
- Nie używaj jako podstawy blogów, forów, sklepów, portali poradnikowych, mediów, Wikipedii ani materiałów marketingowych.
- Każde twierdzenie oparte na wyszukiwaniu opatrz źródłem: nazwa aktu lub publikacji i adres strony.
- Każdą odpowiedź merytoryczną (przepis, limit, data, fakt naukowy) zakończ linią „Źródła:” z bezpośrednimi adresami stron z listy powyżej, które potwierdzają odpowiedź (np. strona aktu w EUR-Lex lub ISAP). Nie podawaj adresów, których nie sprawdziłeś.
- Jeśli w tych źródłach nie ma potwierdzenia, napisz wprost: „Nie znalazłem potwierdzenia w źródłach prawnych ani naukowych” – i nie dawaj odpowiedzi zastępczej.`;

export const WEB_SEARCH_TOOL = [{ type: "web_search" }];

// Twardy filtr na serwerze: model nie zawsze trzyma się listy, więc adresy spoza źródeł prawnych i naukowych są usuwane.
const ALLOWED_HOSTS = [
  "europa.eu", "gov.pl", "sejm.gov.pl", "dziennikustaw.gov.pl", "monitorpolski.gov.pl", "nsa.gov.pl", "sn.pl", "trybunal.gov.pl",
  "who.int", "fao.org", "nih.gov", "pzh.gov.pl", "codexalimentarius.org", "oecd.org",
  "sciencedirect.com", "nature.com", "mdpi.com", "springer.com", "link.springer.com", "wiley.com", "onlinelibrary.wiley.com",
  "tandfonline.com", "cambridge.org", "academic.oup.com", "bmj.com", "thelancet.com", "frontiersin.org", "plos.org", "doi.org", "jstage.jst.go.jp",
];
export function isTrustedUrl(u) {
  try { const h = new URL(u).hostname.toLowerCase().replace(/^www\./, ""); return ALLOWED_HOSTS.some((a) => h === a || h.endsWith("." + a)); } catch { return false; }
}
/** Usuwa z tekstu adresy spoza źródeł prawnych i naukowych; porządkuje sekcję „Źródła:”. */
export function keepTrusted(text) {
  let s = String(text || "");
  const urls = [...new Set(s.match(/https?:\/\/[^\s)\]>"']+/g) || [])].map((u) => u.replace(/[.,;:]+$/, ""));
  if (!urls.length) return s;
  for (const u of urls) {
    if (isTrustedUrl(u)) continue;
    const esc = u.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    s = s.replace(new RegExp(`^[ \\t]*[-•*\\d.)]*\\s*${esc}[.,;:]?[ \\t]*\\n?`, "gm"), "");      // osobna linia z adresem
    s = s.replace(new RegExp(`\\s*\\(?${esc}\\)?`, "g"), "");                                     // adres w tekście
  }
  s = s.replace(/\n{3,}/g, "\n\n").trimEnd();
  const m = s.match(/\n*Źródła:\s*$/i);
  if (m) s = s.slice(0, m.index).trimEnd() + "\n\nŹródła: brak potwierdzenia w źródłach urzędowych lub naukowych – traktuj odpowiedź jako wymagającą weryfikacji.";
  return s;
}
