// Sprawdzone reguły dla asystentów: model dostaje je jako fakty, gdy dotyczą pytania. Każda ma podstawę i pewny adres.
// Powód: w teście z 24.12.2026 model odwrócił skutek braku odpowiedzi na reklamację i zaprzeczył obowiązkowi podania procentu truskawek. Autor: MT
const R1169 = "https://eur-lex.europa.eu/eli/reg/2011/1169/oj", UPK = "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20140000827", UBZZ = "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20061711225";
export const FACTS = [
  [/reklamac|zwrot pieni|zwróci|prawa? (mam|konsument)|jakie mam prawa|szkł|ciało obce|zepsut|spleśnia/i,
    "Reklamacja konsumenta: podstawą jest niezgodność towaru z umową (ustawa o prawach konsumenta), a nie rękojmia. Sklep odpowiada w 14 dni od otrzymania reklamacji (art. 7a). Brak odpowiedzi w tym terminie oznacza, że sklep UZNAŁ reklamację. Nie pisz, że oznacza odrzucenie.", [UPK]],
  [/szkł|ciało obce|robak|owad|metal|plastik w/i,
    "Ciało obce w żywności: nie jeść, zachować produkt, opakowanie z numerem partii i paragon, zrobić zdjęcia. Zgłosić powiatowej stacji sanitarno-epidemiologicznej i złożyć reklamację w sklepie. Zgłoszenie jest prawem konsumenta, nie obowiązkiem. Po połknięciu szkła skontaktować się z lekarzem.", [UBZZ]],
  [/najlepiej spożyć|należy spożyć|termin|dat[ayęą]|przetermin/i,
    "Daty: „najlepiej spożyć przed” to data minimalnej trwałości i dotyczy jakości; po niej produkt może być dobry, jeśli był dobrze przechowywany i nie ma oznak zepsucia. „Należy spożyć do” to termin przydatności i dotyczy bezpieczeństwa; po nim produktu się nie je (art. 24 rozporządzenia 1169/2011). Produktu po którejkolwiek z tych dat nie wolno sprzedawać (art. 52 ustawy o bezpieczeństwie żywności i żywienia). Złamanie zakazu zgłasza się do powiatowej stacji sanitarno-epidemiologicznej.", [R1169, UBZZ]],
  [/zawartoś|procent|ile (jest )?(truskawek|owoc|mięsa|ryby)|%/i,
    "Ilość składnika (art. 22 rozporządzenia 1169/2011): procent jest OBOWIĄZKOWY, gdy składnik występuje w nazwie produktu, zwykle kojarzy się z nazwą albo jest podkreślony słowem, obrazkiem lub grafiką. Jogurt truskawkowy musi więc mieć podany procent truskawek. Wyjątki są w załączniku VIII.", [R1169]],
  [/może zawierać|śladow/i,
    "Napis „może zawierać” jest dobrowolny i ostrzega przed przypadkową obecnością alergenu. Nie ma w UE progów ani jednolitego wzoru. Osobie z alergią na ten składnik odradza się taki produkt. Nie podawaj dat planowanych przepisów.", [R1169]],
  [/alerg|orzesz|orzech|lecytyn|soj|gluten|celiak|laktoz/i,
    "Alergen użyty jako składnik musi być w wykazie składników i być wyróżniony, np. pogrubieniem (art. 21 i załącznik II rozporządzenia 1169/2011). Napis „może zawierać” nie zastępuje podania składnika. Jeśli alergen jest w składzie bez wyróżnienia, produkt go ZAWIERA i osoba z alergią nie może go jeść, a błąd na etykiecie zgłasza się do Inspekcji Jakości Handlowej Artykułów Rolno-Spożywczych (IJHARS) albo sanepidu.", [R1169]],
  [/lecytyn|soj[aio]/i, "Lecytyna sojowa pochodzi z soi, więc trzeba ją oznaczyć jako alergen. Zawiera mało białka i część osób z alergią ją toleruje, ale decyduje o tym alergolog.", [R1169]],
  [/gluten|celiak|skrobi/i,
    "„Bezglutenowy”: najwyżej 20 mg glutenu na kg (rozporządzenie 828/2014). Skrobia pszenna może być w produkcie oznaczonym jako bezglutenowy, jeśli gotowy produkt spełnia ten limit; wtedy jest odpowiedni przy celiakii. Przy alergii na pszenicę nie jest odpowiedni.", ["https://eur-lex.europa.eu/eli/reg_impl/2014/828/oj"]],
  [/restaurac|knajp|barze|kawiarni|cateringu|w daniu|menu/i,
    "Gastronomia: informacja o alergenach w daniach jest OBOWIĄZKOWA (art. 44 ust. 1 lit. a rozporządzenia 1169/2011). W Polsce ma być podana na piśmie w miejscu dostępnym dla klienta, np. w menu lub na wywieszce; sama informacja ustna na życzenie nie wystarcza. Brak zgłasza się do Inspekcji Jakości Handlowej Artykułów Rolno-Spożywczych (IJHARS) albo sanepidu.", [R1169]],
  [/E ?2(49|50|51|52)\b|azotyn|azotan|peklow/i,
    "E250 to azotyn sodu. Azotyny i azotany (E249–E252): dozwolone w ustalonych limitach, chronią m.in. przed jadem kiełbasianym. Od 9.10.2025 obowiązują już niższe limity dla wędlin (rozporządzenie 2023/2108); pisz o nich w czasie teraźniejszym. Z azotynów mogą powstawać rakotwórcze nitrozoaminy; EFSA uznała w 2023 r., że narażenie na nie z żywności budzi obawy o zdrowie. Nie nazywaj E250 nieszkodliwym: radź jeść mało przetworzonego mięsa.", ["https://eur-lex.europa.eu/eli/reg/2023/2108/oj", "https://www.efsa.europa.eu/en/news/nitrosamines-food-raise-health-concern"]],
  [/ciąż|ciężarn/i,
    "Ciąża i listeria: unikać mleka surowego i produktów z niego oraz miękkich serów pleśniowych (brie, camembert, z niebieską pleśnią), TAKŻE z mleka pasteryzowanego, chyba że są podgrzane, aż będą parować. Unikać też wędzonych na zimno ryb i pasztetów. Nie pisz, że miękki ser pleśniowy z mleka pasteryzowanego jest bezpieczny. Gorączka lub objawy jak przy grypie po takim jedzeniu: kontakt z lekarzem.", ["https://www.who.int/news-room/fact-sheets/detail/listeriosis"]],
  [/mi[oó]d/i, "Miód: nie podawać dzieciom przed ukończeniem 12 miesięcy, bo grozi botulizmem niemowlęcym. Jeśli niemowlę już zjadło miód: skontaktować się z pediatrą i obserwować. Zaparcia, osłabienie, słaby płacz, kłopoty ze ssaniem lub oddychaniem wymagają pilnej pomocy.", ["https://www.who.int/news-room/fact-sheets/detail/botulism"]],
  [/mielon(e|ego|ym) mi[eę]s|mi[eę]s\p{L}* mielon/iu, "Mięso mielone: najważniejsza jest data i temperatura z etykiety. Bez etykiety: lodówka do 4°C i zużycie w 1 dzień, najpóźniej w 2. Zawsze dokładnie usmażyć lub ugotować (co najmniej 70°C w środku), nie jeść surowego.", ["https://www.who.int/news-room/fact-sheets/detail/food-safety"]],
];
// Te same reguły dla pytań po angielsku (kolejność jak w FACTS).
const FACTS_EN = [
  /complain|refund|money back|my rights|return (it|the)|glass|foreign (body|object)|spoil|mould|mold/i,
  /glass|foreign (body|object)|worm|insect|metal|plastic in/i,
  /best before|use[- ]by|expir|out of date|sell[- ]by|shelf life|date (on|has|is)/i,
  /content of|percent|how much|%|quid/i,
  /may contain|traces? of/i,
  /allerg|peanut|nuts?\b|lecithin|soya?\b|gluten|coeliac|celiac|lactose/i,
  /lecithin|soya?\b/i,
  /gluten|coeliac|celiac|starch/i,
  /restaurant|caf[eé]\b|pub\b|takeaway|catering|menu\b/i,
  /E ?2(49|50|51|52)\b|nitrite|nitrate|cured meat/i,
  /pregnan/i,
  /honey/i,
  /mince|ground (beef|meat|pork|turkey|chicken)/i,
];
export function factsFor(q) {
  const hit = FACTS.filter(([r], i) => r.test(String(q || "")) || FACTS_EN[i]?.test(String(q || "")));
  return { text: hit.map(([, t]) => `- ${t}`).join("\n"), urls: [...new Set(hit.flatMap(([, , u]) => u))] };
}

// Objawy zagrażające życiu: stała odpowiedź, bez czekania na model.
const SYMPTOM = /puchn|spuchn|obrz[ęe]k|dusz(ę|e|ności?|no|i się)|trudno (mi |mu |jej )?oddych|nie mo(gę|że) oddych|problem\p{L}* z oddych|gard[łl]o (mi )?si[ęe] zaciska|zemdla|traci przytomn|nieprzytomn|omdla|wstrząs|anafila/iu;
const NOW = /zjad|po (zjedzeniu|jedzeniu|orzech|posiłku)|właśnie|teraz|puchnie|duszę się|dusi się|co robić|pomoc|nieprzytomn/iu;
const THEORY = /co to (jest|znaczy)|czym jest|definicj|jakie są objawy|na czym polega/iu;
// Te same objawy opisane po angielsku. Sprawdzamy je zawsze, niezależnie od wybranego języka.
const SYMPTOM_EN = /swell|swollen|(can'?t|cannot|can not|hard|difficult|struggling|trouble|hardly) (to )?(breath|swallow)|short(ness)? of breath|wheez|throat (is )?(clos|tight)|choking|faint|passed out|unconscious|collaps|anaphyla/i;
const NOW_EN = /\bate\b|eaten|after (eating|a meal|food|peanut|nuts?)|just (had|now|ate)|right now|\bnow\b|\bis (swelling|choking|wheezing)|what (should|do|can) (i|we) do|help|unconscious/i;
const THEORY_EN = /what (is|does) .*(mean|anaphyla)|definition|what are the symptoms|how does .* work/i;
const SOS_EN = "Call emergency services now: 112 in the EU and the UK, 999 also in the UK, or your local emergency number. Swelling of the tongue, face or throat, difficulty breathing or fainting after eating can mean anaphylactic shock, which is life-threatening.\n\n1. If you have been prescribed an adrenaline auto-injector, use it at once in the outer thigh. Do not wait to see if the symptoms pass.\n2. Call the emergency number and say “suspected anaphylaxis”. Do this even if you feel better after adrenaline.\n3. Lie down with your legs raised. If breathing is hard, sit up. Do not stand up or walk.\n4. Do not eat or drink. Do not stay alone.\n5. If the person is not breathing, start CPR; the operator will guide you over the phone.\n\nKeep the product packaging for the paramedics. This answer does not replace medical help.";
export function emergency(q, lang = "pl") {
  const t = String(q || "");
  if (SYMPTOM_EN.test(t) && NOW_EN.test(t) && !THEORY_EN.test(t)) return SOS_EN;
  if (!SYMPTOM.test(t) || !NOW.test(t) || THEORY.test(t)) return "";
  if (lang === "en") return SOS_EN;
  return "Zadzwoń teraz pod 112. Obrzęk języka, twarzy lub gardła, duszność albo omdlenie po jedzeniu mogą oznaczać wstrząs anafilaktyczny, który zagraża życiu.\n\n1. Jeśli masz przepisany autowstrzykiwacz z adrenaliną, użyj go od razu, w zewnętrzną stronę uda. Nie czekaj, czy objawy miną.\n2. Zadzwoń pod 112 i powiedz: „podejrzenie anafilaksji”. Zrób to także wtedy, gdy po adrenalinie jest lepiej.\n3. Połóż się z uniesionymi nogami. Jeśli trudno Ci oddychać, usiądź. Nie wstawaj i nie chodź.\n4. Nie jedz i nie pij. Nie zostawaj bez opieki.\n5. Gdy osoba nie oddycha, zacznij resuscytację; dyspozytor poprowadzi Cię przez telefon.\n\nZachowaj opakowanie produktu dla ratowników. Ta odpowiedź nie zastępuje pomocy medycznej.";
}

// Adres pokazujemy tylko wtedy, gdy pochodzi z naszej bazy lub reguł, albo z wyników wyszukiwania. Model potrafi zmyślić adres w ISAP lub na gov.pl.
const norm = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + decodeURIComponent(x.pathname).replace(/\/$/, "") + decodeURIComponent(x.search)).toLowerCase(); } catch { return ""; } };
export function knownLinks(modelUrls, searchUrls) { const s = new Set((searchUrls || []).map(norm)); return (modelUrls || []).filter((u) => norm(u) && s.has(norm(u)) && new URL(u).pathname.length > 1); }

/** Daty partii tylko z komunikatu: usuwa zdania i punkty z datą albo kodem EAN, których nie ma w sprawdzonych alertach (allowed). */
const MON_EN = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MON = ["stycz", "lut", "mar", "kwie", "maj", "czerw", "lip", "sierp", "wrze", "paźdz", "listop", "grud"];
export function onlyKnownDates(text, allowed) {
  const key = (d, m, y) => `${+d}.${+m}.${y}`, ok = new Set([...String(allowed).matchAll(/(\d{1,2})\.(\d{1,2})\.(20\d{2})/g)].map((x) => key(x[1], x[2], x[3])));
  const bad = (s) => [...s.matchAll(/(\d{1,2})\.(\d{1,2})\.(20\d{2})/g)].some((x) => !ok.has(key(x[1], x[2], x[3])))
    || [...s.matchAll(/(\d{1,2}) (\p{L}{3,})\.? (20\d{2})/gu)].some((x) => { const w = x[2].toLowerCase(), m = (MON.findIndex((p) => w.startsWith(p)) + 1) || (MON_EN.findIndex((p) => w.startsWith(p)) + 1); return m > 0 && !ok.has(key(x[1], m, x[3])); })
    || [...s.matchAll(/([A-Z][a-z]{2,}) (\d{1,2}),? (20\d{2})/g)].some((x) => { const m = MON_EN.findIndex((p) => x[1].toLowerCase().startsWith(p)) + 1; return m > 0 && !ok.has(key(x[2], m, x[3])); })
    || (s.match(/\b\d{13}\b/g) || []).some((e) => !String(allowed).includes(e) && !String(allowed).includes("…" + e.slice(-3)));
  return String(text).split("\n").map((line) => line.split(/(?<=[.!?])\s+(?=\p{Lu}|„)/u).filter((s) => !bad(s)).join(" ")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
