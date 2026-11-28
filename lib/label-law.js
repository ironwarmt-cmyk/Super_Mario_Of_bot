// Weryfikacja etykiety VIP: baza prawna + reguły sprawdzane w kodzie + polecenia dla Bielika. Autor: MT
// Wszystko działa w zamkniętym obiegu: zdjęcie etykiety zostaje w przeglądarce klienta (odczyt tekstu OCR na urządzeniu),
// na serwer trafia tylko tekst etykiety i opis procesu. Analizę pisze Bielik na telefonie, bez AI w chmurze.

const EU = (celex) => `https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:${celex}`;
const PL = (id) => `https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=${id}`;
const R1169 = EU("32011R1169");

// Baza prawna: id, akt, przepis, czego wymaga (streszczenie własnymi słowami), link do tekstu urzędowego.
export const LAW = [
  // Zasady ogólne
  ["FIC-7", "Rozp. (UE) 1169/2011", "art. 7 ust. 1–3", "Informacja nie może wprowadzać w błąd (co do cech, składu, pochodzenia, sposobu produkcji, właściwości, których nie ma, ani sugerować obecności składnika, który zastąpiono innym). Nie wolno przypisywać żywności właściwości zapobiegania chorobom ani ich leczenia.", R1169],
  ["FIC-8", "Rozp. (UE) 1169/2011", "art. 8 ust. 1", "Za informację odpowiada podmiot, pod którego nazwą żywność jest wprowadzana do obrotu, a gdy ma on siedzibę poza UE – importer.", R1169],
  ["FIC-9", "Rozp. (UE) 1169/2011", "art. 9 ust. 1", "Lista danych obowiązkowych: nazwa, wykaz składników, alergeny, ilość składnika (QUID), ilość netto, data minimalnej trwałości lub termin przydatności, warunki przechowywania lub użycia, nazwa i adres podmiotu, kraj pochodzenia (gdy wymagany), instrukcja użycia (gdy potrzebna), alkohol powyżej 1,2% obj., wartość odżywcza.", R1169],
  ["FIC-9H", "Rozp. (UE) 1169/2011", "art. 9 ust. 1 lit. h", "Na etykiecie musi być nazwa (firma) i adres podmiotu odpowiedzialnego za informację z art. 8 ust. 1.", R1169],
  ["FIC-9-2", "Rozp. (UE) 1169/2011", "art. 9 ust. 2", "Dane obowiązkowe podaje się słowami i liczbami; piktogramy i symbole mogą je tylko uzupełniać.", R1169],
  ["FIC-13-1", "Rozp. (UE) 1169/2011", "art. 13 ust. 1", "Dane obowiązkowe umieszcza się w widocznym miejscu, czytelnie i w sposób nieusuwalny; nie mogą być zasłonięte ani przerwane innym tekstem lub grafiką.", R1169],
  ["FIC-13-2", "Rozp. (UE) 1169/2011", "art. 13 ust. 2–3 i zał. IV", "Wysokość małej litery „x” co najmniej 1,2 mm; gdy największa powierzchnia opakowania ma mniej niż 80 cm² – co najmniej 0,9 mm.", R1169],
  ["FIC-13-5", "Rozp. (UE) 1169/2011", "art. 13 ust. 5", "Nazwa żywności, ilość netto i (dla napojów) rzeczywista zawartość alkoholu muszą być w tym samym polu widzenia.", R1169],
  ["FIC-15", "Rozp. (UE) 1169/2011", "art. 15", "Dane obowiązkowe w języku łatwo zrozumiałym dla konsumentów państwa, w którym żywność jest sprzedawana – w Polsce po polsku.", R1169],
  ["FIC-16-2", "Rozp. (UE) 1169/2011", "art. 16 ust. 2", "Opakowania, których największa powierzchnia jest mniejsza niż 10 cm²: obowiązkowe są tylko nazwa, alergeny, ilość netto i data; wykaz składników udostępnia się w inny sposób lub na żądanie.", R1169],
  // Nazwa
  ["FIC-17", "Rozp. (UE) 1169/2011", "art. 17 ust. 1 i 4", "Nazwą jest nazwa przewidziana prawem, a gdy jej brak – nazwa zwyczajowa lub opisowa. Nazwy nie zastępuje znak towarowy, marka ani nazwa fantazyjna.", R1169],
  ["FIC-Z6A1", "Rozp. (UE) 1169/2011", "zał. VI cz. A pkt 1", "Nazwa zawiera lub ma obok informację o stanie fizycznym albo obróbce (np. sproszkowany, mrożony, głęboko mrożony, liofilizowany, koncentrowany, wędzony), jeśli jej brak mógłby wprowadzić w błąd.", R1169],
  ["FIC-Z6A2", "Rozp. (UE) 1169/2011", "zał. VI cz. A pkt 2", "Żywność zamrożona przed sprzedażą i sprzedawana po rozmrożeniu ma przy nazwie określenie „rozmrożony” (z wyjątkami, np. gdy zamrożenie jest etapem technologicznym albo składnik).", R1169],
  ["FIC-Z6A3", "Rozp. (UE) 1169/2011", "zał. VI cz. A pkt 3", "Żywność poddana działaniu promieniowania jonizującego ma oznaczenie „napromieniowany” lub „poddany działaniu promieniowania jonizującego”.", R1169],
  ["FIC-Z6A4", "Rozp. (UE) 1169/2011", "zał. VI cz. A pkt 4", "Gdy składnik, którego konsument się spodziewa, zastąpiono innym, przy nazwie wyraźnie podaje się składnik zastępujący.", R1169],
  ["FIC-Z6A6", "Rozp. (UE) 1169/2011", "zał. VI cz. A pkt 6", "Produkty mięsne, surowe wyroby mięsne i produkty rybołówstwa z dodaną wodą stanowiącą ponad 5% masy produktu gotowego mają w nazwie informację o dodaniu wody.", R1169],
  ["FIC-Z6A7", "Rozp. (UE) 1169/2011", "zał. VI cz. A pkt 7", "Mięso lub ryba wyglądające na jeden kawałek, a złożone z połączonych kawałków, mają oznaczenie „z połączonych kawałków mięsa” / „z połączonych kawałków ryby”.", R1169],
  // Składniki i alergeny
  ["FIC-18", "Rozp. (UE) 1169/2011", "art. 18 ust. 1–3", "Wykaz składników ma nagłówek zawierający słowo „składniki” i obejmuje wszystkie składniki w porządku malejącym według masy w chwili użycia; nanomateriały oznacza się słowem „(nano)”.", R1169],
  ["FIC-Z7A", "Rozp. (UE) 1169/2011", "zał. VII cz. A pkt 1", "Dodaną wodę wymienia się w wykazie, jeśli stanowi więcej niż 5% masy produktu gotowego.", R1169],
  ["FIC-Z7C", "Rozp. (UE) 1169/2011", "zał. VII cz. C", "Dodatki do żywności podaje się nazwą kategorii (np. regulator kwasowości, przeciwutleniacz), po której następuje nazwa szczegółowa albo numer E.", R1169],
  ["FIC-Z7E", "Rozp. (UE) 1169/2011", "zał. VII cz. E", "Składnik złożony podaje się jego nazwą, a po niej w nawiasie jego składniki (z wyjątkami opisanymi w tej części).", R1169],
  ["FIC-19", "Rozp. (UE) 1169/2011", "art. 19", "Wykaz składników nie jest wymagany m.in. dla świeżych, nieobranych owoców i warzyw, wód gazowanych z samym CO₂, octu z jednego surowca, serów, masła i mleka fermentowanego bez innych składników niż mleczne, enzymy i kultury oraz żywności jednoskładnikowej, gdy nazwa odpowiada składnikowi.", R1169],
  ["FIC-21", "Rozp. (UE) 1169/2011", "art. 21 ust. 1", "Alergeny z zał. II wymienia się w wykazie składników z odwołaniem do ich nazwy i wyróżnia innym krojem czcionki, stylem lub kolorem tła. Gdy nie ma wykazu składników – słowo „zawiera” i nazwa alergenu.", R1169],
  ["FIC-Z2", "Rozp. (UE) 1169/2011", "zał. II", "14 grup alergenów: zboża zawierające gluten, skorupiaki, jaja, ryby, orzeszki ziemne, soja, mleko (z laktozą), orzechy, seler, gorczyca, sezam, dwutlenek siarki i siarczyny powyżej 10 mg/kg lub 10 mg/l (jako SO₂), łubin, mięczaki.", R1169],
  ["FIC-36", "Rozp. (UE) 1169/2011", "art. 36 ust. 2–3", "Informacje dobrowolne, w tym o możliwej niezamierzonej obecności alergenów („może zawierać”), nie mogą wprowadzać w błąd, nie mogą być niejednoznaczne i mają opierać się na danych naukowych.", R1169],
  ["FIC-22", "Rozp. (UE) 1169/2011", "art. 22 i zał. VIII", "Ilość składnika (QUID) w procentach podaje się, gdy składnik jest w nazwie, jest podkreślony słowami, obrazem lub grafiką albo jest istotny dla charakterystyki produktu. Procent podaje się przy nazwie lub przy składniku w wykazie.", R1169],
  // Dodatkowe dane z zał. III
  ["FIC-Z3-1", "Rozp. (UE) 1169/2011", "zał. III pkt 1.1", "Żywność, której trwałość przedłużono gazami do pakowania, ma napis „pakowano w atmosferze ochronnej”.", R1169],
  ["FIC-Z3-2", "Rozp. (UE) 1169/2011", "zał. III pkt 2", "Substancje słodzące: „zawiera substancję słodzącą” / „substancje słodzące” przy nazwie; z cukrami i słodzikami – „zawiera cukry i substancje słodzące”; aspartam (E951) – „zawiera źródło fenyloalaniny”; poliole powyżej 10% – ostrzeżenie o działaniu przeczyszczającym przy nadmiernym spożyciu.", R1169],
  ["FIC-Z3-4", "Rozp. (UE) 1169/2011", "zał. III pkt 4", "Napoje z kofeiną powyżej 150 mg/l (poza kawą i herbatą) mają ostrzeżenie: „Wysoka zawartość kofeiny. Nie zaleca się dzieciom ani kobietom w okresie ciąży lub karmienia piersią” oraz zawartość kofeiny w mg/100 ml w tym samym polu widzenia co nazwa.", R1169],
  ["FIC-Z3-6", "Rozp. (UE) 1169/2011", "zał. III pkt 6", "Zamrożone mięso, zamrożone wyroby mięsne i zamrożone nieprzetworzone produkty rybołówstwa mają „Data zamrożenia” (dzień, miesiąc, rok); przy kilkukrotnym zamrażaniu – data pierwszego zamrożenia.", R1169],
  // Ilość, daty, przechowywanie, podmiot, pochodzenie
  ["FIC-23", "Rozp. (UE) 1169/2011", "art. 23 i zał. IX", "Ilość netto w jednostkach objętości (l, cl, ml) dla płynów i masy (kg, g) dla pozostałych. Nie jest obowiązkowa poniżej 5 g lub 5 ml (z wyjątkiem przypraw i ziół). Żywność w zalewie ma też masę netto po odsączeniu.", R1169],
  ["FIC-24", "Rozp. (UE) 1169/2011", "art. 24 i zał. X", "Data minimalnej trwałości: „Najlepiej spożyć przed…” (gdy podany dzień) albo „Najlepiej spożyć przed końcem…”. Żywność łatwo psująca się mikrobiologicznie: „Należy spożyć do…” z dniem i miesiącem oraz warunkami przechowywania. Po terminie „należy spożyć do” żywność uznaje się za niebezpieczną.", R1169],
  ["FIC-Z10-1", "Rozp. (UE) 1169/2011", "zał. X pkt 1 lit. c", "Zakres daty minimalnej trwałości: trwałość do 3 miesięcy – dzień i miesiąc; od 3 do 18 miesięcy – miesiąc i rok; ponad 18 miesięcy – rok.", R1169],
  ["FIC-25", "Rozp. (UE) 1169/2011", "art. 25", "Gdy żywność wymaga szczególnych warunków przechowywania lub użycia, podaje się je, także po otwarciu opakowania, jeśli to potrzebne.", R1169],
  ["FIC-26", "Rozp. (UE) 1169/2011", "art. 26 ust. 2–3", "Kraj lub miejsce pochodzenia jest obowiązkowe, gdy jego brak mógłby wprowadzić w błąd, oraz dla mięsa wieprzowego, baraniny, koziny i drobiu. Gdy podano pochodzenie żywności, a składnik podstawowy pochodzi z innego kraju, trzeba to wskazać.", R1169],
  ["UE-775", "Rozp. wyk. (UE) 2018/775", "art. 2", "Sposób wskazania pochodzenia składnika podstawowego, gdy różni się od podanego pochodzenia żywności (np. „Wyprodukowano w Polsce z mięsa z UE”).", EU("32018R0775")],
  ["FIC-27", "Rozp. (UE) 1169/2011", "art. 27", "Instrukcję użycia podaje się, gdy bez niej nie dałoby się właściwie użyć żywności.", R1169],
  ["FIC-28", "Rozp. (UE) 1169/2011", "art. 28 i zał. XII", "Napoje z alkoholem powyżej 1,2% obj. mają rzeczywistą zawartość alkoholu w formacie liczba + „% obj.”.", R1169],
  ["UE-PARTIA", "Dyrektywa 2011/91/UE", "oznaczenie partii", "Żywność opakowaną oznacza się partią produkcyjną, zwykle poprzedzoną literą „L”, chyba że oznaczenie jest wyraźnie odróżnialne od innych danych.", EU("32011L0091")],
  // Wartość odżywcza i oświadczenia
  ["FIC-30", "Rozp. (UE) 1169/2011", "art. 30 ust. 1–2", "Obowiązkowa wartość odżywcza: wartość energetyczna, tłuszcz, w tym kwasy tłuszczowe nasycone, węglowodany, w tym cukry, białko, sól. Można dodać: kwasy jednonienasycone, wielonienasycone, alkohole wielowodorotlenowe, skrobię, błonnik, witaminy i składniki mineralne w ilości znaczącej.", R1169],
  ["FIC-31", "Rozp. (UE) 1169/2011", "art. 31 ust. 1 i 4", "Wartość energetyczną oblicza się współczynnikami z zał. XIV (tłuszcz 37 kJ/9 kcal, węglowodany i białko 17 kJ/4 kcal, błonnik 8 kJ/2 kcal, alkohol 29 kJ/7 kcal, poliole 10 kJ/2,4 kcal). Wartości są średnie: z analizy, obliczeń lub ogólnie przyjętych danych.", R1169],
  ["FIC-32", "Rozp. (UE) 1169/2011", "art. 32 ust. 1–2 i zał. XV", "Wartość odżywczą wyraża się na 100 g lub 100 ml; energię w kJ i kcal, składniki w gramach.", R1169],
  ["FIC-33", "Rozp. (UE) 1169/2011", "art. 33", "Dodatkowo można podać wartości na porcję, jeśli na etykiecie jest wielkość porcji i liczba porcji w opakowaniu.", R1169],
  ["FIC-34", "Rozp. (UE) 1169/2011", "art. 34 ust. 1–2 i zał. XV", "Wartość odżywcza w tym samym polu widzenia, w tabeli z wyrównanymi liczbami (przy braku miejsca – w układzie liniowym), w kolejności z zał. XV.", R1169],
  ["FIC-Z5", "Rozp. (UE) 1169/2011", "zał. V", "Zwolnienia z wartości odżywczej, m.in. produkty nieprzetworzone jednoskładnikowe, wody, przyprawy, herbata i kawa bez dodatków, opakowania o największej powierzchni poniżej 25 cm² oraz żywność w małych ilościach dostarczana przez producenta bezpośrednio konsumentowi lub do lokalnych sklepów.", R1169],
  ["NHC-8", "Rozp. (WE) 1924/2006", "art. 8 i załącznik", "Oświadczenia żywieniowe (np. „źródło białka”, „bez dodatku cukru”, „niska zawartość tłuszczu”) wolno stosować tylko te z załącznika i tylko po spełnieniu podanych tam warunków.", EU("32006R1924")],
  ["NHC-10", "Rozp. (WE) 1924/2006", "art. 10 ust. 1–2", "Oświadczenia zdrowotne tylko z unijnego wykazu dozwolonych; przy oświadczeniu zdrowotnym trzeba podać m.in. informację o znaczeniu zróżnicowanej diety i zdrowego stylu życia.", EU("32006R1924")],
  // Inne przepisy szczególne
  ["ADD-24", "Rozp. (WE) 1333/2008", "art. 24 i zał. V", "Żywność z barwnikami E102, E104, E110, E122, E124, E129 ma ostrzeżenie: „może mieć szkodliwy wpływ na aktywność i skupienie uwagi u dzieci”.", EU("32008R1333")],
  ["GMO-13", "Rozp. (WE) 1829/2003", "art. 12–13", "Żywność GMO lub wyprodukowana z GMO ma oznaczenie „genetycznie zmodyfikowany” lub „wyprodukowany z genetycznie zmodyfikowanego [nazwa]”; zwolnienie dla przypadkowej, technicznie nieuniknionej obecności do 0,9%.", EU("32003R1829")],
  ["GLU-828", "Rozp. wyk. (UE) 828/2014", "art. 3", "„Bezglutenowy” – najwyżej 20 mg glutenu/kg w produkcie sprzedawanym konsumentowi; „bardzo niska zawartość glutenu” – najwyżej 100 mg/kg (tylko dla produktów ze specjalnie przetworzonych zbóż).", EU("32014R0828")],
  ["SUP-6", "Dyrektywa 2002/46/WE", "art. 6 ust. 3", "Suplementy diety: nazwa kategorii składników, zalecana dzienna porcja, ostrzeżenie przed jej przekraczaniem, informacja, że suplement nie zastępuje zróżnicowanej diety, i „przechowywać w miejscu niedostępnym dla małych dzieci”.", EU("32002L0046")],
  ["PL-ZNAK", "Rozp. MRiRW z 23.12.2014 (Dz.U. 2015 poz. 29)", "przepisy szczególne", "Dodatkowe krajowe wymagania znakowania dla wybranych grup żywności (m.in. miód, przetwory owocowe i warzywne, wyroby mięsne). Sprawdź, czy produkt należy do takiej grupy.", PL("WDU20150000029")],
  // Obowiązki producenta / podmiotu odpowiedzialnego
  ["GFL-17", "Rozp. (WE) 178/2002", "art. 17 ust. 1", "Podmiot działający na rynku spożywczym na każdym etapie produkcji i dystrybucji zapewnia, że żywność spełnia wymagania prawa żywnościowego, i sprawdza, czy są one spełniane.", EU("32002R0178")],
  ["GFL-19", "Rozp. (WE) 178/2002", "art. 19 ust. 1 i 3", "Gdy podmiot uzna, że wprowadzona żywność nie spełnia wymagań bezpieczeństwa (np. niezadeklarowany alergen), natychmiast ją wycofuje, informuje właściwy organ i – gdy produkt dotarł do konsumentów – informuje ich i w razie potrzeby odwołuje produkt.", EU("32002R0178")],
  ["FIC-8-7", "Rozp. (UE) 1169/2011", "art. 8 ust. 7", "Żywność opakowana sprzedawana na etapie przed konsumentem (np. hurt, przetwórnia) może mieć dane obowiązkowe w dokumentach handlowych, jeśli towarzyszą one żywności lub wysłano je przed dostawą albo z nią; nazwa, data i warunki przechowywania oraz nazwa podmiotu muszą być na opakowaniu zewnętrznym. Dla dostaw do konsumenta i żywienia zbiorowego dane są na opakowaniu.", R1169],
  ["FIC-14", "Rozp. (UE) 1169/2011", "art. 14 ust. 1", "Sprzedaż na odległość (sklep internetowy): wszystkie dane obowiązkowe poza datą trwałości muszą być dostępne przed zakupem (na stronie lub w inny wyraźny sposób), a wszystkie dane – w chwili dostawy.", R1169],
  ["FIC-44", "Rozp. (UE) 1169/2011", "art. 44 ust. 1", "Żywność nieopakowana (luzem, pakowana na życzenie lub do bezpośredniej sprzedaży): obowiązkowa jest co najmniej informacja o alergenach; pozostałe dane określają przepisy krajowe.", R1169],
  ["FIC-Z5-18", "Rozp. (UE) 1169/2011", "zał. V pkt 18", "Wartość odżywcza nie jest obowiązkowa dla żywności w opakowaniach, których największa powierzchnia jest mniejsza niż 25 cm².", R1169],
  ["UJH-6", "Ustawa z 21.12.2000 o jakości handlowej artykułów rolno-spożywczych", "art. 6 ust. 1", "Artykuły rolno-spożywcze wprowadzane do obrotu w Polsce są oznakowane co najmniej w języku polskim.", PL("WDU20010050044")],
  ["PL-1574", "Rozp. MRiRW z 4.11.2025 (Dz.U. 2025 poz. 1574)", "zmiana rozp. o znakowaniu", "Od 17.02.2026 świeże owoce, warzywa i banany sprzedawane luzem oznacza się m.in. grafiką flagi kraju pochodzenia; od 14.06.2026 zmienione zasady znakowania miodu, soków i dżemów.", PL("WDU20250001574")],
  ["PL-PACZ", "Ustawa z 7.05.2009 o towarach paczkowanych", "znak ℮", "Znak „℮” przy ilości oznacza, że towar paczkowany spełnia wymagania ustawy co do ilości rzeczywistej i dopuszczalnych błędów; umieszcza go paczkujący lub importer.", PL("WDU20090910740")],
].map(([id, act, art, req, url]) => ({ id, act, art, req, url }));

// Co producent powinien mieć w dokumentacji na wypadek kontroli (uzasadnienie danych z etykiety).
const PROOF = {
  "FIC-21": "Analiza ryzyka alergenów (w tym zanieczyszczeń krzyżowych), specyfikacje i deklaracje alergenowe dostawców, receptura.",
  "FIC-36": "Ocena ryzyka niezamierzonej obecności alergenów uzasadniająca napis „może zawierać” (linie, mycie, walidacja).",
  "FIC-Z2": "Lista alergenów w zakładzie i matryca alergenów produktów.",
  "FIC-18": "Aktualna receptura z masami składników w chwili użycia oraz specyfikacje składników złożonych.",
  "FIC-Z7E": "Specyfikacje składników złożonych od dostawców.",
  "FIC-Z7C": "Specyfikacje dodatków (kategoria, numer E, dawka) i potwierdzenie dopuszczenia w kategorii żywności.",
  "FIC-22": "Receptura i bilans masy potwierdzające podany procent składnika (QUID).",
  "FIC-23": "Procedura kontroli ilości netto (ważenie, karty kontrolne; przy znaku ℮ – zgodnie z ustawą o towarach paczkowanych).",
  "PL-PACZ": "Zapisy kontroli ilości rzeczywistej partii i dopuszczalnych błędów.",
  "FIC-24": "Badania przechowalnicze i mikrobiologiczne uzasadniające datę oraz rodzaj daty.",
  "FIC-Z10-1": "Badania trwałości potwierdzające okres przydatności.",
  "FIC-25": "Uzasadnienie warunków przechowywania (badania trwałości, HACCP).",
  "FIC-26": "Dokumenty pochodzenia surowców (świadectwa, faktury, specyfikacje).",
  "UE-775": "Dokumenty pochodzenia składnika podstawowego.",
  "FIC-30": "Obliczenia wartości odżywczej z danych surowców albo wyniki badań laboratoryjnych.",
  "FIC-31": "Arkusz obliczeń wartości energetycznej i odżywczej (współczynniki z zał. XIV) lub sprawozdanie z badań.",
  "FIC-32": "Arkusz obliczeń wartości odżywczej na 100 g / 100 ml.",
  "NHC-8": "Wyniki badań lub obliczenia potwierdzające warunki oświadczenia żywieniowego.",
  "NHC-10": "Potwierdzenie, że oświadczenie zdrowotne jest w unijnym wykazie, i spełnienie warunków jego stosowania.",
  "GLU-828": "Wyniki badań zawartości glutenu (≤ 20 mg/kg) i plan badań partii.",
  "GMO-13": "Deklaracje dostawców o statusie GMO i identyfikowalność.",
  "UE-PARTIA": "System nadawania i zapisu numerów partii (identyfikowalność).",
  "FIC-Z3-6": "Zapisy dat zamrożenia partii.",
  "FIC-Z6A6": "Receptura i bilans masy z ilością dodanej wody.",
  "FIC-9H": "Dane rejestrowe podmiotu odpowiedzialnego (art. 8) zgodne z etykietą.",
};
const S_IJ3 = "IJHARS – art. 40a ust. 1 pkt 3 ustawy o jakości handlowej: artykuł nieodpowiadający jakości handlowej, także w zakresie oznakowania – kara do pięciokrotności korzyści majątkowej, nie mniej niż 500 zł.";
const S_IJ4 = "IJHARS – art. 40a ust. 1 pkt 4: artykuł zafałszowany (skład niezgodny z deklaracją lub przepisami) – kara do 10% przychodu z poprzedniego roku, nie mniej niż 1000 zł.";
const S_PIS = "Inspekcja Sanitarna / Weterynaryjna – decyzje nakazujące wycofanie lub zmianę oznakowania oraz kary pieniężne z ustawy o bezpieczeństwie żywności i żywienia.";
const S_178 = "Art. 19 rozp. 178/2002 – produkt niebezpieczny trzeba wycofać z rynku i powiadomić organ.";
const RISK = { "FIC-7": [S_IJ3, S_IJ4], "FIC-17": [S_IJ3, S_IJ4], "FIC-22": [S_IJ3, S_IJ4], "FIC-Z6A4": [S_IJ3, S_IJ4], "FIC-Z6A6": [S_IJ3, S_IJ4], "FIC-18": [S_IJ3, S_IJ4],
  "FIC-21": [S_178, S_PIS, S_IJ3], "FIC-Z2": [S_178, S_PIS], "FIC-24": [S_PIS, S_IJ3], "GLU-828": [S_IJ4, S_PIS], "NHC-8": [S_IJ3], "NHC-10": [S_IJ3, S_PIS], "SUP-6": [S_PIS], "ADD-24": [S_PIS, S_IJ3], "GFL-19": [S_178] };
export const LAW_BY_ID = Object.fromEntries(LAW.map((l) => [l.id, { ...l, proof: PROOF[l.id] || "", risk: RISK[l.id] || [S_IJ3] }]));

// Grupy dla Bielika: jedna grupa = jedno wywołanie telefonu (limit funkcji 60 s).
export const GROUPS = [
  { key: "name", title: "Nazwa, składniki, alergeny, proces technologiczny", law: ["FIC-7", "FIC-17", "FIC-Z6A1", "FIC-Z6A2", "FIC-Z6A3", "FIC-Z6A4", "FIC-Z6A6", "FIC-Z6A7", "FIC-18", "FIC-Z7A", "FIC-Z7C", "FIC-Z7E", "FIC-19", "FIC-21", "FIC-Z2", "FIC-36", "FIC-22", "FIC-Z3-1", "FIC-Z3-2", "FIC-Z3-4", "FIC-Z3-6", "ADD-24", "GMO-13", "GLU-828", "SUP-6", "PL-ZNAK", "PL-1574", "GFL-19"] },
  { key: "data", title: "Ilość netto, daty, przechowywanie, podmiot, pochodzenie, partia, język, czytelność", law: ["GFL-17", "FIC-8-7", "FIC-14", "FIC-44", "UJH-6", "FIC-9", "FIC-9H", "FIC-8", "FIC-9-2", "FIC-13-1", "FIC-13-2", "FIC-13-5", "FIC-15", "FIC-16-2", "FIC-23", "PL-PACZ", "FIC-24", "FIC-Z10-1", "FIC-25", "FIC-26", "UE-775", "FIC-27", "FIC-28", "UE-PARTIA"] },
  { key: "nutrition", title: "Wartość odżywcza, liczby i oświadczenia", law: ["FIC-30", "FIC-31", "FIC-32", "FIC-33", "FIC-34", "FIC-Z5", "FIC-Z5-18", "NHC-8", "NHC-10"] },
];

// ---------- Reguły sprawdzane w kodzie (zawsze dokładne miejsce w tekście) ----------

const lower = (s) => String(s || "").toLowerCase();
const num = (s) => Number(String(s).replace(/\s/g, "").replace(",", "."));
const F = (frag, st, msg, law) => ({ frag: String(frag || "").trim(), st, msg, law, src: "reguła" });

const ALLERGENS = [
  ["gluten", /\b(pszen\w*|żyt\w*|jęczmie\w*|jęczmi\w*|owies\w*|owsa\w*|owsian\w*|orkisz\w*|gluten\w*|kamut\w*|mąka pszenna)/gi],
  ["skorupiaki", /\b(skorupiak\w*|krewet\w*|krab\w*|homar\w*)/gi],
  ["jaja", /\b(jaj\w*)/gi],
  ["ryby", /\b(ryb\w*|łosoś\w*|łososi\w*|tuńczyk\w*|dorsz\w*|śledź\w*|śledzi\w*|makrel\w*)/gi],
  ["orzeszki ziemne", /\b(orzesz\w* ziemn\w*|arachid\w*)/gi],
  ["soja", /\b(soj\w*)/gi],
  ["mleko", /\b(mlek\w*|mleczn\w*|laktoz\w*|serwatk\w*|masł\w*|śmietan\w*|kazein\w*|jogurt\w*|ser\b|sery\b|sera\b)/gi],
  ["orzechy", /\b(orzech\w*|migdał\w*|pistacj\w*|pekan\w*|makadami\w*)/gi],
  ["seler", /\b(seler\w*)/gi],
  ["gorczyca", /\b(gorczyc\w*|musztard\w*)/gi],
  ["sezam", /\b(sezam\w*)/gi],
  ["siarczyny", /\b(siarczyn\w*|dwutlenek siarki|disiarczyn\w*|E ?22[0-8])\b/gi],
  ["łubin", /\b(łubin\w*)/gi],
  ["mięczaki", /\b(mięczak\w*|małż\w*|kalmar\w*|ośmiornic\w*|ślimak\w*)/gi],
];
// \b i \w nie znają polskich liter – zamiana na wersję Unicode.
const U = (rx) => new RegExp(rx.source.replace(/\\b(?=[(A-Za-z\u00C0-\u017F])/g, "(?<![\\p{L}\\d])").replace(/\\b/g, "(?![\\p{L}\\d])").replace(/\\w/g, "[\\p{L}\\d]"), rx.flags.includes("u") ? rx.flags : rx.flags + "u");
for (const a of ALLERGENS) a[1] = U(a[1]);
const AZO = U(/\b(E ?102|E ?104|E ?110|E ?122|E ?124|E ?129|tartrazyn\w*|żółcień chinolinow\w*|żółcień pomarańczow\w*|azorubin\w*|czerwień koszenilow\w*|czerwień allura\w*)\b/i);
const SWEET = U(/\b(aspartam\w*|acesulfam\w*|sukraloz\w*|sacharyn\w*|cyklaminian\w*|glikozyd\w* stewiol\w*|E ?95[0-9]|E ?96[0-9])\b/i);

function findSection(text, start, stops) {
  const t = lower(text), i = t.search(start);
  if (i < 0) return null;
  let end = text.length;
  for (const s of stops) { const j = t.slice(i + 10).search(s); if (j >= 0) end = Math.min(end, i + 10 + j); }
  return { start: i, end, body: text.slice(i, end) };
}

/** Reguły: zwraca listę uwag z dokładnym fragmentem tekstu etykiety. */
export const CTX = {
  rola: { producent: "producent pod własną nazwą", marka: "produkcja pod marką klienta (marka własna)", paczkujacy: "paczkujący / konfekcjonujący", importer: "importer spoza UE", dystrybutor: "dystrybutor wprowadzający pod własną nazwą" },
  kanal: { detal: "sklepy (konsument)", internet: "sklep internetowy", b2b: "hurt / przetwórnia (B2B)", gastro: "gastronomia i żywienie zbiorowe" },
  opak: { opakowany: "opakowany", luzem: "nieopakowany (luzem, na wagę)" },
  pow: { duza: "ponad 80 cm²", srednia: "25–80 cm²", mala: "10–25 cm²", mini: "poniżej 10 cm²" },
  rynek: { pl: "Polska", ue: "Polska i inne kraje UE", eksport: "tylko eksport" },
};
export function cleanCtx(c = {}) { const o = {}; for (const k of Object.keys(CTX)) o[k] = CTX[k][c?.[k]] ? c[k] : Object.keys(CTX[k])[0]; return o; }
export const ctxText = (c) => Object.keys(CTX).map((k) => `${{ rola: "Rola firmy", kanal: "Kanał sprzedaży", opak: "Opakowanie", pow: "Największa powierzchnia opakowania", rynek: "Rynek" }[k]}: ${CTX[k][c[k]]}`).join("; ");

export function ruleFindings({ text, product, process, ctx }) {
  const out = [], t = String(text || ""), lt = lower(t), proc = lower(`${product || ""} ${process || ""}`);
  const c = cleanCtx(ctx);
  // Kontekst producenta: zwolnienia i obowiązki zależne od opakowania, kanału i roli
  if (c.pow === "mini") out.push(F("", "uwaga", "Opakowanie poniżej 10 cm²: na etykiecie obowiązkowe są tylko nazwa, alergeny, ilość netto i data. Wykaz składników musisz udostępnić inaczej (np. na opakowaniu zbiorczym lub na żądanie).", "FIC-16-2"));
  if (c.pow !== "duza") out.push(F("", "uwaga", c.pow === "srednia" ? "Największa powierzchnia 25–80 cm²: minimalna wysokość małej litery „x” to 0,9 mm. Sprawdź na projekcie do druku." : "Mała powierzchnia: minimalna wysokość małej litery „x” to 0,9 mm. Sprawdź na projekcie do druku.", "FIC-13-2"));
  else out.push(F("", "uwaga", "Sprawdź na projekcie do druku wysokość małej litery „x” – co najmniej 1,2 mm (nie da się tego zmierzyć ze zdjęcia).", "FIC-13-2"));
  if (c.kanal === "internet") out.push(F("", "uwaga", "Sprzedaż przez internet: wszystkie dane obowiązkowe (poza datą) muszą być widoczne na stronie produktu przed zakupem.", "FIC-14"));
  if (c.kanal === "b2b") out.push(F("", "uwaga", "Sprzedaż B2B: część danych możesz przekazać w dokumentach handlowych, ale nazwa, data, warunki przechowywania i nazwa podmiotu muszą być na opakowaniu zewnętrznym. Jeśli produkt trafi do konsumenta bez przepakowania, etykieta musi być pełna.", "FIC-8-7"));
  if (c.opak === "luzem") out.push(F("", "uwaga", "Żywność nieopakowana: informacja o alergenach jest obowiązkowa zawsze (np. tabliczka, karta przy produkcie); pozostałe dane według przepisów krajowych.", "FIC-44"));
  if (c.rola === "importer") out.push(F("", "uwaga", "Importer spoza UE: na etykiecie ma być nazwa i adres importera (podmiotu w UE).", "FIC-8"));
  if (c.rola === "marka") out.push(F("", "uwaga", "Marka własna klienta: za informację odpowiada podmiot, pod którego nazwą produkt jest sprzedawany – ustal w umowie, kto zatwierdza etykietę i kto przechowuje dowody (receptura, obliczenia, badania).", "FIC-8"));
  if (c.rynek !== "pl") out.push(F("", "uwaga", "Sprzedaż poza Polską: dane obowiązkowe muszą być w języku zrozumiałym w kraju sprzedaży (często wymagany język urzędowy tego kraju).", "FIC-15"));
  if (c.rynek !== "eksport" && !/[ąćęłńóśźż]/i.test(t)) out.push(F("", "błąd", "W tekście nie ma polskich znaków – etykieta wygląda na niepolską. Na rynku polskim oznakowanie musi być co najmniej po polsku.", "UJH-6"));
  const STOPS = [/może zawierać/, /wartość odżywcz/, /najlepiej spożyć/, /należy spożyć/, /przechowywa/, /producent/, /wyprodukowano/, /masa netto/, /zawartość netto/];

  // Wykaz składników
  const ing = findSection(t, /sk[łl]adniki\s*[:\-]/i, STOPS);
  if (ing) out.push(F(t.slice(ing.start, ing.start + 9), "ok", "Jest wykaz składników z nagłówkiem „Składniki”.", "FIC-18"));
  else out.push(F("", "brak", "Nie znaleziono nagłówka „Składniki:”. Jest wymagany, chyba że produkt korzysta ze zwolnienia z art. 19.", "FIC-18"));

  // Alergeny w składnikach – muszą być wyróżnione (pogrubienie nie jest widoczne w odczycie tekstu)
  if (ing) {
    const seen = new Set();
    for (const [name, rx] of ALLERGENS) {
      rx.lastIndex = 0; let m;
      while ((m = rx.exec(ing.body))) {
        const w = m[0]; if (seen.has(lower(w))) continue; seen.add(lower(w));
        out.push(F(w, "uwaga", `Alergen (${name}). Sprawdź, czy jest wyróżniony w wykazie składników (np. pogrubieniem).`, "FIC-21"));
      }
    }
  }
  for (const [name, rx] of ALLERGENS) {
    rx.lastIndex = 0;
    if (rx.test(proc) && !(rx.lastIndex = 0, rx.test(t))) out.push(F("", "błąd", `Opis procesu lub produktu wymienia alergen (${name}), którego nie ma na etykiecie. Jeśli to składnik – jest to niezadeklarowany alergen, czyli produkt niebezpieczny: nie wprowadzaj go do obrotu przed poprawą etykiety. Jeśli alergen jest tylko na linii lub w zakładzie – oceń ryzyko zanieczyszczenia krzyżowego.`, "FIC-21"));
    rx.lastIndex = 0;
  }
  const may = t.match(/może zawierać[^.\n]*/i);
  if (may) out.push(F(may[0], "uwaga", "Informacja dobrowolna o możliwej obecności alergenów – powinna wynikać z oceny ryzyka zanieczyszczenia krzyżowego.", "FIC-36"));

  // Dodatki szczególne
  const azo = t.match(AZO);
  if (azo && !/aktywność i skupienie uwagi/.test(lt)) out.push(F(azo[0], "błąd", "Barwnik wymagający ostrzeżenia, a na etykiecie brak zdania o wpływie na aktywność i skupienie uwagi u dzieci.", "ADD-24"));
  const sw = t.match(SWEET);
  if (sw && !/substancj\w* słodząc/.test(lt)) out.push(F(sw[0], "błąd", "Substancja słodząca bez napisu „zawiera substancję słodzącą / substancje słodzące”.", "FIC-Z3-2"));
  if (/aspartam|e ?951/.test(lt) && !/fenyloalanin/.test(lt)) out.push(F((t.match(/aspartam\w*|E ?951/i) || [""])[0], "błąd", "Aspartam bez napisu „zawiera źródło fenyloalaniny”.", "FIC-Z3-2"));
  if (/kofein/.test(lt) && !/wysoka zawartość kofeiny/.test(lt) && /napój|napoj|energetyk/.test(proc + lt)) out.push(F((t.match(/kofein\w*/i) || [""])[0], "uwaga", "Napój z kofeiną: jeśli zawiera ponad 150 mg/l, wymagane jest ostrzeżenie o wysokiej zawartości kofeiny.", "FIC-Z3-4"));

  // Proces technologiczny → wymagane napisy
  if (/atmosfer|map\b|gaz\w* ochronn|azot|co2/.test(proc) && !/atmosferze ochronnej/.test(lt)) out.push(F("", "brak", "Opis procesu wskazuje pakowanie w atmosferze ochronnej, a na etykiecie brak napisu „pakowano w atmosferze ochronnej”.", "FIC-Z3-1"));
  if (/rozmraż|rozmroż/.test(proc) && !/rozmrożon/.test(lt)) out.push(F("", "brak", "Produkt jest rozmrażany przed sprzedażą – przy nazwie brakuje określenia „rozmrożony” (sprawdź wyjątki z zał. VI).", "FIC-Z6A2"));
  if (/zamraż|zamroż|mrożon/.test(proc) && /mięs|mies|drob|drób|wieprz|wołow|ryb/.test(proc) && !/data zamrożenia/.test(lt)) out.push(F("", "brak", "Zamrożone mięso, wyrób mięsny lub ryba – brak „Data zamrożenia”.", "FIC-Z3-6"));
  if (/wędz/.test(proc) && !/wędzon/.test(lt)) out.push(F("", "uwaga", "Proces obejmuje wędzenie – rozważ informację „wędzony” przy nazwie, jeśli jej brak mógłby wprowadzić w błąd.", "FIC-Z6A1"));
  if (/napromien|jonizując/.test(proc) && !/napromieniowan|promieniowania jonizującego/.test(lt)) out.push(F("", "błąd", "Produkt lub składnik napromieniowany – brak wymaganego oznaczenia.", "FIC-Z6A3"));
  if (/(dodan\w* wod|nastrzyk|solank|masowani)/.test(proc) && /mięs|mies|drob|drób|wieprz|wołow|ryb|szynk/.test(proc) && !/z dodatkiem wody|dodana woda|woda/.test(lt)) out.push(F("", "uwaga", "Proces z nastrzykiem/solanką: jeśli dodana woda przekracza 5% masy produktu, informacja o niej musi być w nazwie i w wykazie składników.", "FIC-Z6A6"));

  // Ilość netto
  const NETRX = /(\d+(?:[.,]\d+)?)\s?(kg|g|gr|mg|l|ml|cl|dag)\b\s*(℮)?/i;
  let net = t.match(new RegExp("(masa netto|zawartość netto|netto|objętość|waga)\\s*[:\\-]?\\s*" + NETRX.source, "i"));
  if (net) net = [net[0], net[2], net[3], net[4]];
  else {
    const nutS = lt.search(/wartość odżywcz/), nutE = nutS < 0 ? -1 : nutS + 400;
    for (const m of t.matchAll(new RegExp(NETRX.source, "gi"))) { if (nutS >= 0 && m.index >= nutS && m.index <= nutE) continue; if (/100\s?(g|ml)$/i.test(m[0].trim())) continue; net = [m[0], m[1], m[2], m[3]]; }
  }
  if (net) {
    const unit = lower(net[2]);
    if (unit === "gr" || unit === "dag") out.push(F(net[0], "błąd", `Jednostka „${net[2]}” nie jest dopuszczona do podania ilości netto – użyj g lub kg.`, "FIC-23"));
    else out.push(F(net[0], "ok", "Ilość netto w dopuszczalnej jednostce.", "FIC-23"));
    if (net[3]) out.push(F(net[3], "uwaga", "Znak ℮ – towar musi spełniać wymagania ustawy o towarach paczkowanych.", "PL-PACZ"));
  } else out.push(F("", "brak", "Nie znaleziono ilości netto (liczba z jednostką g, kg, ml, l).", "FIC-23"));

  // Daty
  const bb = t.match(/najlepiej spożyć przed(?: końcem)?[^\n]{0,40}/i), ub = t.match(/należy spożyć do[^\n]{0,40}/i);
  if (bb) out.push(F(bb[0], "ok", "Data minimalnej trwałości z właściwym sformułowaniem.", "FIC-24"));
  if (ub) out.push(F(ub[0], "ok", "Termin przydatności „należy spożyć do” – sprawdź, czy obok są warunki przechowywania.", "FIC-24"));
  if (!bb && !ub) {
    const wrong = t.match(/(spożyć przed|data ważności|ważne do|best before|termin przydatności)[^\n]{0,30}/i);
    out.push(wrong ? F(wrong[0], "błąd", "Niewłaściwe sformułowanie daty. Dopuszczalne: „Najlepiej spożyć przed…”, „Najlepiej spożyć przed końcem…” albo „Należy spożyć do…”.", "FIC-24")
      : F("", "brak", "Nie znaleziono daty minimalnej trwałości ani terminu przydatności do spożycia.", "FIC-24"));
  }
  if (ub && !/przechowywa|temperatur|°c|st\. ?c/.test(lt)) out.push(F(ub[0], "błąd", "Przy „należy spożyć do” brakuje warunków przechowywania.", "FIC-24"));

  // Podmiot i adres
  const addr = t.match(/\d{2}-\d{3}\s+[A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźż-]+/);
  if (addr) out.push(F(addr[0], "ok", "Jest adres z kodem pocztowym – sprawdź, czy obok jest nazwa podmiotu odpowiedzialnego.", "FIC-9H"));
  else out.push(F("", "brak", "Nie znaleziono adresu podmiotu (nazwa firmy i adres z kodem pocztowym).", "FIC-9H"));

  // Partia
  const lot = t.match(/(nr partii|numer partii|partia|\blot\b)\s*[:\-.]?\s*\S*/i) || t.match(/(?:^|\s)L\s?[:\-.]?\s?\d{2,}[\w\/-]*/m);
  if (lot) out.push(F(lot[0], "ok", "Jest oznaczenie partii.", "UE-PARTIA"));
  else out.push(F("", "uwaga", "Nie znaleziono oznaczenia partii (np. „L 123”). Jeśli jest nadrukowane osobno przy pakowaniu, upewnij się, że jest czytelne.", "UE-PARTIA"));

  // Wartość odżywcza: składniki, kolejność, jednostki, liczby
  const nut = findSection(t, /wartość odżywcz/i, [/sk[łl]adniki/, /najlepiej spożyć/, /należy spożyć/, /przechowywa/, /producent/, /wyprodukowano/]);
  if (nut) {
    const b = lower(nut.body);
    if (!/100\s?(g|ml)/.test(b)) out.push(F(nut.body.slice(0, 22), "błąd", "Wartość odżywcza nie jest podana na 100 g lub 100 ml.", "FIC-32"));
    const ORDER = [["wartość energetyczna", /energ/], ["tłuszcz", /tłuszcz/], ["kwasy tłuszczowe nasycone", /nasycon/], ["węglowodany", /węglowodan/], ["cukry", /cukr/], ["białko", /białk/], ["sól", /\bsól|\bsol\b/]];
    const pos = ORDER.map(([n, rx]) => [n, b.search(rx)]);
    const missing = pos.filter((p) => p[1] < 0).map((p) => p[0]);
    if (missing.length) out.push(F(nut.body.slice(0, 22), "błąd", `W tabeli brakuje: ${missing.join(", ")}.`, "FIC-30"));
    const present = pos.filter((p) => p[1] >= 0);
    for (let k = 1; k < present.length; k++) if (present[k][1] < present[k - 1][1]) {
      const name = present[k][0];
      const rxW = { "wartość energetyczna": /energ\w*/i, "tłuszcz": /tłuszcz\w*/i, "kwasy tłuszczowe nasycone": /\S*\s?nasycon\w*/i, "węglowodany": /węglowodan\w*/i, "cukry": /cukr\w*/i, "białko": /białk\w*/i, "sól": /sól/i }[name];
      out.push(F((nut.body.match(rxW) || [""])[0], "błąd", `Zła kolejność: „${name}” stoi przed „${present[k - 1][0]}”. Kolejność musi odpowiadać zał. XV.`, "FIC-34"));
      break;
    }
    const kj = nut.body.match(/(\d+(?:[.,]\d+)?)\s?kJ/i), kc = nut.body.match(/(\d+(?:[.,]\d+)?)\s?kcal/i);
    if (!kj || !kc) out.push(F(nut.body.slice(0, 22), "błąd", "Wartość energetyczna musi być w kJ i w kcal.", "FIC-32"));
    if (kj && kc) {
      const ratio = num(kj[1]) / Math.max(0.1, num(kc[1]));
      if (ratio < 4.0 || ratio > 4.35) out.push(F(kj[0], "błąd", `Liczby się nie zgadzają: ${kj[0]} to około ${Math.round(num(kj[1]) / 4.184)} kcal, a podano ${kc[0]}.`, "FIC-31"));
      else out.push(F(kc[0], "ok", "Przeliczenie kJ ↔ kcal się zgadza.", "FIC-31"));
      const g = (rx) => { const m = nut.body.match(rx); return m ? num(m[1]) : null; };
      const fat = g(/tłuszcz\w*[^\d]{0,15}(\d+(?:[.,]\d+)?)\s?g/i), carb = g(/węglowodan\w*[^\d]{0,15}(\d+(?:[.,]\d+)?)\s?g/i), prot = g(/białk\w*[^\d]{0,15}(\d+(?:[.,]\d+)?)\s?g/i), fib = g(/błonnik\w*[^\d]{0,15}(\d+(?:[.,]\d+)?)\s?g/i) || 0;
      if (fat != null && carb != null && prot != null) {
        const calc = 9 * fat + 4 * carb + 4 * prot + 2 * fib, given = num(kc[1]);
        if (given > 0 && Math.abs(calc - given) / given > 0.15) out.push(F(kc[0], "uwaga", `Energia wyliczona ze składników (${fat} g tłuszczu, ${carb} g węglowodanów, ${prot} g białka) to ok. ${Math.round(calc)} kcal, a podano ${given} kcal. Różnica ponad 15% – sprawdź liczby lub zawartość alkoholu/polioli.`, "FIC-31"));
      }
      const sat = g(/nasycon\w*[^\d]{0,15}(\d+(?:[.,]\d+)?)\s?g/i), sug = g(/cukr\w*[^\d]{0,15}(\d+(?:[.,]\d+)?)\s?g/i);
      if (sat != null && fat != null && sat > fat) out.push(F((nut.body.match(/nasycon\w*[^\d]{0,15}\d+(?:[.,]\d+)?\s?g/i) || [""])[0], "błąd", "Kwasy tłuszczowe nasycone nie mogą być większe niż tłuszcz ogółem.", "FIC-30"));
      if (sug != null && carb != null && sug > carb) out.push(F((nut.body.match(/cukr\w*[^\d]{0,15}\d+(?:[.,]\d+)?\s?g/i) || [""])[0], "błąd", "Cukry nie mogą być większe niż węglowodany ogółem.", "FIC-30"));
    }
    if (/sód\b|sodu\b/.test(b) && !/\bsól/.test(b)) out.push(F((nut.body.match(/sód|sodu/i) || [""])[0], "błąd", "Podaje się sól, nie sód.", "FIC-30"));
  } else if (c.pow === "mala" || c.pow === "mini") out.push(F("", "ok", "Brak tabeli wartości odżywczej – dopuszczalny, bo największa powierzchnia opakowania jest mniejsza niż 25 cm².", "FIC-Z5-18"));
  else if (!/zał|zwolnion/.test(proc)) out.push(F("", "brak", "Nie znaleziono tabeli wartości odżywczej (chyba że produkt korzysta ze zwolnienia z zał. V).", "FIC-30"));

  // Oświadczenia
  for (const m of t.matchAll(/(źródło (białka|błonnika|witamin\w*)|bogat\w* w [\wąćęłńóśźż]+|bez dodatku cukr\w*|niska zawartość [\wąćęłńóśźż]+|light|lekki|wspiera [\wąćęłńóśźż ]{3,30}|wzmacnia [\wąćęłńóśźż ]{3,30}|bezglutenow\w*)/gi)) {
    const w = m[0], health = /wspiera|wzmacnia/i.test(w);
    out.push(F(w, "uwaga", health ? "Oświadczenie zdrowotne – dozwolone tylko w brzmieniu z unijnego wykazu i z wymaganymi informacjami." : /bezglutenow/i.test(w) ? "„Bezglutenowy” – najwyżej 20 mg glutenu/kg; potrzebne badania." : "Oświadczenie żywieniowe – sprawdź, czy produkt spełnia warunki z załącznika.", health ? "NHC-10" : /bezglutenow/i.test(w) ? "GLU-828" : "NHC-8"));
  }
  return out;
}

// ---------- Bielik ----------

export function bielikPrompt({ group, product, process, text, rules, ctx }) {
  const law = group.law.map((id) => LAW_BY_ID[id]).filter(Boolean).map((l) => `${l.id} | ${l.act} ${l.art} | ${l.req}`).join("\n");
  const known = (rules || []).filter((r) => r.st !== "ok").map((r) => `- ${r.law}: ${r.msg}`).join("\n").slice(0, 1500);
  const lines = String(text).split(/\n/).map((l, i) => `${i + 1}: ${l}`).join("\n");
  return `Jesteś audytorem jakości i specjalistą ds. prawa żywnościowego. Sprawdzasz etykietę PRZED DRUKIEM dla producenta – podmiotu działającego na rynku spożywczym, który odpowiada za informację na etykiecie (art. 8 rozp. 1169/2011, art. 17 rozp. 178/2002) i ponosi kary przy kontroli IJHARS, Inspekcji Sanitarnej lub Weterynaryjnej. Oceniasz zgodność z obowiązkami przedsiębiorcy, a nie atrakcyjność dla konsumenta. Opieraj się wyłącznie na BAZIE PRAWNEJ poniżej; nie wymyślaj przepisów.

ZAKRES TEJ CZĘŚCI: ${group.title}

PRODUKT: ${product}
PROCES TECHNOLOGICZNY (opis producenta): ${process}
FIRMA I SPRZEDAŻ: ${ctxText(cleanCtx(ctx))}

BAZA PRAWNA (id | akt i przepis | wymaganie):
${law}

UWAGI JUŻ ZNALEZIONE AUTOMATYCZNIE (nie powtarzaj ich):
${known || "brak"}

TEKST ETYKIETY (numer linii: treść):
${lines}

ZADANIE: znajdź niezgodności z przepisami, braki i rzeczy, które producent musi sprawdzić lub udokumentować w tym zakresie. Uwzględnij proces technologiczny (np. zamrażanie, wędzenie, pakowanie w atmosferze ochronnej, dodatek wody, obróbka cieplna), przecinki, kropki, liczby, jednostki i kolejność. Każda uwaga musi wskazywać DOKŁADNY fragment skopiowany z tekstu etykiety (słowo, liczbę albo krótki fragment zdania) albo pusty fragment, gdy czegoś brakuje.

Odpowiedz WYŁĄCZNIE tablicą JSON, bez komentarzy:
[{"fragment":"dokładny fragment z etykiety lub pusty","status":"błąd|brak|uwaga|ok","opis":"krótko, po polsku, co jest niezgodne","dzialanie":"co producent ma zmienić na etykiecie lub jaki dowód przygotować","podstawa":"id z bazy prawnej"}]
Najwyżej 12 pozycji.`;
}

export function parseBielik(raw, text, group) {
  const s = String(raw || "");
  const a = s.indexOf("["), b = s.lastIndexOf("]");
  if (a < 0 || b <= a) return null;
  let arr;
  try { arr = JSON.parse(s.slice(a, b + 1)); } catch { return null; }
  if (!Array.isArray(arr)) return null;
  const lt = lower(text), allowed = new Set(group.law);
  return arr.slice(0, 12).map((x) => {
    let frag = String(x?.fragment || "").trim().slice(0, 160);
    if (frag && !lt.includes(lower(frag))) frag = "";            // fragment musi istnieć na etykiecie
    const st = ["błąd", "brak", "uwaga", "ok"].includes(x?.status) ? x.status : "uwaga";
    const law = allowed.has(String(x?.podstawa || "")) ? String(x.podstawa) : (LAW_BY_ID[String(x?.podstawa || "")] ? String(x.podstawa) : "");
    const act = String(x?.dzialanie || "").trim().slice(0, 400);
    const msg = (String(x?.opis || "").trim().slice(0, 500) + (act ? ` Do zrobienia: ${act}` : "")).trim();
    return msg && law ? { frag, st, msg, law, src: "Bielik" } : null;
  }).filter(Boolean);
}

/** Łączy uwagi, usuwa powtórzenia, numeruje według miejsca na etykiecie (braki na końcu). */
export function mergeFindings(text, lists) {
  const lt = lower(text), seen = new Set(), all = [];
  for (const f of lists.flat()) {
    const key = `${f.law}|${lower(f.frag)}|${f.st}`;
    if (seen.has(key)) continue; seen.add(key);
    all.push({ ...f, pos: f.frag ? lt.indexOf(lower(f.frag)) : Infinity });
  }
  const rank = { "błąd": 0, brak: 1, uwaga: 2, ok: 3 };
  all.sort((x, y) => (x.pos - y.pos) || (rank[x.st] - rank[y.st]));
  return all.map((f, i) => ({ n: i + 1, frag: f.frag, st: f.st, msg: f.msg, law: f.law, src: f.src }));
}

/** Ocena przed drukiem: stop (nie wprowadzać), popraw (przed drukiem), ok. */
export function verdict(findings) {
  const bad = findings.filter((f) => f.st === "błąd" || f.st === "brak");
  if (bad.some((f) => f.law === "FIC-21" || f.law === "GFL-19" || (f.law === "FIC-24" && /należy spożyć|termin/.test(f.msg)))) return "stop";
  return bad.length ? "popraw" : "ok";
}

export function lawRefs(findings) {
  const ids = [...new Set(findings.map((f) => f.law))];
  return ids.map((id) => LAW_BY_ID[id]).filter(Boolean);
}
