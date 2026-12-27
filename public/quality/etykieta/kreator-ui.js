// Kreator etykiety QA Support – interfejs (zakładka Etykieta). Autor: MT, 03.12.2026
// Tryby: A – od zera (podgląd etykiety), B – dane do etykiety (pakiet PDF/JSON/CSV), C – uzupełnienie wgranego wzoru.
// Karty produktów zapisywane są w przeglądarce (localStorage) i w pliku JSON.
(function () {
  "use strict";
  const K = window.JBKreator, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const STORE = "jb_kreator_cards_v1";
  const blank = () => ({ id: "k" + Date.now().toString(36), name: "", brand: "", markets: ["PL"], role: "producent", channel: "detal", operator: {}, importer: {}, lossPct: "", ingredients: [{ name: "", mass: "" }], namesI18n: {}, process: {}, processText: "", durability: {}, net: { unit: "g" }, pack: {}, mayContain: [], origin: {}, nutrManual: {} });
  let card = blank(), mode = "A", lang = "pl";

  const ROLES = [["producent", "Producent pod własną nazwą"], ["marka", "Produkuję pod marką klienta"], ["paczkujacy", "Paczkujący / konfekcjonujący"], ["importer", "Importer spoza UE"], ["dystrybutor", "Dystrybutor pod własną nazwą"]];
  const CHANNELS = [["detal", "Sklepy – konsument"], ["internet", "Sklep internetowy"], ["b2b", "Hurt / przetwórnia (B2B)"], ["gastro", "Gastronomia i żywienie zbiorowe"]];
  const NUT = [["fat", "tłuszcz"], ["sat", "nasycone"], ["carb", "węglowodany"], ["sugar", "cukry"], ["fibre", "błonnik"], ["protein", "białko"], ["salt", "sól"]];
  const langs = () => K.labelLangs(card);
  const srcKey = () => JSON.stringify([card.name, card.ingredients.map((i) => [i.name, i.compound, i.function, i.isAdditive]), card.durability?.storage, card.durability?.where, card.durability?.afterOpening, card.durability?.usage, card.lotWhere, card.origin, card.mayContain]);
  const get = (path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), card);
  const set = (path, v) => { const ks = path.split("."); let o = card; ks.slice(0, -1).forEach((k) => { if (o[k] == null || typeof o[k] !== "object") o[k] = /^\d+$/.test(ks[ks.indexOf(k) + 1]) ? [] : {}; o = o[k]; }); o[ks.at(-1)] = v; };

  // ---------- Szkielet ----------
  function mount() {
    const host = document.createElement("div");
    host.innerHTML = `
<div class="card noprint" id="kTabs" hidden><div class="row" style="display:flex;gap:8px;flex-wrap:wrap">
  <button type="button" class="btn small" data-tab="an">🔍 Analiza etykiety</button>
  <button type="button" class="btn small ghost" data-tab="kr">🏷️ Kreator etykiety</button></div>
  <p class="muted" style="margin:10px 0 0">Kreator tworzy treść etykiety z karty produktu według rozp. (UE) 1169/2011 i przepisów krajowych kraju sprzedaży, a potem sprawdza ją tą samą analizą prawną.</p></div>
<section id="kreator" hidden>
  <div class="card"><h2>Tryb pracy</h2><div style="display:flex;gap:8px;flex-wrap:wrap">
    <button type="button" class="btn small" data-mode="A">A. Etykieta od zera</button>
    <button type="button" class="btn small ghost" data-mode="B">B. Dane do etykiety</button>
    <button type="button" class="btn small ghost" data-mode="C">C. Uzupełnij mój wzór</button></div>
    <p class="muted" id="kModeHelp"></p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><select id="kList" style="flex:1;min-width:180px"></select><button type="button" class="btn small ghost" id="kNew">Nowa karta</button><button type="button" class="btn small ghost" id="kSave">Zapisz kartę</button><button type="button" class="btn small ghost" id="kExport">Zapisz do pliku</button><label class="btn small ghost" style="margin:0;cursor:pointer">Wczytaj z pliku<input type="file" id="kImport" accept="application/json,.json" hidden></label></div>
    <div class="muted" id="kSaved"></div></div>
  <div class="card"><h2>1. Produkt i rynek</h2>
    <label>Nazwa prawna, zwyczajowa lub opisowa *</label><input data-k="name" placeholder="np. Kiełbasa wieprzowa parzona, wędzona">
    <label>Marka (nie zastępuje nazwy)</label><input data-k="brand">
    <div class="row"><div><label>Twoja rola</label><select data-k="role">${ROLES.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></div>
    <div><label>Komu sprzedajesz</label><select data-k="channel">${CHANNELS.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></div></div>
    <label>Języki na etykiecie <small>(dane wpisujesz po polsku – kreator przetłumaczy)</small></label><div id="kLangSel" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:4px 10px"></div>
    <label>Kraje sprzedaży (UE)</label><div id="kMarkets" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:4px 10px"></div>
    <div class="muted" id="kLangs"></div></div>
  <div class="card"><h2>2. Podmiot odpowiedzialny (art. 8)</h2>
    <div class="row"><div><label>Nazwa firmy *</label><input data-k="operator.name"></div><div><label>Adres *</label><input data-k="operator.address"></div></div>
    <div class="row"><div><label>Importer w UE (produkt spoza UE)</label><input data-k="importer.name"></div><div><label>Adres importera</label><input data-k="importer.address"></div></div></div>
  <div class="card"><h2>3. Receptura <small>(masa w chwili użycia)</small></h2>
    <div id="kIngs"></div><button type="button" class="btn small ghost" id="kAddIng" style="margin-top:8px">+ Dodaj składnik</button>
    <div class="row"><div><label>Ubytek masy w procesie, % (gotowanie, suszenie)</label><input data-k="lossPct" inputmode="decimal" placeholder="0"></div>
    <div><label>Wartość odżywcza</label><select data-k="nutritionExempt"><option value="">wyliczana z receptury lub z badań</option><option value="1">produkt zwolniony (zał. V)</option></select></div></div>
    <details style="margin-top:8px"><summary class="muted">Wynik badań na 100 g (zastępuje wyliczenie)</summary><div class="row">${NUT.map(([k, t]) => `<div><label>${t}, g</label><input data-k="nutrManual.${k}" inputmode="decimal"></div>`).join("")}<div><label>energia, kJ</label><input data-k="nutrManual.energyKj" inputmode="decimal"></div><div><label>energia, kcal</label><input data-k="nutrManual.energyKcal" inputmode="decimal"></div></div></details></div>
  <div class="card"><h2>4. Proces i opakowanie</h2>
    <label>Opis procesu technologicznego (do analizy prawnej, min. 40 znaków)</label><textarea data-k="processText" maxlength="2500"></textarea>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:4px 12px;margin-top:8px">
      ${[["process.map", "Pakowanie w atmosferze ochronnej (MAP)"], ["process.meat", "Mięso (wieprzowe, baranina, kozina, drób) – pochodzenie"], ["process.frozenMeat", "Zamrożone mięso / ryba – data zamrożenia"], ["process.liquid", "Produkt płynny (ilość w ml / l)"], ["process.sweetener", "Zawiera substancje słodzące"], ["process.sugars", "…oraz cukry"], ["process.aspartame", "Aspartam (fenyloalanina)"], ["process.polyolsOver10", "Poliole powyżej 10%"]].map(([k, t]) => `<label style="display:flex;gap:8px;align-items:center;margin:4px 0;color:var(--text)"><input type="checkbox" data-k="${k}" style="width:auto"> ${t}</label>`).join("")}
    </div>
    <div class="row"><div><label>Stan</label><select data-k="process.frozen"><option value="">świeży / zwykły</option><option value="deep">głęboko mrożony</option><option value="thawed">rozmrożony przed sprzedażą</option></select></div>
    <div><label>Kofeina, mg/l (napoje)</label><input data-k="process.caffeineMgL" inputmode="decimal"></div></div>
    <label>Barwniki wymagające ostrzeżenia (E 110, E 104, E 122, E 129, E 102, E 124) – nazwy po przecinku</label><input data-k="process.azoText">
    <div class="row"><div><label>Ilość netto</label><input data-k="net.value" inputmode="decimal"></div><div><label>Jednostka</label><select data-k="net.unit"><option>g</option><option>kg</option><option>ml</option><option>l</option></select></div>
    <div><label>Masa po odsączeniu, g</label><input data-k="net.drained" inputmode="decimal"></div><div><label>Największa powierzchnia, cm²</label><input data-k="pack.areaCm2" inputmode="decimal"></div></div>
    <label style="display:flex;gap:8px;align-items:center;color:var(--text)"><input type="checkbox" data-k="net.e" style="width:auto"> Znak ℮ (towar paczkowany)</label></div>
  <div class="card"><h2>5. Trwałość i przechowywanie</h2>
    <div class="row"><div><label>Rodzaj daty</label><select data-k="durability.type"><option value="">wybierz</option><option value="min">Data minimalnej trwałości</option><option value="useby">Termin przydatności („należy spożyć do”)</option></select></div>
    <div><label>Okres trwałości, miesiące</label><input data-k="durability.months" inputmode="decimal"></div></div>
    <label>Gdzie jest data</label><input data-k="durability.where" placeholder="np. data na wieczku">
    <label>Warunki przechowywania</label><input data-k="durability.storage" placeholder="np. w temperaturze od 0 °C do 4 °C">
    <label>Po otwarciu</label><input data-k="durability.afterOpening" placeholder="np. przechowywać w lodówce i spożyć w ciągu 3 dni">
    <label>Sposób użycia / przygotowania (walidowany, gdy chroni bezpieczeństwo)</label><input data-k="durability.usage">
    <div class="row"><div><label>Numer partii</label><input data-k="lotWhere" placeholder="np. L + data produkcji, obok daty"></div>
    <div><label style="display:flex;gap:8px;align-items:center;margin-top:30px;color:var(--text)"><input type="checkbox" data-k="lotByDate" style="width:auto"> Data jest numerem partii</label></div></div></div>
  <div class="card"><h2>6. Alergeny „może zawierać” i pochodzenie</h2>
    <label>Może zawierać (tylko z oceny ryzyka linii)</label><div id="kMay" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:4px 10px"></div>
    <label style="display:flex;gap:8px;align-items:center;color:var(--text)"><input type="checkbox" data-k="mayContainRisk" style="width:auto"> Mam ocenę ryzyka zanieczyszczenia krzyżowego (BRCGS 5.3.6)</label>
    <div class="row"><div><label>Kraj pochodzenia (gdy podajesz lub gdy obowiązkowy)</label><input data-k="origin.country"></div><div><label>Składnik podstawowy</label><input data-k="origin.primary"></div><div><label>Jego pochodzenie</label><input data-k="origin.primaryOrigin"></div></div></div>
  <div class="card" id="kI18n" hidden><h2>7. Tłumaczenie automatyczne</h2>
    <p class="muted" style="margin-top:0">Wszystkie dane wpisujesz po polsku. Wbudowany tłumacz przekłada nazwę, składniki, alergeny i opisy na wybrane języki – z oficjalną terminologią rozporządzenia 1169/2011 w danym języku. Nagłówki i formuły prawne kreator wstawia sam.</p>
    <button type="button" class="btn small" id="kTranslate">🌐 Przetłumacz automatycznie</button><div class="muted" id="kTrSt" style="margin-top:8px"></div>
    <details id="kI18nDet" style="margin-top:10px"><summary class="muted">Sprawdź i popraw tłumaczenia</summary><div id="kI18nBody"></div></details>
    <p class="muted">Tłumaczenie przed drukiem sprawdza osoba znająca język i przepisy kraju sprzedaży.</p></div>
  <div class="card" id="kOut"><h2 id="kOutH">Podgląd etykiety</h2><div id="kLangTabs" style="display:flex;gap:6px;flex-wrap:wrap"></div><div id="kPreview"></div><div id="kChecks"></div>
    <div id="kCmode" hidden><label>Tekst Twojego wzoru (z PDF, skanu lub przepisany)</label><textarea id="kPattern" class="mono"></textarea>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn small ghost" id="kFromAn">Wczytaj tekst z analizy (wgraj PDF lub zdjęcie w zakładce Analiza)</button><button type="button" class="btn small" id="kCompare">Porównaj z kartą produktu</button></div><div id="kCmp"></div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
      <button type="button" class="btn small" id="kCheck">✅ Sprawdź prawnie (analiza etykiety)</button>
      <button type="button" class="btn small ghost" id="kPdf">📄 Pakiet danych PDF</button>
      <button type="button" class="btn small ghost" id="kCsv">⬇️ Tabela do Excela</button>
      <button type="button" class="btn small ghost" id="kCopy">📋 Kopiuj tekst</button></div>
    <p class="muted">Za informację na etykiecie odpowiada podmiot z art. 8 rozp. 1169/2011. Kreator przygotowuje treść i sprawdza ją; projekt do druku zatwierdzasz w swojej procedurze (BRCGS 5.2.1).</p></div>
</section>`;
    const f = $("f"); f.parentNode.insertBefore(host, f);
    // Rynki i „może zawierać”
    $("kLangSel").innerHTML = K.LABEL_LANGS.map((l) => `<label style="display:flex;gap:6px;align-items:center;margin:2px 0;color:var(--text)"><input type="checkbox" data-llang="${l}" style="width:auto" ${l === "pl" ? "checked disabled" : ""}> ${esc(K.LANG_NAME[l] || l)}</label>`).join("");
    $("kMarkets").innerHTML = Object.entries(K.EU).sort((a, b) => a[1][0].localeCompare(b[1][0], "pl")).map(([c, [n]]) => `<label style="display:flex;gap:6px;align-items:center;margin:2px 0;color:var(--text)"><input type="checkbox" data-market="${c}" style="width:auto"> ${n}</label>`).join("");
    $("kMay").innerHTML = K.ALLERGENS.map((a) => `<label style="display:flex;gap:6px;align-items:center;margin:2px 0;color:var(--text)"><input type="checkbox" data-may="${a.key}" style="width:auto"> ${esc(a.pl.split(" (")[0])}</label>`).join("");
    bind();
  }

  // ---------- Składniki ----------
  function ingRow(i, n) {
    const al = new Set(i.allergens || []);
    return `<div class="card" style="margin:8px 0;padding:12px" data-ing="${n}">
      <div class="row"><div style="flex:3"><label>Składnik ${n + 1}</label><input data-i="${n}.name" value="${esc(i.name)}" placeholder="np. mięso wieprzowe"></div><div><label>Masa, g</label><input data-i="${n}.mass" value="${esc(i.mass)}" inputmode="decimal"></div></div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:6px">${[["quid", "podaj zawartość % (QUID)"], ["isWater", "woda dodana"], ["isAdditive", "dodatek do żywności"]].map(([k, t]) => `<label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--text)"><input type="checkbox" data-i="${n}.${k}" ${i[k] ? "checked" : ""} style="width:auto"> ${t}</label>`).join("")}<button type="button" class="btn small ghost" data-del="${n}">Usuń</button></div>
      ${i.isAdditive ? `<label>Kategoria funkcjonalna (np. przeciwutleniacz)</label><input data-i="${n}.function" value="${esc(i.function)}">` : ""}
      <label>Składniki złożone (gdy surowiec ma własny skład)</label><input data-i="${n}.compound" value="${esc(i.compound)}" placeholder="np. mąka pszenna, woda, sól">
      <label>Alergeny w tym składniku</label><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:2px 8px">${K.ALLERGENS.map((a) => `<label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--text);font-size:13px"><input type="checkbox" data-ia="${n}" value="${a.key}" ${al.has(a.key) ? "checked" : ""} style="width:auto"> ${esc(a.pl.split(" (")[0])}</label>`).join("")}</div>
      <details style="margin-top:6px"><summary class="muted">Wartość odżywcza surowca na 100 g (ze specyfikacji)</summary><div class="row">${NUT.map(([k, t]) => `<div><label>${t}</label><input data-i="${n}.nutr.${k}" value="${esc(i.nutr?.[k])}" inputmode="decimal"></div>`).join("")}</div></details>
    </div>`;
  }
  function renderIngs() { $("kIngs").innerHTML = card.ingredients.map(ingRow).join(""); }

  function renderI18n() {
    const L = langs().filter((l) => l !== "pl");
    $("kI18n").hidden = !L.length;
    $("kLangs").textContent = `Etykieta w językach: ${langs().map((l) => K.LANG_NAME[l] || l).join(", ")}. Język wymagany w kraju sprzedaży określa art. 15 i przepisy krajowe.`;
    const stale = L.filter((l) => card.tr?.[l] && card.trKey !== srcKey()), none = L.filter((l) => !card.tr?.[l]);
    $("kTrSt").textContent = none.length ? `Do przetłumaczenia: ${none.map((l) => K.LANG_NAME[l]).join(", ")}.` : stale.length ? "Zmieniono dane po polsku – przetłumacz ponownie." : `Przetłumaczono: ${L.map((l) => K.LANG_NAME[l]).join(", ")}.`;
    const T = (l) => card.tr?.[l] || {}, all = card.ingredients;
    $("kI18nBody").innerHTML = L.map((l) => `<details open><summary><b>${esc(K.LANG_NAME[l] || l)}</b>${K.LANGS_WITH_PHRASES.includes(l) ? "" : " <span class='muted'>(nagłówki i formuły też z tłumacza – sprawdź je)</span>"}</summary>
      <label>Nazwa produktu</label><input data-k="namesI18n.${l}" value="${esc(card.namesI18n?.[l] || T(l).name)}" placeholder="${esc(card.name)}">
      ${all.filter((i) => i.name).map((i) => { const n = all.indexOf(i), ti = (T(l).ingredients || [])[all.filter((x) => String(x.name || "").trim()).indexOf(i)] || {}; return `<label>${esc(i.name)}</label><input data-i="${n}.names.${l}" value="${esc(i.names?.[l] || ti.name)}">${i.isAdditive ? `<input data-i="${n}.functions.${l}" value="${esc(i.functions?.[l] || ti.function)}" placeholder="kategoria funkcjonalna: ${esc(i.function)}" style="margin-top:4px">` : ""}${i.compound ? `<input data-i="${n}.compounds.${l}" value="${esc(i.compounds?.[l] || ti.compound)}" placeholder="skład: ${esc(i.compound)}" style="margin-top:4px">` : ""}`; }).join("")}
      <label>Warunki przechowywania</label><input data-k="durability.storages.${l}" value="${esc(card.durability?.storages?.[l] || T(l).storage)}" placeholder="${esc(card.durability?.storage)}">
      <label>Gdzie jest data</label><input data-k="durability.wheres.${l}" value="${esc(card.durability?.wheres?.[l] || T(l).where)}" placeholder="${esc(card.durability?.where)}">
      ${card.durability?.afterOpening ? `<label>Po otwarciu</label><input data-k="durability.afterOpenings.${l}" value="${esc(card.durability?.afterOpenings?.[l] || T(l).afterOpening)}">` : ""}
      ${card.durability?.usage ? `<label>Sposób użycia</label><input data-k="durability.usages.${l}" value="${esc(card.durability?.usages?.[l] || T(l).usage)}">` : ""}</details>`).join("");
  }

  // ---------- Wynik ----------
  const ST = { "brak": ["Brak", "#ff9f43"], "błąd": ["Błąd", "#ff6b6b"], "uwaga": ["Do sprawdzenia", "#e8c66a"], "ok": ["Zgodne", "#3bd6a2"] };
  function render() {
    card.process.azo = String(card.process.azoText || "").split(",").map((s) => s.trim()).filter(Boolean);
    const L = langs(); if (!L.includes(lang)) lang = "pl";
    $("kLangTabs").innerHTML = L.map((l) => `<button type="button" class="btn small ${l === lang ? "" : "ghost"}" data-lang="${l}">${esc(K.LANG_NAME[l] || l)}</button>`).join("");
    const b = K.build(card, lang, { html: true });
    const bl = b.blocks, sz = K.minSizes(card);
    const nut = bl.nutrition ? `<table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:13px"><tr><th colspan="2" style="text-align:left;border-bottom:2px solid #000">${esc(bl.nutrition.head)}</th></tr>${bl.nutrition.rows.map((r) => `<tr><td style="border-bottom:1px solid #999;padding:2px 0;${/^w tym|^davon|^of which|^z toho|^dont/.test(r[0]) ? "padding-left:12px" : ""}">${esc(r[0])}</td><td style="border-bottom:1px solid #999;text-align:right">${esc(r[1])}</td></tr>`).join("")}</table><div style="font-size:11px;color:#555">${esc(bl.nutrition.source)}</div>` : "";
    const para = (s) => (s ? `<p style="margin:6px 0">${s}</p>` : "");
    $("kPreview").innerHTML = mode === "C" ? "" : `<div data-no-i18n style="background:#fff;color:#111;border-radius:12px;padding:16px;margin-top:10px;font:14px/1.45 Arial,sans-serif">
      <div style="font-size:18px;font-weight:800">${esc(bl.name)}</div>${card.brand ? `<div style="color:#555">${esc(card.brand)}</div>` : ""}
      ${para(bl.ingredients)}${para(esc(bl.mayContain))}${(bl.statements || []).map((s) => para(esc(s))).join("")}${para(esc(bl.net))}${para(esc(bl.date))}${para(esc(bl.storage))}${para(esc(bl.usage))}${para(esc(bl.lot))}${para(esc(bl.origin))}${para(esc(bl.operator))}${para(esc(bl.importer))}${nut}</div>
      <div class="muted" style="margin-top:6px">Na projekcie do druku: litera „x” min. ${String(sz.xHeight).replace(".", ",")} mm${sz.digits ? ` · cyfry ilości nominalnej min. ${sz.digits} mm` : ""}${sz.eSign ? " · znak ℮ min. 3 mm" : ""}.</div>
      ${b.missing.length ? `<div class="msg err">Brakuje tłumaczeń: ${esc(b.missing.join(", "))}.</div>` : ""}${b.warn.length ? `<div class="msg err">${b.warn.map(esc).join("<br>")}</div>` : ""}`;
    const C = K.check(card), order = { "błąd": 0, "brak": 1, "uwaga": 2, "ok": 3 };
    C.sort((a, b) => order[a.st] - order[b.st]);
    $("kChecks").innerHTML = `<h3 style="font-size:15px;margin:14px 0 6px">Wymagania UE i rynków (${C.filter((x) => x.st === "błąd" || x.st === "brak").length} do poprawy)</h3><ul style="list-style:none;padding:0;margin:0">${C.map((x) => `<li style="padding:6px 0;border-bottom:1px solid var(--line)"><span style="color:${ST[x.st][1]};font-weight:800">${ST[x.st][0]}</span> ${esc(x.msg)} <span class="muted">(${esc(x.law)})</span></li>`).join("")}</ul>`;
    $("kCmode").hidden = mode !== "C";
    $("kOutH").textContent = mode === "A" ? "Podgląd etykiety" : mode === "B" ? "Dane do etykiety" : "Uzupełnienie wzoru";
    $("kModeHelp").textContent = { A: "Wypełnij kartę produktu – treść etykiety dla każdego rynku i języka powstaje automatycznie. Na końcu sprawdź ją analizą prawną.", B: "Dla grafika, drukarni lub klienta (marka własna, BRCGS 5.2.3): pakiet tekstów obowiązkowych, tabela i wymiary minimalne w PDF lub CSV.", C: "Wgraj swój wzór w zakładce Analiza (PDF z drukarni najlepiej) albo wklej jego tekst – kreator pokaże, czego brakuje, i poda gotowy tekst do wstawienia." }[mode];
    document.querySelectorAll("#kreator [data-mode]").forEach((x) => x.classList.toggle("ghost", x.dataset.mode !== mode));
    document.dispatchEvent(new CustomEvent("jb-kreator-render"));
  }
  let tmr = null; const later = () => { clearTimeout(tmr); tmr = setTimeout(render, 250); };

  // ---------- Zapis ----------
  const cards = () => { try { return JSON.parse(localStorage.getItem(STORE) || "[]"); } catch { return []; } };
  function listCards() { const L = cards(); $("kList").innerHTML = `<option value="">Zapisane karty (${L.length})</option>` + L.map((c) => `<option value="${esc(c.id)}">${esc(c.name || "bez nazwy")}</option>`).join(""); }
  function save() { const L = cards().filter((c) => c.id !== card.id); L.unshift({ ...card, savedAt: new Date().toISOString() }); try { localStorage.setItem(STORE, JSON.stringify(L.slice(0, 100))); $("kSaved").textContent = `Zapisano w tej przeglądarce: ${new Date().toLocaleString(globalThis.JBLang==="en"?"en-GB":"pl-PL")}. Kopię zrób przyciskiem „Eksport JSON”.`; } catch { $("kSaved").textContent = "Nie udało się zapisać w przeglądarce – użyj „Eksport JSON”."; } listCards(); }
  function load(c) { card = { ...blank(), ...c }; if (!card.ingredients?.length) card.ingredients = [{ name: "", mass: "" }]; fill(); }
  function fill() {
    document.querySelectorAll("#kreator [data-k]").forEach((el) => { const v = get(el.dataset.k); if (el.type === "checkbox") el.checked = !!v; else el.value = v ?? ""; });
    document.querySelectorAll("#kreator [data-market]").forEach((el) => (el.checked = card.markets.includes(el.dataset.market)));
    document.querySelectorAll("#kreator [data-may]").forEach((el) => (el.checked = (card.mayContain || []).includes(el.dataset.may)));
    document.querySelectorAll("#kreator [data-llang]").forEach((el) => (el.checked = langs().includes(el.dataset.llang)));
    renderIngs(); renderI18n(); render();
  }
  const download = (name, data, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const slug = () => (card.name || "etykieta").replace(/[^\p{L}\d]+/gu, "_").slice(0, 40);

  // ---------- Pakiet danych PDF / CSV ----------
  function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("Nie udało się wczytać modułu PDF")); document.head.appendChild(s); }); }
  const EN = (d) => (window.JBLang === "en" && window.JBI18n ? window.JBI18n.deep(d) : d);
  async function pdf() {
    if (!window.pdfMake) { await loadScript("https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/pdfmake.min.js"); await loadScript("https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/vfs_fonts.js"); }
    const sz = K.minSizes(card), C = K.check(card), date = new Date().toLocaleDateString(globalThis.JBLang==="en"?"en-GB":"pl-PL");
    const content = [{ text: "DANE DO ETYKIETY · QA SUPPORT", style: "eye" }, { text: card.name || "Produkt", style: "h1" }, { text: `Rynki: ${card.markets.map((c) => K.EU[c][0]).join(", ")} · języki: ${langs().map((l) => K.LANG_NAME[l]).join(", ")} · stan na ${date}`, style: "small" },
      { text: `Wymiary minimalne na projekcie: mała litera „x” ${String(sz.xHeight).replace(".", ",")} mm${sz.digits ? `; cyfry ilości nominalnej ${sz.digits} mm` : ""}${sz.eSign ? "; znak ℮ 3 mm" : ""}; nazwa i ilość netto w jednym polu widzenia.`, margin: [0, 8, 0, 0] }];
    for (const l of langs()) {
      const b = K.build(card, l).blocks;
      content.push({ text: `Treść etykiety – język ${K.LANG_NAME[l]}`, style: "h2" });
      [b.name, b.ingredients, b.mayContain, ...(b.statements || []), b.net, b.date, b.storage, b.usage, b.lot, b.origin, b.operator, b.importer].filter(Boolean).forEach((t) => content.push({ text: t, noI18n: true, margin: [0, 2, 0, 2] }));
      if (b.nutrition) content.push({ noI18n: true, table: { widths: ["*", 120], body: [[{ text: b.nutrition.head, bold: true, colSpan: 2 }, {}], ...b.nutrition.rows.map((r) => [r[0], { text: r[1], alignment: "right" }])] }, layout: "lightHorizontalLines", margin: [0, 6, 0, 0] });
    }
    content.push({ text: "Kontrola wymagań UE i rynków", style: "h2" }, { ul: C.map((x) => `${{ "błąd": "BŁĄD", "brak": "BRAK", "uwaga": "DO SPRAWDZENIA", "ok": "ZGODNE" }[x.st]}: ${x.msg} (${x.law})`), fontSize: 9 });
    content.push({ text: "Alergeny w wykazie składników wyróżniono WIELKIMI LITERAMI – na etykiecie wyróżnij je krojem, stylem lub kolorem tła (art. 21). Wersje obcojęzyczne sprawdza osoba znająca język i przepisy kraju. Za informację na etykiecie odpowiada podmiot z art. 8 rozp. (UE) 1169/2011; projekt do druku zatwierdzasz w swojej procedurze (BRCGS 5.2.1).", style: "small", margin: [0, 12, 0, 0] });
    window.pdfMake.createPdf(EN({ pageSize: "A4", pageMargins: [40, 40, 40, 50], content, defaultStyle: { fontSize: 10 }, styles: { eye: { fontSize: 8, bold: true, color: "#8c1d2c" }, h1: { fontSize: 16, bold: true, margin: [0, 4, 0, 2] }, h2: { fontSize: 12, bold: true, margin: [0, 14, 0, 4] }, small: { fontSize: 8, color: "#555" } }, footer: (p, n) => ({ text: `Przygotowane w QA Support · Jem Bezpiecznie · strona ${p} z ${n}`, fontSize: 7, color: "#777", margin: [40, 10] }) })).download(`Dane_do_etykiety_${slug()}.pdf`);
  }
  function csv() {
    const rows = [["język", "element", "treść"]];
    for (const l of langs()) { const b = K.build(card, l).blocks; [["nazwa", b.name], ["składniki", b.ingredients], ["może zawierać", b.mayContain], ...(b.statements || []).map((s) => ["napis obowiązkowy", s]), ["ilość netto", b.net], ["data", b.date], ["przechowywanie", b.storage], ["sposób użycia", b.usage], ["partia", b.lot], ["pochodzenie", b.origin], ["podmiot", b.operator], ["importer", b.importer], ...(b.nutrition ? b.nutrition.rows.map((r) => [`wartość odżywcza: ${r[0]}`, r[1]]) : [])].filter((r) => r[1]).forEach((r) => rows.push([l, ...r])); }
    download(`Dane_do_etykiety_${slug()}.csv`, "﻿" + rows.map((r, n) => r.map((c, i) => (window.JBLang === "en" && window.JBI18n && (n === 0 || i === 1) ? window.JBI18n.t(c) : c)).map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n"), "text/csv");
  }

  // ---------- Tłumacz (serwer: lib/label-translate.js) ----------
  let busy = false;
  async function translate(L) {
    if (busy || !L.length) return;
    if (!card.name || !card.ingredients.some((i) => i.name)) { $("kTrSt").textContent = "Najpierw wpisz nazwę produktu i składniki."; return; }
    busy = true; const btn = $("kTranslate"); btn.disabled = true; $("kTrSt").textContent = `Tłumaczę na: ${L.map((l) => K.LANG_NAME[l]).join(", ")}…`;
    try {
      const { d } = await window.api({ action: "label_translate", card, langs: L });
      if (!d.ok) throw new Error(d.error || "Tłumacz niedostępny");
      card.tr = { ...(card.tr || {}), ...d.tr }; card.trKey = srcKey();
      $("kTrSt").textContent = `Przetłumaczono: ${Object.keys(d.tr).map((l) => K.LANG_NAME[l]).join(", ")}. Sprawdź tłumaczenia przed drukiem.`;
      renderI18n(); render();
    } catch (e) { $("kTrSt").textContent = `Nie udało się przetłumaczyć: ${e.message || e}`; }
    finally { busy = false; btn.disabled = false; }
  }

  // ---------- Tryb C ----------
  function compare() {
    const res = K.compare($("kPattern").value, K.build(card, lang));
    const miss = res.filter((x) => !x.ok);
    $("kCmp").innerHTML = `<h3 style="font-size:15px;margin:14px 0 6px">${miss.length ? `Do uzupełnienia na wzorze: ${miss.length}` : "Wszystkie elementy z karty produktu są na wzorze"}</h3><p class="muted">Porównanie w języku: ${esc(K.LANG_NAME[lang] || lang)} (zmień przyciskiem języka powyżej).</p><ul style="list-style:none;padding:0;margin:0">${res.map((x, i) => `<li style="padding:6px 0;border-bottom:1px solid var(--line)"><span style="color:${x.ok ? "#3bd6a2" : "#ff9f43"};font-weight:800">${x.ok ? "Jest" : "Brak"}</span> <b>${esc(x.what)}</b>${x.ok ? "" : `<div class="mono" style="margin-top:4px">${esc(x.text)}</div><button type="button" class="btn small ghost" data-copy="${i}" style="margin-top:4px">Kopiuj tekst do wstawienia</button>`}</li>`).join("")}</ul><p class="muted">Porównanie sprawdza obecność elementów. Poprawność ich treści oceni analiza prawna – użyj „Sprawdź prawnie” na tekście wzoru w zakładce Analiza.</p>`;
    $("kCmp").onclick = (e) => { const i = e.target.dataset?.copy; if (i != null) navigator.clipboard?.writeText(res[Number(i)].text).then(() => (e.target.textContent = "Skopiowano")); };
  }

  // ---------- Sprawdzenie prawne (ta sama analiza co w zakładce Analiza) ----------
  function toAnalysis(file) {
    const b = K.build(card, "pl");
    if (String(card.processText || "").trim().length < 40) { alert("Opisz proces technologiczny (min. 40 znaków) w punkcie 4 – analiza prawna go potrzebuje."); return; }
    $("product").value = card.name || ""; $("process").value = card.processText; $("label_text").value = mode === "C" && $("kPattern").value.trim() ? $("kPattern").value : b.text;
    const area = Number(String(card.pack?.areaCm2 || "").replace(",", "."));
    const setSel = (id, v) => { const el = $(id); if (el && [...el.options].some((o) => o.value === v)) el.value = v; };
    setSel("c_rola", card.role); setSel("c_kanal", card.channel); setSel("c_opak", "opakowany");
    setSel("c_pow", !area ? "duza" : area < 10 ? "mini" : area < 25 ? "mala" : area < 80 ? "srednia" : "duza");
    setSel("c_rynek", card.markets.some((c) => c !== "PL") ? "ue" : "pl");
    $("step2").hidden = false; ["label_text", "product", "process"].forEach((id) => $(id).dispatchEvent(new Event("input")));
    tab("an"); $("f").scrollIntoView({ behavior: "smooth" });
    if (file) { // projekt z „Mojego formatu”: analiza czyta tekst z obrazu – tak jak z wgranego projektu z drukarni
      try { const dt = new DataTransfer(); dt.items.add(file); $("file").files = dt.files; $("file").dispatchEvent(new Event("change")); } catch { alert("Nie udało się dołączyć projektu – pobierz PNG i wgraj go w polu zdjęcia."); }
      return;
    }
    if (!$("go").disabled) $("f").requestSubmit(); else alert("Uzupełnij brakujące pola formularza analizy.");
  }

  function tab(t) {
    $("kreator").hidden = t !== "kr"; $("f").hidden = t === "kr";
    document.querySelectorAll("#kTabs [data-tab]").forEach((x) => x.classList.toggle("ghost", x.dataset.tab !== t));
    if (t === "kr") render();
  }

  function bind() {
    const root = $("kreator");
    $("kTabs").addEventListener("click", (e) => { const t = e.target.dataset?.tab; if (t) tab(t); });
    root.addEventListener("input", (e) => {
      const el = e.target;
      if (el.dataset.k) { set(el.dataset.k, el.type === "checkbox" ? el.checked : el.value); if (/^(durability\.(afterOpening|usage)|name)$/.test(el.dataset.k)) renderI18n(); later(); }
      else if (el.dataset.i) { const [n, ...p] = el.dataset.i.split("."); const ing = card.ingredients[Number(n)]; let o = ing; p.slice(0, -1).forEach((k) => (o = o[k] ||= {})); o[p.at(-1)] = el.type === "checkbox" ? el.checked : el.value; if (p[0] === "isAdditive" || (p[0] === "name" && !el.closest("#kI18n")) || p[0] === "compound") { if (p[0] === "isAdditive") renderIngs(); renderI18n(); } later(); }
      else if (el.dataset.ia != null) { const ing = card.ingredients[Number(el.dataset.ia)]; const s = new Set(ing.allergens || []); el.checked ? s.add(el.value) : s.delete(el.value); ing.allergens = [...s]; later(); }
      else if (el.dataset.market) { const s = new Set(card.markets); el.checked ? s.add(el.dataset.market) : s.delete(el.dataset.market); if (!s.size) s.add("PL"); card.markets = [...s];
        if (el.checked) { const ll = new Set(langs()); const need = K.EU[el.dataset.market][1]; if (!need.some((l) => ll.has(l))) ll.add(need[0]); card.labelLangs = [...ll]; document.querySelectorAll("#kreator [data-llang]").forEach((x) => (x.checked = ll.has(x.dataset.llang))); }
        renderI18n(); later(); }
      else if (el.dataset.llang) { const ll = new Set(langs()); el.checked ? ll.add(el.dataset.llang) : ll.delete(el.dataset.llang); card.labelLangs = [...ll]; renderI18n(); later(); }
      else if (el.dataset.may) { const s = new Set(card.mayContain || []); el.checked ? s.add(el.dataset.may) : s.delete(el.dataset.may); card.mayContain = [...s]; later(); }
    });
    root.addEventListener("change", (e) => { if (e.target.type === "checkbox" || e.target.tagName === "SELECT") e.target.dispatchEvent(new Event("input", { bubbles: true })); });
    root.addEventListener("click", (e) => {
      const t = e.target;
      if (t.dataset.mode) { mode = t.dataset.mode; render(); }
      else if (t.dataset.lang) { lang = t.dataset.lang; if (lang !== "pl" && !card.tr?.[lang]) translate([lang]); render(); }
      else if (t.dataset.del != null) { card.ingredients.splice(Number(t.dataset.del), 1); if (!card.ingredients.length) card.ingredients.push({ name: "", mass: "" }); renderIngs(); renderI18n(); render(); }
    });
    $("kAddIng").onclick = () => { card.ingredients.push({ name: "", mass: "" }); renderIngs(); };
    $("kNew").onclick = () => { if (confirm("Zacząć nową kartę? Niezapisane zmiany przepadną.")) load(blank()); };
    $("kSave").onclick = save;
    $("kList").onchange = (e) => { const c = cards().find((x) => x.id === e.target.value); if (c) load(c); };
    $("kExport").onclick = () => download(`Karta_produktu_${slug()}.json`, JSON.stringify(card, null, 2), "application/json");
    $("kImport").onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { load(JSON.parse(await f.text())); } catch { alert("To nie jest plik karty produktu (JSON)."); } };
    $("kPdf").onclick = () => pdf().catch((err) => alert(err.message || err));
    $("kCsv").onclick = csv;
    $("kCopy").onclick = () => navigator.clipboard?.writeText(K.build(card, lang).text).then(() => ($("kCopy").textContent = "📋 Skopiowano"));
    $("kCheck").onclick = toAnalysis;
    $("kFromAn").onclick = () => { $("kPattern").value = $("label_text").value || ""; if (!$("kPattern").value) alert("Najpierw wgraj wzór (PDF lub zdjęcie) w zakładce Analiza – odczytany tekst pojawi się tutaj."); };
    $("kCompare").onclick = compare;
    $("kTranslate").onclick = () => translate(langs().filter((l) => l !== "pl"));
    listCards(); fill();
  }

  window.JBKreatorUI = { card: () => card, langs, toAnalysis, init() { if (!K) return; if (!$("kreator")) mount(); $("kTabs").hidden = false; if (location.hash === "#kreator") tab("kr"); window.JBKreatorFormat?.mount(); } };
})();
