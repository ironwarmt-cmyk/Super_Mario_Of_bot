# Weryfikacja etykiet – wnioski z raportu JB-ETY-20261129-18367B

Przypadek: rumsztyk wołowy (Janex), analiza z 29.11.2026. Po porównaniu ze zdjęciem oryginału około 2/3 niezgodności krytycznych okazało się fałszywych.

## Co poszło źle

| Błąd w raporcie | Przyczyna | Zmiana |
|---|---|---|
| Nazwa = zdanie ze składu, „kod »e«” w nazwie | `extractMeta` brał pierwszą linię z dwoma słowami; reguła kodu łapała pojedyncze litery | Nazwa z górnej części etykiety z pominięciem składu, haseł marki i danych technicznych; kod = 2–3 litery spoza słownika (wykrywa „or”) |
| „Brak” daty, adresu, tabeli, kJ, kraju pochodzenia, owalu | Zniekształcony odczyt OCR + model zgłaszał braki elementów obecnych w tekście | Braki sprawdzane też odczytem rozmytym (`label-ocr.js`); model nie może zgłosić braku elementu, który reguła potwierdziła lub który jest w tekście (`reconcileFindings`) |
| „Hłuszczowe”, „1451 kcal”, „nieczytelny skład” jako błędy etykiety | Literówki odczytu traktowane jako treść etykiety | Ocena jakości odczytu (`ocrQuality`): przy słabym odczycie braki i błędy modelu = „do weryfikacji”, raport ostrzega; nieczytelny odczyt = werdykt „NIE OCENIONO”; kontrola wiarygodności energii (> 900 kcal/100 g = błąd odczytu) |
| Brak znaku ℮ jako uchybienie | Znak jest dobrowolny (art. 16 ust. 1 ustawy o towarach paczkowanych) | Usuwane z wyników modelu; zapisane w bazie prawnej i zasadach dla Bielika |
| „24 godzin” jako błąd fleksji | Reguła nie znała przyimków z dopełniaczem | Pomijane po „w ciągu”, „do”, „max.”, „maksimum” itd.; zawsze tylko uwaga redakcyjna |
| Spacje przed jednostkami jako uchybienie | Broszura SI to nie przepis | Uwaga redakcyjna („do weryfikacji”) |
| „Może zawierać” mylone z wykazem składników | Model łączył oba bloki | Odrzucane; zasada w poleceniu |
| +6 °C po rozmrożeniu i QUID 120 g jako krytyczne | Proces „naparzanie, pieczenie” był ignorowany przy kwalifikacji | Proces z obróbką cieplną = produkt po obróbce; sprzeczność z „spożyć po obróbce termicznej” zgłaszana jako punkt do rozstrzygnięcia |
| Duplikaty ([3]=[29], [21]=[39]) | Reguła i model pisały to samo innymi słowami | Usuwanie duplikatów (ta sama podstawa, podobna treść lub ten sam fragment) |
| STOP przy samych uchybieniach średnich | Każde „NIE” w punkcie krytycznym = STOP | STOP tylko przy niezgodności krytycznej |
| Kara „zafałszowanie” (art. 40a ust. 1 pkt 4) przy nazwie i składzie | Zbyt szerokie mapowanie ryzyk | Pkt 4 tylko dla składu/deklaracji; art. 19 rozp. 178/2002 tylko przy alergenie niezadeklarowanym |

## Nowe reguły
- Produkt formowany: nazwa elementu (rumsztyk, stek, schab…) + co najmniej 2 składniki wiążące → uwaga o „z połączonych kawałków mięsa” (zał. VI cz. A pkt 7).
- „Głęboko mrożony” tylko w warunkach przechowywania → uchybienie średnie.
- Instrukcja obróbki: przykład zależny od kwalifikacji (podgrzać / smażyć do temperatury w centrum).

## Bielik
- Te same zasady (`BIELIK_RULES`) trafiają do polecenia analizy w kolejce (telefon i model w chmurze) oraz do zlecenia `/label-job` na telefonie (pola `guidelines`, `ocr`, `prechecks`).
- Skrypt `/label-job` na telefonie musi użyć tych pól w swoim poleceniu – pola są wysyłane od 2.12.2026.

## Przeglądarka
- OCR na kopii zdjęcia powiększonej do 2400–3000 px, w skali szarości z rozciągniętym kontrastem.
- Pewność odczytu Tesseract (`ocr_conf`) trafia na serwer; przy < 75% użytkownik dostaje ostrzeżenie przed wysłaniem. Po ręcznej poprawie tekstu pewność OCR nie jest wysyłana.

## Test
`npm run test:label` – etykieta z oryginału i zniekształcony odczyt z raportu, razem z odtworzoną odpowiedzią modelu.
