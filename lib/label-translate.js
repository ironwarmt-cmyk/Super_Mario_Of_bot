// Tłumacz etykiet dla kreatora QA Support (03.12.2026). Autor: MT
// Użytkownik wpisuje kartę produktu po polsku; serwer tłumaczy treść produktu (nazwa, składniki, składniki złożone,
// kategorie dodatków, przechowywanie, sposób użycia, pochodzenie, alergeny „może zawierać”) na wybrane języki.
// Terminologia: oficjalne wersje językowe rozp. (UE) 1169/2011 (zał. II alergeny, zał. XV wartość odżywcza),
// rozp. (WE) 1333/2008 (kategorie funkcjonalne dodatków); dla rosyjskiego – terminologia TR TS 022/2011.
import { aiText } from "./ai-call.js";

const LANGS = { en: "angielski", de: "niemiecki", cs: "czeski", sk: "słowacki", fr: "francuski", ru: "rosyjski", uk: "ukraiński", lt: "litewski", lv: "łotewski", et: "estoński", hu: "węgierski", ro: "rumuński", bg: "bułgarski", hr: "chorwacki", sl: "słoweński", it: "włoski", es: "hiszpański", pt: "portugalski", nl: "niderlandzki", da: "duński", sv: "szwedzki", fi: "fiński", el: "grecki", mt: "maltański" };
// Nagłówki i formuły prawne – te języki ma kreator wbudowane; dla pozostałych tłumacz dostarcza je sam.
const BUILTIN = new Set(["pl", "en", "de", "cs", "sk", "fr", "ru"]);
const PHRASE_KEYS = { ing: "Składniki", may: "Może zawierać", bb: "Najlepiej spożyć przed", bbe: "Najlepiej spożyć przed końcem", ub: "Należy spożyć do", store: "Przechowywać", net: "Masa netto", vol: "Objętość netto", drained: "Masa netto po odsączeniu", nut: "Wartość odżywcza w 100 g", nutml: "Wartość odżywcza w 100 ml", energy: "Wartość energetyczna", fat: "Tłuszcz", sat: "w tym kwasy tłuszczowe nasycone", carb: "Węglowodany", sugar: "w tym cukry", fibre: "Błonnik", protein: "Białko", salt: "Sól", op: "Producent", imp: "Importer", lot: "Partia", origin: "Kraj pochodzenia", map: "Pakowano w atmosferze ochronnej.", sweet: "Zawiera substancję słodzącą.", sweets: "Zawiera substancje słodzące.", sugsweet: "Zawiera cukier i substancję słodzącą.", aspart: "Zawiera źródło fenyloalaniny.", polyol: "Nadmierne spożycie może mieć efekty przeczyszczające.", caffeine: "Wysoka zawartość kofeiny. Nie zaleca się spożywania przez dzieci i kobiety w ciąży lub karmiące piersią.", azo: "może mieć szkodliwy wpływ na aktywność i skupienie uwagi u dzieci", thawed: "rozmrożony", deep: "produkt głęboko mrożony", refreeze: "Nie zamrażać ponownie po rozmrożeniu.", frozenOn: "Zamrożono dnia", water: "woda", useBy: "Sposób użycia", afterOpen: "Po otwarciu", lotByDate: "Data jest jednocześnie numerem partii.", dateWhere: "data na opakowaniu" };

const clip = (s, n) => String(s ?? "").slice(0, n);

/** Treść do tłumaczenia z karty (tylko pola tekstowe, bez mas i liczb). */
function source(card) {
  return {
    name: clip(card.name, 200),
    ingredients: (card.ingredients || []).filter((i) => String(i.name || "").trim()).slice(0, 40).map((i) => ({ name: clip(i.name, 120), compound: clip(i.compound, 400), function: i.isAdditive ? clip(i.function, 80) : "", allergens: (i.allergens || []).slice(0, 14) })),
    storage: clip(card.durability?.storage, 200), where: clip(card.durability?.where, 120), afterOpening: clip(card.durability?.afterOpening, 200), usage: clip(card.durability?.usage, 400),
    lot: clip(card.lotWhere, 120), originCountry: clip(card.origin?.country, 80), primary: clip(card.origin?.primary, 80), primaryOrigin: clip(card.origin?.primaryOrigin, 80),
    mayContain: (card.mayContain || []).slice(0, 14),
  };
}

const ALLERGEN_KEYS = "gluten, skorupiaki, jaja, ryby, orzeszki_ziemne, soja, mleko, orzechy, seler, gorczyca, sezam, siarczyny, lubin, mieczaki";

/** Tłumaczy kartę na podane języki. Zwraca { ok, tr: { <lang>: {...} }, model? }. */
export async function translateCard(card, langs, { timeoutMs = 50000 } = {}) {
  const L = [...new Set((langs || []).map(String))].filter((l) => LANGS[l]).slice(0, 6);
  if (!L.length) return { ok: false, error: "Wybierz języki etykiety inne niż polski." };
  const src = source(card);
  if (!src.name || !src.ingredients.length) return { ok: false, error: "Wpisz nazwę produktu i składniki – wtedy przetłumaczę etykietę." };
  const needPhrases = L.filter((l) => !BUILTIN.has(l));
  const instructions = `Jesteś tłumaczem etykiet żywności z wieloletnią praktyką w dziale jakości. Tłumaczysz z polskiego dokładnie, bez dodawania i pomijania informacji.
Zasady:
- Używaj oficjalnej terminologii z wersji językowej danego kraju: rozp. (UE) 1169/2011 (nazwy alergenów z zał. II, nazwy składników odżywczych z zał. XV), rozp. (WE) 1333/2008 (nazwy kategorii funkcjonalnych dodatków, np. „substancja spulchniająca”), rozp. (UE) 2018/775. Dla rosyjskiego – terminologia TR TS 022/2011.
- Nazwy produktów i składników tłumacz jako nazwy zwyczajowe w kraju docelowym (np. „mąka pszenna” → „wheat flour”, „pšeničná mouka”), nie dosłownie.
- W polach compound (składniki złożone) otocz podwójnymi gwiazdkami **...** każde słowo oznaczające alergen z zał. II (np. **soi**, **milk**, **sóji**), aby można je było wyróżnić.
- Nie tłumacz marek, nazw firm, adresów ani liczb. Zachowaj jednostki i liczby bez zmian.
- Odpowiadasz wyłącznie poprawnym JSON, bez komentarzy.`;
  const input = `Języki docelowe: ${L.map((l) => `${l} (${LANGS[l]})`).join(", ")}.
Treść etykiety po polsku (JSON):
${JSON.stringify(src)}
Klucze alergenów: ${ALLERGEN_KEYS}.
${needPhrases.length ? `Dla języków ${needPhrases.join(", ")} przetłumacz też sformułowania prawne (pole "phrases", te same klucze):\n${JSON.stringify(PHRASE_KEYS)}\n` : ""}
Odpowiedz JSON: {"<kod języka>": {"name": "...", "ingredients": [{"name": "...", "compound": "...", "function": "..."}], "storage": "...", "where": "...", "afterOpening": "...", "usage": "...", "lot": "...", "originCountry": "...", "primary": "...", "primaryOrigin": "...", "may": {"<klucz alergenu>": "oficjalna nazwa alergenu w tym języku"}${needPhrases.length ? ', "phrases": {...}' : ""}}, ...}.
Tablica "ingredients" ma tę samą długość i kolejność co w treści źródłowej. Puste pola zostaw puste. W "may" podaj nazwy dla wszystkich alergenów z listy mayContain.`;
  const r = await aiText({ instructions, input, timeoutMs }).catch((e) => ({ error: e?.message || String(e) }));
  if (!r?.text) return { ok: false, error: "Tłumacz jest chwilowo niedostępny. Spróbuj ponownie za minutę." };
  let out;
  try { const m = r.text.match(/\{[\s\S]*\}/); out = JSON.parse(m ? m[0] : r.text); } catch { return { ok: false, error: "Tłumacz zwrócił niepoprawną odpowiedź. Spróbuj ponownie." }; }
  const tr = {};
  for (const l of L) {
    const t = out?.[l];
    if (!t || typeof t !== "object") continue;
    const ings = Array.isArray(t.ingredients) ? t.ingredients : [];
    tr[l] = {
      name: clip(t.name, 200),
      ingredients: src.ingredients.map((_, i) => ({ name: clip(ings[i]?.name, 120), compound: clip(ings[i]?.compound, 500), function: clip(ings[i]?.function, 100) })),
      storage: clip(t.storage, 240), where: clip(t.where, 160), afterOpening: clip(t.afterOpening, 240), usage: clip(t.usage, 500), lot: clip(t.lot, 160),
      originCountry: clip(t.originCountry, 100), primary: clip(t.primary, 100), primaryOrigin: clip(t.primaryOrigin, 100),
      may: Object.fromEntries(Object.entries(t.may || {}).filter(([k]) => ALLERGEN_KEYS.includes(k)).map(([k, v]) => [k, clip(v, 120)])),
      ...(BUILTIN.has(l) ? {} : { phrases: Object.fromEntries(Object.keys(PHRASE_KEYS).map((k) => [k, clip(t.phrases?.[k], 240)]).filter(([, v]) => v)) }),
    };
  }
  if (!Object.keys(tr).length) return { ok: false, error: "Tłumacz nie zwrócił tłumaczeń. Spróbuj ponownie." };
  return { ok: true, tr, model: r.model || null };
}
