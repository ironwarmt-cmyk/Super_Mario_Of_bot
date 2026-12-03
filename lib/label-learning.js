// Uczenie się analizy etykiet z ocen użytkowników (03.12.2026). Autor: MT
// Użytkownik oznacza ustalenie raportu jako „Trafne” albo „Błędne”. Podobne ustalenia (ten sam przepis, podobna treść)
// tworzą jedną lekcję. Lekcje działają w każdej kolejnej analizie:
//  - trafiają do polecenia dla Bielika i modelu w chmurze („nie powtarzaj tych błędów”),
//  - filtr po analizie odrzuca albo obniża do „do weryfikacji” ustalenia modelu zgodne z lekcją,
//  - ustalenia REGUŁ automatu zmieniają się tylko po zatwierdzeniu lekcji przez administratora (przegląd tygodniowy).
// Lekcje nigdy nie zmieniają bazy prawnej – zmiany przepisów zatwierdza człowiek.

const lower = (s) => String(s || "").toLowerCase();
const STRIP = /^(odczyt zdjęcia niepewny\s*[–-]\s*potwierdź na etykiecie:|do sprawdzenia:|do weryfikacji[^:]*:)\s*/i;
const STOP = new Set(["i", "w", "z", "na", "do", "nie", "się", "jest", "to", "lub", "oraz", "że", "a", "o", "od", "po", "przy", "dla", "jak", "co", "czy", "the"]);
const words = (s) => lower(s).replace(STRIP, "").replace(/„[^”]{0,60}”|"[^"]{0,60}"|'[^']{0,60}'/g, " ").replace(/\d+([.,]\d+)?/g, " ").replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

/** Podpis ustalenia: przepis + pierwsze znaczące słowa treści (bez cytatów i liczb, które różnią się między etykietami). */
export function signature(f) {
  return words(f?.msg).slice(0, 12).join(" ").slice(0, 150);
}

function similar(a, b) {
  const A = new Set(words(a)), B = new Set(words(b));
  if (!A.size || !B.size) return 0;
  let i = 0; for (const w of A) if (B.has(w)) i++;
  return i / Math.min(A.size, B.size);
}

const active = (l) => l && l.status !== "rejected" && (l.status === "approved" || (Number(l.votes_false) > 0 && Number(l.votes_false) > Number(l.votes_true)));
const matches = (l, f) => l.law === f.law && (l.signature === signature(f) || similar(l.example_msg, f.msg) >= 0.55);

/**
 * Stosuje lekcje do listy ustaleń (przed scaleniem). Zwraca nową listę.
 * Model: lekcja zatwierdzona „usuń” albo co najmniej 2 oceny „błędne” → odrzucenie; 1 ocena → „do weryfikacji”.
 * Reguły: tylko lekcje zatwierdzone (usuń / obniż).
 */
export function applyLessons(list, lessons) {
  const L = (lessons || []).filter(active);
  if (!L.length) return list || [];
  const out = [];
  for (const f of list || []) {
    if (f.st === "ok") { out.push(f); continue; }
    const l = L.find((x) => matches(x, f));
    if (!l) { out.push(f); continue; }
    const isRule = f.src === "reguła";
    const strong = l.status === "approved" || Number(l.votes_false) >= 2;
    if (isRule && l.status !== "approved") { out.push(f); continue; }
    if (strong && l.action === "drop") continue;
    out.push({ ...f, st: "uwaga", sev: undefined, msg: /wcześniej oceniane jako błędne/.test(f.msg) ? f.msg : `Do weryfikacji (podobne ustalenie było wcześniej oceniane jako błędne): ${f.msg}` });
  }
  return out;
}

/** Sekcja polecenia dla modelu: błędy z ocen użytkowników dla przepisów tej części analizy. */
export function lessonsPrompt(lessons, laws) {
  const set = new Set(laws || []);
  const bad = (lessons || []).filter((l) => active(l) && (!set.size || set.has(l.law))).slice(0, 12);
  const good = (lessons || []).filter((l) => l.status !== "rejected" && Number(l.votes_true) > Number(l.votes_false) && (!set.size || set.has(l.law))).slice(0, 6);
  if (!bad.length && !good.length) return "";
  let s = "\n\nLEKCJE Z OCEN UŻYTKOWNIKÓW (wynik wcześniejszych analiz):";
  if (bad.length) s += "\nNIE zgłaszaj takich ustaleń – zostały ocenione jako BŁĘDNE:\n" + bad.map((l) => `- ${l.law}: ${String(l.example_msg).slice(0, 220)}${l.comments?.length ? ` (uzasadnienie: ${String(l.comments[l.comments.length - 1]).slice(0, 160)})` : ""}`).join("\n");
  if (good.length) s += "\nTakie ustalenia zostały ocenione jako TRAFNE – zgłaszaj je, gdy dotyczą etykiety:\n" + good.map((l) => `- ${l.law}: ${String(l.example_msg).slice(0, 200)}`).join("\n");
  return s;
}

/** Krótkie podsumowanie lekcji do przeglądu tygodniowego. */
export function lessonsDigest(lessons) {
  const pend = (lessons || []).filter((l) => l.status === "auto" && Number(l.votes_false) + Number(l.votes_true) > 0);
  return pend.map((l) => `• ${l.law} [${l.src || "?"}] ✗${l.votes_false} ✓${l.votes_true}: ${String(l.example_msg).slice(0, 160)}${l.comments?.length ? ` — „${String(l.comments[l.comments.length - 1]).slice(0, 120)}”` : ""}`);
}
