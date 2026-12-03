// Kreator etykiety – propozycja rozmieszczenia pól na wgranym wzorze etykiety firmy (model czytający obrazy).
// Zwraca pola w ułamkach szerokości/wysokości wzoru (0–1). Ostateczne położenie poprawia użytkownik. Autor: MT
import { aiText } from "./ai-call.js";

const FIELDS = ["all", "name", "ingredients", "mayContain", "statements", "net", "date", "storage", "usage", "lot", "origin", "operator", "importer", "nutrition", "brand"];

export async function detectLayout({ image, multi = false, langs = ["pl"], nutrition = true, widthMm = null, heightMm = null, digitsMm = null, timeoutMs = 45000 }) {
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(String(image || "")) || String(image).length > 3_000_000) return { ok: false, error: "Nieprawidłowy obraz wzoru." };
  const instructions = `Jesteś grafikiem DTP etykiet żywności. Dostajesz obraz wzoru etykiety firmy (szablon: tło, logo, ramki, czasem nadrukowane nagłówki lub tekst przykładowy).
Wskaż prostokąty, w które należy wpisać informacje obowiązkowe wg rozp. (UE) 1169/2011. Dozwolone pola: ${FIELDS.join(", ")}.
Zasady:
- Używaj wolnych obszarów lub obszarów z tekstem przykładowym/zastępczym (np. „Składniki:”, „xxx”, „lorem ipsum”, puste ramki). Nie nachodź na logo, zdjęcia produktu, kody kreskowe ani elementy graficzne.
- Jeśli na wzorze jest nadrukowany nagłówek (np. „Skład:”, „Masa netto:”, „Producent:”), prostokąt ustaw OBOK lub POD nagłówkiem, bez niego, i ustaw "header": true.
- Gdy wzór ma tylko jeden duży wolny obszar na tekst – użyj pola "all" (cała treść) i osobno "nutrition", jeśli jest miejsce na tabelę${nutrition ? " (tabela jest wymagana)" : ""}.
- "name" i "net" umieść w tym samym polu widzenia (ta sama strona/panel wzoru).
- Etykieta będzie w językach: ${langs.join(", ")}${multi ? " – wszystkie na jednym wzorze, więc pola tekstowe muszą być duże" : ""}.
${widthMm && heightMm ? `- Wymiar etykiety po wydruku: ${Math.round(widthMm)} × ${Math.round(heightMm)} mm. Pole "net" musi mieć wysokość co najmniej ${Math.max(6, Math.round((digitsMm || 4) * 1.6))} mm (cyfry ilości netto min. ${digitsMm || 4} mm), pole "name" co najmniej 8 mm, a pola tekstowe tyle, by litera „x” miała min. 1,2 mm (ok. 3 mm wysokości wiersza).
` : ""}- Prostokąty nie mogą na siebie nachodzić. Współrzędne x, y, w, h to ułamki 0–1 szerokości i wysokości obrazu (x, y = lewy górny róg).
Odpowiedz WYŁĄCZNIE JSON: {"boxes":[{"field":"name","x":0.1,"y":0.05,"w":0.8,"h":0.08,"header":false,"align":"center"}]}`;
  try {
    const { text, model } = await aiText({ instructions, input: "Zaproponuj rozmieszczenie pól na tym wzorze etykiety.", images: [image], timeoutMs });
    const m = String(text).match(/\{[\s\S]*\}/); if (!m) return { ok: false, error: "Model nie zwrócił rozmieszczenia." };
    const raw = JSON.parse(m[0]).boxes || [];
    const n = (v) => Math.min(1, Math.max(0, Number(v) || 0));
    const boxes = raw.filter((b) => FIELDS.includes(b.field)).map((b) => {
      const x = n(b.x), y = n(b.y), w = Math.min(1 - x, n(b.w)), h = Math.min(1 - y, n(b.h));
      return { field: b.field, x, y, w, h, header: !!b.header, align: ["left", "center", "right"].includes(b.align) ? b.align : b.field === "name" ? "center" : "left" };
    }).filter((b) => b.w >= 0.03 && b.h >= 0.015).slice(0, 20);
    return { ok: true, boxes, model };
  } catch (e) { return { ok: false, error: String(e.message || e).slice(0, 200) }; }
}
