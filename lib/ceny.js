// Ceny i waluty poza Polską: jedno źródło dla serwera i webhooka Stripe. Autor: MT
// Euro = cena w złotych +60% po kursie średnim NBP 4,4388 z 23.12.2026, zaokrąglona do x,x9 (decyzja MT, 27.12.2026).
// Funty = cena w złotych +50% po kursie NBP 5,3218 z 4.12.2026 (decyzja MT, XII 2026).
// Te same kwoty: jb5 src/billing.ts (PLAN_PRICES), public/i18n/i18n.js (PRICES), strona jembezpiecznie.com oraz
// funkcja quality-fx w Supabase (kontrola kwoty przy zapisie płatności). Zmieniać razem z ceną w Stripe.
export const MARKETS = ["pl", "gb", "eu"];
export const CURRENCY = { pl: "PLN", gb: "GBP", eu: "EUR" };

export const JB_PRICES = {
  pl: { pro: 24.99, pro_year: 199, premium: 44.99, premium_year: 359, firma: 99, firma_year: 990 },
  gb: { pro: 7.49, pro_year: 56.49, premium: 12.99, premium_year: 101.49, firma: 27.99, firma_year: 279.49 },
  eu: { pro: 8.99, pro_year: 71.69, premium: 16.19, premium_year: 129.39, firma: 35.69, firma_year: 356.79 }
};
export const QA_PRICES = {
  gb: { basic: 14.49, pro: 42.49, vip: 112.99, document: 14.49, training: 140.99, emergency: 56.49 },
  eu: { basic: 17.99, pro: 54.09, vip: 144.19, document: 17.99, training: 180.19, emergency: 71.69 }
};

// Linki Stripe w euro (adresy publiczne, utworzone 27.12.2026). Zmienna środowiskowa o nazwie jak niżej ma pierwszeństwo.
// Funty są w zmiennych JB_LINK_GB_* i QA_LINK_GB_*. Pusty link = płatność niedostępna. Firma jest ukryta w aplikacji, więc nie ma linku w euro.
const B = "https://buy.stripe.com/";
const EUR_LINKS = {
  JB_LINK_EU_PRO: B + "aFa4gyfoR4RAfj01i6dby0E", JB_LINK_EU_PRO_YEAR: B + "4gMcN4b8B3Nwgn47Gudby0F",
  JB_LINK_EU_PREMIUM: B + "7sYfZggsVgAi4Em4uidby0G", JB_LINK_EU_PREMIUM_YEAR: B + "3cIaEW3G96ZIgn4e4Sdby0H",
  QA_LINK_EU_BASIC: B + "9B65kCekN83MdaS0e2dby0I", QA_LINK_EU_PRO: B + "8x2fZg6SlbfY2we9OCdby0J", QA_LINK_EU_VIP: B + "bJe3cu90t0Bk1sa7Gudby0K",
  QA_LINK_EU_DOCUMENT: B + "fZudR890t3Nwfj03qedby0L", QA_LINK_EU_TRAINING: B + "8x2aEW0tXabUdaS6Cqdby0M", QA_LINK_EU_EMERGENCY: B + "9B600i7WpgAi4Em6Cqdby0N"
};
// Dodatek „Alerty RASFF dla branży”: 15,99 zł w Polsce i 15,99 € w pozostałych krajach (decyzja MT, 27.12.2026; wyjątek od zasady +60%). W pakiecie VIP w cenie.
// W Wielkiej Brytanii dodatku nie sprzedajemy osobno (VAT opisany niżej), jest tam tylko w VIP. Te same kwoty sprawdza funkcja rasff-alerty w Supabase.
export const RASFF_PRICES = { pl: 15.99, eu: 15.99 };
export const rasffLink = (market) => ({ pl: process.env.QA_LINK_PL_RASFF || B + "00wfZg3G93Nw6Mu9OCdby0O", eu: process.env.QA_LINK_EU_RASFF || B + "8x25kC4Kddo6daSbWKdby0P" }[market] || "");
const env = (prefix, keys) => Object.fromEntries(keys.map((k) => { const n = `${prefix}_${k.toUpperCase()}`; return [k, process.env[n] || EUR_LINKS[n] || ""]; }));
// VAT (sprawdzone 27.12.2026, opis: dokument projektu claude/vat.md). Wszystkie ceny są końcowe: VAT, jeśli jest należny, mieści się w cenie.
// Wielka Brytania nie ma progu dla sprzedawców z zagranicy: rejestracja w HMRC jest potrzebna od pierwszej sprzedaży usługi cyfrowej konsumentowi.
// Dlatego plany aplikacji JB (konsumenci) nie są tam sprzedawane, dopóki zmienna UK_VAT_REGISTERED nie ma wartości 1. QA Support: tylko firmy z numerem VAT (wymusza to Stripe).
export const ukConsumers = () => process.env.UK_VAT_REGISTERED === "1";
export const jbLinks = (market) => (market === "gb" && !ukConsumers() ? Object.fromEntries(Object.keys(JB_PRICES.pl).map((k) => [k, ""])) : env(`JB_LINK_${market.toUpperCase()}`, Object.keys(JB_PRICES.pl)));
export const qaLinks = (market) => env(`QA_LINK_${market.toUpperCase()}`, Object.keys(QA_PRICES.eu));

/** Plan Jem Bezpiecznie z kwoty płatności (grosze, pensy, centy). */
export function jbPlanFromAmount(amount, currency = "pln") {
  const m = MARKETS.find((k) => CURRENCY[k].toLowerCase() === String(currency || "pln").toLowerCase());
  const hit = m && Object.entries(JB_PRICES[m]).find(([, v]) => Math.round(v * 100) === Number(amount || 0));
  return hit ? hit[0].replace("_year", "") : "";
}

/** Kraj połączenia → rynek. Tylko podpowiedź: użytkownik może ją zmienić (rozporządzenie UE 2018/302). */
export function marketFromIp(req) {
  const c = String(req?.headers?.["x-vercel-ip-country"] || "").toUpperCase();
  return !c || c === "PL" ? "pl" : c === "GB" ? "gb" : "eu";
}
export function marketOf(req) {
  const v = String(req?.query?.country || req?.body?.country || "").toLowerCase();
  return MARKETS.includes(v) ? v : "pl";
}
