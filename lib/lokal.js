// QA Support „Mój lokal”: zapis na koncie, teczka PDF (od BASIC) i próbny odbiór (od PRO). Autor: MT
import "../public/quality/lokal/dane.js"; // ustawia globalThis.JBLokal
import { getPrinter, inLang } from "./label-pdf.js";
import { reqLang } from "./jezyk.js";
import { getQualityMembership, getQualityProductAccess } from "./db.js";

const L = globalThis.JBLokal;
const KEY = "qa-lokal";
export const WZORY = ["gastro-higiena-personelu", "gastro-mycie", "gastro-dostawy", "gastro-temperatury", "gastro-szkodniki-odpady", "gastro-alergeny", "gastro-haccp", "gastro-karty", "gastro-szkolenie", "gastro-probny-odbior", "gastro-kontrola-sanepidu", "gastro-skarga-zatrucie"];

export const tierOf = (m) => (m && m.status === "active" && (!m.period_end || Date.parse(m.period_end) > Date.now()) ? Number(m.quality_plans?.tier_rank || 0) : 0);

// Próbny odbiór: pytania, które zadaje sobie właściciel przed wizytą inspektora. k = ważne dla bezpieczeństwa.
const R = (r) => `Rozporządzenie 852/2004, załącznik II, rozdział ${r}`;
export const ODBIOR = [
  { id: "o1", g: "Kuchnia", q: "Czy ściany, podłogi i blaty są całe i łatwe do umycia?", p: "Zaklej ubytki, wymień popękane płytki, zabezpiecz gołe drewno.", b: R("II") },
  { id: "o2", g: "Kuchnia", q: "Czy jest osobna umywalka tylko do rąk, z ciepłą wodą, mydłem i ręcznikami?", p: "Oznacz umywalkę i uzupełnij mydło oraz ręczniki jednorazowe.", b: R("I"), k: 1 },
  { id: "o3", g: "Kuchnia", q: "Czy żywność myjesz w innym zlewie niż ręce i naczynia?", p: "Wydziel zlew do żywności. Gdy brakuje miejsca, ustal i opisz sposób mycia między czynnościami.", b: R("I i II") },
  { id: "o4", g: "Kuchnia", q: "Czy wentylacja działa i nie ma pleśni ani skroplin?", p: "Wezwij firmę od wentylacji i usuń przyczynę wilgoci.", b: R("I") },
  { id: "o5", g: "Kuchnia", q: "Czy lampy nad jedzeniem są osłonięte, a okna mają siatki?", p: "Załóż osłony lamp i siatki na otwierane okna.", b: R("II") },
  { id: "o6", g: "Kuchnia", q: "Czy toaleta nie otwiera się prosto na kuchnię?", p: "Potrzebny jest przedsionek lub inne wejście. Skonsultuj układ z sanepidem.", b: R("I"), k: 1 },
  { id: "o7", g: "Żywność", q: "Czy surowe mięso, drób i jajka są oddzielone od gotowych potraw?", p: "Surowe zawsze na najniższej półce, w zamkniętych pojemnikach. Osobne deski i noże.", b: R("IX"), k: 1 },
  { id: "o8", g: "Żywność", q: "Czy każda lodówka ma termometr i trzyma ustaloną temperaturę?", p: "Wstaw termometry i zapisuj temperatury dwa razy dziennie.", b: R("IX"), k: 1 },
  { id: "o9", g: "Żywność", q: "Czy otwarte i przygotowane produkty mają datę?", p: "Naklej etykiety: nazwa, data przygotowania, data zużycia.", b: R("IX") },
  { id: "o10", g: "Żywność", q: "Czy nie ma produktów po terminie?", p: "Przejrzyj lodówki, zamrażarki i magazyn. Produkty po terminie wyrzuć i zapisz.", b: "Rozporządzenie 1169/2011, art. 24", k: 1 },
  { id: "o11", g: "Żywność", q: "Czy rozmrażasz w lodówce, a nie na blacie?", p: "Zaplanuj rozmrażanie dzień wcześniej, w pojemniku na odciek.", b: R("IX"), k: 1 },
  { id: "o12", g: "Żywność", q: "Czy masz termometr do mierzenia temperatury w środku potrawy?", p: "Kup termometr z sondą i dezynfekuj go po każdym użyciu.", b: "Rozporządzenie 852/2004, art. 5 (HACCP)" },
  { id: "o13", g: "Żywność", q: "Czy wiesz, od kogo jest każdy produkt?", p: "Zbieraj faktury i dokumenty dostaw w jednym miejscu.", b: "Rozporządzenie 178/2002, art. 18" },
  { id: "o14", g: "Czystość", q: "Czy środki czystości stoją z dala od jedzenia?", p: "Przenieś chemię do osobnej, oznaczonej szafki.", b: R("I"), k: 1 },
  { id: "o15", g: "Czystość", q: "Czy masz plan mycia: co, czym, jak często i kto?", p: "Uzupełnij wzór „Mycie i dezynfekcja” i powieś go w kuchni.", b: "Rozporządzenie 852/2004, art. 5" },
  { id: "o16", g: "Czystość", q: "Czy kosze mają pokrywy i są opróżniane na bieżąco?", p: "Kup zamykane kosze i wpisz ich opróżnianie do planu dnia.", b: R("VI") },
  { id: "o17", g: "Czystość", q: "Czy nie ma śladów szkodników, a szczeliny są zamknięte?", p: "Uszczelnij otwory, podpisz umowę z firmą lub ustaw własny monitoring.", b: R("IX"), k: 1 },
  { id: "o18", g: "Ludzie", q: "Czy każdy, kto dotyka jedzenia, ma ważne orzeczenie lekarskie?", p: "Bez orzeczenia nie dopuszczaj do pracy z żywnością. Kopie trzymaj w lokalu.", b: "Ustawa o bezpieczeństwie żywności, art. 59", k: 1 },
  { id: "o19", g: "Ludzie", q: "Czy pracownicy mają czystą odzież roboczą i osobne miejsce na prywatne rzeczy?", p: "Wydziel szafkę lub wieszak poza kuchnią.", b: R("VIII i I") },
  { id: "o20", g: "Ludzie", q: "Czy pracownicy przeszli szkolenie z higieny i masz ich podpisy?", p: "Przeprowadź instruktaż i zbierz podpisy.", b: R("XII") },
  { id: "o21", g: "Papiery", q: "Czy gość może sprawdzić alergeny na piśmie?", p: "Dodaj alergeny do menu albo wywieś tabelę w widocznym miejscu.", b: "Rozporządzenie 1169/2011, art. 44", k: 1 },
  { id: "o22", g: "Papiery", q: "Czy instrukcje higieny i HACCP opisują Twoją kuchnię?", p: "Usuń z wzorów to, czego nie robisz, i wpisz własne urządzenia.", b: "Rozporządzenie 852/2004, art. 5" },
  { id: "o23", g: "Papiery", q: "Czy karty temperatur, mycia i dostaw są wypełniane na bieżąco?", p: "Zacznij kilka dni przed odbiorem. Nie uzupełniaj kart wstecz.", b: "Rozporządzenie 852/2004, art. 5 ust. 2" },
  { id: "o24", g: "Papiery", q: "Czy umowy na lokal, odpady oraz protokół wentylacji są pod ręką?", p: "Ułóż je w teczce na odbiór.", b: "Lista okazywana na kontroli, zwykle według powiatu" }
];

export const lokalCheck = () => ({ wzory: WZORY.length, pytania: ODBIOR.length, kroki: L.kroki({ typ: "kawiarnia" }).length, pdf: Boolean(getPrinter()) });

async function rest(req, method, path, body, prefer) {
  const base = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const auth = String(req.headers?.authorization || "");
  if (!base || !key || !/^Bearer\s+\S+/i.test(auth)) return null;
  const r = await fetch(`${base}/rest/v1/${path}`, { method, headers: { apikey: key, authorization: auth, "content-type": "application/json", ...(prefer ? { prefer } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error("Nie udało się połączyć z zapisem na koncie.");
  return r.status === 204 || r.status === 201 ? true : r.json();
}

const fmt = (d) => d.toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "long", year: "numeric" });

/** PDF „Teczka na odbiór”: dane, lista dokumentów, kroki i zdjęcia (tylko w tym żądaniu, bez zapisu). */
export function teczkaPdf(stan, zdjecia = [], teraz = new Date(), lang = "pl") {
  const s = L.czysc(stan), dok = L.dokumenty(s.a), kroki = L.kroki(s.a);
  const st = { mam: "Mam", nie: "Brak", nd: "Nie dotyczy" };
  const kolor = { mam: "#0a6b4d", nie: "#a3261c", nd: "#5b6875" };
  const licz = dok.filter((d) => s.dok[d.id] !== "nd"), ma = licz.filter((d) => s.dok[d.id] === "mam").length;
  const head = (t) => ({ text: t, bold: true, fillColor: "#e8f3ef", color: "#0d2b22", margin: [0, 3, 0, 3] });
  const def = {
    pageSize: "A4", pageMargins: [42, 46, 42, 50], info: { title: "Teczka na odbiór", author: "Jem Bezpiecznie" },
    defaultStyle: { font: "Roboto", fontSize: 10.5, lineHeight: 1.25, color: "#1d2733" },
    footer: (p, n) => ({ columns: [{ text: "Teczka na odbiór · QA Support, Jem Bezpiecznie", color: "#5b6875", fontSize: 8.5 }, { text: `${p} z ${n}`, alignment: "right", color: "#5b6875", fontSize: 8.5 }], margin: [42, 16, 42, 0] }),
    content: [
      { text: "Teczka na odbiór", fontSize: 24, bold: true, color: "#0a6b4d" },
      { text: s.a.nazwa || "[nazwa lokalu]", fontSize: 15, margin: [0, 2, 0, 10] },
      { table: { widths: [130, "*"], body: [["Rodzaj działalności", L.TYPY[s.a.typ] || "[do uzupełnienia]"], ["Miejscowość", s.a.miasto || "[do uzupełnienia]"], ["Planowane otwarcie", s.a.data ? L.data(L.dzien(s.a.data, 0)) : "[do uzupełnienia]"], ["Rodzaj wniosku", L.wniosekNazwa(s.a)], ["Teczka z dnia", fmt(teraz)]].map(([a, b]) => [{ text: a, color: "#5b6875" }, { text: b, bold: true }]) }, layout: "lightHorizontalLines" },
      { text: `Dokumenty: ${ma} z ${licz.length} gotowych`, fontSize: 15, bold: true, margin: [0, 18, 0, 6] },
      { table: { headerRows: 1, dontBreakRows: true, widths: ["*", 118, 74], body: [[head("Dokument"), head("Skąd wymóg"), head("Stan")], ...dok.map((d) => [{ stack: [{ text: d.t, bold: true }, { text: d.s, color: "#5b6875", fontSize: 9.5 }] }, L.JAK[d.jak], { text: st[s.dok[d.id]] || "Nie zaznaczono", bold: true, color: kolor[s.dok[d.id]] || "#7a5a00" }])] }, layout: "lightHorizontalLines" },
      { text: "Kroki do otwarcia", fontSize: 15, bold: true, margin: [0, 18, 0, 6] },
      { ol: kroki.map((k) => ({ text: [{ text: k.t, bold: true }, s.kroki[k.id] ? "  zrobione" : k.dni != null && s.a.data ? `  ${k.dni ? "najlepiej do " : ""}${L.data(L.dzien(s.a.data, k.dni))}${k.ust ? `, najpóźniej ${L.data(L.dzien(s.a.data, k.ust))}` : ""}` : ""], margin: [0, 0, 0, 3] })) },
      { text: "Listy dokumentów różnią się między powiatami. Potwierdź swoją w powiatowym sanepidzie. Teczka porządkuje dokumenty i nie zastępuje decyzji ani porady prawnej.", color: "#5b6875", fontSize: 9.5, margin: [0, 14, 0, 0] },
      ...zdjecia.map((z) => ({ stack: [{ text: z.t, bold: true, fontSize: 13, margin: [0, 0, 0, 8] }, { image: z.img, fit: [510, 680] }], pageBreak: "before" }))
    ]
  };
  const doc = getPrinter().createPdfKitDocument(inLang(def, lang));
  return new Promise((ok, no) => { const c = []; doc.on("data", (x) => c.push(x)); doc.on("end", () => ok(Buffer.concat(c))); doc.on("error", no); doc.end(); });
}

export function zdjeciaZ(input) {
  return (Array.isArray(input) ? input : []).slice(0, 10)
    .filter((z) => L.DOK[z?.id] && !L.DOK[z.id].prywatne && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(String(z.img || "")) && z.img.length < 1500000)
    .map((z) => ({ t: L.DOK[z.id].t, img: z.img }));
}

export async function lokalHandler(req, res, { userId, link }) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });
  const action = String(req.body?.action || "get"), lang = reqLang(req);
  if (action === "get") {
    const rows = await rest(req, "GET", `jb_user_data?key=eq.${KEY}&select=value,user_id`);
    return res.status(200).json({ ok: true, stan: Array.isArray(rows) && rows[0]?.value ? L.czysc(rows[0].value) : null });
  }
  if (action === "save") {
    const uid = String(req._qaAuthUser || "");
    if (!uid) return res.status(200).json({ ok: true, saved: false });
    await rest(req, "POST", "jb_user_data?on_conflict=user_id,key", { user_id: uid, key: KEY, value: L.czysc(req.body?.stan), updated_at: new Date().toISOString() }, "resolution=merge-duplicates,return=minimal");
    return res.status(200).json({ ok: true, saved: true });
  }
  const tier = tierOf(await getQualityMembership(userId));
  if (action === "wzory") {
    const rows = await Promise.all(WZORY.map((slug) => getQualityProductAccess(userId, slug).catch(() => null)));
    return res.status(200).json({ ok: true, tier, wzory: rows.map((x, i) => x?.product ? { slug: WZORY[i], name: (lang === "en" && x.product.name_en) || x.product.name_pl, tier: Number(x.product.minimum_tier_rank || 1), unlocked: Boolean(x.unlocked), url: x.unlocked ? link(userId, WZORY[i], lang) : null } : null).filter(Boolean) });
  }
  if (action === "probny") {
    if (tier < 2) return res.status(402).json({ ok: false, code: "plan", plan: "PRO", tier, error: "Próbny odbiór jest dostępny od pakietu PRO." });
    return res.status(200).json({ ok: true, tier, pytania: ODBIOR });
  }
  if (action === "teczka") {
    if (tier < 1) return res.status(402).json({ ok: false, code: "plan", plan: "BASIC", tier, error: "Teczka PDF jest dostępna od pakietu BASIC." });
    const pdf = await teczkaPdf(req.body?.stan, zdjeciaZ(req.body?.zdjecia), new Date(), lang);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${lang === "en" ? "Inspection-folder" : "Teczka-na-odbior"}.pdf"`);
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(200).send(pdf);
  }
  return res.status(400).json({ ok: false, error: "Nieznana akcja" });
}
