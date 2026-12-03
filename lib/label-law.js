import { lessonsPrompt } from "./label-learning.js";
// Weryfikacja etykiety VIP: baza prawna + reguły sprawdzane w kodzie + polecenia dla Bielika. Autor: MT
// Wszystko działa w zamkniętym obiegu: zdjęcie etykiety zostaje w przeglądarce klienta (odczyt tekstu OCR na urządzeniu),
// na serwer trafia tylko tekst etykiety i opis procesu. Analizę pisze Bielik na telefonie, bez AI w chmurze.

import { fuzzyHas, norm, ocrQuality } from "./label-ocr.js";
export { ocrQuality };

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
  ["FIC-Z3-6", "Rozp. (UE) 1169/2011", "zał. III pkt 6 i zał. X pkt 3", "Zamrożone mięso, zamrożone surowe wyroby mięsne i zamrożone nieprzetworzone produkty rybołówstwa mają datę zamrożenia (dzień, miesiąc, rok) poprzedzoną słowami „Zamrożono dnia…”; przy kilkukrotnym zamrażaniu – datę pierwszego zamrożenia.", R1169],
  // Ilość, daty, przechowywanie, podmiot, pochodzenie
  ["FIC-23", "Rozp. (UE) 1169/2011", "art. 23 i zał. IX", "Ilość netto w jednostkach objętości (l, cl, ml) dla płynów i masy (kg, g) dla pozostałych. Nie jest obowiązkowa poniżej 5 g lub 5 ml (z wyjątkiem przypraw i ziół). Żywność w zalewie ma też masę netto po odsączeniu.", R1169],
  ["FIC-24", "Rozp. (UE) 1169/2011", "art. 24 i zał. X", "Data minimalnej trwałości: „Najlepiej spożyć przed…” (gdy podany dzień) albo „Najlepiej spożyć przed końcem…”. Żywność łatwo psująca się mikrobiologicznie: „Należy spożyć do…” z dniem i miesiącem oraz warunkami przechowywania. Po terminie „należy spożyć do” żywność uznaje się za niebezpieczną.", R1169],
  ["FIC-Z10-1", "Rozp. (UE) 1169/2011", "zał. X pkt 1 lit. c", "Zakres daty minimalnej trwałości: trwałość do 3 miesięcy – dzień i miesiąc; od 3 do 18 miesięcy – miesiąc i rok; ponad 18 miesięcy – rok.", R1169],
  ["FIC-25", "Rozp. (UE) 1169/2011", "art. 25", "Gdy żywność wymaga szczególnych warunków przechowywania lub użycia, podaje się je, także po otwarciu opakowania, jeśli to potrzebne.", R1169],
  ["FIC-26", "Rozp. (UE) 1169/2011", "art. 26 ust. 2–3", "Kraj lub miejsce pochodzenia jest obowiązkowe, gdy jego brak mógłby wprowadzić w błąd, oraz dla mięsa wieprzowego, baraniny, koziny i drobiu. Gdy podano pochodzenie żywności, a składnik podstawowy pochodzi z innego kraju, trzeba to wskazać.", R1169],
  ["UE-775", "Rozp. wyk. (UE) 2018/775", "art. 2", "Sposób wskazania pochodzenia składnika podstawowego, gdy różni się od podanego pochodzenia żywności (np. „Wyprodukowano w Polsce z mięsa z UE”).", EU("32018R0775")],
  ["FIC-27", "Rozp. (UE) 1169/2011", "art. 27", "Instrukcję użycia podaje się, gdy bez niej nie dałoby się właściwie użyć żywności.", R1169],
  ["FIC-28", "Rozp. (UE) 1169/2011", "art. 28 i zał. XII", "Napoje z alkoholem powyżej 1,2% obj. mają rzeczywistą zawartość alkoholu w formacie liczba + „% obj.”.", R1169],
  ["UE-PARTIA", "Dyrektywa 2011/91/UE", "art. 3–5", "Żywność opakowaną oznacza się partią produkcyjną, zwykle poprzedzoną literą „L”, chyba że oznaczenie jest wyraźnie odróżnialne od innych danych. Partii nie trzeba podawać, gdy na etykiecie jest data minimalnej trwałości lub termin przydatności zawierający co najmniej niekodowany dzień i miesiąc, w tej kolejności (art. 5).", EU("32011L0091")],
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
  ["PL-GMO", "Ustawa z 13.06.2019 o oznakowaniu produktów wytworzonych bez wykorzystania GMO jako wolnych od tych organizmów (t.j. Dz.U. 2021 poz. 763)", "art. 2–6; rozp. MRiRW z 4.11.2019 w sprawie znaków graficznych", "Oznakowanie żywności jako wolnej od GMO jest dobrowolne i dopuszczalne tylko na warunkach ustawy, wyłącznie znakiem graficznym według wzoru z rozporządzenia: „Bez GMO” dla żywności pochodzenia roślinnego (i wieloskładnikowej bez składników pochodzenia zwierzęcego), „Wyprodukowano bez stosowania GMO” dla żywności pochodzenia zwierzęcego.", PL("WDU20190001401")],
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
  ["PL-PACZ", "Ustawa z 7.05.2009 o towarach paczkowanych", "znak ℮", "Znak „℮” przy ilości oznacza, że towar paczkowany spełnia wymagania ustawy co do ilości rzeczywistej i dopuszczalnych błędów; umieszcza go paczkujący lub importer. Znak jest DOBROWOLNY (art. 16 ust. 1) – jego brak nie jest uchybieniem.", PL("WDU20090910740")],
  // Dodane 29.11.2026 według procedury analizy etykiet i wzorcowej opinii (karta kontrolna 15 punktów)
  ["TP-CYFRY", "Rozp. MG z 20.07.2009 w sprawie oznakowań towarów paczkowanych (t.j. Dz.U. 2021 poz. 481)", "§ 2 ust. 3 i zał. nr 2", "Minimalna wysokość cyfr i liter ilości nominalnej: do 50 g/ml – 2 mm; powyżej 50 do 200 – 3 mm; powyżej 200 do 1000 – 4 mm; powyżej 1000 – 6 mm. Znak „℮” ma co najmniej 3 mm (art. 16 ust. 4 ustawy o towarach paczkowanych).", PL("WDU20210000481")],
  ["FIC-Z8-4", "Rozp. (UE) 1169/2011", "zał. VIII pkt 4", "Gdy żywność straciła wilgoć w wyniku obróbki cieplnej lub innej, ilość składnika podaje się w odniesieniu do produktu gotowego; gdy przekracza 100%, podaje się masę składnika użytego do przygotowania 100 g produktu gotowego.", R1169],
  ["FIC-Z10-3", "Rozp. (UE) 1169/2011", "zał. X pkt 3", "Data zamrożenia (dzień, miesiąc, rok) jest poprzedzona słowami „Zamrożono dnia…” wraz z datą lub wskazaniem miejsca jej podania.", R1169],
  ["PL-MROZ", "Rozp. MRiRW z 23.12.2014 (Dz.U. 2015 poz. 29)", "§ 10 ust. 1", "Opakowana żywność głęboko mrożona dla konsumenta: oznaczenie „produkt głęboko mrożony”, okres i temperatura przechowywania przez konsumenta oraz zwrot „nie zamrażać powtórnie” lub o podobnym znaczeniu (wdraża dyrektywę 89/108/EWG).", PL("WDU20150000029")],
  ["H853-T", "Rozp. (WE) 853/2004", "zał. III sekcja V rozdz. III pkt 2", "Mięso mielone schładza się do temperatury wewnętrznej nie wyższej niż 2°C, a surowe wyroby mięsne – nie wyższej niż 4°C; mrożenie następuje bez zbędnej zwłoki. Deklarowane warunki przechowywania nie mogą przekraczać tych limitów i wymagają walidacji (rozp. 2073/2005).", EU("32004R0853")],
  ["H853-OWAL", "Rozp. (WE) 853/2004 i rozp. del. (UE) 2024/1141", "zał. II sekcja I cz. B", "Znak identyfikacyjny: owal z kodem kraju, numerem zatwierdzenia zakładu i skrótem Unii (np. „UE”). Skrót „WE” (Wspólnota Europejska) jest dopuszczalny do 31 grudnia 2028 r.", EU("32024R1141")],
  ["ADD-1333", "Rozp. (WE) 1333/2008", "art. 4 i zał. II", "Dodatek wolno stosować tylko w kategoriach żywności i na warunkach z zał. II (np. 08.2 surowe wyroby mięsne, 08.3 produkty mięsne); funkcję technologiczną w produkcie końcowym deklaruje się nazwą kategorii.", EU("32008R1333")],
  ["KE-ZAOKR", "Wytyczne Komisji Europejskiej (grudzień 2012)", "tolerancje i zaokrąglenia", "Energia – liczby całkowite; tłuszcz, węglowodany, cukry, białko, błonnik: ≥10 g do 1 g, 0,5–10 g do 0,1 g, poniżej 0,5 g jako „0 g” lub „<0,5 g”; kwasy nasycone: ≥10 g do 1 g, 0,1–10 g do 0,1 g, poniżej 0,1 g jako „0 g” lub „<0,1 g”; sól: ≥1 g do 0,1 g, 0,0125–1 g do 0,01 g. Każda pozycja obowiązkowa ma wartość liczbową.", "https://food.ec.europa.eu/food-safety/labelling-and-nutrition/food-information-consumers-legislation/nutrition-labelling_en"],
  ["RED", "Rozp. (UE) 1169/2011 i zasady zapisu jednostek SI", "art. 13 ust. 1, art. 15; broszura SI (BIPM) pkt 5.4.3", "Informacja ma być czytelna i zrozumiała w języku polskim: poprawna fleksja i interpunkcja, a między liczbą a symbolem jednostki stoi spacja (np. „0,500 kg”, „6,4 g”, „+4 °C”).", "https://www.bipm.org/en/publications/si-brochure"],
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
  "PL-GMO": "Dokumentacja spełnienia warunków ustawy: deklaracje i specyfikacje dostawców surowca, identyfikowalność, ewentualne badania; znak zgodny ze wzorem z rozporządzenia MRiRW z 4.11.2019.",
  "FIC-Z3-6": "Zapisy dat zamrożenia partii.",
  "FIC-Z6A6": "Receptura i bilans masy z ilością dodanej wody.",
  "FIC-9H": "Dane rejestrowe podmiotu odpowiedzialnego (art. 8) zgodne z etykietą.",
  "TP-CYFRY": "Proof drukarski 1:1 z pomiarem wysokości cyfr ilości nominalnej (i znaku ℮).",
  "FIC-13-2": "Proof drukarski 1:1 z pomiarem wysokości małej litery „x” we wszystkich danych obowiązkowych.",
  "FIC-Z8-4": "Karta technologiczna i bilans masy (ubytek wilgoci) potwierdzające zapis QUID oraz kwalifikację wyrobu.",
  "FIC-Z10-3": "Zapisy dat zamrożenia partii.",
  "PL-MROZ": "Specyfikacja produktu głęboko mrożonego i walidacja okresu przechowywania u konsumenta.",
  "H853-T": "Walidacja przechowalnicza i mikrobiologiczna (rozp. 2073/2005) dla deklarowanych temperatur i czasów oraz zapis HACCP dla czasu do zamrożenia.",
  "H853-OWAL": "Decyzja o zatwierdzeniu zakładu (numer weterynaryjny).",
  "ADD-1333": "Specyfikacje dodatków i potwierdzenie dopuszczenia w kategorii żywności z zał. II rozp. 1333/2008.",
  "KE-ZAOKR": "Arkusz obliczeń lub sprawozdanie z badań z wartościami przed zaokrągleniem.",
  "FIC-27": "Walidacja instrukcji obróbki (np. temperatura w centrum produktu i czas).",
  "FIC-7": "Receptura, specyfikacje i badania potwierdzające każdą informację, która może wpływać na wybór konsumenta.",
};
const S_IJ3 = "IJHARS – art. 40a ust. 1 pkt 3 ustawy o jakości handlowej: artykuł nieodpowiadający jakości handlowej, także w zakresie oznakowania – kara do pięciokrotności korzyści majątkowej, nie mniej niż 500 zł.";
const S_IJ4 = "IJHARS – art. 40a ust. 1 pkt 4: artykuł zafałszowany (skład niezgodny z deklaracją lub przepisami) – kara do 10% przychodu z poprzedniego roku, nie mniej niż 1000 zł.";
const S_PIS = "Inspekcja Sanitarna / Weterynaryjna – decyzje nakazujące wycofanie lub zmianę oznakowania oraz kary pieniężne z ustawy o bezpieczeństwie żywności i żywienia.";
const S_178 = "Art. 19 rozp. 178/2002 – gdy alergen jest niezadeklarowany (produkt niebezpieczny), trzeba wycofać produkt z rynku i powiadomić organ.";
const RISK = { "FIC-7": [S_IJ3, S_IJ4], "FIC-17": [S_IJ3], "FIC-22": [S_IJ3, S_IJ4], "FIC-Z6A4": [S_IJ3, S_IJ4], "FIC-Z6A6": [S_IJ3, S_IJ4], "FIC-18": [S_IJ3],
  "FIC-21": [S_PIS, S_IJ3, S_178], "FIC-Z2": [S_178, S_PIS], "FIC-24": [S_PIS, S_IJ3], "GLU-828": [S_IJ4, S_PIS], "NHC-8": [S_IJ3], "NHC-10": [S_IJ3, S_PIS], "SUP-6": [S_PIS], "ADD-24": [S_PIS, S_IJ3], "GFL-19": [S_178], "H853-T": [S_PIS, S_178], "FIC-Z8-4": [S_IJ3, S_IJ4], "ADD-1333": [S_PIS, S_IJ4], "PL-MROZ": [S_IJ3], "FIC-Z3-6": [S_IJ3, S_PIS], "H853-OWAL": [S_PIS], "RED": [S_IJ3], "KE-ZAOKR": [S_IJ3], "TP-CYFRY": ["Okręgowy urząd miar – nadzór nad towarami paczkowanymi (ustawa z 7.05.2009)."] };
export const LAW_BY_ID = Object.fromEntries(LAW.map((l) => [l.id, { ...l, proof: PROOF[l.id] || "", risk: RISK[l.id] || [S_IJ3] }]));

// Grupy dla Bielika: jedna grupa = jedno wywołanie telefonu (limit funkcji 60 s).
export const GROUPS = [
  { key: "name", title: "Nazwa, składniki, alergeny, proces technologiczny", law: ["FIC-7", "FIC-17", "FIC-Z6A1", "FIC-Z6A2", "FIC-Z6A3", "FIC-Z6A4", "FIC-Z6A6", "FIC-Z6A7", "FIC-18", "FIC-Z7A", "FIC-Z7C", "FIC-Z7E", "FIC-19", "FIC-21", "FIC-Z2", "FIC-36", "FIC-22", "FIC-Z3-1", "FIC-Z3-2", "FIC-Z3-4", "FIC-Z3-6", "ADD-24", "GMO-13", "PL-GMO", "GLU-828", "SUP-6", "PL-ZNAK", "PL-1574", "GFL-19", "FIC-Z8-4", "ADD-1333", "PL-MROZ", "H853-OWAL"] },
  { key: "data", title: "Ilość netto, daty, przechowywanie, podmiot, pochodzenie, partia, język, czytelność", law: ["GFL-17", "FIC-8-7", "FIC-14", "FIC-44", "UJH-6", "FIC-9", "FIC-9H", "FIC-8", "FIC-9-2", "FIC-13-1", "FIC-13-2", "FIC-13-5", "FIC-15", "FIC-16-2", "FIC-23", "PL-PACZ", "FIC-24", "FIC-Z10-1", "FIC-25", "FIC-26", "UE-775", "FIC-27", "FIC-28", "UE-PARTIA", "FIC-Z10-3", "H853-T", "TP-CYFRY", "RED"] },
  { key: "nutrition", title: "Wartość odżywcza, liczby i oświadczenia", law: ["FIC-30", "FIC-31", "FIC-32", "FIC-33", "FIC-34", "FIC-Z5", "FIC-Z5-18", "NHC-8", "NHC-10", "KE-ZAOKR"] },
];

// ---------- Reguły sprawdzane w kodzie (zawsze dokładne miejsce w tekście) ----------

const lower = (s) => String(s || "").toLowerCase();
const num = (s) => Number(String(s).replace(/\s/g, "").replace(",", "."));
const F = (frag, st, msg, law, sev) => ({ frag: String(frag || "").trim(), st, msg, law, src: "reguła", ...(sev ? { sev } : {}) });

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

// Początek tabeli wartości odżywczej; gdy OCR zgubił nagłówek – od „wartość energetyczna” albo „w 100 g/ml”.
const NUT_START = (text) => (/wartość odżywcz/i.test(text) ? /wartość odżywcz/i : /wartość energetyczn/i.test(text) ? /wartość energetyczn/i : /\bw\s?100\s?(g|9|ml)\b/i);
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
  // Brak elementu zgłaszamy tylko, gdy nie ma go nawet w odczycie rozmytym; inaczej to błąd odczytu zdjęcia, nie etykiety.
  const absent = (phrases, msg, law) => {
    const hit = phrases.find((p) => fuzzyHas(t, p));
    return hit ? F("", "uwaga", `Odczyt zdjęcia niepewny: element wygląda na obecny (zniekształcony zapis podobny do „${hit}”). Potwierdź na etykiecie i popraw tekst odczytu.`, law) : F("", "brak", msg, law);
  };
  const STOPS = [/może zawierać/, /\bm[oó]?[żz]?e\s+zaw/, /zawiera[ćc]?\s*:/, /wartość odżywcz/, /najlepiej spożyć/, /należy spożyć/, /przechowywa/, /producent/, /wyprodukowano (w|przez|dla)\b/, /masa netto/, /zawartość netto/];

  // Wykaz składników
  const ing = findSection(t, /sk[łl]adniki\s*[:\-]/i, STOPS);
  if (ing) out.push(F(t.slice(ing.start, ing.start + 9), "ok", "Jest wykaz składników z nagłówkiem „Składniki”.", "FIC-18"));
  else out.push(absent(["składniki"], "Nie znaleziono nagłówka „Składniki:”. Jest wymagany, chyba że produkt korzysta ze zwolnienia z art. 19.", "FIC-18"));

  // Alergeny w składnikach – muszą być wyróżnione (pogrubienie nie jest widoczne w odczycie tekstu)
  if (ing) {
    const seen = new Set();
    for (const [name, rx] of ALLERGENS) {
      rx.lastIndex = 0; let m;
      while ((m = rx.exec(ing.body))) {
        const w = m[0]; if (seen.has(lower(w))) continue; seen.add(lower(w));
        const caps = w.length > 2 && w === w.toLocaleUpperCase("pl") && w !== w.toLocaleLowerCase("pl");
        out.push(caps ? F(w, "ok", `Alergen (${name}) wyróżniony w wykazie składników wielkimi literami.`, "FIC-21")
          : F(w, "uwaga", `Alergen (${name}). Sprawdź, czy jest wyróżniony w wykazie składników (np. pogrubieniem).`, "FIC-21"));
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
  if (/zamraż|zamroż|mrożon/.test(proc + " " + lt) && /mięs|mies|drob|drób|wieprz|wołow|ryb/.test(proc + " " + lt) && !/data zamrożenia|zamrożono dnia/.test(lt)) out.push(F("", "brak", "Zamrożone mięso, wyrób mięsny lub ryba – brak daty zamrożenia poprzedzonej słowami „Zamrożono dnia…”.", "FIC-Z3-6"));
  if (/wędz/.test(proc) && !/wędzon/.test(lt)) out.push(F("", "uwaga", "Proces obejmuje wędzenie – rozważ informację „wędzony” przy nazwie, jeśli jej brak mógłby wprowadzić w błąd.", "FIC-Z6A1"));
  if (/napromien|jonizując/.test(proc) && !/napromieniowan|promieniowania jonizującego/.test(lt)) out.push(F("", "błąd", "Produkt lub składnik napromieniowany – brak wymaganego oznaczenia.", "FIC-Z6A3"));
  if (/(dodan\w* wod|nastrzyk|solank|masowani)/.test(proc) && /mięs|mies|drob|drób|wieprz|wołow|ryb|szynk/.test(proc) && !/z dodatkiem wody|dodana woda|woda/.test(lt)) out.push(F("", "uwaga", "Proces z nastrzykiem/solanką: jeśli dodana woda przekracza 5% masy produktu, informacja o niej musi być w nazwie i w wykazie składników.", "FIC-Z6A6"));

  // Ilość netto
  const NETRX = /(\d+(?:[.,]\d+)?)\s?(kg|g|gr|mg|l|ml|cl|dag)\b\s*(℮)?/i;
  let net = t.match(new RegExp("(masa netto|zawartość netto|netto|objętość|waga)\\s*[:\\-]?\\s*" + NETRX.source, "i"));
  if (net) net = [net[0], net[2], net[3], net[4]];
  else {
    const nutS = lt.search(NUT_START(lt)), nutE = nutS < 0 ? -1 : nutS + 400;
    for (const m of t.matchAll(new RegExp(NETRX.source, "gi"))) {
      if (nutS >= 0 && m.index >= nutS && m.index <= nutE) continue; if (/100\s?(g|ml)$/i.test(m[0].trim())) continue;
      // Wartości z tabeli odżywczej (np. „Węglowodany 0g”, „nasycone |7 g”) to nie ilość netto – także gdy OCR zgubił nagłówek tabeli.
      if (num(m[1]) === 0 || /(energ|tłuszcz|nasycon|węglowodan|cukr|białk|sól|sol\b|błonnik|kwasy|produktu|porcj)[^\n]{0,25}$/i.test(t.slice(Math.max(0, m.index - 40), m.index))) continue;
      net = [m[0], m[1], m[2], m[3]];
    }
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
  // Odesłanie do miejsca, gdzie podano datę (zał. X pkt 1 lit. b), np. „Najlepiej spożyć przed: data na górnej części butelki”.
  const ref = !bb && !ub && t.match(/(najlepiej[^\n]{0,25}|należy spożyć[^\n]{0,15})?\bdata\s+(?:jest\s+)?(?:podana\s+)?(?:na|w)\s+[^\n.]{0,30}(opakowani|butelk|wieczk|denk|zakrętk|nakrętk|spodzi|boku|górn|dol|zgrzew|klips|etykie)[\p{L}]*/iu);
  if (ref) out.push(F(ref[0], ref[1] ? "ok" : "uwaga", ref[1] ? "Data minimalnej trwałości z odesłaniem do miejsca, gdzie podano datę – dopuszczalne (zał. X pkt 1 lit. b). Sprawdź na opakowaniu, czy data jest tam czytelna." : "Odesłanie do miejsca, gdzie podano datę – dopuszczalne, ale poprzedza je sformułowanie „Najlepiej spożyć przed:” lub „Należy spożyć do:” (odczyt zdjęcia go nie potwierdził). Sprawdź na etykiecie.", "FIC-24"));
  if (!bb && !ub && !ref) {
    const wrong = t.match(/(spożyć przed|data ważności|ważne do|best before|termin przydatności)[^\n]{0,30}/i);
    out.push(wrong ? F(wrong[0], "błąd", "Niewłaściwe sformułowanie daty. Dopuszczalne: „Najlepiej spożyć przed…”, „Najlepiej spożyć przed końcem…” albo „Należy spożyć do…”.", "FIC-24")
      : absent(["najlepiej spożyć przed", "należy spożyć do"], "Nie znaleziono daty minimalnej trwałości ani terminu przydatności do spożycia.", "FIC-24"));
  }
  if (ub && !/przechowywa|temperatur|°c|st\. ?c/.test(lt)) out.push(F(ub[0], "błąd", "Przy „należy spożyć do” brakuje warunków przechowywania.", "FIC-24"));

  // Podmiot i adres
  const addr = t.match(/\d{2}-\d{3},?\s+[A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźż-]+/);
  if (addr) out.push(F(addr[0], "ok", "Jest adres z kodem pocztowym – sprawdź, czy obok jest nazwa podmiotu odpowiedzialnego.", "FIC-9H"));
  else out.push(absent(["spółka", "sp z o o", "spółka komandytowa"], "Nie znaleziono adresu podmiotu (nazwa firmy i adres z kodem pocztowym).", "FIC-9H"));

  // Partia
  const lot = t.match(/(nr partii|numer partii|partia|\blot\b)\s*[:\-.]?\s*\S*/i) || t.match(/(?:^|\s)L\s?[:\-.]?\s?\d{2,}[\w\/-]*/m);
  const dateLot = !lot && t.match(/data\s+(?:jest\s+)?(?:jednocześnie\s+|również\s+|też\s+)?(?:oznaczeniem|numerem|nr)\s+(?:numeru\s+|nr\s+)?partii(?:\s+produkcyjnej)?/iu);
  if (lot) out.push(F(lot[0], "ok", "Jest oznaczenie partii.", "UE-PARTIA"));
  else if (dateLot) out.push(F(dateLot[0], "uwaga", "Data pełni rolę oznaczenia partii. Jest to dopuszczalne tylko wtedy, gdy data na opakowaniu zawiera co najmniej niekodowany dzień i miesiąc, w tej kolejności (art. 5 dyrektywy 2011/91/UE). Przy dacie w formacie miesiąc/rok (typowej dla trwałości powyżej 3 miesięcy) potrzebne jest osobne oznaczenie partii.", "UE-PARTIA"));
  else out.push(F("", "uwaga", "Nie znaleziono oznaczenia partii (np. „L 123”). Jeśli jest nadrukowane osobno przy pakowaniu, upewnij się, że jest czytelne.", "UE-PARTIA"));

  // Wartość odżywcza: składniki, kolejność, jednostki, liczby
  const nut = findSection(t, NUT_START(t), [/sk[łl]adniki/, /najlepiej spożyć/, /należy spożyć/, /przechowywa/, /producent/, /wyprodukowano (w|przez|dla)\b/]);
  if (nut) {
    const b = lower(nut.body);
    // „100 9” to typowy błąd OCR zamiast „100 g”; nagłówek kolumny („w 100 g produktu”) bywa w odczycie przed tabelą.
    const head = lower(t.slice(Math.max(0, nut.start - 120), nut.start)) + " " + b;
    if (!/100\s?(g|9|ml)\b/.test(head)) out.push(F(nut.body.slice(0, 22), "błąd", "Wartość odżywcza nie jest podana na 100 g lub 100 ml.", "FIC-32"));
    const ORDER = [["wartość energetyczna", /energ/], ["tłuszcz", /tłuszcz/], ["kwasy tłuszczowe nasycone", /nasycon/], ["węglowodany", /węglowodan/], ["cukry", /cukr/], ["białko", /białk/], ["sól", /\bsól|\bsol\b/]];
    const pos = ORDER.map(([n, rx]) => [n, b.search(rx)]);
    const missing = pos.filter((p) => p[1] < 0).map((p) => p[0]);
    // Pozycji nieodczytanej z tabeli nie uznajemy za brak na etykiecie, jeśli odczyt tabeli jest zniekształcony (śmieci OCR w wierszach).
    const garbled = (nut.body.match(/[|\[\]{}]/g) || []).length >= 3;
    if (missing.length) out.push(F(garbled ? "" : nut.body.slice(0, 22), garbled ? "brak" : "błąd", `W tabeli brakuje: ${missing.join(", ")}.${garbled ? " Odczyt tabeli jest zniekształcony – sprawdź na etykiecie, czy tych pozycji naprawdę nie ma." : ""}`, "FIC-30"));
    const present = pos.filter((p) => p[1] >= 0);
    for (let k = 1; k < present.length; k++) if (present[k][1] < present[k - 1][1]) {
      const name = present[k][0];
      const rxW = { "wartość energetyczna": /energ\w*/i, "tłuszcz": /tłuszcz\w*/i, "kwasy tłuszczowe nasycone": /\S*\s?nasycon\w*/i, "węglowodany": /węglowodan\w*/i, "cukry": /cukr\w*/i, "białko": /białk\w*/i, "sól": /sól/i }[name];
      out.push(F((nut.body.match(rxW) || [""])[0], "błąd", `Zła kolejność: „${name}” stoi przed „${present[k - 1][0]}”. Kolejność musi odpowiadać zał. XV.`, "FIC-34"));
      break;
    }
    const kj = nut.body.match(/(\d+(?:[.,]\d+)?)\s?kJ/i), kc = nut.body.match(/(\d+(?:[.,]\d+)?)\s?kcal/i);
    // Wiarygodność liczb: 100 g żywności nie może mieć więcej niż ok. 900 kcal (czysty tłuszcz) – wyższa liczba to błąd odczytu.
    const implaus = (kc && num(kc[1]) > 900) || (kj && num(kj[1]) > 3800);
    if (implaus) out.push(F((kc || kj)[0], "uwaga", `Wartość energetyczna „${(kc || kj)[0]}” na 100 g jest fizycznie nieprawdopodobna (maksimum ok. 900 kcal / 3800 kJ). To najpewniej błąd odczytu zdjęcia – popraw tekst i ponów analizę, zanim ocenisz kJ/kcal.`, "FIC-31"));
    else if (!kj || !kc) out.push(F(nut.body.slice(0, 22), "błąd", "Wartość energetyczna musi być w kJ i w kcal.", "FIC-32"));
    if (kj && kc && !implaus) {
      const ratio = num(kj[1]) / Math.max(0.1, num(kc[1]));
      if (ratio < 4.0 || ratio > 4.35) out.push(F(kj[0], "błąd", `Liczby się nie zgadzają: ${kj[0]} to około ${Math.round(num(kj[1]) / 4.184)} kcal, a podano ${kc[0]}.`, "FIC-31"));
      else out.push(F(kc[0], "ok", "Przeliczenie kJ ↔ kcal się zgadza.", "FIC-31"));
      const g = (rx) => { const m = nut.body.match(rx); return m ? num(m[1]) : null; };
      const fat = g(/tłuszcz(?!owe)\w*[^\d\-]{0,15}(\d+(?:[.,]\d+)?)\s?g/i), carb = g(/węglowodan\w*[^\d\-]{0,15}(\d+(?:[.,]\d+)?)\s?g/i), prot = g(/białk\w*[^\d\-]{0,15}(\d+(?:[.,]\d+)?)\s?g/i), fib = g(/błonnik\w*[^\d\-]{0,15}(\d+(?:[.,]\d+)?)\s?g/i) || 0;
      if (fat != null && carb != null && prot != null) {
        const calc = 9 * fat + 4 * carb + 4 * prot + 2 * fib, given = num(kc[1]);
        if (given > 0 && Math.abs(calc - given) / given > 0.15) out.push(F(kc[0], "uwaga", `Energia wyliczona ze składników (${fat} g tłuszczu, ${carb} g węglowodanów, ${prot} g białka) to ok. ${Math.round(calc)} kcal, a podano ${given} kcal. Różnica ponad 15% – sprawdź liczby lub zawartość alkoholu/polioli.`, "FIC-31"));
      }
      const sat = g(/nasycon\w*[^\d\-]{0,15}(\d+(?:[.,]\d+)?)\s?g/i), sug = g(/cukr\w*[^\d\-]{0,15}(\d+(?:[.,]\d+)?)\s?g/i);
      if (sat != null && fat != null && sat > fat) out.push(F((nut.body.match(/nasycon\w*[^\d]{0,15}\d+(?:[.,]\d+)?\s?g/i) || [""])[0], "błąd", "Kwasy tłuszczowe nasycone nie mogą być większe niż tłuszcz ogółem.", "FIC-30"));
      if (sug != null && carb != null && sug > carb) out.push(F((nut.body.match(/cukr\w*[^\d]{0,15}\d+(?:[.,]\d+)?\s?g/i) || [""])[0], "błąd", "Cukry nie mogą być większe niż węglowodany ogółem.", "FIC-30"));
    }
    if (/sód\b|sodu\b/.test(b) && !/\bsól/.test(b)) out.push(F((nut.body.match(/sód|sodu/i) || [""])[0], "błąd", "Podaje się sól, nie sód.", "FIC-30"));
  } else if (c.pow === "mala" || c.pow === "mini") out.push(F("", "ok", "Brak tabeli wartości odżywczej – dopuszczalny, bo największa powierzchnia opakowania jest mniejsza niż 25 cm².", "FIC-Z5-18"));
  else if (!/zał|zwolnion/.test(proc)) out.push(absent(["wartość odżywcza", "wartość energetyczna"], "Nie znaleziono tabeli wartości odżywczej (chyba że produkt korzysta ze zwolnienia z zał. V).", "FIC-30"));

  // Oświadczenia
  for (const m of t.matchAll(/(źródło (białka|błonnika|witamin\w*)|bogat\w* w [\wąćęłńóśźż]+|bez dodatku cukr\w*|niska zawartość [\wąćęłńóśźż]+|light|lekki|wspiera [\wąćęłńóśźż ]{3,30}|wzmacnia [\wąćęłńóśźż ]{3,30}|bezglutenow\w*)/gi)) {
    const w = m[0], health = /wspiera|wzmacnia/i.test(w);
    out.push(F(w, "uwaga", health ? "Oświadczenie zdrowotne – dozwolone tylko w brzmieniu z unijnego wykazu i z wymaganymi informacjami." : /bezglutenow/i.test(w) ? "„Bezglutenowy” – najwyżej 20 mg glutenu/kg; potrzebne badania." : "Oświadczenie żywieniowe – sprawdź, czy produkt spełnia warunki z załącznika.", health ? "NHC-10" : /bezglutenow/i.test(w) ? "GLU-828" : "NHC-8"));
  }
  extraRules({ t, lt, proc, c, ing, nut, out, product });
  return out;
}


// ---------- Odczyt danych z tekstu etykiety (do raportu i reguł) ----------

const NUT_RX = {
  energia_kj: /(\d+(?:[.,]\d+)?)\s?kJ/i, energia_kcal: /(\d+(?:[.,]\d+)?)\s?kcal/i,
  nasycone: /nasycon[\p{L}]*[^\d\-]{0,25}?(<\s?)?(\d+(?:[.,]\d+)?|-)\s?g/iu,
  tluszcz: /tłuszcz(?!owe)[\p{L}]*[^\d\-]{0,25}?(<\s?)?(\d+(?:[.,]\d+)?|-)\s?g/iu,
  weglowodany: /węglowodan[\p{L}]*[^\d\-]{0,25}?(<\s?)?(\d+(?:[.,]\d+)?|-)\s?g/iu,
  cukry: /cukr[\p{L}]*[^\d\-]{0,25}?(<\s?)?(\d+(?:[.,]\d+)?|-)\s?g/iu,
  blonnik: /błonnik[\p{L}]*[^\d\-]{0,25}?(<\s?)?(\d+(?:[.,]\d+)?|-)\s?g/iu,
  bialko: /białk[\p{L}]*[^\d\-]{0,25}?(<\s?)?(\d+(?:[.,]\d+)?|-)\s?g/iu,
  sol: /(?<![\p{L}])sól[^\d\-]{0,25}?(<\s?)?(\d+(?:[.,]\d+)?|-)\s?g/iu,
};
/** Wartość odżywcza z sekcji tekstu: { klucz: {v, raw, dash, lt} }. */
export function parseNutrition(text) {
  const nut = findSection(String(text || ""), NUT_START(text), [/sk[łl]adniki/, /najlepiej spożyć/, /należy spożyć/, /przechowywa/, /producent/, /wyprodukowano (w|przez|dla)\b/, /data produkcji/]);
  if (!nut) return null;
  const b = nut.body, o = { _body: b, _start: nut.start };
  for (const [k, rx] of Object.entries(NUT_RX)) {
    const m = b.match(rx); if (!m) continue;
    if (k.startsWith("energia")) { o[k] = { v: num(m[1]), raw: m[0] }; continue; }
    const dash = m[2] === "-";
    o[k] = { v: dash ? null : num(m[2]), raw: m[0], val: m[2], dash, lt: !!m[1] };
  }
  return o;
}
const DATE = "(\\d{1,2})[.\\-/](\\d{1,2})[.\\-/](\\d{2,4})";
const toDate = (m) => (m ? new Date(Number(m[3].length === 2 ? "20" + m[3] : m[3]), Number(m[2]) - 1, Number(m[1])) : null);
/** Dane identyfikacyjne odczytane z etykiety (stan zastany). */
export function extractMeta(text, product) {
  const t = String(text || ""), lines = t.split(/\n/).map((l) => l.trim()).filter(Boolean);
  // Nazwa: linia z górnej części etykiety, nie wykaz składników, nie hasło marki (same wielkie litery), nie dane techniczne.
  // Wniosek z raportu JB-ETY-20261129-18367B: brano zdanie ze składu jako nazwę, a potem „kod” z jego zniekształceń.
  const GENERIC = /^(produkt|produkty|wyrób|wyroby|mięsny|miesny|mięsne|żywność|artykuł|towar|etykieta)$/i;
  const notName = (l) => /^\W*sk[łl]?\S{0,3}dn|sk[łl]adnik|wartość|odżywcz|może zawiera|zawiera\s*:|przechowyw|najlepiej|należy spożyć|data |zamrożono|kraj pochodzenia|nr partii|masa netto|warunki|^tel|www\.|\d{2}-\d{3}/i.test(l) || (l.match(/,/g) || []).length >= 3 || l.length > 90 || l.length < 5;
  const allCaps = (l) => l === l.toLocaleUpperCase("pl") && /[\p{L}]{3}/u.test(l);
  const key = lower(String(product || "").split(/\s+/).find((w) => w.length >= 4 && !GENERIC.test(w)) || "");
  const top = lines.slice(0, 10).filter((l) => !notName(l));
  let name = key ? top.find((l) => lower(l).includes(key)) || lines.find((l) => lower(l).includes(key) && !notName(l)) : "";
  // Użytkownik podał nazwę produktu, a żadna linia odczytu jej nie zawiera: nazwy nie zgadujemy (szum OCR dawał fałszywe „kody” w nazwie).
  if (!name && key) name = "";
  else if (!name) name = top.find((l) => !allCaps(l) && /[a-ząćęłńóśźż]{3,}\s+[a-ząćęłńóśźż]{3,}/i.test(l)) || top.find((l) => /[\p{L}]{3,}\s+[\p{L}]{3,}/u.test(l)) || "";
  const g = (rx) => { const m = t.match(rx); return m ? m : null; };
  const net = g(/(masa netto|zawartość netto|netto|objętość netto)\s*[:\-]?\s*(\d+(?:[.,]\d+)?\s?(?:kg|g|ml|l|cl))/i);
  const lot = g(/(nr partii|numer partii|partia|\blot\b)\s*[:\-.]?\s*([A-Z0-9][\w\/-]*)/i) || g(/(?:^|\s)(L)\s?[:\-.]?\s?(\d{2,}[\w\/-]*)/m);
  const owal = g(/\b([A-Z]{2})\s{0,4}(\d[\d \-]{2,12}\d)\s{0,4}(WE|UE|EC|EU|EG|CE|EK|EY|ES|EÚ|EF|EB)\b/);
  const prod = g(new RegExp("data produkcji\\s*[:\\-]?\\s*" + DATE, "i"));
  const froz = g(new RegExp("(?:zamrożono dnia|data zamrożenia)\\s*[:\\-]?\\s*" + DATE, "i"));
  const bb = g(new RegExp("(najlepiej spożyć przed(?: końcem)?|należy spożyć do)\\s*[:\\-]?\\s*([\\d.\\-/]{4,10})", "i"));
  const origin = g(/kraj pochodzenia\s*[:\-]?\s*([\p{L} ]{3,40})/iu);
  const pc = lines.findIndex((l) => /\d{2}-\d{3}/.test(l));
  const firm = pc >= 0 ? [lines[pc - 1] && /sp\.|spółk|s\.a\.|firma|p\.p\.h|zakład|[A-ZĄĆĘŁŃÓŚŹŻ]{3,}/.test(lines[pc - 1]) ? lines[pc - 1] : "", lines[pc]].filter(Boolean).join(", ") : "";
  const ean = g(/\b\d{12,24}\b/);
  return {
    name, net: net ? net[2] : "", lot: lot ? lot[2] : "", owal: owal ? `${owal[1]} ${owal[2].replace(/\s+/g, "")} ${owal[3]}` : "", owalRaw: owal ? owal[0] : "",
    production: prod ? prod[0].replace(/^.*?(\d)/, "$1") : "", productionDate: toDate(prod ? [0, prod[1], prod[2], prod[3]] : null),
    frozen: froz ? froz[0].replace(/^.*?(\d)/, "$1") : "", frozenDate: toDate(froz ? [0, froz[1], froz[2], froz[3]] : null),
    bestBefore: bb ? `${bb[1]}: ${bb[2]}` : "", origin: origin ? origin[1].trim() : "", firm, ean: ean ? ean[0] : "",
  };
}
const isMeat = (s) => /mięs|mies[ao]|wołow|wieprz|drob|drób|indyk|kurczak|cielęc|baranin|kozin|szynk|kiełbas|rumsztyk|kotlet|burger|mielon/.test(s);
const isAnimal = (s) => isMeat(s) || /ryb|łosoś|dorsz|mleko|mleczn|ser\b|jogurt|jaj/.test(s);
const PL_SHORT = new Set(["w", "z", "i", "na", "do", "ze", "od", "po", "o", "u", "a", "bez", "dla", "we", "pod", "nad", "oraz", "lub", "albo", "ok", "kg", "g", "ml", "l", "szt", "mg", "cl", "dag", "typ", "bio", "eko", "pur", "fit", "mix", "duo", "sos", "ser", "sok", "mus", "dip", "lód", "lody", "jak", "pod", "nr", "ii", "iii", "xl", "xxl", "pl", "ue", "we"]);

function extraRules({ t, lt, proc, c, ing, nut, out, product }) {
  const meta = extractMeta(t, product), all = `${proc} ${lt}`;
  const nameL = lower(meta.name);
  // Kwalifikacja wyrobu (karta pkt 1): proces z obróbką cieplną = produkt po obróbce (np. kat. 08.3), nie surowy wyrób.
  // Wniosek z raportu JB-ETY-20261129-18367B: proces „naparzanie, pieczenie” był ignorowany, a limity dla surowego mięsa raportowano jako krytyczne.
  const cookedProc = /piecz|parzen|naparz|parzon|gotowan|gotowa[nń]|smażen|smażon|wędzen|grill|sous.?vide|pasteryz|blanszow|obróbk\w* (ciepln|termiczn)/.test(proc) || /pieczon|parzon|gotowan|wędzon|grillowan|sous.?vide/.test(nameL);
  const needsCooking = /po obróbce termicznej|przed spożyciem (usmaż|upiec|ugotow)|wymaga obróbki/.test(lt);
  // Nazwa: kody wewnętrzne i dane techniczne w nazwie
  if (meta.name) {
    const words = meta.name.split(/\s+/);
    // Pojedyncza litera to zwykle szum OCR, nie kod – zgłaszamy 2–3 litery spoza słownika krótkich słów.
    const code = words.find((w) => /^[a-z]{2,3}$/.test(w) && !PL_SHORT.has(w));
    if (code) out.push(F(code, "błąd", `W nazwie jest fragment „${code}”, który wygląda na kod wewnętrzny i jest niezrozumiały dla konsumenta. Nazwa ma być nazwą prawną, zwyczajową albo opisową – usuń kod z pola nazwy.`, "FIC-17", "średnia"));
    const tech = meta.name.match(/\d+\s?g\s?[*x×]\s?\d+\s?szt\S*|[*=]\s?\d+[.,]?\d*\s?kg/i);
    if (tech) out.push(F(tech[0], "uwaga", "W nazwie zapisano gramaturę i liczbę sztuk symbolami (*, =). Dopuszczalne jest podanie liczby sztuk, ale czytelniej: „5 szt. × 100 g”; ilość netto podaje się osobno.", "FIC-17", "średnia"));
  }
  // Oznakowanie „bez GMO”: tylko znak graficzny wg wzoru i na warunkach ustawy z 13.06.2019 (nie rozp. 1829/2003, które dotyczy żywności GMO).
  const gmo = t.match(/(?:\b(?:bez|wolny od|wolne od|wolna od|wyprodukowano bez stosowania)\s*)?\bGMO\b/i);
  if (gmo && !/genetycznie zmodyfikowan/.test(lt)) out.push(F(gmo[0].trim(), "uwaga", "Oznaczenie dotyczące GMO (np. znak „Bez GMO”). Dopuszczalne wyłącznie jako znak graficzny według wzoru z rozporządzenia MRiRW z 4.11.2019 i przy spełnieniu warunków ustawy z 13.06.2019; dla żywności pochodzenia roślinnego – znak „Bez GMO”. Sprawdź zgodność znaku ze wzorem i miej dokumentację surowca (deklaracje dostawców, identyfikowalność).", "PL-GMO"));
  // Olej rafinowany z określeniami kojarzonymi z olejem nierafinowanym (art. 7 – sposób produkcji).
  const press = /(?<!nie)rafinowan/.test(lt) && t.match(/z pierwszego tłoczenia|tłoczon[\p{L}]* na zimno|extra virgin/iu);
  if (press) out.push(F(press[0], "uwaga", "Olej rafinowany z określeniem „" + press[0].toLowerCase() + "”. Konsumenci łączą je z olejem nierafinowanym, tłoczonym na zimno – może to wprowadzać w błąd co do sposobu produkcji. Usuń określenie albo udokumentuj proces i oceń, czy cała informacja (nazwa, grafika, hasła) nie sugeruje cech, których olej rafinowany nie ma.", "FIC-7"));
  // Głęboko mrożony: oznaczenie przy nazwie, okres i temperatura, „nie zamrażać ponownie”
  if (/głęboko mrożon|głęboko zamrożon/.test(lt) || /głęboko mroż|-18/.test(proc)) {
    const gm = t.match(/(produkt )?głęboko (za)?mrożon[\p{L}]*/iu);
    if (gm && meta.name && !/głęboko/.test(nameL)) out.push(F(gm[0], "błąd", "Określenie „produkt głęboko mrożony” jest tylko w warunkach przechowywania, a nie przy nazwie. Stan fizyczny podaje się w nazwie lub bezpośrednio przy niej (np. „Rumsztyk wołowy, głęboko mrożony”).", "FIC-Z6A1", "średnia"));
    if (!gm) out.push(F("", "brak", "Produkt głęboko mrożony bez oznaczenia „produkt głęboko mrożony”.", "PL-MROZ"));
    const nz = t.match(/nie zamrażać (ponownie|powtórnie)/i);
    out.push(nz ? F(nz[0], "ok", "Jest ostrzeżenie przed ponownym zamrażaniem.", "PL-MROZ") : F("", "brak", "Brak zwrotu „nie zamrażać powtórnie” (lub o podobnym znaczeniu).", "PL-MROZ"));
    if (!/-\s?18\s?°|−\s?18|poniżej\s*-?\s*18/.test(lt)) out.push(F("", "brak", "Brak temperatury przechowywania przez konsumenta (np. „poniżej −18 °C”) i okresu przechowywania.", "PL-MROZ"));
  }
  const fz = t.match(/zamrożono dnia\s*[:\-]?\s*\d{1,2}[.\-/]\d{1,2}[.\-/]\d{2,4}/i);
  if (fz) out.push(F(fz[0], "ok", "Data zamrożenia z wymaganym sformułowaniem „Zamrożono dnia”.", "FIC-Z3-6"));
  else { const dz = t.match(/data zamrożenia[^\n]{0,14}/i); if (dz) out.push(F(dz[0], "uwaga", "Zał. X pkt 3 wymaga, by datę zamrożenia poprzedzały słowa „Zamrożono dnia…”.", "FIC-Z10-3", "średnia")); }
  // Mięso: limity temperatur i czas do zamrożenia
  if (isMeat(all)) {
    const raw = (needsCooking || /surow/.test(lt + " " + proc)) && !cookedProc;
    if (needsCooking && cookedProc) out.push(F((t.match(/spożyć po obróbce termicznej|wymaga obróbki[^\n,.]{0,30}/i) || [""])[0], "uwaga", "Sprzeczność do rozstrzygnięcia: opis procesu obejmuje obróbkę cieplną (np. pieczenie, parzenie), a etykieta każe poddać produkt obróbce termicznej. Ustal kwalifikację wyrobu – produkt mięsny po obróbce (kat. 08.3) czy surowy wyrób mięsny (kat. 08.2). Od niej zależą: limit temperatury po rozmrożeniu (+4 °C dla surowych wyrobów), obowiązek „Zamrożono dnia”, zapis QUID i treść instrukcji (np. „podgrzać do … °C w centrum”).", "FIC-Z8-4"));
    const lim = /mielon/.test(all) ? 2 : 4;
    const seg = lt.match(/rozmr[aoó][żz][\s\S]{0,180}/);
    if (seg) {
      const temps = [...seg[0].matchAll(/\+?\s?(\d{1,2})\s?°\s?c/g)].map((m) => Number(m[1]));
      const mx = temps.length ? Math.max(...temps) : null;
      if (mx != null && mx > lim) {
        const frag = (t.match(new RegExp(`\\+?\\s?${mx}\\s?°\\s?C`, "i")) || [""])[0];
        out.push(F(frag, raw ? "błąd" : "uwaga", raw
          ? `Rozmrażanie i przechowywanie po rozmrożeniu do +${mx} °C przekracza limit +${lim} °C dla ${lim === 2 ? "mięsa mielonego" : "surowych wyrobów mięsnych"} (produkt wymaga obróbki termicznej, czyli jest surowy). Obniż temperaturę do +${lim} °C albo udokumentuj, że wyrób jest produktem po obróbce termicznej. Łączny czas w stanie rozmrożonym wymaga walidacji przechowalniczej.`
          : `Deklarowane +${mx} °C po rozmrożeniu: jeśli wyrób jest surowym wyrobem mięsnym, limit to +${lim} °C. Ustal kwalifikację wyrobu i zwaliduj czas przechowywania.`, "H853-T"));
      }
    }
    if (meta.productionDate && meta.frozenDate) {
      const days = Math.round((meta.frozenDate - meta.productionDate) / 864e5);
      if (days >= 2) out.push(F(meta.frozen, "uwaga", `Między datą produkcji (${meta.production}) a zamrożeniem (${meta.frozen}) mijają ${days} dni. Mrożenie ma następować bez zbędnej zwłoki – udokumentuj to w HACCP (temperatura i czas składowania przed zamrożeniem).`, "H853-T"));
    }
    if (meta.owal) out.push(F(meta.owalRaw.split(/\s+/).pop(), "ok", meta.owal.endsWith("WE") ? `Znak identyfikacyjny ${meta.owal} poprawny formalnie; skrót „WE” jest dopuszczalny do 31.12.2028 r., potem „UE”.` : `Znak identyfikacyjny ${meta.owal}.`, "H853-OWAL"));
  }
  if (!meta.owal && isAnimal(all) && !/rolnik|sprzedaż bezpośrednia|rhd/.test(proc)) out.push(F("", "uwaga", "Produkt pochodzenia zwierzęcego z zakładu zatwierdzonego musi mieć owalny znak identyfikacyjny (kraj, numer zakładu, UE/WE). Nie znaleziono go w tekście – sprawdź na etykiecie.", "H853-OWAL"));
  // QUID z ubytkiem masy vs produkt surowy
  const q = t.match(/(\d+)\s?g\s+produktu\s+gotowego\s+wyprodukowano\s+z[e]?\s+(\d+)\s?g[^)\n]*/i);
  if (q && Number(q[2]) > Number(q[1])) {
    const rawCtx = /po obróbce termicznej|surow/.test(lt + " " + proc) && !cookedProc;
    out.push(F(q[0], rawCtx ? "błąd" : "uwaga", rawCtx
      ? `Zapis „${q[1]} g produktu wyprodukowano z ${q[2]} g” (zał. VIII pkt 4) dotyczy wyrobów, które straciły wilgoć w obróbce cieplnej lub suszeniu, a etykieta każe poddać produkt obróbce termicznej. Rozstrzygnij kwalifikację: surowy wyrób mięsny (kat. 08.2) czy produkt po obróbce (kat. 08.3) – od tego zależy zapis QUID, nazwa i dopuszczalność dodatków.`
      : `Zapis QUID ponad 100% jest dopuszczalny tylko przy rzeczywistym ubytku wilgoci (obróbka cieplna, suszenie). Przygotuj bilans masy.`, "FIC-Z8-4"));
  }
  // Nazwa elementu kulinarnego (rumsztyk, stek, schab…) przy składzie z lepiszczami → możliwy produkt formowany.
  if (ing && /rumsztyk|stek|schab|polędwic|antrykot|befsztyk|zraz|sznycel|karkówk|filet|tatar/.test(nameL)) {
    const binders = [...new Set((lower(ing.body).match(/kolagen|błonnik|mąk[ai]|skrobi|izolat|białk\w* (sojow|grochow|mleczn|wieprzow|wołow)|transglutaminaz|fibrynogen|trombin|alginian/g) || []))];
    if (binders.length >= 2) out.push(F(meta.name.split(/\s+/)[0], "uwaga", `Nazwa „${meta.name.split(/\s+/).slice(0, 2).join(" ")}” sugeruje jeden kawałek mięsa, a skład zawiera składniki wiążące (${binders.join(", ")}). Jeśli wyrób jest formowany z kawałków lub masy mięsnej, przy nazwie trzeba podać „z połączonych kawałków mięsa” (zał. VI cz. A pkt 7), a sama nazwa nie może wprowadzać w błąd co do charakteru produktu (art. 7). Potwierdź w karcie technologicznej.`, "FIC-Z6A7"));
  }
  // Składniki
  if (ing) {
    const ib = ing.body, li = lower(ib);
    const ros = ib.match(/ekstrakt[\p{L}\s]{0,20}rozmaryn[\p{L}]*/iu);
    if (ros && !/przeciwutleniacz/.test(li)) out.push(F(ros[0], "uwaga", "Ekstrakt z rozmarynu w wyrobie mięsnym zwykle pełni funkcję przeciwutleniacza – wtedy podaje się go jako „przeciwutleniacz: ekstrakty z rozmarynu” (E 392). Jeśli to tylko przyprawa aromatyzująca, udokumentuj to.", "FIC-Z7C", "średnia"));
    const CATS = "skrobia modyfikowana|przeciwutleniacz[\\p{L}]*|stabilizator[\\p{L}]*|emulgator[\\p{L}]*|regulator[\\p{L}]* kwasowości|substancj[\\p{L}]* konserwując[\\p{L}]*|konserwant[\\p{L}]*|barwnik[\\p{L}]*|substancj[\\p{L}]* zagęszczając[\\p{L}]*|wzmacniacz[\\p{L}]* smaku|substancj[\\p{L}]* słodząc[\\p{L}]*|kwas[\\p{L}]*|sól emulgując[\\p{L}]*|nośnik[\\p{L}]*|środ[\\p{L}]* spulchniając[\\p{L}]*|substancj[\\p{L}]* utrzymując[\\p{L}]* wilgoć";
    const eAll = [...ib.matchAll(/(?<![\p{L}\d])E ?\d{3,4}[a-f]?(?![\d])/gu)];
    for (const m of eAll) {
      const before = ib.slice(Math.max(0, m.index - 60), m.index);
      if (new RegExp(`(${CATS})\\s*:?\\s*[\\p{L}\\s,()]*$`, "iu").test(before)) out.push(F(m[0], "ok", "Dodatek podany z nazwą kategorii funkcjonalnej i numerem E (zał. VII cz. C).", "FIC-Z7C"));
      else out.push(F(m[0], "uwaga", "Numer E bez nazwy kategorii funkcjonalnej przed nim – podaj kategorię (np. „przeciwutleniacz: E 300”).", "FIC-Z7C", "średnia"));
      if (/^E ?14\d\d/.test(m[0]) && isMeat(all)) out.push(F(m[0], "uwaga", "Skrobia modyfikowana w wyrobie mięsnym: dopuszczalność zależy od kategorii z zał. II rozp. 1333/2008 (08.2 surowe wyroby mięsne – ograniczona; 08.3 produkty mięsne). Potwierdź kategorię wyrobu i warunki stosowania.", "ADD-1333"));
    }
    const fib = ib.match(/błonnik roślinny/i);
    if (fib) out.push(F(fib[0], "uwaga", "„Błonnik roślinny” to określenie zbyt ogólne – podaj pochodzenie (np. błonnik bambusowy, grochowy, pszenny).", "FIC-18", "średnia"));
    if (isMeat(all)) { const beet = ib.match(/(koncentrat )?sok[\p{L}]* buraczan[\p{L}]*/iu); if (beet) out.push(F(beet[0], "uwaga", "Sok buraczany w mięsie barwi produkt. Sprawdź, czy nie daje mylnego wrażenia większej zawartości mięsa lub świeżości (art. 7) i czy nie pełni funkcji barwnika wymagającej deklaracji.", "FIC-7")); }
    const sIdx = li.search(/(?<![\p{L}])sól/u), salt = nut ? parseNutrition(t)?.sol?.v : null;
    if (sIdx > 0 && salt >= 1) {
      const before = ib.slice(0, sIdx).match(/(ekstrakt[\p{L}\s]{0,20}|przypraw[\p{L}]*|aromat[\p{L}]*|chili|pieprz[\p{L}]*|kurkum[\p{L}]*|czosnek[\p{L}]*)/iu);
      if (before) out.push(F(before[0], "uwaga", `Składnik stosowany zwykle w ilości poniżej 1–2% stoi przed solą (sól ${String(salt).replace(".", ",")} g/100 g). Składniki wymienia się malejąco według masy; dowolna kolejność jest dopuszczalna tylko dla składników poniżej 2%. Sprawdź kolejność i rozpisanie składników złożonych.`, "FIC-18", "średnia"));
    }
  }
  // Alergeny – klauzula „może zawierać”
  const may = t.match(/może zawierać[\s\S]{0,260}?(?=\n\s*\n|wartość odżywcz|$)/i);
  if (may) {
    const m = may[0];
    const glu = m.match(/(?<![\p{L}])gluten(?![\p{L}])/iu);
    if (glu && !/zbo[żz]/i.test(m)) out.push(F(glu[0], "błąd", "W klauzuli „może zawierać” użyto słowa „gluten”. Zał. II wymaga nazwy „zboża zawierające gluten” lub gatunku zboża (pszenica, żyto, jęczmień, owies).", "FIC-Z2", "średnia"));
    const nut2 = m.match(/(?<![\p{L}])orzech[\p{L}]*/iu);
    if (nut2 && !/laskow|włosk|migdał|nerkow|pekan|brazyl|pistacj|makadami|queensland/i.test(m)) out.push(F(nut2[0], "uwaga", "„Orzechy” bez gatunku – zał. II wymienia konkretne orzechy (laskowe, włoskie, migdały, nerkowca itd.); podaj te, których dotyczy ryzyko.", "FIC-Z2", "średnia"));
    const groups = ALLERGENS.filter(([, rx]) => { rx.lastIndex = 0; const r = rx.test(m); rx.lastIndex = 0; return r; }).length;
    if (groups >= 7) out.push(F((m.match(/może zawierać/i) || [""])[0], "uwaga", `Klauzula „może zawierać” wymienia ${groups} grup alergenów. Tak szeroka lista wygląda na znakowanie „na wszelki wypadek”; każda pozycja musi wynikać z udokumentowanej oceny ryzyka zanieczyszczenia krzyżowego.`, "FIC-36", "średnia"));
  }
  // Wartość odżywcza
  if (nut) {
    const N = parseNutrition(t);
    for (const [k, nm] of [["cukry", "cukry"], ["tluszcz", "tłuszcz"], ["nasycone", "kwasy tłuszczowe nasycone"], ["weglowodany", "węglowodany"], ["bialko", "białko"], ["sol", "sól"]])
      if (N?.[k]?.dash) out.push(F((N[k].raw.match(/-\s?g/) || ["-g"])[0], "błąd", `Pozycja „${nm}” ma myślnik zamiast liczby. Każdą obowiązkową pozycję podaje się liczbą (np. „0 g” lub „<0,5 g”).`, "FIC-30"));
    const lines = N._body.split(/\n/).filter((l) => l.trim()).length, commas = (N._body.match(/,\s*(w tym|tłuszcz|węglowodan|białk|sól|kwasy|cukr)/gi) || []).length;
    if (commas >= 3 && lines <= 5) out.push(F(N._body.slice(0, 26).trim(), c.pow === "duza" ? "błąd" : "uwaga", c.pow === "duza"
      ? "Wartość odżywcza w układzie liniowym. Art. 34 ust. 2 wymaga tabeli z wyrównanymi liczbami; układ liniowy jest dopuszczalny tylko, gdy brakuje miejsca – przy opakowaniu powyżej 80 cm² zwykle tabela się mieści."
      : "Wartość odżywcza w układzie liniowym – dopuszczalny tylko przy braku miejsca na tabelę.", "FIC-34", c.pow === "duza" ? "średnia" : undefined));
    const dec = (v) => (String(v).split(/[.,]/)[1] || "").length;
    const rnd = (k, nm, ok) => { const x = N?.[k]; if (!x || x.dash || x.lt || x.v == null) return; const msg = ok(x.v, dec(x.val)); if (!msg) return; const soft = x.v >= 10 && dec(x.val) === 1;
      out.push(F(x.raw.match(/[\d.,]+\s?g/)[0], soft ? "uwaga" : "błąd", `${nm}: ${msg}${soft ? " To zalecenie Wytycznych KE – rozważ przy korekcie." : ""}`, "KE-ZAOKR", soft ? undefined : "średnia")); };
    const macro = (v, d) => (v >= 10 && d > 0 ? "przy wartości ≥10 g zaokrągla się do 1 g." : v >= 0.5 && v < 10 && d > 1 ? `przy 0,5–10 g zaokrągla się do 0,1 g (np. ${(Math.round(v * 10) / 10).toFixed(1).replace(".", ",")} g).` : "");
    rnd("tluszcz", "Tłuszcz", macro); rnd("weglowodany", "Węglowodany", macro); rnd("cukry", "Cukry", macro); rnd("bialko", "Białko", macro); rnd("blonnik", "Błonnik", macro);
    rnd("nasycone", "Kwasy nasycone", (v, d) => (v >= 10 && d > 0 ? "przy wartości ≥10 g zaokrągla się do 1 g." : v >= 0.1 && v < 10 && d > 1 ? `przy 0,1–10 g zaokrągla się do 0,1 g (np. ${(Math.round(v * 10) / 10).toFixed(1).replace(".", ",")} g).` : ""));
    rnd("sol", "Sól", (v, d) => (v >= 1 && d > 1 ? "przy wartości ≥1 g zaokrągla się do 0,1 g." : ""));
    for (const k of ["energia_kj", "energia_kcal"]) if (N?.[k] && !Number.isInteger(N[k].v)) out.push(F(N[k].raw, "błąd", "Wartość energetyczną podaje się w liczbach całkowitych.", "KE-ZAOKR", "średnia"));
    // Spójność węglowodanów ze składem
    if (ing && N?.weglowodany && N.weglowodany.v != null && N.weglowodany.v < 1) {
      const li = lower(ing.body), sIdx = li.search(/(?<![\p{L}])sól/u);
      const carbIng = ing.body.match(/(mąk[\p{L}]*\s?[\p{L}]*|skrobi[\p{L}]*|cukier|syrop[\p{L}]*|glukoz[\p{L}]*|bułk[\p{L}]*|panier[\p{L}]*|kasz[\p{L}]*|płatk[\p{L}]*|miód)/iu);
      if (carbIng) { const early = sIdx > 0 && ing.body.toLowerCase().indexOf(carbIng[0].toLowerCase()) < sIdx;
        out.push(F(N.weglowodany.raw.match(/[\d.,]+\s?g/)[0], early ? "błąd" : "uwaga", `Deklarowane ${String(N.weglowodany.v).replace(".", ",")} g węglowodanów nie pasuje do składu, w którym ${early ? "przed solą " : ""}jest „${carbIng[0].trim()}” (oraz ewentualnie skrobia, soki). Przelicz wartość odżywczą z receptury i potwierdź badaniem laboratoryjnym – zaniżona wartość wprowadza w błąd.`, "FIC-7", "średnia")); }
    }
    // Energia z zał. XIV (z błonnikiem)
    const E = energyCheck(N);
    if (E && E.declaredKj) {
      const diff = Math.abs(E.kj - E.declaredKj) / Math.max(1, E.declaredKj);
      if (/błonnik/i.test(ing?.body || "") && !N.blonnik && diff < 0.02) out.push(F(N.energia_kj.raw, "uwaga", `Energia (${E.declaredKj} kJ) zgadza się z wyliczeniem bez błonnika (${E.kj} kJ). W składzie jest błonnik – zał. XIV liczy go jako 8 kJ (2 kcal) na 1 g. Sprawdź, czy energię policzono z błonnikiem.`, "FIC-31"));
    }
  }
  // Pochodzenie dobrowolne
  if (meta.origin) out.push(F((t.match(/kraj pochodzenia[^\n]{0,30}/i) || [""])[0], "uwaga", `Podano „Kraj pochodzenia: ${meta.origin}”. Jeśli składnik podstawowy (np. mięso, powyżej 50%) pochodzi z innego kraju, trzeba to wskazać (rozp. 2018/775). Zachowaj deklaracje pochodzenia od dostawców.`, "UE-775"));
  // Instrukcja obróbki
  const ins = t.match(/spożyć po (obróbce termicznej|podgrzaniu|ugotowaniu|usmażeniu)[^\n.]{0,40}/i);
  if (ins && !/°\s?c|minut|min\.|w centrum/i.test(ins[0])) out.push(F(ins[0], "uwaga", `Instrukcja nie podaje parametrów obróbki. Podaj sposób i warunki zwalidowane w zakładzie (np. ${cookedProc ? "„podgrzać do co najmniej 70 °C w centrum produktu”" : "„smażyć/piec do osiągnięcia co najmniej 72 °C w centrum produktu”"}, czas, sposób rozmrożenia).`, "FIC-27", "średnia"));
  // Metrologia – wysokość cyfr ilości nominalnej (do pomiaru na proofie)
  if (meta.net) {
    const m = meta.net.match(/(\d+(?:[.,]\d+)?)\s?(kg|g|ml|l|cl)/i);
    if (m) { const q2 = num(m[1]) * ({ kg: 1000, g: 1, l: 1000, ml: 1, cl: 10 }[lower(m[2])] || 1); const mm = q2 <= 50 ? 2 : q2 <= 200 ? 3 : q2 <= 1000 ? 4 : 6;
      out.push(F(meta.net, "uwaga", `Ilość nominalna ${meta.net}: cyfry i jednostka muszą mieć co najmniej ${mm} mm wysokości – zmierz na proofie 1:1.`, "TP-CYFRY")); }
  }
  // Redakcja: spacje przed jednostkami, fleksja, dwukropki
  const si = [...t.matchAll(/\d(kg|g|mg|ml|l|kJ|kcal)(?![\p{L}])/gu)].map((m) => m[0]);
  if (si.length) { const ex = [...new Set([...t.matchAll(/\d+(?:[.,]\d+)?(?:kg|g|mg|ml|l|kJ|kcal)(?![\p{L}])/gu)].map((m) => m[0]))].slice(0, 6);
    out.push(F(ex[0], "uwaga", `Uwaga redakcyjna (nie jest wymogiem prawnym): brak spacji między liczbą a jednostką (${ex.join(", ")}). Zapis zgodny z SI: „0,500 kg”, „6,4 g”.`, "RED")); }
  // „24 godzin” jest poprawne po przyimkach i słowach z dopełniaczem (w ciągu, do, ponad, maksimum, max., około…).
  // Wniosek z raportu JB-ETY-20261129-18367B: zgłaszano błąd fleksji w poprawnym „w ciągu 24 godzin”.
  const godz = [...t.matchAll(/(\d+)\s+godzin(?![\p{L}])/gu)].find((m) => { const n = Number(m[1]); const pre = lower(t.slice(Math.max(0, m.index - 18), m.index)); return [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) && !/(w ciągu|do|ponad|powyżej|poniżej|około|ok\.|max\.?|maks\.?|maksimum|minimum|min\.?|od|upływie|okres\w*|nie dłużej niż|najwyżej|przez maks\w*)\s*$/.test(pre); });
  if (godz) out.push(F(godz[0], "uwaga", `Uwaga redakcyjna: „${godz[0]}” – w mianowniku i bierniku poprawnie „${godz[1]} godziny” (np. „przechowywać 24 godziny”).`, "RED"));
  const col = t.match(/[\p{L}]+:[A-ZĄĆĘŁŃÓŚŹŻ]{2,}/u);
  if (col) out.push(F(col[0], "uwaga", `Uwaga redakcyjna: brak spacji po dwukropku („${col[0]}”).`, "RED"));
}

/** Wartość energetyczna z zał. XIV (kJ i kcal) na podstawie deklarowanych składników. */
export function energyCheck(N) {
  if (!N) return null;
  const v = (k) => (N[k] && N[k].v != null ? N[k].v : 0);
  if (!N.tluszcz && !N.bialko && !N.weglowodany) return null;
  // Bez tłuszczu w odczycie nie liczymy energii (np. olej: zniekształcony wiersz „Tłuszcz 100 g” dawał wyliczenie 0 kJ).
  if (!N.tluszcz && Number(N.energiaKj?.v || N.energia_kj?.v || 0) > 400) return null;
  const rows = [["Białko", v("bialko"), 17, 4], ["Tłuszcz", v("tluszcz"), 37, 9], ["Węglowodany", v("weglowodany"), 17, 4]];
  if (N.blonnik) rows.push(["Błonnik", v("blonnik"), 8, 2]);
  const kj = rows.reduce((s, r) => s + r[1] * r[2], 0), kcal = rows.reduce((s, r) => s + r[1] * r[3], 0);
  return { rows: rows.map(([n, g, a, b]) => ({ n, g, kj: Math.round(g * a * 10) / 10, kcal: Math.round(g * b * 10) / 10 })), kj: Math.round(kj), kcal: Math.round(kcal), kjExact: Math.round(kj * 10) / 10, kcalExact: Math.round(kcal * 10) / 10, declaredKj: N.energia_kj?.v ?? null, declaredKcal: N.energia_kcal?.v ?? null, withFibre: !!N.blonnik };
}

// ---------- Bielik ----------

// Zasady dla Bielika (telefon) i modelu w chmurze – te same w poleceniu analizy i w zleceniu /label-job.
// Spisane po raporcie JB-ETY-20261129-18367B, w którym model zgłaszał nieistniejące braki i błędy odczytu jako niezgodności.
export const BIELIK_RULES = `ZASADY OCENY (obowiązkowe):
1. Tekst etykiety pochodzi z odczytu zdjęcia (OCR) i może mieć zniekształcenia. Literówki, sklejone słowa i dziwne znaki to błędy odczytu, nie etykiety – NIE zgłaszaj ich jako błędów pisowni ani „nieczytelnego składu”.
2. Nie zgłaszaj braku elementu, jeśli jest w tekście, nawet w zniekształconej formie (np. „Najleplej spozyc przed” = data jest). Braki elementów obowiązkowych wykrywa automat – nie powtarzaj ich.
3. Najpierw ustal kategorię wyrobu z opisu procesu i etykiety: mięso / surowy wyrób mięsny (np. kat. 08.2) / produkt mięsny po obróbce cieplnej (np. kat. 08.3) / inna żywność. Jeśli proces (np. pieczenie, parzenie) przeczy etykiecie (np. „spożyć po obróbce termicznej”), zgłoś to jako „uwaga”, a limity i wymogi oceniaj warunkowo.
4. Sprawdź wiarygodność liczb: 100 g żywności ma najwyżej ok. 900 kcal / 3800 kJ; kJ ≈ 4,18 × kcal; cukry ≤ węglowodany; nasycone ≤ tłuszcz. Liczba nieprawdopodobna = błąd odczytu → „uwaga”, nie „błąd”.
5. Informacja „może zawierać …” to dobrowolna informacja o zanieczyszczeniu krzyżowym, osobna od wykazu składników – nie myl jej ze składnikami. Oceniaj: nazwy zgodne z zał. II (gatunki orzechów, „zboża zawierające gluten”), zakres poparty oceną ryzyka.
6. Znak „℮” jest dobrowolny – jego brak NIE jest uchybieniem. Spacja między liczbą a jednostką i drobna fleksja to uwagi redakcyjne (status „uwaga”), nie naruszenia prawa. „w ciągu 24 godzin”, „max. 24 godzin” są poprawne.
7. Waga „krytyczna” tylko z DOKŁADNYM fragmentem etykiety i tylko dla: niezadeklarowanego alergenu, braku lub złej daty, nazwy wprowadzającej w błąd, błędnej wartości odżywczej, warunków przechowywania niezgodnych z limitami bezpieczeństwa. Wszystko, czego nie da się rozstrzygnąć bez dokumentów zakładu, to „uwaga”.
8. Nie powtarzaj tej samej uwagi innymi słowami. Każda uwaga ma jedną podstawę z BAZY PRAWNEJ.
9. Kary: art. 40a ust. 1 pkt 4 ustawy o jakości handlowej (zafałszowanie) dotyczy tylko składu niezgodnego z deklaracją lub przepisami, nie błędów redakcyjnych.
10. Kraj pochodzenia (art. 26) jest obowiązkowy tylko dla mięsa wieprzowego, baraniny, koziny i drobiu, gdy przepisy sektorowe tego wymagają, albo gdy brak wprowadzałby w błąd (np. grafika lub nazwa sugeruje inny kraj). W innych przypadkach NIE zalecaj dodania kraju pochodzenia.
11. Przeliczenie masy na objętość ocenia się z gęstością produktu: olej ok. 0,91–0,92 g/ml, więc 100 g ≈ 109–110 ml jest poprawne. Nie zgłaszaj przeliczeń zgodnych w granicach ±3%.
12. Znak lub napis „Bez GMO” oceniasz wyłącznie według ustawy z 13.06.2019 i rozporządzenia MRiRW z 4.11.2019 (podstawa PL-GMO), nie według rozp. 1829/2003 (GMO-13), które dotyczy tylko żywności zawierającej GMO lub z GMO wyprodukowanej.
13. Data może zastąpić numer partii tylko, gdy zawiera co najmniej niekodowany dzień i miesiąc (art. 5 dyrektywy 2011/91/UE) – zapis „data jest jednocześnie numerem partii” to nie brak partii.
14. Nie pisz „po dodaniu …” ani „dodać …” o elementach z listy POTWIERDZONE PRZEZ AUTOMAT lub obecnych w tekście (np. ilość netto „5 l”, pozycja „Tłuszcz” w tabeli). Uwag, które automat już zgłosił (lista ZGŁOSZONE PRZEZ AUTOMAT), nie powtarzaj.`;

export function bielikPrompt({ group, product, process, text, rules, ctx, lessons }) {
  const law = group.law.map((id) => LAW_BY_ID[id]).filter(Boolean).map((l) => `${l.id} | ${l.act} ${l.art} | ${l.req}`).join("\n");
  const known = (rules || []).filter((r) => r.st !== "ok").map((r) => `- ${r.law}: ${r.msg}`).join("\n").slice(0, 1500);
  const confirmed = (rules || []).filter((r) => r.st === "ok" && r.frag).map((r) => `- ${r.law}: „${String(r.frag).slice(0, 60)}”`).join("\n").slice(0, 900);
  const q = ocrQuality(text);
  const lines = String(text).split(/\n/).map((l, i) => `${i + 1}: ${l}`).join("\n");
  return `Jesteś audytorem jakości i specjalistą ds. prawa żywnościowego. Sprawdzasz etykietę PRZED DRUKIEM dla producenta – podmiotu działającego na rynku spożywczym, który odpowiada za informację na etykiecie (art. 8 rozp. 1169/2011, art. 17 rozp. 178/2002) i ponosi kary przy kontroli IJHARS, Inspekcji Sanitarnej lub Weterynaryjnej. Oceniasz zgodność z obowiązkami przedsiębiorcy, a nie atrakcyjność dla konsumenta. Opieraj się wyłącznie na BAZIE PRAWNEJ poniżej; nie wymyślaj przepisów.

ZAKRES TEJ CZĘŚCI: ${group.title}

PRODUKT: ${product}
PROCES TECHNOLOGICZNY (opis producenta): ${process}
FIRMA I SPRZEDAŻ: ${ctxText(cleanCtx(ctx))}

BAZA PRAWNA (id | akt i przepis | wymaganie):
${law}

${BIELIK_RULES}${lessonsPrompt(lessons, group.law)}

JAKOŚĆ ODCZYTU TEKSTU: ${q.level} (dokładnie odczytane kluczowe zwroty: ${q.exact} z ${q.fuzzy}).${q.level !== "dobra" ? " Przy słabym odczycie zgłaszaj tylko to, co jest pewne w poprawnie odczytanych fragmentach." : ""}

ELEMENTY POTWIERDZONE NA ETYKIECIE (są – nie zgłaszaj ich braku):
${confirmed || "brak"}

UWAGI JUŻ ZNALEZIONE AUTOMATYCZNIE (nie powtarzaj ich):
${known || "brak"}

TEKST ETYKIETY (numer linii: treść):
${lines}

ZADANIE: znajdź niezgodności z przepisami, braki i rzeczy, które producent musi sprawdzić lub udokumentować w tym zakresie. Uwzględnij proces technologiczny (np. zamrażanie, wędzenie, pakowanie w atmosferze ochronnej, dodatek wody, obróbka cieplna), przecinki, kropki, liczby, jednostki i kolejność. Każda uwaga musi wskazywać DOKŁADNY fragment skopiowany z tekstu etykiety (słowo, liczbę albo krótki fragment zdania) albo pusty fragment, gdy czegoś brakuje.

Odpowiedz WYŁĄCZNIE tablicą JSON, bez komentarzy:
[{"fragment":"dokładny fragment z etykiety lub pusty","status":"błąd|brak|uwaga|ok","waga":"krytyczna|średnia","opis":"krótko, po polsku, co jest niezgodne","dzialanie":"co producent ma zmienić na etykiecie lub jaki dowód przygotować","podstawa":"id z bazy prawnej"}]
Pole „waga” (tylko dla statusu błąd lub brak): „krytyczna” – narusza bezwzględny przepis, wpływa na bezpieczeństwo, skład, nazwę, wartość odżywczą lub daty (blokuje druk); „średnia” – uchybienie redakcyjne lub formalne do poprawy przed drukiem. Uwagi, których nie da się rozstrzygnąć bez dokumentów zakładu, oznacz statusem „uwaga”.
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
    const sev = (st === "błąd" || st === "brak") && /^(krytyczna|średnia)$/.test(String(x?.waga || "")) ? String(x.waga) : undefined;
    return msg && law ? { frag, st, msg, law, src: "Bielik", ...(sev ? { sev } : {}) } : null;
  }).filter(Boolean);
}

// ---------- Uzgadnianie wyników (reguły ↔ model) ----------
// Wnioski z raportu JB-ETY-20261129-18367B (rumsztyk wołowy, 29.11.2026), gdzie ok. 2/3 niezgodności krytycznych było fałszywych:
// 1) model zgłaszał „brak” elementów, które reguła znalazła na etykiecie (data, adres, kJ, kraj pochodzenia, owal);
// 2) literówki odczytu OCR („Hłuszczowe”, „1451 kcal”) raportowano jako błędy etykiety;
// 3) brak dobrowolnego znaku ℮ i spacje przed jednostkami raportowano jako uchybienia;
// 4) klauzulę „może zawierać” mylono z wykazem składników;
// 5) te same ustalenia występowały podwójnie (różne sformułowania, ta sama podstawa).
const PRESENT = {
  "FIC-24": (t) => /najlepiej spożyć|należy spożyć/i.test(t) || fuzzyHas(t, "najlepiej spożyć przed") || fuzzyHas(t, "należy spożyć do"),
  "FIC-Z10-1": (t) => /najlepiej spożyć|należy spożyć/i.test(t),
  "FIC-9H": (t) => /\d{2}-\d{3}/.test(t),
  "FIC-9": (t) => /\d{2}-\d{3}/.test(t) && /sk[łl]adniki/i.test(t),
  "FIC-30": (t) => /wartość odżywcz/i.test(t) || fuzzyHas(t, "wartość odżywcza"),
  "FIC-34": (t) => /wartość odżywcz/i.test(t) || fuzzyHas(t, "wartość odżywcza"),
  "FIC-32": (t) => /\d\s?kJ/i.test(t) && /\d\s?kcal/i.test(t),
  "FIC-18": (t) => /sk[łl]adniki/i.test(t) || fuzzyHas(t, "składniki"),
  "FIC-26": (t) => /kraj pochodzenia|pochodzenie|wyprodukowano w/i.test(t) || fuzzyHas(t, "kraj pochodzenia"),
  "UE-775": (t) => /kraj pochodzenia|pochodzenie/i.test(t),
  "H853-OWAL": (t) => /\b[A-Z]{2}\s{0,4}\d[\d \-]{2,12}\d\s{0,4}(WE|UE|EC|EU)\b/.test(t),
  "UE-PARTIA": (t) => /partii|partia|\blot\b|(?:^|\s)L\s?[:\-.]?\s?\d{2,}/im.test(t),
  "FIC-23": (t) => /netto|\d\s?(kg|g|ml|l)\b/i.test(t),
  "FIC-Z3-6": (t) => /zamrożono dnia/i.test(t) || fuzzyHas(t, "zamrożono dnia"),
  "FIC-Z10-3": (t) => /zamrożono dnia/i.test(t),
  "PL-MROZ": (t) => /głęboko (za)?mrożon/i.test(t),
  "FIC-25": (t) => /przechowywa/i.test(t) || fuzzyHas(t, "przechowywać"),
};
const ABSENCE = /nie znaleziono|nie znaleziono|brak(uje)?\b|nie ma\b|nie podano|nie zawiera|nie została? (podan|umieszczon|znalezion)|pomini/i;
const OCR_TALK = /nieczyteln|garbl|typograficzn|zniekształc|błęd\w* (odczytu|ocr)|literówk|błąd pisowni|błędy pisowni|pisowni/i;
const tokens = (s) => new Set(norm(s).split(" ").filter((w) => w.length > 3));
const similar = (a, b) => { const A = tokens(a), B = tokens(b); if (!A.size || !B.size) return 0; let i = 0; for (const w of A) if (B.has(w)) i++; return i / Math.min(A.size, B.size); };

/**
 * Uzgadnia ustalenia reguł i modelu (Bielik / AI w chmurze) oraz uwzględnia jakość odczytu.
 * @param {string} text tekst etykiety
 * @param {Array} list płaska lista ustaleń
 * @param {{level:string}} [ocr] wynik ocrQuality()
 */
export function reconcileFindings(text, list, ocr) {
  const t = String(text || ""), weak = ocr && ocr.level !== "dobra";
  const isRule = (f) => f.src === "reguła";
  const ruleOk = new Set(list.filter((f) => isRule(f) && f.st === "ok").map((f) => f.law));
  const ruleHasPal = /może zawierać/i.test(t) || fuzzyHas(t, "może zawierać");
  const out = [];
  for (const f0 of list) {
    let f = { ...f0 };
    const bad = f.st === "błąd" || f.st === "brak";
    if (!isRule(f)) {
      // Model twierdzi, że czegoś nie ma, a element jest w tekście albo reguła go potwierdziła → odrzucamy.
      if (bad && !f.frag && (ABSENCE.test(f.msg) || /dodać|dodaj|musi być|powinn/i.test(f.msg)) && (ruleOk.has(f.law) || PRESENT[f.law]?.(t))) continue;
      // Kraj pochodzenia: model nie może zalecać dodania, gdy nie jest obowiązkowy (mięso z art. 26 ust. 2 lit. b) i nic nie sugeruje innego kraju.
      if (f.law === "FIC-26" && !f.frag && /brak|dodać|dodaj|umieść/i.test(f.msg) && !/wieprz|barani|kozin|drob|drób|kurczak|indyk|kaczk|gęś/i.test(t)) continue;
      // „Bez GMO” ocenia reguła PL-GMO; rozp. 1829/2003 dotyczy żywności GMO.
      if (f.law === "GMO-13" && /\bbez\s*GMO\b|\bGMO\b/i.test(t) && !/genetycznie zmodyfikowan/i.test(t)) continue;
      // Przeliczenie g ↔ ml dla olejów (gęstość ok. 0,91–0,92 g/ml): 100 g ≈ 109–110 ml jest poprawne.
      if (/olej|oliw/i.test(t) && /110\s?ml|109\s?ml|gęstoś|równoważnoś|przelicz/i.test(f.msg + " " + (f.frag || "")) && /100\s?(g|9)/i.test(f.frag || f.msg)) continue;
      // Ilość netto, którą potwierdziła reguła albo widać w tekście – model nie każe jej „dodawać”.
      if (/po dodaniu ilości netto|dodać ilość netto/i.test(f.msg) && (ruleOk.has("FIC-23") || /\b\d+(?:[.,]\d+)?\s?(l|ml|kg)\b\s*℮?/i.test(t))) f = { ...f, msg: f.msg.replace(/po dodaniu ilości netto( \([^)]*\))?,?\s*/i, "") };
      // Znak ℮ jest dobrowolny – jego brak nie jest uchybieniem.
      if (f.law === "PL-PACZ" && /brak|nie ma|dodać|dodaj|umieść/i.test(f.msg)) continue;
      // „Może zawierać” to osobna informacja dobrowolna, nie wykaz składników.
      if (f.law === "FIC-21" && ruleHasPal && /osobn\w* blok|poza wykazem|nie w wykazie|oddzielny/i.test(f.msg)) continue;
      // Zniekształcenia odczytu to nie błędy etykiety.
      if (OCR_TALK.test(f.msg)) { if (!weak) continue; f = { ...f, st: "uwaga", sev: undefined, msg: `Odczyt zdjęcia niepewny – potwierdź na etykiecie: ${f.msg}` }; }
      // Fleksję liczebników sprawdza reguła (zna przyimki z dopełniaczem: „w ciągu 24 godzin” jest poprawne).
      if (/fleksj|odmian/i.test(f.msg) && /\d\s*(godzin|dni|minut|sztuk)/i.test(f.frag || f.msg) && !list.some((r) => isRule(r) && r.law === "RED" && /fleksj|godziny/.test(r.msg))) continue;
      // Przy słabym odczycie redakcji (wielkość liter, symbole, spacje) nie da się ocenić ze zdjęcia – uwagi redakcyjne modelu pomijamy.
      if (weak && (f.law === "RED" || /wielk\w* liter|mał\w* liter|pisowni|literówk/i.test(f.msg))) continue;
      // Redakcja (spacje, fleksja) to nie naruszenie prawa.
      if (f.law === "RED" || /fleksj|spacj/i.test(f.msg)) f = { ...f, st: "uwaga", sev: undefined };
      // Model nie może sam stwierdzić braku bez wskazania miejsca – braki wykrywają reguły. Bez fragmentu: do weryfikacji.
      if ((f.st === "błąd" || f.st === "brak") && !f.frag) f = { ...f, st: "uwaga", sev: undefined, msg: `Do sprawdzenia: ${f.msg}` };
      // Waga krytyczna tylko z dokładnym fragmentem etykiety.
      if (f.sev === "krytyczna" && !f.frag) f.sev = "średnia";
    }
    if (weak) {
      if (f.st === "brak") f = { ...f, st: "uwaga", sev: undefined, msg: `Odczyt zdjęcia niepewny – potwierdź na etykiecie: ${f.msg}` };
      else if (!isRule(f) && f.st === "błąd") f = { ...f, st: "uwaga", sev: undefined, msg: `Odczyt zdjęcia niepewny – potwierdź na etykiecie: ${f.msg}` };
      else if (f.st === "uwaga" && f.sev) f = { ...f, sev: undefined };
    }
    out.push(f);
  }
  // Duplikaty: ta sama podstawa i prawie ta sama treść – zostaje pierwsze (reguły są przed modelem).
  const kept = [];
  for (const f of out) {
    if (kept.some((k) => k.law === f.law && k.st === f.st && (similar(k.msg, f.msg) >= 0.6 || (k.frag && f.frag && (lower(k.frag) === lower(f.frag) || lower(f.frag).includes(lower(k.frag)) || lower(k.frag).includes(lower(f.frag))))))) continue;
    kept.push(f);
  }
  if (weak) kept.unshift(F("", "uwaga", ocr.level === "nieczytelna"
    ? `Tekst etykiety jest w dużej części nieczytelny (dokładnie odczytano ${ocr.exact} z ${ocr.fuzzy} kluczowych zwrotów). Wynik jest niewiarygodny: popraw tekst w polu „Tekst etykiety” albo wyślij ostrzejsze zdjęcie (prosto, bez odblasków, cała etykieta w kadrze) i ponów analizę.`
    : `Jakość odczytu zdjęcia jest słaba (dokładnie odczytano ${ocr.exact} z ${ocr.fuzzy} kluczowych zwrotów${ocr.conf != null ? `, pewność OCR ${Math.round(ocr.conf)}%` : ""}). Braki i błędy wynikające z odczytu oznaczono jako „do weryfikacji” – potwierdź je na etykiecie.`, "FIC-13-1"));
  return kept;
}

/** Łączy uwagi, usuwa powtórzenia, numeruje według miejsca na etykiecie (braki na końcu). */
export function mergeFindings(text, lists, opts = {}) {
  const lt = lower(text), seen = new Set(), all = [];
  const ocr = opts.ocr || ocrQuality(text, opts.conf ?? null);
  for (const f of reconcileFindings(text, lists.flat(), ocr)) {
    const key = `${f.law}|${lower(f.frag)}|${f.st}`;
    if (seen.has(key)) continue; seen.add(key);
    all.push({ ...f, pos: f.frag ? lt.indexOf(lower(f.frag)) : Infinity });
  }
  const rank = { "błąd": 0, brak: 1, uwaga: 2, ok: 3 };
  all.sort((x, y) => (x.pos - y.pos) || (rank[x.st] - rank[y.st]));
  return all.map((f, i) => ({ n: i + 1, frag: f.frag, st: f.st, msg: f.msg, law: f.law, src: f.src, ...(f.sev ? { sev: f.sev } : {}) }));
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
