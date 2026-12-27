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

const env = (prefix, keys) => Object.fromEntries(keys.map((k) => [k, process.env[`${prefix}_${k.toUpperCase()}`] || ""]));
// Linki Stripe w funtach i euro są w zmiennych środowiskowych (JB_LINK_EU_PRO, QA_LINK_EU_VIP itd.). Pusta = płatność jeszcze niedostępna.
export const jbLinks = (market) => env(`JB_LINK_${market.toUpperCase()}`, Object.keys(JB_PRICES.pl));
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
