// Co zawiera każdy pakiet: jedno źródło dla cennika i ekranu zakupu. Zmiany w pakietach wpisywać tutaj. Autor: MT
// Zgodne z quality_products (minimum_tier_rank), quality_plans i limitami w lib/quality-jobs.js. Stan: 27.12.2026
(function () {
  window.JBPakiety = {
    regular: { nazwa: "REGULAR", cena: "0 zł", grupy: [
      ["Gastronomia", ["Droga „Otwieram lokal”: pytania, kroki i terminy", "Lista dokumentów do sanepidu z zaznaczaniem", "„Mam kontrolę sanepidu”: co zrobić przed wizytą, w trakcie i po niej"]],
      ["Prawo i alerty", ["Alerty dla zakładu: wycofania pasujące do Twoich surowców"]],
      ["Nauka", ["Kurs „Higiena i GHP/GMP”", "Myszka Audytorka: Piekarnia"]],
      ["Wsparcie", ["Zgłoszenia i pomoc w aplikacji", "Grupa społeczności"]]
    ] },
    basic: { nazwa: "BASIC", cena: "49,99 zł miesięcznie", grupy: [
      ["Gastronomia: 9 wzorów Word", ["Higiena personelu", "Mycie i dezynfekcja", "Dostawy i przechowywanie", "Temperatury", "Szkodniki i odpady", "Alergeny do menu", "Prosty HACCP", "Karty codziennych zapisów", "Szkolenie pracownika"]],
      ["Gastronomia: teczka", ["Teczka na odbiór w jednym pliku PDF, ze zdjęciami dokumentów"]],
      ["Zakład: 9 dokumentów Word", ["Procedura zarządzania jakością i bezpieczeństwem żywności", "Analiza zagrożeń i plan HACCP", "Nadzór nad dokumentacją i zapisami", "Zatwierdzanie i monitorowanie dostawców", "Niezgodności i działania korygujące (CAPA)", "Identyfikowalność, wycofanie i odwołanie produktu", "Zarządzanie alergenami", "Instrukcja mycia i dezynfekcji", "Audyty wewnętrzne i inspekcje GMP"]],
      ["Prawo i etykiety", ["Przepisy dla Twojej branży", "Analiza etykiety: 3 w miesiącu", "Kreator etykiety"]],
      ["Nauka", ["Kursy: HACCP od zera, Alergeny w praktyce", "1 szkolenie do wyboru: BRCGS albo IFS (podręcznik, prezentacja, test)", "E-book BASIC", "Myszka Audytorka: Restauracja"]],
      ["Wsparcie", ["Grupa BASIC"]]
    ] },
    pro: { nazwa: "PRO", cena: "149,99 zł miesięcznie", grupy: [
      ["Gastronomia", ["Próbny odbiór w aplikacji: 24 pytania i lista poprawek", "Wzór: próbny odbiór", "Wzór: kontrola sanepidu", "Wzór: skarga gościa i podejrzenie zatrucia"]],
      ["Zakład: 12 dokumentów Word", ["Reklamacje i analiza trendów", "Struktura dokumentacji i plan wdrożenia systemu", "Nadzór nad produktem niezgodnym", "Zarządzanie incydentami i kryzysem", "Ochrona produktu (food defence)", "Autentyczność surowców (food fraud)", "Projektowanie i rozwój produktu", "Etykietowanie i zwalnianie produktu", "Plan badań i monitoring środowiska", "Utrzymanie ruchu, ciała obce i kalibracja", "Szkodniki, odpady, magazynowanie i transport", "Personel: szkolenia, higiena i odzież"]],
      ["Etykiety", ["Analiza etykiety: 10 w miesiącu"]],
      ["Nauka", ["Kursy: BRCGS Food Safety, IFS Food, Audyt wewnętrzny, RCA i CAPA", "E-book PRO", "Myszka Audytorka: Fabryka"]],
      ["Wsparcie", ["Grupa PRO"]]
    ] },
    vip: { nazwa: "VIP", cena: "399,99 zł miesięcznie", grupy: [
      ["Dokumenty pod Twoją firmę", ["Do 30 dokumentów Word miesięcznie, przygotowanych dla Twojego lokalu lub zakładu", "Ramowy system zarządzania bezpieczeństwem i jakością żywności"]],
      ["Quality Copilot", ["30 godzin w miesiącu", "Specjaliści: HACCP, BRCGS, IFS, audyt, CAPA, reklamacje, dostawcy, etykiety, prawo i inni"]],
      ["Etykiety", ["Analiza etykiety: 30 w miesiącu"]],
      ["Prawo i alerty", ["Alerty RASFF dla branży: cała UE, wybrana częstotliwość, lista i raport PDF"]],
      ["Nauka", ["Kursy: Reklamacje i trendy, Dostawcy i surowce, Food Defense i Food Fraud, Quality Manager 360°", "E-book VIP: podręcznik kierownika jakości", "Wysyłka drukowanego e-booka w Polsce w cenie", "Myszka Audytorka: Chłodnia"]],
      ["Wsparcie", ["Grupa VIP"]]
    ] }
  };
  var NIZ = { basic: "Wszystko z REGULAR oraz:", pro: "Wszystko z BASIC oraz:", vip: "Wszystko z PRO oraz:" };
  window.JBPakietyHtml = function (k) {
    var p = window.JBPakiety[k]; if (!p) return "";
    return (NIZ[k] ? '<p class="pk-niz"><b>' + NIZ[k] + "</b></p>" : "") + p.grupy.map(function (g) { return "<h4>" + g[0] + "</h4><ul>" + g[1].map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>"; }).join("");
  };
})();
// Ceny bez pakietu w złotych (rasff = dodatek miesięczny). Kwoty w funtach i euro podstawia /i18n/i18n.js (PRICES), na serwerze lib/ceny.js.
(typeof window!=="undefined"?window:globalThis).JBCeny = { document: "50 zł", training: "500 zł", emergency: "199 zł", rasff: "15,99 zł miesięcznie" };
