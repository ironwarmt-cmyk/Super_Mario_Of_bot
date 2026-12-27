// Strona jembezpiecznie.com: http → https, 206 dla filmów i muzyki (Safari na iPhonie), osobna strona każdego wycofania,
// lista wycofań gotowa w HTML, mapa strony i licznik odwiedzin bez danych osób. Autor: MT
import { SITE, adresWycofania, kartyWycofan, listaWycofan, miniWycofania, stronaWycofania } from "./szablon.mjs";

const BAZA = "https://ixivedtgqgryawxsxnqd.supabase.co/rest/v1/", KLUCZ = "sb_publishable_4pWh6yauXpFbcTquaEvcsw_BAsUTu1Q"; // klucz publiczny
const API_EN = "https://qasupport.jembezpiecznie.com/api/community?mode=recalls&lang=en&limit=60";
const NAG = { apikey: KLUCZ, Authorization: "Bearer " + KLUCZ, "Content-Type": "application/json" };

async function pobierz(lang) {
  if (lang === "en") {
    const r = await fetch(API_EN, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error("en " + r.status);
    const j = await r.json(); if (!j.ok || !Array.isArray(j.items)) throw new Error("en");
    return j.items.filter((x) => x.slug).map((x) => { const y = { ...x }; for (const k of ["title", "what", "batch", "todo", "why", "firm", "sev"]) if (x[k + "_en"]) y[k] = x[k + "_en"]; return y; });
  }
  const r = await fetch(BAZA + "rpc/wycofania_publiczne?ile=1000", { headers: NAG, signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error("pl " + r.status);
  return (await r.json()).map((x) => ({ ...x.data, id: x.id, slug: x.slug, kind: x.kind, published_at: x.published_at, updated_at: x.updated_at }));
}
/** Lista z pamięci podręcznej: świeża przez 5 minut, a przy awarii ostatnia znana. */
async function wycofania(lang, ctx) {
  const c = caches.default, k = new Request(`${SITE}/__wycofania-${lang}-1`), hit = await c.match(k);
  const stare = hit ? await hit.json() : null;
  if (stare && Date.now() - stare.at < 300000) return stare.l;
  try {
    const l = await pobierz(lang);
    ctx.waitUntil(c.put(k, new Response(JSON.stringify({ at: Date.now(), l }), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=604800" } })));
    return l;
  } catch (e) { if (stare) return stare.l; throw e; }
}

const BOT = /bot|crawl|spider|slurp|preview|headless|facebookexternalhit|whatsapp|telegram|curl|wget|python|lighthouse|monitor/i;
/** Licznik: podstrona, strona, z której ktoś przyszedł, i czas. Bez adresu IP i identyfikatorów. */
function licz(request, url, ctx) {
  const h = request.headers;
  if (request.method !== "GET" || BOT.test(h.get("User-Agent") || "") || !h.get("User-Agent") || /prefetch|prerender/i.test(h.get("Sec-Purpose") || h.get("Purpose") || "")) return;
  const dest = h.get("Sec-Fetch-Dest"); if (dest && dest !== "document") return;
  if (/(?:^|;\s*)jb_nie_licz=1/.test(h.get("Cookie") || "")) return;
  let ref = null; try { const x = new URL(h.get("Referer") || "").hostname; if (!/(^|\.)jembezpiecznie\.com$/.test(x)) ref = x.slice(0, 120); } catch { /* wejście bezpośrednie */ }
  const utm = (url.searchParams.get("utm_source") || (url.searchParams.has("gclid") ? "google-ads" : "")).slice(0, 60) || null;
  ctx.waitUntil(fetch(BAZA + "jb_pageviews", { method: "POST", headers: { ...NAG, Prefer: "return=minimal" }, body: JSON.stringify({ site: "www", path: url.pathname.slice(0, 200), referrer_host: ref, utm_source: utm }), signal: AbortSignal.timeout(4000) }).catch(() => {}));
}
const html = (t, status = 200, extra = {}) => new Response(t, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300", "Strict-Transport-Security": "max-age=31536000", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Content-Security-Policy": "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests", ...extra } });
const nieMa = async (env) => { const r = await env.ASSETS.fetch(new Request(SITE + "/404.html")); return html(await r.text(), 404); };

async function wycofanie(slug, lang, env, ctx) {
  const id = /(?:^|-)([0-9a-f]{8})$/.exec(slug)?.[1]; if (!id) return nieMa(env);
  let l; try { l = await wycofania(lang, ctx); } catch { return html("<!doctype html><meta charset=utf-8><title>Przerwa</title><p>Lista wycofań jest chwilowo niedostępna. Spróbuj za kilka minut.</p>", 503, { "Retry-After": "300", "Cache-Control": "no-store" }); }
  const r = l.find((x) => String(x.id).startsWith(id));
  if (!r) {
    if (lang === "en") { const p = (await wycofania("pl", ctx).catch(() => [])).find((x) => String(x.id).startsWith(id)); if (p) return Response.redirect(SITE + adresWycofania(p.slug), 302); }
    return nieMa(env);
  }
  if (r.slug !== slug) return Response.redirect(SITE + adresWycofania(r.slug, lang), 301);
  return html(stronaWycofania(r, l.filter((x) => x.id !== r.id).slice(0, 6), lang));
}
/** Strona główna i /wycofania/: aktualna lista w HTML, z linkami, bez czekania na skrypt. */
async function zLista(request, env, ctx, lang) {
  const r = await env.ASSETS.fetch(request); if (r.status !== 200 || request.method !== "GET") return r;
  let l; try { l = await wycofania(lang, ctx); } catch { return r; }
  const t = (await r.text()).replace("<!--MINI-->", () => miniWycofania(l, lang)).replace("<!--KARTY-->", () => kartyWycofan(l.slice(0, 12), lang)).replace("<!--ARCHIWUM-->", () => (l.length > 12 ? `<h3 style="margin:34px 0 6px">${lang === "en" ? "Earlier recalls" : "Wcześniejsze wycofania"}</h3>` + listaWycofan(l.slice(12, 400), lang).replace('class="lista"', 'class="arch"') : ""));
  const h = new Headers(r.headers); h.delete("Content-Length"); h.delete("ETag"); h.set("Cache-Control", "public, max-age=0, must-revalidate");
  return new Response(t, { status: 200, headers: h });
}
async function mapa(request, env, ctx) {
  const r = await env.ASSETS.fetch(request); if (r.status !== 200) return r;
  let l = []; try { l = await wycofania("pl", ctx); } catch { return r; }
  const dz = (d) => { const m = /(\d{2})\.(\d{2})\.(\d{4})/.exec(String(d || "")); return m ? `${m[3]}-${m[2]}-${m[1]}` : ""; };
  const x = l.map((w) => { const p = SITE + adresWycofania(w.slug), e = SITE + adresWycofania(w.slug, "en"), mod = [dz(w.updated_at), dz(w.date), String(w.published_at || "").slice(0, 10)].filter(Boolean).sort().pop();
    return [p, e].map((u) => `<url><loc>${u}</loc><lastmod>${mod}</lastmod><xhtml:link rel="alternate" hreflang="pl" href="${p}"/><xhtml:link rel="alternate" hreflang="en" href="${e}"/></url>`).join("\n"); }).join("\n");
  return new Response((await r.text()).replace("</urlset>", () => x + "\n</urlset>"), { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=600" } });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), p = url.pathname;
    if (url.protocol === "http:") { url.protocol = "https:"; return Response.redirect(url.toString(), 301); }
    if (/^\/(video|media|audio)\//.test(p)) return film(request, env);
    if (p === "/sitemap.xml") return mapa(request, env, ctx);
    // Własne wejścia poza licznikiem: raz otworzyć jembezpiecznie.com/?nie-licz=1 (?nie-licz=0 cofa).
    if (url.searchParams.has("nie-licz")) { const on = url.searchParams.get("nie-licz") !== "0"; return new Response(null, { status: 302, headers: { Location: SITE + p, "Cache-Control": "no-store", "Set-Cookie": `jb_nie_licz=${on ? 1 : 0}; Path=/; Max-Age=${on ? 34560000 : 0}; Domain=.jembezpiecznie.com; Secure; SameSite=Lax` } }); }
    let odp; const m = /^\/(en\/recalls|wycofania)\/([a-z0-9-]+)(\/?)$/.exec(p), lang = p.startsWith("/en/") ? "en" : "pl";
    if (m) odp = m[3] ? await wycofanie(m[2], lang, env, ctx) : Response.redirect(`${SITE}/${m[1]}/${m[2]}/`, 301);
    else if (p === "/" || p === "/wycofania/" || p === "/en/" || p === "/en/recalls/") odp = await zLista(request, env, ctx, lang);
    else odp = await env.ASSETS.fetch(request);
    if (odp.status === 200 && /text\/html/.test(odp.headers.get("Content-Type") || "")) licz(request, url, ctx);
    return odp;
  },
};

async function film(request, env) {
  const range = request.headers.get("Range");
  if (request.method !== "GET" || !range) {
    const r = await env.ASSETS.fetch(request); const h = new Headers(r.headers);
    if (r.ok) h.set("Accept-Ranges", "bytes");
    return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
  }
  const clean = new Headers(request.headers); clean.delete("Range"); clean.delete("If-Range");
  const full = await env.ASSETS.fetch(new Request(request.url, { method: "GET", headers: clean }));
  if (full.status !== 200) return full;
  const buf = await full.arrayBuffer(), size = buf.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  const base = new Headers(full.headers); base.set("Accept-Ranges", "bytes"); base.delete("Content-Encoding");
  if (!m || (m[1] === "" && m[2] === "")) return new Response(buf, { status: 200, headers: base });
  let start, end;
  if (m[1] === "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) {
    base.set("Content-Range", `bytes */${size}`); base.delete("Content-Length");
    return new Response(null, { status: 416, headers: base });
  }
  base.set("Content-Range", `bytes ${start}-${end}/${size}`); base.set("Content-Length", String(end - start + 1));
  return new Response(buf.slice(start, end + 1), { status: 206, headers: base });
}
