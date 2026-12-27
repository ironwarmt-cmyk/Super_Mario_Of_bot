// Raport analizy etykiety – widok na stronie i PDF „Przeanalizowane przez Jem Bezpiecznie”.
// Układ według procedury JB-PR-ETY-01 i wzorcowej opinii prawno-regulacyjnej. PDF powstaje na urządzeniu użytkownika
// (zdjęcie etykiety nie opuszcza przeglądarki). Autor: MT
(function (G) {
  const C = { navy: "#0d1b2a", maroon: "#8c1d2c", text: "#1d2733", muted: "#5b6875", line: "#d9dee4", soft: "#f3f5f7",
    krytyczna: "#c0392b", srednia: "#d9822b", weryfikacja: "#b8932a", zgodne: "#2e7d4f", none: "#9aa5b1" };
  const CLS = { krytyczna: "Niezgodność krytyczna", srednia: "Uchybienie średnie", weryfikacja: "Do weryfikacji", zgodne: "Zgodne" };
  const WYN = { TAK: "TAK", NIE: "NIE", WER: "WER", ND: "ND" };
  const WCOL = { TAK: C.zgodne, NIE: C.krytyczna, WER: C.weryfikacja, ND: C.none };
  const esc = (s) => String(s ?? "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
  const pl = (d) => new Date(d).toLocaleDateString(globalThis.JBLang==="en"?"en-GB":"pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });
  const plt = (d) => new Date(d).toLocaleString(globalThis.JBLang==="en"?"en-GB":"pl-PL", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const cut = (s) => String(s || "").replace(/\s*Do zrobienia:\s*/, " → ");

  // ---------- Widok na stronie ----------
  function html(r) {
    const bar = (a) => `<div class="rp-row"><span>${esc(a.t)}</span><div class="rp-bar"><i style="width:${a.pct ?? 0}%;background:${C[a.worst] || C.none}"></i></div><b style="color:${C[a.worst] || C.none}">${a.pct == null ? "—" : a.pct + "%"}</b></div>`;
    const karta = r.karta.map((k) => `<tr><td>${k.n}</td><td>${esc(k.t)}<div class="muted">${esc(k.ustalenie)}</div></td><td>${esc(k.waga)}</td><td><b style="color:${WCOL[k.wynik]}">${k.wynik}</b>${k.items.length ? `<div class="muted">uwagi ${k.items.join(", ")}</div>` : ""}</td></tr>`).join("");
    const capa = r.capa.map((c) => `<tr><td><b style="color:${C[c.cls]}">${esc(c.prio)}</b></td><td>${esc(c.obszar)}</td><td>${esc(c.dzialanie)}</td><td>${esc(c.dowod)}</td></tr>`).join("");
    const nut = r.nutrition.length ? `<h3>Ocena żywieniowa (100 g)</h3><table class="rp-t"><tr><th>Składnik</th><th>W 100 g</th><th>W opakowaniu</th><th>% RWS</th></tr>${r.nutrition.map((n) => `<tr><td>${esc(n.n)}</td><td>${esc(n.v100)}</td><td>${esc(n.pack)}</td><td>${n.rws == null ? "—" : String(n.rws).replace(".", ",") + "%"}</td></tr>`).join("")}</table>` : "";
    return `<div class="rp">
      <div class="rp-meta"><b>Raport ${esc(r.number)}</b> · ${plt(r.date)} · ${esc(r.engine)}</div>
      <h3>1. Zgodność w 6 obszarach</h3>${r.areas.map(bar).join("")}
      <div class="rp-cnt">${["krytyczna", "srednia", "weryfikacja", "zgodne"].map((k) => `<span style="border-color:${C[k]};color:${C[k]}">${CLS[k]}: <b>${r.counts[k]}</b></span>`).join("")}</div>
      <h3>Karta kontrolna – 15 kryteriów procedury</h3><table class="rp-t"><tr><th>Lp.</th><th>Kryterium i ustalenie</th><th>Waga</th><th>Wynik</th></tr>${karta}</table>
      <p class="rp-dec">Decyzja: <b>${esc(r.verdict.decision)}</b></p>
      ${nut}
      <h3>Plan działań korygujących (CAPA)</h3><table class="rp-t"><tr><th>Priorytet</th><th>Obszar</th><th>Działanie</th><th>Dowód zamknięcia</th></tr>${capa || '<tr><td colspan="4">Brak działań.</td></tr>'}</table>
    </div>`;
  }

  // ---------- PDF (pdfmake) ----------
  const H = (t, extra = {}) => ({ text: t, style: "h2", ...extra });
  const P = (t, extra = {}) => ({ text: t, style: "p", ...extra });
  const tbl = (widths, body, opt = {}) => ({ table: { headerRows: 1, widths, body, dontBreakRows: true }, layout: { hLineColor: () => C.line, vLineColor: () => C.line, hLineWidth: () => 0.6, vLineWidth: () => 0.6, fillColor: (i) => (i === 0 ? C.navy : i % 2 === 0 ? C.soft : null), paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 4, paddingBottom: () => 4 }, ...opt });
  const th = (t) => ({ text: t, color: "#fff", bold: true, fontSize: 8 });

  function areaBars(areas) {
    const W = 250, rows = [];
    for (const a of areas) {
      const w = Math.max(2, ((a.pct ?? 0) / 100) * W), col = C[a.worst] || C.none;
      rows.push({ columns: [{ text: a.t, width: 175, fontSize: 8.5, bold: true, margin: [0, 1, 0, 0] },
        { width: W + 4, canvas: [{ type: "rect", x: 0, y: 2, w: W, h: 9, r: 2, color: "#e9edf1" }, { type: "rect", x: 0, y: 2, w, h: 9, r: 2, color: col }] },
        { text: `${a.pct == null ? "—" : a.pct + "%"} · ${a.worst ? CLS[a.worst].replace("Niezgodność ", "").replace("Uchybienie ", "") : "brak ustaleń"}`, fontSize: 8.5, bold: true, color: col }], columnGap: 6, margin: [0, 2, 0, 2] });
    }
    return rows;
  }
  function donut(counts, total) {
    const keys = ["krytyczna", "srednia", "weryfikacja", "zgodne"], R = 42, r0 = 26, cx = 50, cy = 50;
    let a0 = -Math.PI / 2, paths = "";
    for (const k of keys) {
      const v = counts[k]; if (!v) continue;
      const a1 = a0 + (v / total) * Math.PI * 2 - (v === total ? 0.0001 : 0), large = a1 - a0 > Math.PI ? 1 : 0;
      const p = (r, a) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
      paths += `<path d="M${p(R, a0)} A${R} ${R} 0 ${large} 1 ${p(R, a1)} L${p(r0, a1)} A${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z" fill="${C[k]}"/>`;
      a0 = a1;
    }
    return `<svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${paths}<text x="50" y="52" text-anchor="middle" font-size="16" font-weight="bold" fill="${C.text}">${total}</text><text x="50" y="63" text-anchor="middle" font-size="7" fill="${C.muted}">ustaleń</text></svg>`;
  }
  function nutBars(r) {
    const pick = r.nutrition.filter((n) => n.rws != null && n.rws > 0).slice(0, 6), W = 120, mx = Math.max(50, ...pick.map((n) => n.rws));
    return pick.map((n) => ({ columns: [{ text: `${n.n.replace("w tym kwasy tłuszczowe nasycone", "Kw. nasycone").replace("Wartość energetyczna", "Energia")} (${n.v100.split(" / ")[0]})`, width: 105, fontSize: 7.5 },
      { width: W + 2, canvas: [{ type: "rect", x: 0, y: 1, w: W, h: 7, color: "#e9edf1" }, { type: "rect", x: 0, y: 1, w: Math.max(1.5, (n.rws / mx) * W), h: 7, color: /Białko|Błonnik/.test(n.n) ? C.navy : n.rws >= 30 ? C.krytyczna : n.rws >= 15 ? C.srednia : C.zgodne }] },
      { text: String(n.rws).replace(".", ",") + "%", fontSize: 7.5, bold: true, width: 32 }], columnGap: 4, margin: [0, 1.5, 0, 1.5] }));
  }

  function docDefinition(r, opt = {}) {
    const m = r.meta || {}, V = r.verdict, crit = r.findings.filter((f) => f.cls === "krytyczna"), med = r.findings.filter((f) => f.cls === "srednia"), ver = r.findings.filter((f) => f.cls === "weryfikacja"), ok = r.findings.filter((f) => f.cls === "zgodne");
    const L = Object.fromEntries(r.laws.map((l) => [l.id, l]));
    const vcol = V.key === "stop" ? C.krytyczna : V.key === "popraw" ? C.srednia : V.key === "weryfikacja" ? C.weryfikacja : C.zgodne;
    const tag = (f) => ({ text: ` [${f.n}] `, bold: true, color: C[f.cls] });
    const findingBlock = (f, i, pre) => {
      const l = L[f.law] || {};
      return { stack: [
        { text: [{ text: `${pre}${i + 1}. `, bold: true }, { text: `${l.act || f.law}, ${l.art || ""}`, bold: true }, tag(f)], style: "h3" },
        f.frag ? { text: [{ text: "Fragment etykiety: ", color: C.muted }, { text: `„${f.frag}”`, italics: true }], style: "p" } : { text: "Element nie został znaleziony na etykiecie.", style: "p", color: C.muted },
        P(cut(f.msg)),
        l.req ? { text: [{ text: "Wymaganie: ", bold: true }, l.req], style: "small" } : null,
        f.cls !== "zgodne" && l.risk?.length ? { text: [{ text: "Ryzyko przy kontroli: ", bold: true, color: C.krytyczna }, l.risk.map((x) => x.split(":")[0]).join("; ") + "."], style: "small" } : null,
        { text: `Źródło ustalenia: ${f.src === "Bielik" ? "Bielik" : "reguła kontrolna Jem Bezpiecznie"}`, style: "tiny" },
      ].filter(Boolean), margin: [0, 2, 0, 6], unbreakable: true };
    };
    const shortList = (arr) => ({ ul: arr.map((f) => ({ text: [tag(f), f.frag ? { text: `„${f.frag}” – `, italics: true } : "", cut(f.msg), { text: ` (${(L[f.law]?.act || f.law).replace("Rozp. (UE) 1169/2011", "rozp. 1169/2011")}, ${L[f.law]?.art || ""})`, color: C.muted }], style: "p", margin: [0, 0, 0, 3] })), margin: [0, 0, 0, 6] });

    const E = r.energy;
    const energyBlock = E ? { stack: [
      { text: "Weryfikacja wartości energetycznej według zał. XIV rozp. 1169/2011", style: "h3" },
      tbl(["*", 60, 70, 70], [[th("Składnik"), th("g / 100 g"), th("kJ"), th("kcal")], ...E.rows.map((x) => [x.n, String(x.g).replace(".", ","), String(x.kj).replace(".", ","), String(x.kcal).replace(".", ",")]),
        [{ text: `Suma ${E.withFibre ? "(z błonnikiem)" : "(bez błonnika – nie zadeklarowano)"}`, bold: true }, "", { text: String(E.kjExact).replace(".", ","), bold: true }, { text: String(E.kcalExact).replace(".", ","), bold: true }],
        [{ text: "Na etykiecie", bold: true }, "", String(E.declaredKj ?? "—"), String(E.declaredKcal ?? "—")]]),
      { text: "Współczynniki: białko i węglowodany 17 kJ / 4 kcal, tłuszcz 37 kJ / 9 kcal, błonnik 8 kJ / 2 kcal, poliole 10 kJ / 2,4 kcal, alkohol 29 kJ / 7 kcal, kwasy organiczne 13 kJ / 3 kcal.", style: "tiny", margin: [0, 3, 0, 8] },
    ] } : null;

    const content = [
      { text: "OPINIA PRAWNO-REGULACYJNA · AUDYT ETYKIETY ŚRODKA SPOŻYWCZEGO", style: "kicker" },
      { text: r.title, style: "h1" },
      { text: [`Badany wyrób: „${m.name || r.product}”`, m.net ? ` · Masa netto: ${m.net}` : "", m.lot ? ` · Nr partii: ${m.lot}` : "", m.owal ? ` · Owal wet.: ${m.owal}` : "", " · Werdykt: ", { text: V.label, bold: true, color: vcol }], style: "meta" },
      { table: { widths: ["*", 150], body: [[
        { stack: [{ text: "PRZEANALIZOWANE PRZEZ JEM BEZPIECZNIE", bold: true, color: C.navy, fontSize: 10, characterSpacing: 0.6 }, { text: `Raport nr ${r.number} · ${plt(r.date)} · stan prawny na dzień ${pl(r.date)}${r.labelVersion ? ` · wersja etykiety: ${r.labelVersion}` : ""}`, fontSize: 8, color: C.muted, margin: [0, 2, 0, 0] }, { text: `Analiza: ${r.engine}. Procedura: ${r.procedure.code} (${r.procedure.version}).`, fontSize: 8, color: C.muted }], margin: [6, 5, 6, 5] },
        { stack: [{ text: V.key === "stop" ? "STOP GATE" : V.key === "popraw" ? "KOREKTA" : "WERYFIKACJA", bold: true, color: "#fff", fontSize: 11, alignment: "center" }, { text: V.decision, color: "#fff", fontSize: 7.5, alignment: "center", margin: [0, 2, 0, 0] }], fillColor: vcol, margin: [4, 7, 4, 5] }]] }, layout: { hLineColor: () => C.line, vLineColor: () => C.line, hLineWidth: () => 0.8, vLineWidth: () => 0.8 }, margin: [0, 4, 0, 10] },

      H("1. Wizualizacja zgodności formalno-prawnej w 6 obszarach regulacyjnych"),
      ...areaBars(r.areas),
      { text: r.method, style: "tiny", margin: [0, 3, 0, 10] },

      H(`2. Struktura ustaleń audytowych (${r.total}) i profil żywieniowy (100 g)`),
      { columns: [
        { width: 230, stack: [{ text: `Rozkład ${r.total} ustaleń`, style: "h3" }, { columns: [{ svg: donut(r.counts, Math.max(1, r.total)), width: 100 }, { width: "*", stack: ["krytyczna", "srednia", "weryfikacja", "zgodne"].map((k) => ({ columns: [{ width: 9, canvas: [{ type: "rect", x: 0, y: 2, w: 7, h: 7, r: 1.5, color: C[k] }] }, { width: "*", text: [{ text: `${CLS[k]}: ${r.counts[k]}`, bold: true }, { text: ` · ${Math.round((r.counts[k] / Math.max(1, r.total)) * 1000) / 10}%`.replace(".", ","), color: C.muted }], fontSize: 8 }], columnGap: 3, margin: [0, 6, 0, 0] })) }] }] },
        { width: "*", stack: r.nutrition.length ? [{ text: "Profil żywieniowy (100 g · % RWS)", style: "h3" }, ...nutBars(r), { text: "RWS – referencyjne wartości spożycia dla osoby dorosłej (zał. XIII cz. B rozp. 1169/2011).", style: "tiny", margin: [0, 3, 0, 0] }] : [{ text: "Brak deklaracji wartości odżywczej w odczytanym tekście.", style: "p", color: C.muted }] },
      ], columnGap: 14 },

      H("3. Werdykt końcowy audytu i kluczowe ryzyka", { pageBreak: "before" }),
      { table: { widths: ["*"], body: [[{ stack: [
        { text: [{ text: `REKOMENDACJA — ${V.label}: `, bold: true, color: vcol }, V.text], style: "p" },
        r.risks.length ? { text: "Główne podstawy potencjalnych sankcji:", bold: true, style: "p", margin: [0, 4, 0, 2] } : null,
        r.risks.length ? { ol: r.risks.map((x) => ({ text: x, style: "p" })) } : null,
        r.counts.krytyczna > r.risks.length ? { text: `Pozostałe niezgodności krytyczne (${r.counts.krytyczna - r.risks.length}) opisano w rozdziale 3.`, style: "small", color: C.muted } : null,
        { text: `Stwierdzono ${r.counts.krytyczna} niezgodności krytycznych, ${r.counts.srednia} uchybień średnich i ${r.counts.weryfikacja} punktów do weryfikacji; ${r.counts.zgodne} elementów jest zgodnych.${r.bodies.length ? ` Organy nadzoru właściwe dla ustaleń: ${r.bodies.join("; ")}.` : ""}`, style: "p", margin: [0, 4, 0, 0] },
      ].filter(Boolean), margin: [8, 6, 8, 6] }]] }, layout: { hLineColor: () => vcol, vLineColor: () => vcol, hLineWidth: (i) => (i === 0 ? 2 : 0.6), vLineWidth: (i) => (i === 0 ? 3 : 0.6), fillColor: () => "#fbf3f2" }, margin: [0, 0, 0, 12] },

      H("Rozdział 1. Przedmiot opinii, materiał badawczy i podstawy prawne"),
      P(`Opinia zawiera analizę formalno-prawną i regulacyjną oznakowania produktu „${m.name || r.product}” z perspektywy podmiotu odpowiedzialnego za informację na etykiecie (art. 8 rozp. 1169/2011, art. 17 rozp. 178/2002). Kontekst sprzedaży: ${r.ctxText}.`),
      r.process ? P(`Opis procesu technologicznego podany przez producenta: ${r.process}`) : null,
      { text: "1.1. Dane identyfikacyjne z badanej etykiety (stan zastany)", style: "h3" },
      tbl([130, "*"], [[th("Atrybut etykiety"), th("Treść odczytana z etykiety")],
        ["Nazwa", m.name || (r.product ? `${r.product} (nazwa podana przy zleceniu – nie odczytano jej ze zdjęcia)` : "—")], ["Masa netto / partia / kod", [m.net && `Masa netto: ${m.net}`, m.lot && `Nr partii: ${m.lot}`, m.ean && `Kod: ${m.ean}`].filter(Boolean).join(" · ") || "—"],
        ["Daty i pochodzenie", [m.production && `Data produkcji: ${m.production}`, m.frozen && `Zamrożono dnia: ${m.frozen}`, m.bestBefore, m.origin && `Kraj pochodzenia: ${m.origin}`].filter(Boolean).join(" · ") || "—"],
        ["Znak identyfikacyjny", m.owal || "—"], ["Podmiot odpowiedzialny", m.firm || "—"]]),
      { text: "1.2. Wykaz aktów prawnych objętych badaniem", style: "h3", margin: [0, 8, 0, 3] },
      { ul: r.acts.map((a) => ({ text: a, style: "p" })) },

      opt.figure ? { stack: [H("Ryc. 1. Materiał badawczy – badana etykieta"), { image: opt.figure, fit: [515, 640], alignment: "center", margin: [0, 2, 0, 6] }, { text: opt.figureArrows ? "Numerowane oznaczenia odpowiadają pozycjom ustaleń w rozdziałach 3 i 4 (kolor: czerwony – niezgodność, pomarańczowy – brak lub uchybienie, żółty – do weryfikacji, zielony – zgodne)." : "Zdjęcie etykiety przesłane do analizy. Numery ustaleń w rozdziałach 3 i 4 odnoszą się do fragmentów tekstu etykiety.", style: "caption" }], pageBreak: "before" } : null,
      H("Rozdział 2. Matryca zgodności etykiety (karta kontrolna – 15 kryteriów)", { pageBreak: "before" }),
      tbl([20, 120, 95, 52, "*"], [[th("Lp."), th("Obszar kontroli"), th("Podstawa prawna"), th("Wynik"), th("Syntetyczne ustalenie")],
        ...r.karta.map((k) => [String(k.n), { text: k.t, bold: true, fontSize: 7.5 }, { text: k.podstawa.join("; ") || "—", fontSize: 7 }, { text: [{ text: k.wynik, bold: true, color: WCOL[k.wynik] }, k.worst && k.wynik === "NIE" ? { text: `\n${CLS[k.worst]}`, fontSize: 6.5, color: C[k.worst] } : ""], fontSize: 8 }, { text: [k.ustalenie, k.items.length ? { text: ` [uwagi: ${k.items.join(", ")}]`, color: C.muted } : ""], fontSize: 7.5 }])]),

      H("Rozdział 3. Szczegółowa analiza prawna niezgodności krytycznych", { pageBreak: "before" }),
      crit.length ? null : P("Nie stwierdzono niezgodności krytycznych w odczytanym tekście etykiety."),
      ...crit.map((f, i) => findingBlock(f, i, "§ 3.")),
      crit.some((f) => /^(FIC-3[0-4]|KE-ZAOKR|FIC-7)$/.test(f.law)) || r.findings.some((f) => f.law === "FIC-31") ? energyBlock : null,

      H("Rozdział 4. Uchybienia średnie, punkty do weryfikacji oraz elementy zgodne"),
      { text: "§ 4.1. Uchybienia średnie (do korekty przed drukiem)", style: "h3" }, med.length ? shortList(med) : P("Brak."),
      { text: "§ 4.2. Punkty do obowiązkowej weryfikacji (dokumentacja zakładu, proof 1:1)", style: "h3" }, ver.length ? shortList(ver) : P("Brak."),
      { text: "§ 4.3. Elementy zweryfikowane pozytywnie", style: "h3" }, ok.length ? shortList(ok) : P("Brak."),

      r.nutrition.length ? H("Rozdział 5. Ocena żywieniowa składu") : null,
      r.nutrition.length ? P("Ocena informacyjna, oparta na deklaracji z etykiety; nie stanowi porady żywieniowej. Wartości niespójne ze składem oznaczono w rozdziale 3.") : null,
      r.nutrition.length ? tbl(["*", 80, 85, 55, 120], [[th("Składnik odżywczy"), th("W 100 g"), th(r.netG ? `W opakowaniu (${r.meta.net})` : "W opakowaniu"), th("% RWS (100 g)"), th("Uwagi")],
        ...r.nutrition.map((n) => [n.n, n.v100, n.pack, n.rws == null ? "—" : String(n.rws).replace(".", ",") + "%", { text: n.flag || (n.rws >= 30 && !/Białko|Błonnik/.test(n.n) ? "wysoki udział w RWS" : ""), color: n.flag ? C.krytyczna : C.muted, fontSize: 7.5 }])]) : null,
      r.nutrition.length ? { text: "RWS dla osoby dorosłej: 8400 kJ / 2000 kcal; tłuszcz 70 g; kwasy nasycone 20 g; węglowodany 260 g; cukry 90 g; białko 50 g; sól 6 g.", style: "tiny", margin: [0, 3, 0, 8] } : null,
      r.nutrition.length && !crit.some((f) => /^(FIC-3[0-4]|KE-ZAOKR|FIC-7)$/.test(f.law)) ? energyBlock : null,

      H("Rozdział 6. Ryzyko regulacyjne i plan działań korygujących (CAPA)"),
      P(`Wprowadzenie do obrotu partii z badaną etykietą wiąże się z ekspozycją nadzorczą${r.bodies.length ? `: ${r.bodies.join("; ")}` : ""}. Działania uporządkowano według priorytetu.`),
      r.capa.length ? tbl([62, 85, "*", 120], [[th("Priorytet"), th("Obszar CAPA"), th("Wymagane działanie korygujące"), th("Dowód zamknięcia")], ...r.capa.map((c) => [{ text: c.prio, bold: true, color: C[c.cls], fontSize: 7.5 }, { text: c.obszar, fontSize: 7.5 }, { text: c.dzialanie, fontSize: 7.5 }, { text: c.dowod, fontSize: 7.5 }])]) : P("Brak działań korygujących."),

      H("Załącznik A. Karta kontrolna analizy etykiety przed drukiem", { pageBreak: "before" }),
      tbl([130, "*"], [[th("Dane identyfikacyjne"), th("")], ["Nazwa produktu", m.name || r.product || "—"], ["Indeks / EAN", m.ean || "—"], ["Kategoria / przepis sektorowy", r.product || "—"], ["Wersja projektu / data", `${r.number} / ${pl(r.date)}`]]),
      { text: " ", fontSize: 4 },
      tbl([20, "*", 58, 42, 60], [[th("Lp."), th("Kryterium kontrolne"), th("Waga"), th("Wynik"), th("Nr uwag")], ...r.karta.map((k) => [String(k.n), { text: k.t, fontSize: 7.5 }, { text: k.waga, fontSize: 7.5 }, { text: k.wynik, bold: true, color: WCOL[k.wynik] }, { text: k.items.join(", ") || "—", fontSize: 7.5 }])]),
      { text: [{ text: "Decyzja końcowa: ", bold: true }, { text: V.decision, bold: true, color: vcol }, { text: "  (zatwierdzenie do druku tylko, gdy wszystkie punkty KRYTYCZNE mają wynik TAK lub ND; WER – do potwierdzenia na proofie 1:1 i w dokumentacji zakładu).", color: C.muted }], style: "p", margin: [0, 6, 0, 10] },
      { columns: ["Dział Technologii (R&D)", "Dział Jakości / HACCP", "Weryfikacja prawno-regulacyjna"].map((t) => ({ stack: [{ text: t, bold: true, fontSize: 8 }, { text: "\n\nData i podpis: ____________________", fontSize: 8, color: C.muted }] })), columnGap: 10, margin: [0, 4, 0, 12] },

      { text: "Załącznik B. Przepisy powołane w raporcie", style: "h3" },
      { ul: r.laws.map((l) => ({ text: [{ text: `${l.act}, ${l.art}`, bold: true }, ` – ${l.req} `, { text: "(tekst aktu)", link: l.url, color: "#1f5fa8" }], style: "small", margin: [0, 0, 0, 2] })) },
      { text: "Ograniczenia analizy", style: "h3", margin: [0, 8, 0, 2] }, { text: r.limits, style: "small" },
      { text: "Raport przygotowany automatycznie w module Analiza etykiety QA Support (Jem Bezpiecznie). Ostateczną decyzję o zatwierdzeniu etykiety podejmuje podmiot odpowiedzialny.", style: "tiny", margin: [0, 6, 0, 0] },
    ].filter(Boolean);

    return {
      pageSize: "A4", pageMargins: [40, 52, 40, 46],
      info: { title: `${r.title} – ${r.number}`, author: "Jem Bezpiecznie", subject: "Raport analizy etykiety – Przeanalizowane przez Jem Bezpiecznie", creator: "QA Support · Jem Bezpiecznie" },
      header: (page) => (page === 1 ? null : { columns: [{ text: "RAPORT ANALIZY ETYKIETY · AUDYT FORMALNO-PRAWNY", fontSize: 7, bold: true, color: C.maroon, characterSpacing: 0.5 }, { text: "Jem Bezpiecznie", fontSize: 7.5, bold: true, color: C.navy, alignment: "right" }], margin: [40, 22, 40, 0] }),
      footer: (page, pages) => ({ stack: [{ canvas: [{ type: "line", x1: 40, y1: 0, x2: 555, y2: 0, lineWidth: 0.5, lineColor: C.line }] }, { columns: [{ text: `Przeanalizowane przez Jem Bezpiecznie · ${r.number} · ${(m.name || r.product || "").slice(0, 60)}`, fontSize: 7, color: C.muted }, { text: `Strona ${page} z ${pages}`, fontSize: 7, color: C.muted, alignment: "right", width: 70 }], margin: [40, 5, 40, 0] }] }),
      content,
      defaultStyle: { font: "Roboto", fontSize: 9, color: C.text, lineHeight: 1.18 },
      styles: {
        kicker: { fontSize: 7.5, bold: true, color: C.maroon, characterSpacing: 0.8, margin: [0, 0, 0, 4] },
        h1: { fontSize: 18, bold: true, color: C.navy, margin: [0, 0, 0, 4] },
        meta: { fontSize: 8, color: C.muted, margin: [0, 0, 0, 4] },
        h2: { fontSize: 12, bold: true, color: C.navy, margin: [0, 10, 0, 6] },
        h3: { fontSize: 9.5, bold: true, color: C.navy, margin: [0, 6, 0, 3] },
        p: { fontSize: 9, margin: [0, 0, 0, 3] }, small: { fontSize: 8, color: C.text, margin: [0, 0, 0, 2] },
        tiny: { fontSize: 7, color: C.muted }, caption: { fontSize: 7.5, italics: true, color: C.muted, alignment: "center", margin: [0, 0, 0, 8] },
      },
    };
  }

  function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("Nie udało się wczytać modułu PDF")); document.head.appendChild(s); }); }
  async function svgToPng(svgText) {
    const blob = new Blob([svgText], { type: "image/svg+xml" }), url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      const k = Math.min(2, 3000 / img.width), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext("2d"); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      try { g.filter = "contrast(1.12) saturate(1.05) brightness(1.03)"; } catch {}
      g.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.93);
    } catch { return null; } finally { URL.revokeObjectURL(url); }
  }
  async function enhancePhoto(src) {
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d");
      try { g.filter = "contrast(1.12) saturate(1.05) brightness(1.03)"; } catch {}
      g.drawImage(img, 0, 0); return c.toDataURL("image/jpeg", 0.93);
    } catch { return src; }
  }
  async function pdf(r, { svg, photo } = {}) {
    if (!G.pdfMake) { await loadScript("https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/pdfmake.min.js"); await loadScript("https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/vfs_fonts.js"); }
    const figure = svg ? await svgToPng(svg) : photo ? await enhancePhoto(photo) : null;
    const name = `Raport_etykiety_${(r.product || r.meta?.name || "produkt").replace(/[^\p{L}\d]+/gu, "_").slice(0, 40)}_${r.number}.pdf`;
    G.pdfMake.createPdf(G.JBLang === "en" && G.JBI18n ? G.JBI18n.deep(docDefinition(r, { figure, figureArrows: !!svg })) : docDefinition(r, { figure, figureArrows: !!svg })).download(name);
  }
  G.JBReport = { html, pdf, docDefinition };
})(typeof window !== "undefined" ? window : globalThis);
