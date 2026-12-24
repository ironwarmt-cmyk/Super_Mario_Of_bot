// Raport analizy etykiety według procedury Jem Bezpiecznie („Uniwersalna procedura, instrukcja robocza i katalog
// przepisów – analiza etykiet żywności”) i wzorcowej opinii prawno-regulacyjnej. Ten sam układ dla każdej analizy:
// metryka → wizualizacja 6 obszarów → struktura ustaleń i profil żywieniowy → werdykt i ryzyka → rozdz. 1 przedmiot i
// dane z etykiety → rozdz. 2 matryca zgodności (karta 15 punktów) → rozdz. 3 niezgodności krytyczne → rozdz. 4 uchybienia
// średnie, do weryfikacji i elementy zgodne → rozdz. 5 ocena żywieniowa → rozdz. 6 ryzyko i CAPA → zał. A karta kontrolna.
// Autor: MT
import { LAW_BY_ID, extractMeta, parseNutrition, energyCheck, cleanCtx, ctxText, ocrQuality } from "./label-law.js";

export const PROCEDURE = { code: "JB-PR-ETY-01", version: "2026.2", name: "Uniwersalna procedura analizy etykiet żywności (Jem Bezpiecznie)" };

// Karta kontrolna – 15 kryteriów z Załącznika 1 procedury (waga z procedury).
export const KARTA = [
  { n: 1, waga: "KRYTYCZNY", t: "Kwalifikacja kategorii żywności i właściwych przepisów sektorowych", law: ["PL-ZNAK", "PL-1574", "SUP-6", "FIC-Z8-4"] },
  { n: 2, waga: "KRYTYCZNY", t: "Dane obowiązkowe z art. 9 ust. 1 i zał. III, język polski, pole widzenia (art. 13 ust. 5)", law: ["FIC-9", "FIC-9H", "FIC-8", "FIC-9-2", "FIC-15", "UJH-6", "FIC-13-5", "FIC-16-2", "FIC-8-7", "FIC-44", "FIC-28", "FIC-Z3-1", "FIC-Z3-2", "FIC-Z3-4"] },
  { n: 3, waga: "KRYTYCZNY", t: "Nazwa zgodna z przepisami, bez kodów wewnętrznych, ze stanem fizycznym (zał. VI) i z poszanowaniem nazw chronionych", law: ["FIC-17", "FIC-Z6A1", "FIC-Z6A2", "FIC-Z6A3", "FIC-Z6A4", "FIC-Z6A6", "FIC-Z6A7"] },
  { n: 4, waga: "KRYTYCZNY", t: "Wykaz składników w kolejności malejącej, składniki złożone, pochodzenie olejów, QUID (zał. VIII)", law: ["FIC-18", "FIC-Z7A", "FIC-Z7E", "FIC-19", "FIC-22"] },
  { n: 5, waga: "KRYTYCZNY", t: "Dodatki (E), aromaty, enzymy, nowa żywność i GMO zgodne z przepisami i oznaczone kategorią funkcjonalną", law: ["FIC-Z7C", "ADD-24", "ADD-1333", "GMO-13", "PL-GMO"] },
  { n: 6, waga: "KRYTYCZNY", t: "Alergeny z zał. II wyróżnione w składzie; w „może zawierać” nazwy ustawowe poparte analizą ryzyka", law: ["FIC-21", "FIC-Z2", "FIC-36", "GFL-19"] },
  { n: 7, waga: "KRYTYCZNY", t: "Wartość odżywcza: tabela, 7 pozycji z liczbami, zaokrąglenia KE, energia wg zał. XIV", law: ["FIC-30", "FIC-31", "FIC-32", "FIC-33", "FIC-34", "FIC-Z5", "FIC-Z5-18", "KE-ZAOKR"] },
  { n: 8, waga: "KRYTYCZNY", t: "Formuła daty trwałości, data zamrożenia (jeśli dotyczy) i numer partii", law: ["FIC-24", "FIC-Z10-1", "FIC-Z3-6", "FIC-Z10-3", "UE-PARTIA"] },
  { n: 9, waga: "KRYTYCZNY", t: "Warunki przechowywania (także po otwarciu / rozmrożeniu) zgodne z limitami prawnymi i zwalidowane; instrukcja użycia", law: ["FIC-25", "FIC-27", "H853-T", "PL-MROZ"] },
  { n: 10, waga: "ŚREDNI", t: "Kraj pochodzenia zgodny z przepisami sektorowymi i rozp. (UE) 2018/775", law: ["FIC-26", "UE-775"] },
  { n: 11, waga: "KRYTYCZNY", t: "Znaki szczególne: owal weterynaryjny, eko, kaucja, ChNP/ChOG, kieliszek i widelec, PPWR", law: ["H853-OWAL"] },
  { n: 12, waga: "KRYTYCZNY", t: "Oświadczenia żywieniowe i zdrowotne, „bezglutenowy”, grafika i hasła (art. 7, bez greenwashingu)", law: ["NHC-8", "NHC-10", "GLU-828", "FIC-7"] },
  { n: 13, waga: "KRYTYCZNY", t: "Proof 1:1 – wysokość litery „x” ≥ 1,2 mm (≥ 0,9 mm poniżej 80 cm²) we wszystkich danych obowiązkowych", law: ["FIC-13-1", "FIC-13-2"], proof: true },
  { n: 14, waga: "KRYTYCZNY", t: "Proof 1:1 – wysokość cyfr ilości nominalnej (2/3/4/6 mm), znak „℮” ≥ 3 mm, masa po odsączeniu", law: ["FIC-23", "PL-PACZ", "TP-CYFRY"], proof: true },
  { n: 15, waga: "ŚREDNI", t: "Poprawność językowa i interpunkcyjna, spacje przed jednostkami SI, kod EAN, karta e-commerce (art. 14)", law: ["RED", "FIC-14", "GFL-17"] },
];
const KARTA_OF = {}; KARTA.forEach((k) => k.law.forEach((id) => { KARTA_OF[id] = k.n; }));

// Sześć obszarów wizualizacji (pkt 1 raportu).
export const AREAS = [
  { key: "A", t: "Nazwa, stan i kwalifikacja", karta: [1, 3] },
  { key: "B", t: "Składniki i dodatki", karta: [4, 5] },
  { key: "C", t: "Alergeny i „może zawierać”", karta: [6] },
  { key: "D", t: "Wartość odżywcza i oświadczenia", karta: [7, 12] },
  { key: "E", t: "Daty, przechowywanie i użycie", karta: [8, 9] },
  { key: "F", t: "Dane formalne, pochodzenie, znaki, czytelność", karta: [2, 10, 11, 13, 14, 15] },
];

export const CLS = { krytyczna: "Niezgodność krytyczna", srednia: "Uchybienie średnie", weryfikacja: "Do weryfikacji", zgodne: "Zgodne" };
const RANK = { krytyczna: 0, srednia: 1, weryfikacja: 2, zgodne: 3 };
// Punktacja do wykresu obszarów (metoda opisana w raporcie): zgodne 1, do weryfikacji 0,5, średnie 0,25, krytyczne 0.
const SCORE = { zgodne: 1, weryfikacja: 0.5, srednia: 0.25, krytyczna: 0 };

/** Klasyfikacja jednej uwagi: wymuszona przez regułę (sev) albo z wagi punktu karty. */
export function classify(f) {
  if (f.st === "ok") return "zgodne";
  if (f.sev === "krytyczna") return "krytyczna";
  if (f.sev === "średnia" || f.sev === "srednia") return "srednia";
  if (f.st === "uwaga") return "weryfikacja";
  const k = KARTA.find((x) => x.n === (KARTA_OF[f.law] || 2));
  return k?.waga === "KRYTYCZNY" ? "krytyczna" : "srednia";
}

const RWS = { energia_kj: 8400, energia_kcal: 2000, tluszcz: 70, nasycone: 20, weglowodany: 260, cukry: 90, bialko: 50, sol: 6 };
const fmt = (v, d = 1) => (v == null ? "—" : Number(v).toLocaleString("pl-PL", { minimumFractionDigits: 0, maximumFractionDigits: d }));
const short = (s, n = 220) => { const x = String(s || "").replace(/\s+/g, " ").trim(); return x.length > n ? x.slice(0, n - 1).replace(/\s\S*$/, "") + "…" : x; };
const actionOf = (msg) => { const m = String(msg || "").match(/Do zrobienia:\s*(.+)$/); return m ? m[1] : ""; };

/**
 * Buduje raport z wyniku analizy.
 * @param {{findings:Array, text:string, product:string, process:string, ctx:object, date?:string, jobId?:string, engine?:string, bielikParts?:number, bielikTotal?:number}} a
 */
export function buildReport(a) {
  const text = String(a.text || ""), product = String(a.product || "").trim();
  const meta = extractMeta(text, product);
  const F = (a.findings || []).map((f) => ({ ...f, cls: classify(f), karta: KARTA_OF[f.law] || 2 }));
  const date = a.date ? new Date(a.date) : new Date();
  const ymd = date.toISOString().slice(0, 10).replace(/-/g, "");
  const number = `JB-ETY-${ymd}-${String(a.jobId || "").replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase() || "000000"}`;
  const counts = { krytyczna: 0, srednia: 0, weryfikacja: 0, zgodne: 0 };
  F.forEach((f) => counts[f.cls]++);

  // Karta kontrolna
  const karta = KARTA.map((k) => {
    const items = F.filter((f) => f.karta === k.n);
    const worst = items.reduce((w, f) => (RANK[f.cls] < RANK[w] ? f.cls : w), "zgodne");
    let wynik;
    if (items.some((f) => f.cls === "krytyczna" || f.cls === "srednia")) wynik = "NIE";
    else if (k.proof || items.some((f) => f.cls === "weryfikacja")) wynik = "WER";
    else if (items.length) wynik = "TAK";
    else wynik = k.n === 10 || k.n === 11 || k.n === 12 ? "ND" : "WER";
    const laws = [...new Set(items.map((f) => f.law))].map((id) => LAW_BY_ID[id]).filter(Boolean);
    return { n: k.n, waga: k.waga, t: k.t, wynik, worst: items.length ? worst : null, items: items.map((f) => f.n), podstawa: laws.map((l) => `${l.act.replace(/^Rozp\. \(UE\) 1169\/2011$/, "1169/2011")} ${l.art}`).slice(0, 4), ustalenie: items.filter((f) => f.cls !== "zgodne").map((f) => short(f.msg.replace(/\s*Do zrobienia:.*$/, ""), 170)).slice(0, 3).join(" ") || (items.length ? short(items[0].msg, 170) : k.proof ? "Wymaga pomiaru na wydruku próbnym 1:1 – nie da się ocenić ze zdjęcia." : "Nie stwierdzono elementów do oceny w tym punkcie.") };
  });
  // STOP GATE tylko przy niezgodności krytycznej w punkcie krytycznym; same uchybienia średnie = korekta przed drukiem.
  const stop = karta.some((k) => k.waga === "KRYTYCZNY" && k.wynik === "NIE" && k.worst === "krytyczna");
  const ocr = a.ocr || ocrQuality(text, a.ocrConf ?? null);
  const anyNie = karta.some((k) => k.wynik === "NIE"), anyWer = karta.some((k) => k.wynik === "WER");
  const verdict = stop ? { key: "stop", label: "NIEZGODNA — WYMAGANA KOREKTA", decision: "WSTRZYMANO — WYMAGANA KOREKTA (CAPA)", text: "Co najmniej jeden punkt krytyczny karty kontrolnej ma wynik „NIE”. Zgodnie z zasadą bezwzględnego wstrzymania (STOP GATE) nie zlecaj druku i nie zwalniaj partii do obrotu przed korektą." }
    : anyNie ? { key: "popraw", label: "WARUNKOWO ZGODNA — KOREKTA PRZED DRUKIEM", decision: "WSTRZYMANO — WYMAGANA KOREKTA (CAPA)", text: "Brak niezgodności krytycznych, ale są uchybienia do poprawienia przed drukiem." }
    : ocr.level === "nieczytelna" ? null
    : { key: anyWer ? "weryfikacja" : "ok", label: anyWer ? "ZGODNA W ZAKRESIE OCENIANYM — WYMAGANA WERYFIKACJA" : "ZGODNA", decision: anyWer ? "DO ZATWIERDZENIA PO WERYFIKACJI PROOFU 1:1" : "ZATWIERDZONO DO DRUKU", text: anyWer ? "W tekście nie stwierdzono niezgodności. Przed drukiem zweryfikuj punkty oznaczone „WER” (m.in. pomiar czcionki i cyfr na proofie 1:1)." : "Wszystkie punkty karty mają wynik „TAK” lub „ND”." };
  let V = verdict;
  if (ocr.level === "nieczytelna") V = { key: "weryfikacja", label: "NIE OCENIONO — NIECZYTELNY ODCZYT ETYKIETY", decision: "POPRAW ODCZYT TEKSTU I PONÓW ANALIZĘ", text: "Tekst odczytany ze zdjęcia jest w dużej części zniekształcony, więc ustalenia mogą wynikać z błędów odczytu, a nie z etykiety. Popraw tekst w polu „Tekst etykiety” albo wyślij ostrzejsze zdjęcie i ponów analizę." };
  else if (ocr.level === "słaba" && V) V = { ...V, text: `${V.text} Uwaga: odczyt zdjęcia był słaby – braki i błędy zależne od odczytu oznaczono jako „do weryfikacji”; potwierdź je na etykiecie.` };

  // Obszary
  const areas = AREAS.map((ar) => {
    const items = F.filter((f) => ar.karta.includes(f.karta));
    const pct = items.length ? Math.round((items.reduce((s, f) => s + SCORE[f.cls], 0) / items.length) * 100) : null;
    const worst = items.reduce((w, f) => (RANK[f.cls] < RANK[w] ? f.cls : w), "zgodne");
    return { key: ar.key, t: ar.t, pct, worst: items.length ? worst : null, n: items.length };
  }).sort((x, y) => (x.pct ?? 101) - (y.pct ?? 101));

  // Wartość odżywcza
  const N = parseNutrition(text);
  const E = energyCheck(N);
  const netG = (() => { const m = meta.net.match(/(\d+(?:[.,]\d+)?)\s?(kg|g|ml|l)/i); if (!m) return null; return Number(m[1].replace(",", ".")) * ({ kg: 1000, g: 1, l: 1000, ml: 1 }[m[2].toLowerCase()] || 1); })();
  const nutrition = N ? [
    ["Wartość energetyczna", N.energia_kj ? `${fmt(N.energia_kj.v, 0)} kJ / ${fmt(N.energia_kcal?.v, 0)} kcal` : "—", N.energia_kcal ? N.energia_kcal.v / RWS.energia_kcal : null, N.energia_kcal?.v, "kcal"],
    ["Tłuszcz", N.tluszcz, RWS.tluszcz], ["w tym kwasy tłuszczowe nasycone", N.nasycone, RWS.nasycone],
    ["Węglowodany", N.weglowodany, RWS.weglowodany], ["w tym cukry", N.cukry, RWS.cukry],
    ...(N.blonnik ? [["Błonnik", N.blonnik, null]] : []), ["Białko", N.bialko, RWS.bialko], ["Sól", N.sol, RWS.sol],
  ].map((r) => {
    if (r[0] === "Wartość energetyczna") return { n: r[0], v100: r[1], pack: netG && N.energia_kcal ? `${fmt((N.energia_kj?.v || 0) * netG / 100, 0)} kJ / ${fmt(N.energia_kcal.v * netG / 100, 0)} kcal` : "—", rws: r[2] != null ? Math.round(r[2] * 1000) / 10 : null };
    const x = r[1]; if (!x) return { n: r[0], v100: "brak", pack: "—", rws: null, flag: "brak pozycji" };
    if (x.dash) return { n: r[0], v100: "„-g” (błąd)", pack: "brak danych", rws: null, flag: "wymagana wartość liczbowa" };
    return { n: r[0], v100: `${x.lt ? "<" : ""}${fmt(x.v, 2)} g`, pack: netG ? `${fmt(x.v * netG / 100, 2)} g` : "—", rws: r[2] ? Math.round((x.v / r[2]) * 1000) / 10 : null };
  }) : [];

  // Ryzyka i CAPA
  const crit = F.filter((f) => f.cls === "krytyczna"), med = F.filter((f) => f.cls === "srednia"), ver = F.filter((f) => f.cls === "weryfikacja");
  const bodies = new Set();
  [...crit, ...med].forEach((f) => (LAW_BY_ID[f.law]?.risk || []).forEach((r) => { const b = r.split(" – ")[0].split(" (")[0].trim(); if (!/^Art\./.test(b)) bodies.add(b); }));
  const sentence = (m) => { const x = String(m || "").replace(/\s*Do zrobienia:.*$/, "").replace(/\s+/g, " ").trim(); const prot = x.replace(/\b(kat|pkt|ust|art|zał|rozp|lit|np|tj|ok|cz|wyk|del|szt|max|min|m\.in)\./gi, "$1§"); const parts = prot.split(/(?<=[.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ„(])/).map((p) => p.replace(/§/g, ".") + " "); let o = ""; for (const p of parts) { if ((o + p).length > 300 && o) break; o += p; } return o.trim(); };
  const risks = crit.slice(0, 5).map((f) => sentence(f.msg));
  const PRIO = { krytyczna: "I · Natychmiast", srednia: "II · Przed drukiem", weryfikacja: "III · Weryfikacja / redakcja" };
  const capa = [];
  for (const k of KARTA) {
    for (const cls of ["krytyczna", "srednia", "weryfikacja"]) {
      const items = F.filter((f) => f.karta === k.n && f.cls === cls);
      if (!items.length) continue;
      const proofs = [...new Set(items.map((f) => LAW_BY_ID[f.law]?.proof).filter(Boolean))];
      capa.push({ prio: PRIO[cls], cls, obszar: k.t.split(/[,(]/)[0].trim(), dzialanie: items.map((f) => `[${f.n}] ${short(actionOf(f.msg) || f.msg, 200)}`).join(" "), dowod: proofs.join(" ") || "Poprawiony projekt etykiety zatwierdzony w karcie kontrolnej." });
    }
  }
  capa.sort((x, y) => RANK[x.cls] - RANK[y.cls]);

  const lawsUsed = [...new Set(F.map((f) => f.law))].map((id) => LAW_BY_ID[id]).filter(Boolean);
  const actsUsed = [...new Set(lawsUsed.map((l) => l.act))];
  const tot = a.bielikTotal || 3, bp = a.bielikParts || 0, cp = a.cloudParts || 0;
  const engine = [bp ? (bp === tot ? "Bielik (pełna analiza)" : `Bielik (${bp} z ${tot} części)`) : "", cp ? (cp === tot ? "model AI w chmurze ze źródłami prawnymi i naukowymi (pełna analiza)" : `model AI w chmurze (${cp} z ${tot} części)`) : ""].filter(Boolean).concat("reguły kontrolne Jem Bezpiecznie").join(" + ") + (!bp && !cp ? " (modele AI niedostępne)" : "");
  const ctx = cleanCtx(a.ctx);

  return {
    v: 1, number, labelVersion: String(a.labelVersion || "").trim().slice(0, 80), date: date.toISOString(), procedure: PROCEDURE, engine, ctx, ctxText: ctxText(ctx),
    title: `Audyt formalno-prawny etykiety: ${short(meta.name || product || "produkt", 90)}`,
    product, process: String(a.process || ""), meta: { ...meta, productionDate: undefined, frozenDate: undefined },
    verdict: V, ocr, counts, total: F.length, areas, karta,
    risks, bodies: [...bodies].slice(0, 4),
    findings: F.map((f) => ({ n: f.n, frag: f.frag, st: f.st, cls: f.cls, karta: f.karta, msg: f.msg, law: f.law, src: f.src })),
    nutrition, energy: E, netG,
    capa, laws: lawsUsed.map((l) => ({ id: l.id, act: l.act, art: l.art, req: l.req, url: l.url, proof: l.proof, risk: l.risk })), acts: actsUsed,
    limits: (ocr.level !== "dobra" ? `Jakość odczytu zdjęcia: ${ocr.level} (dokładnie odczytano ${ocr.exact} z ${ocr.fuzzy} kluczowych zwrotów). ` : "") + "Ocena na podstawie tekstu etykiety odczytanego ze zdjęcia lub skanu oraz opisu procesu podanego przez użytkownika. Wysokości czcionki i cyfr, pogrubienia, pola widzenia, kontrastu i kodu kreskowego nie da się zmierzyć ze zdjęcia – oznaczono je „WER” do sprawdzenia na wydruku próbnym 1:1. Kwestie wymagające dokumentacji zakładowej (receptura, specyfikacje, badania przechowalnicze, HACCP) oznaczono jako punkty do weryfikacji. Raport nie zastępuje decyzji organu urzędowej kontroli żywności.",
    method: "Wynik obszaru = średnia punktów ustaleń w obszarze: zgodne 100%, do weryfikacji 50%, uchybienie średnie 25%, niezgodność krytyczna 0%.",
  };
}
