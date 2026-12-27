// Lekkie strony do czytania i do wyszukiwarek: pojedyncze wycofanie (worker.js) i poradniki (buduj.mjs). Autor: MT
export const SITE = "https://jembezpiecznie.com", QA = "https://qasupport.jembezpiecznie.com";
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const skroc = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s\S*$/, "") + "…"; };
export const jsonLd = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
export const WYDAWCA = { "@type": "Organization", "@id": SITE + "/#organizacja", name: "Jem Bezpiecznie", url: SITE + "/", logo: SITE + "/favicon.svg", email: "JemBezpiecznie@yahoo.com", founder: { "@type": "Person", name: "Mario Trebuniak" },
  sameAs: ["https://www.instagram.com/jem_bezpiecznie/", "https://www.tiktok.com/@jembezpiecznie", "https://www.youtube.com/@JemBezpiecznie"] };
export const okruszki = (l) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: l.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
const CSS = `:root{color-scheme:dark;--ink:#f2f4ff;--muted:#c4cbec;--line:rgba(170,185,255,.18);--cyan:#4ff0e0;--display:"Cormorant Garamond",Georgia,serif;--body:"Manrope","Segoe UI",system-ui,sans-serif}*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:linear-gradient(180deg,#0a0e2c,#05071a 420px);color:var(--ink);font:17px/1.65 var(--body);overflow-wrap:anywhere}a{color:var(--cyan)}a:focus-visible,summary:focus-visible{outline:2px solid var(--cyan);outline-offset:3px;border-radius:4px}
.w{max-width:780px;margin:0 auto;padding:0 max(18px,env(safe-area-inset-left))}.g{border-bottom:1px solid var(--line)}.g .w{max-width:1100px;display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;padding-top:14px;padding-bottom:14px}.g a{color:var(--muted);text-decoration:none;font-size:15px;font-weight:600;padding:8px 0}.g a:hover{color:var(--ink)}.g .l{font:600 23px/1.2 var(--display);color:var(--ink);margin-right:auto}
.ok{font-size:14.5px;color:var(--muted);margin:26px 0 0}.ok a{color:var(--muted)}h1{font:600 clamp(32px,6.4vw,50px)/1.12 var(--display);margin:14px 0 16px;text-wrap:balance}h2{font:600 clamp(24px,4vw,31px)/1.2 var(--display);margin:38px 0 10px}h3{font-size:18px;line-height:1.4;margin:24px 0 6px}p{margin:0 0 14px}ul,ol{padding-left:22px;margin:0 0 16px}li{margin:0 0 8px}.lead{font-size:19px;color:#dfe4fb}.m{color:var(--muted);font-size:15.5px}
.box{border:1px solid var(--line);background:#0d1230;border-radius:18px;padding:20px;margin:22px 0}.box>:last-child{margin-bottom:0}.box.c{border-color:rgba(79,240,224,.5)}.tag{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-size:14.5px;font-weight:650;color:#ffd27a}dl{display:grid;grid-template-columns:120px 1fr;gap:10px 16px;margin:0}dt{color:var(--muted)}dd{margin:0}
table{width:100%;border-collapse:collapse;margin:0 0 18px;font-size:16px}th,td{text-align:left;vertical-align:top;padding:10px 12px 10px 0;border-bottom:1px solid var(--line)}th{color:var(--muted);font-weight:650}.btn{display:inline-block;background:#eef1ff;color:#0a0d26;text-decoration:none;font-weight:700;border-radius:999px;padding:13px 22px;margin:4px 10px 4px 0}.btn.s{background:none;color:var(--ink);border:1px solid var(--line)}
.lista{list-style:none;padding:0}.lista li{border-top:1px solid var(--line);padding:13px 0;margin:0}.lista a{font-weight:650;text-decoration:none}.lista a:hover{text-decoration:underline}.lista span{display:block;color:var(--muted);font-size:15px}
footer{border-top:1px solid var(--line);margin-top:56px;padding:26px 0 44px;color:var(--muted);font-size:15px}footer a{color:var(--muted)}footer p{margin:0 0 8px}@media(max-width:520px){dl{grid-template-columns:1fr;gap:2px}dd{margin-bottom:12px}}`;
const MENU = {
  pl: [["Wycofania", "/wycofania/"], ["Etykiety", "/analizy-etykiet/"], ["Poradniki", "/poradniki/"], ["Asystent", "/asystent/"], ["Aplikacja", "/aplikacje/"]],
  en: [["Recalls", "/en/recalls/"], ["Labels", "/en/label-analyses/"], ["Guides", "/en/guides/"], ["Assistant", "/en/assistant/"], ["App", "/en/app/"]],
  qa: [["Poradniki dla firm", "/poradniki/"], ["Alerty RASFF", "/quality/rasff/"], ["Cennik", "/quality/cennik/"], ["Zaloguj się", "/login"]]
};
/** s: {lang, marka:'jb'|'qa', title, desc, url, alt:[pl,en], h1, okr:[[nazwa,url]…], body, ld:[…], typ, beacon} */
export function strona(s) {
  const en = s.lang === "en", qa = s.marka === "qa", O = qa ? QA : SITE, m = qa ? MENU.qa : MENU[en ? "en" : "pl"];
  const og = `${SITE}/og/${en ? "check-before-you-eat" : "sprawdz-zanim-zjesz"}.png`;
  return `<!doctype html>
<html lang="${en ? "en" : "pl"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(s.title)}</title><meta name="description" content="${esc(s.desc)}"><link rel="canonical" href="${s.url}">
${s.alt ? `<link rel="alternate" hreflang="pl" href="${s.alt[0]}"><link rel="alternate" hreflang="en" href="${s.alt[1]}"><link rel="alternate" hreflang="x-default" href="${s.alt[0]}">\n` : ""}<meta property="og:type" content="article"><meta property="og:site_name" content="${qa ? "QA Support" : "Jem Bezpiecznie"}"><meta property="og:title" content="${esc(s.title)}"><meta property="og:description" content="${esc(s.desc)}"><meta property="og:url" content="${s.url}"><meta property="og:image" content="${og}"><meta property="og:locale" content="${en ? "en_GB" : "pl_PL"}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a0e2c"><link rel="icon" href="${qa ? "/quality/icons/icon-192.png" : "/favicon.svg"}"><link rel="stylesheet" href="${QA}/fonts/fonts.css"><style>${CSS}</style>
${(s.ld || []).map(jsonLd).join("\n")}</head><body>
<header class="g"><nav class="w" aria-label="${en ? "Main" : "Główne"}"><a class="l" href="${qa ? "/quality/" : en ? "/en/" : "/"}">${qa ? "QA Support" : "Jem Bezpiecznie"}</a>${m.map(([t, h]) => `<a href="${h}">${t}</a>`).join("")}</nav></header>
<main class="w"><p class="ok">${s.okr.map(([t, h], i) => (i < s.okr.length - 1 ? `<a href="${h.replace(O, "")}">${esc(t)}</a> › ` : esc(t))).join("")}</p>
<h1>${esc(s.h1)}</h1>
${s.body}
</main>
<footer><div class="w"><p>Mario Trebuniak, ${en ? "owner of" : "właściciel"} Jem Bezpiecznie · <a href="mailto:JemBezpiecznie@yahoo.com">JemBezpiecznie@yahoo.com</a></p><p><a href="${QA}${en ? "/en/trust/" : "/zaufanie/"}">${en ? "Who is responsible for the content" : "Kto odpowiada za treści"}</a> · <a href="${QA}${en ? "/en/terms/" : "/regulamin/"}">${en ? "Terms" : "Regulamin"}</a> · <a href="${QA}${en ? "/en/privacy/" : "/prywatnosc/"}">${en ? "Privacy" : "Prywatność"}</a></p></div></footer>${s.beacon || ""}
</body></html>`;
}

// ---------- Pojedyncze wycofanie ----------
const W = { pl: "/wycofania/", en: "/en/recalls/" };
export const adresWycofania = (slug, lang = "pl") => W[lang] + slug + "/";
export const gis = (r) => !/rasff/i.test(`${r.sev || ""} ${r.source || ""} ${r.src || ""}`);
const isoData = (d) => { const m = /(\d{2})\.(\d{2})\.(\d{4})/.exec(String(d || "")); return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined; };
export function stronaWycofania(r, inne, lang = "pl") {
  const en = lang === "en", L = (p, e) => (en ? e : p), zGis = gis(r), url = SITE + adresWycofania(r.slug, lang), kraj = /^(kraj pochodzenia|country of origin)/i.test(r.firm || "");
  const spol = r.kind === "report" && !r.official, co = spol ? L("zgłoszenie z rynku", "market report") : zGis ? L("ostrzeżenie GIS", "GIS warning") : L("alert RASFF", "RASFF alert");
  const src = /^https?:\/\//i.test(r.src || "") ? r.src : "", data = isoData(r.date) || String(r.published_at || "").slice(0, 10), zm = isoData(r.updated_at) || data;
  const title = `${r.title} – ${co} ${r.date || ""} | Jem Bezpiecznie`.replace(/\s+/g, " ");
  const desc = skroc([r.what, r.why, r.todo].filter(Boolean).map((x) => String(x).replace(/…$/, "").replace(/\s*[.;]?\s*$/, ".")).join(" "), 158);
  const okr = [[L("Start", "Home"), SITE + (en ? "/en/" : "/")], [L("Wycofania żywności", "Food recalls"), SITE + W[lang]], [skroc(r.title, 60), url]];
  const wiersze = [[L("Produkt", "Product"), r.what], [L("Partia i data", "Batch and date"), r.batch], [kraj ? L("Pochodzenie", "Origin") : L("Firma", "Company"), kraj ? String(r.firm).replace(/^kraj pochodzenia:\s*|^country of origin:\s*/i, "") : r.firm], [L("Powód", "Reason"), r.why], [L("Data komunikatu", "Notice date"), r.date], [L("Źródło", "Source"), null]].filter(([k, v]) => v || k === L("Źródło", "Source"));
  const body = `<p><span class="tag">${esc(r.sev || co)}</span></p>
${r.todo ? `<div class="box c"><h2 style="margin-top:0">${L("Co zrobić", "What to do")}</h2><p>${esc(r.todo)}</p></div>` : ""}
<div class="box"><dl>${wiersze.map(([k, v]) => `<dt>${k}</dt><dd>${v === null ? (src ? `<a href="${esc(src)}" rel="noopener">${spol ? L("Źródło zgłoszenia", "Source of the report") : zGis ? L("Komunikat Głównego Inspektoratu Sanitarnego", "Notice of the Chief Sanitary Inspectorate (in Polish)") : L("Zgłoszenie w systemie RASFF", "Notification in RASFF")}</a>` : esc(r.source || co)) : esc(v)}</dd>`).join("")}</dl></div>
<h2>${L("Jak sprawdzić, czy to Twój produkt", "How to check whether it is your product")}</h2>
<ol><li>${L("Porównaj nazwę produktu i producenta na opakowaniu.", "Compare the product name and the producer on the pack.")}</li><li>${L("Znajdź numer partii (często po literze L) i datę. Wycofanie dotyczy zwykle tylko wskazanych partii.", "Find the batch number (often after the letter L) and the date. A recall usually covers only the batches listed.")}</li><li>${zGis ? L("Gdy masz wątpliwości, otwórz komunikat GIS albo zapytaj w sklepie.", "If in doubt, open the GIS notice or ask the shop.") : L("RASFF nie podaje publicznie numerów partii ani nazw firm. Zapytaj sprzedawcę, czy Twoja partia jest objęta zgłoszeniem.", "RASFF does not publish batch numbers or company names. Ask the seller whether your batch is covered.")}</li></ol>
<p class="m">${en ? `See also: <a href="/en/guides/recalled-product-what-to-do/">what to do with a recalled product</a>.` : `Zobacz też: <a href="/poradniki/wycofany-produkt-co-zrobic/">co zrobić z wycofanym produktem</a>.`} ${L("Po zjedzeniu produktu masz niepokojące objawy? Skontaktuj się z lekarzem. Przy duszności, obrzęku twarzy lub omdleniu dzwoń pod 112.", "If you feel unwell after eating the product, contact a doctor. For breathlessness, a swollen face or fainting, call 112.")}</p>
<div class="box"><h2 style="margin-top:0">${L("Nie przegap następnego", "Do not miss the next one")}</h2><p>${L("Newsletter z wycofaniami wysyłamy we wtorki i piątki. Jest bezpłatny.", "The app shows new recalls and can notify you about them.")}</p><p><a class="btn" href="${en ? "/en/plans/" : "/subskrypcja/"}">${L("Zapisz się", "See the options")}</a><a class="btn s" href="${W[lang]}">${L("Wszystkie wycofania", "All recalls")}</a></p></div>
${inne.length ? `<h2>${L("Inne wycofania", "Other recalls")}</h2>${listaWycofan(inne, lang)}` : ""}
<p class="m">${L("Opracowanie: Jem Bezpiecznie. Rozstrzyga treść oryginalnego komunikatu.", "Prepared by Jem Bezpiecznie. The original notice is decisive.")}</p>`;
  const art = { "@context": "https://schema.org", "@type": "Article", headline: skroc(r.title, 110), description: desc, datePublished: data, dateModified: zm > data ? zm : data, inLanguage: lang, mainEntityOfPage: url, image: `${SITE}/og/${en ? "check-before-you-eat" : "sprawdz-zanim-zjesz"}.png`, author: WYDAWCA, publisher: WYDAWCA, ...(src ? { isBasedOn: src } : {}) };
  return strona({ lang, title, desc, url, alt: [SITE + adresWycofania(r.slug), SITE + adresWycofania(r.slug, "en")], h1: r.title, okr, body, ld: [art, okruszki(okr)] });
}
export const listaWycofan = (l, lang = "pl") => `<ul class="lista">${l.map((r) => `<li><a href="${adresWycofania(r.slug, lang)}">${esc(r.title)}</a><span>${gis(r) ? "GIS" : "RASFF"} · ${esc(r.date || "")}</span></li>`).join("")}</ul>`;
/** Karty na stronie /wycofania/ gotowe w HTML (te same klasy co w src/index.html, skrypt strony potem je odświeża). */
export const kartyWycofan = (l, lang = "pl") => l.map((r) => `<article class="recall glass"><div class="r-top"><span class="sev">${esc(r.sev)}</span><span class="date">${esc(r.date)}</span></div><h3><a href="${adresWycofania(r.slug, lang)}" style="color:inherit;text-decoration:none">${esc(r.title)}</a></h3><dl class="kv">${[[lang === "en" ? "Product" : "Produkt", r.what], [lang === "en" ? "Batch" : "Partia", r.batch], [lang === "en" ? "Reason" : "Powód", r.why]].filter((x) => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>${r.todo ? `<div class="todo"><b>${lang === "en" ? "What to do" : "Co zrobić"}:</b> ${esc(r.todo)}</div>` : ""}</article>`).join("");
export const miniWycofania = (l, lang = "pl") => l.slice(0, 4).map((r) => `<a class="ns-item" href="${adresWycofania(r.slug, lang)}"><span class="ns-src${gis(r) ? "" : " eu"}">${gis(r) ? "GIS" : lang === "en" ? "EU" : "UE"}</span><span class="ns-it"><b>${esc(r.title)}</b><small>${esc(skroc(r.why || r.what, 70))}${r.date ? " · " + esc(String(r.date).slice(0, 5)) : ""}</small></span></a>`).join("");
