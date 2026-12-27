/* Wersja angielska i waluta (złote, funty, euro) dla QA Support i jembezpiecznie.com. Autor: MT
   Teksty w kodzie zostają po polsku, a ten skrypt podmienia je na angielskie według słowników d-*.js (pl → en).
   Użycie: pierwszy skrypt w <head>: <script src="/i18n/i18n.js" data-dict="core,etykieta"></script>
   Język: ?lang=, ciasteczko jb_lang (wspólne z aplikacją JB), potem język przeglądarki (atrybut data-auto).
   Rynek: ?country=, ciasteczko jb_market, potem podpowiedź serwera z kraju połączenia. Użytkownik może go zmienić.
   Silnik jest wspólny z aplikacją JB (jb5: src/i18n/engine.ts). Zmieniać w obu miejscach. */
(function (root) {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  function createTranslator(dict) {
      const exact = new Map();
      const strict = [];
      const loose = []; // odstęp przy znaczniku może zniknąć, gdy wartość jest pusta
      for (const [k0, v] of Object.entries(dict)) {
          const k = norm(k0);
          if (!/\{\d+\}/.test(k)) {
              exact.set(k, v);
              continue;
          }
          const order = [];
          let re = '';
          let reLoose = '';
          let literal = '';
          let hint = '';
          const parts = k.split(/\{(\d+)\}/);
          parts.forEach((p, i) => {
              if (i % 2) {
                  order.push(Number(p));
                  re += '([\\s\\S]*?)';
                  // Wersja luźna: pusta wartość znika razem z odstępem obok.
                  reLoose += parts[i - 1].endsWith(' ') ? '(?:\\s+([\\s\\S]+?))?' : i === 1 && !parts[0] && parts[2].startsWith(' ') ? '(?:([\\s\\S]+?)\\s+)?' : '([\\s\\S]*?)';
                  return;
              }
              re += esc(p).replace(/ /g, '\\s+');
              let l = p;
              if (i < parts.length - 1 && l.endsWith(' '))
                  l = l.slice(0, -1);
              if (i === 2 && !parts[0] && l.startsWith(' '))
                  l = l.slice(1);
              reLoose += esc(l).replace(/ /g, '\\s+');
              literal += p;
              const longest = p.split(' ').sort((x, y) => y.length - x.length)[0] || '';
              if (longest.length > hint.length)
                  hint = longest;
          });
          if (literal.replace(/[^\p{L}]/gu, '').length < 2)
              continue;
          const base = { order, out: v, weight: literal.length, hint, list: literal.includes('; ') };
          strict.push({ ...base, re: new RegExp(`^${re}$`, 'u') });
          if (reLoose !== re)
              loose.push({ ...base, re: new RegExp(`^${reLoose}$`, 'u') });
      }
      const byWeight = (a, b) => b.weight - a.weight;
      const patterns = [...strict.sort(byWeight), ...loose.sort(byWeight)];
      const cache = new Map();
      const word = (core) => {
          const hit = exact.get(core);
          if (hit !== undefined)
              return hit;
          // „jabłka” w zdaniu = „Jabłka” na liście składników (i odwrotnie)
          const up = core[0] === core[0].toUpperCase();
          const other = exact.get((up ? core[0].toLowerCase() : core[0].toUpperCase()) + core.slice(1));
          return other ? (up ? other[0].toUpperCase() : other[0].toLowerCase()) + other.slice(1) : undefined;
      };
      const DECO = [/^([^\p{L}\p{N}„(]+|\d+\.\s+)([\s\S]+)$/u, /^()([\s\S]*?[\p{L}\p{N}”).…!?])([^\p{L}\p{N}”).…!?]+)$/u, /^()([\s\S]*?[\p{L}\p{N}”)])([.…!?:]+)$/u];
      const UNIT = { 'szt.': 'pcs', szt: 'pcs', 'opak.': 'pack', opak: 'pack', 'dn.': 'days', 'dni': 'days' };
      const find = (core, depth) => {
          const hit = word(core);
          if (hit !== undefined)
              return hit;
          if (depth > 5 || !/\p{L}{2}/u.test(core))
              return null;
          const memo = cache.get(core);
          if (memo !== undefined)
              return memo;
          let result = null;
          for (const re of DECO) {
              const d = re.exec(core);
              const inner = d && word(norm(d[2]));
              if (d && inner !== undefined && inner !== null)
                  result = d[1] + inner + (d[3] || '');
              if (result !== null)
                  break;
          }
          const list = core.includes('; ');
          if (result === null)
              for (const p of patterns) {
                  if (p.hint && !core.includes(p.hint))
                      continue;
                  if (list && !p.list)
                      continue; // wyliczenie po średnikach tłumaczymy człon po członie
                  const m = p.re.exec(core);
                  if (!m)
                      continue;
                  const vals = {};
                  p.order.forEach((n, i) => (vals[n] = run(m[i + 1] ?? '', depth + 1)));
                  result = p.out.replace(/\{(\d+)\}/g, (_, n) => vals[Number(n)] ?? '').replace(/ {2,}/g, ' ').trim();
                  break;
              }
          if (cache.size > 4000)
              cache.clear();
          cache.set(core, result);
          return result;
      };
      // Tekst bez trafienia dzielimy na linie, a potem na człony rozdzielone „ • ”, „ · ”, przecinkiem itd.
      const SPLITS = [/(\n+)/, /(\s[•·|→▼▲]\s?)/, /(;\s)/, /(:\s)/, /(,\s)/, /(\s[–/+×]\s)/, /((?<=[.!?…])\s+(?=[\p{Lu}„]))/u, /(\s\(|\))/];
      function run(s, depth = 0) {
          const lead = /^\s*/.exec(s)[0];
          const core0 = s.slice(lead.length).replace(/\s+$/, '');
          if (!core0)
              return s;
          const tail = s.slice(lead.length + core0.length);
          const direct = find(norm(core0), depth);
          if (direct !== null)
              return lead + direct + tail;
          if (depth > 5)
              return s;
          for (const re of DECO) {
              const d = re.exec(core0);
              if (!d)
                  continue;
              const t = run(d[2], depth + 1);
              if (t !== d[2])
                  return lead + d[1] + t + (d[3] || '') + tail;
          }
          const q = /^(.*\p{L}.*?)(\s\(?)([\d.,]+)\s?(g|kg|ml|l|szt\.?|opak\.?|dn\.|dni)(\)?)$/u.exec(core0) || /^()()([\d.,]+)\s?(szt\.?|opak\.?|dn\.|dni)(\)?)$/u.exec(core0);
          if (q)
              return lead + (q[1] ? run(q[1], depth + 1) : '') + q[2] + q[3] + ' ' + (UNIT[q[4]] || q[4]) + q[5] + tail;
          for (const re of SPLITS) {
              if (!re.test(core0))
                  continue;
              const t = core0.split(re).map((b, i) => (i % 2 ? b : run(b, depth + 1))).join('');
              if (t !== core0)
                  return lead + t + tail;
          }
          return s;
      }
      return (s) => run(s);
  }

  var translate = null;
  var MONTHS = { stycznia: "January", lutego: "February", marca: "March", kwietnia: "April", maja: "May", czerwca: "June", lipca: "July", sierpnia: "August", "września": "September", "października": "October", listopada: "November", grudnia: "December" };
  var RE_DATE = /(\d{1,2}) (stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)(?![\p{L}])/gu;
  function translator() {
    if (!translate) {
      var tr = createTranslator(root.JBDict || {});
      translate = function (s) { return tr(typeof s === "string" ? s.replace(RE_DATE, function (_, d, m) { return d + " " + MONTHS[m]; }).replace(/^(\s*)(\d+) z (\d+)(\s*)$/, "$1$2 of $3$4") : s); };
    }
    return translate;
  }
  /** Tłumaczy napisy w definicji dokumentu PDF (pdfmake) albo w dowolnym obiekcie z polami text. */
  function deep(v, key) {
    if (typeof v === "string") return key === "text" || key === "title" || key === "subject" || key === "item" ? translator()(v) : v;
    if (Array.isArray(v)) return v.map(function (x) { return typeof x === "string" ? deep(x, "item") : deep(x); });
    if (typeof v === "function") return function () { return deep(v.apply(this, arguments)); };
    if (!v || typeof v !== "object" || Object.getPrototypeOf(v) !== Object.prototype) return v;
    var o = {};
    for (var k in v) o[k] = /^(widths|heights|margin|pageMargins|fit|dash|styles|style|image|svg|alignment|color|fillColor|noI18n)$/.test(k) || v.noI18n ? v[k] : deep(v[k], typeof v[k] === "string" ? (k === "text" || k === "title" || k === "subject" ? k : "") : "");
    return o;
  }
  // Ceny pakietów i produktów poza Polską. Te same kwoty: lib/ceny.js.
  var PRICES = {
    gb: { "49.99": 14.49, "149.99": 42.49, "399.99": 112.99, "50": 14.49, "500": 140.99, "199": 56.49, "24.99": 7.49, "44.99": 12.99, "359": 101.49, "99": 27.99, "990": 279.49, "0": 0 },
    eu: { "15.99": 15.99, "49.99": 17.99, "149.99": 54.09, "399.99": 144.19, "50": 17.99, "500": 180.19, "199": 71.69, "24.99": 8.99, "44.99": 16.19, "359": 129.39, "99": 35.69, "990": 356.79, "0": 0 }
  };
  var AMOUNT = "(15[.,]99|49[.,]99|149[.,]99|399[.,]99|24[.,]99|44[.,]99|500|199|359|990|99|50|0)";
  var RE_PL = new RegExp("(^|[^\\d.,])" + AMOUNT + "[\\s\\u00a0]zł(?![\\p{L}])", "giu"), RE_EN = new RegExp("PLN[\\s\\u00a0]" + AMOUNT + "(?![\\d.,]*\\d)", "g");
  root.JBI18n = { translator: translator, createTranslator: createTranslator, deep: deep };
  if (typeof document === "undefined") return;

  var me = document.currentScript, dicts = (me && me.getAttribute("data-dict")) || "core";
  var q = new URLSearchParams(location.search);
  function cookie(n) { var m = new RegExp("(?:^|; )" + n + "=([^;]*)").exec(document.cookie); return m ? m[1] : ""; }
  function remember(n, v) {
    var d = /(^|\.)jembezpiecznie\.com$/.test(location.hostname) ? "; domain=.jembezpiecznie.com" : "";
    document.cookie = n + "=" + v + "; path=/; max-age=31536000; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "") + d;
    try { localStorage.setItem(n, v); } catch (e) {}
  }
  function read(n) { var c = cookie(n); if (c) return c; try { return localStorage.getItem(n) || ""; } catch (e) { return ""; } }

  var fixed = me && me.getAttribute("data-lang");            // strona ma jeden język (np. /en/), wybór tylko zapamiętujemy
  var lang = fixed || q.get("lang");
  if (lang === "pl" || lang === "en") { if (!fixed || q.get("lang")) remember("jb_lang", lang); }
  else {
    lang = read("jb_lang");
    if (lang !== "pl" && lang !== "en") lang = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "pl"]).some(function (l) { return /^pl\b/i.test(l); }) ? "pl" : "en";
  }
  var market = q.get("country");
  if (market === "pl" || market === "gb" || market === "eu") remember("jb_market", market);
  else market = read("jb_market");
  var chosen = market === "pl" || market === "gb" || market === "eu";
  if (!chosen) { try { market = sessionStorage.getItem("jb_market_hint") || "pl"; } catch (e) { market = "pl"; } }
  try { localStorage.setItem("qa_lang", lang); } catch (e) {}
  root.JBLang = lang;
  document.documentElement.lang = lang;

  function money(s) {
    if (s.toLowerCase().indexOf("zł") < 0 && s.indexOf("PLN") < 0) return s;
    if (market !== "pl") {
      var show = function (a) { var v = PRICES[market][a.replace(",", ".")], n = v ? v.toFixed(2) : "0"; return lang === "en" ? (market === "gb" ? "£" : "€") + n : n.replace(".", ",") + "\u00a0" + (market === "gb" ? "£" : "€"); };
      // Kwota bez ceny na danym rynku (dodatek RASFF w funtach) zostaje w złotych.
      var has = function (a) { return a.replace(",", ".") in PRICES[market]; };
      s = s.replace(RE_PL, function (m, p, a) { return has(a) ? p + show(a) : m; }).replace(RE_EN, function (m, a) { return has(a) ? show(a) : m; });
    }
    return lang === "en" ? s.replace(/(\d[\d ]*(?:[.,]\d+)?)[\s\u00a0]zł(?![\p{L}])/giu, function (_, n) { return "PLN\u00a0" + n.replace(",", "."); }) : s;
  }
  function t(s) { s = String(s); return money(lang === "en" ? translator()(s) : s); }

  var ATTR = ["placeholder", "title", "aria-label", "alt", "data-label", "data-feature", "data-buy-label"], mine = new WeakMap(), orig = new Map();
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|CODE|NOSCRIPT)$/;
  function skipped(el) { for (; el; el = el.parentElement) if (SKIP.test(el.tagName) || el.hasAttribute("data-no-i18n")) return true; return false; }
  function text(n) {
    var v = n.nodeValue;
    if (!v || mine.get(n) === v || !/\p{L}|\d/u.test(v)) return;
    var x = t(v); mine.set(n, x);
    if (/zł|PLN/i.test(v)) orig.set(n, v); else orig.delete(n);        // ceny przeliczamy bez przeładowania po zmianie kraju
    if (x !== v) n.nodeValue = x;
  }
  function attrs(el) {
    for (var i = 0; i < ATTR.length; i++) { var v = el.getAttribute(ATTR[i]); if (v) { var x = t(v); if (x !== v) el.setAttribute(ATTR[i], x); } }
    if (el.tagName === "INPUT" && /^(button|submit)$/.test(el.type) && el.value) { var y = t(el.value); if (y !== el.value) el.value = y; }
  }
  function visit(n) {
    if (n.nodeType === 3) { if (!skipped(n.parentElement)) text(n); return; }
    if (n.nodeType !== 1 || SKIP.test(n.tagName) && n.tagName !== "TEXTAREA" || n.hasAttribute("data-no-i18n")) return;
    attrs(n);
    if (n.tagName === "TEXTAREA") return;
    for (var c = n.firstChild; c; c = c.nextSibling) visit(c);
  }
  function start() {
    visit(document.documentElement);
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === "childList") m.addedNodes.forEach(function (n) { if (n.parentElement && !skipped(n.parentElement)) visit(n); });
        else if (m.type === "characterData") { if (!skipped(m.target.parentElement)) text(m.target); }
        else if (!skipped(m.target)) attrs(m.target);
      });
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  // Tłumaczymy całą stronę naraz przed pokazaniem, żeby nie migała po polsku. Gdyby coś zawiodło, strona pokaże się po 2,5 s.
  function boot() {
    var hide = null, show = function () { if (hide) { hide.remove(); hide = null; } };
    if (lang === "en" || market !== "pl") { hide = document.createElement("style"); hide.textContent = "body{visibility:hidden!important}"; document.head.appendChild(hide); setTimeout(show, 2500); }
    var go = function () { try { start(); picker(); } finally { show(); } };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
  function redraw(m) {
    market = m; root.JBMarket = root.JBI18n.market = m;
    orig.forEach(function (v, n) { var x = t(v); mine.set(n, x); n.nodeValue = x; });
    document.querySelectorAll("[data-market-picker] select").forEach(function (e) { e.value = m; });
    try { root.dispatchEvent(new CustomEvent("jb-market", { detail: m })); } catch (e) {}
  }
  function setLang(l) { remember("jb_lang", l); var u = new URL(location.href); u.searchParams.delete("lang"); location.replace(u.toString()); }
  function setMarket(m) { remember("jb_market", m); try { sessionStorage.removeItem("jb_market_hint"); } catch (e) {} var u = new URL(location.href); if (u.searchParams.has("country")) { u.searchParams.delete("country"); history.replaceState(history.state, "", u.toString()); } redraw(m); }

  // Wybór kraju i waluty: <div data-market-picker></div>
  function picker() {
    document.querySelectorAll("[data-market-picker]:empty").forEach(function (box) {
      var id = "jbMarket" + Math.random().toString(36).slice(2, 7);
      box.innerHTML = '<label for="' + id + '" style="display:block;font-weight:700;margin:0 0 6px">' + (lang === "en" ? "Your country and currency" : "Twój kraj i waluta") + '</label><select id="' + id + '" style="width:100%;max-width:340px;min-height:44px;font-size:16px">' +
        [["pl", "Polska: złote (zł)", "Poland: zloty (PLN)"], ["gb", "Wielka Brytania: funty (£)", "United Kingdom: pounds (£)"], ["eu", "Inny kraj: euro (€)", "Other country: euro (€)"]].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === market ? " selected" : "") + ">" + (lang === "en" ? o[2] : o[1]) + "</option>"; }).join("") + "</select>";
      box.setAttribute("data-no-i18n", "");
      box.querySelector("select").addEventListener("change", function (e) { setMarket(e.target.value); });
    });
  }
  root.JBI18n.lang = lang; root.JBI18n.market = market; root.JBI18n.t = t; root.JBI18n.setLang = setLang; root.JBI18n.setMarket = setMarket; root.JBI18n.picker = picker; root.JBI18n.remember = remember;
  // Sama liczba dla tabel, w których waluta stoi w nazwie wiersza: price("24,99") → "8.99"
  root.JBI18n.price = function (a) { var k = String(a).replace(",", "."), n = market === "pl" ? k : k === "0" ? "0" : PRICES[market][k] ? PRICES[market][k].toFixed(2) : k; return lang === "en" ? n : n.replace(".", ","); };
  root.JBI18n.currency = function () { return market === "pl" ? (lang === "en" ? "PLN" : "zł") : market === "gb" ? "£" : "€"; };
  root.JBMarket = market;

  if (lang === "en") {
    dicts.split(",").forEach(function (d) { document.write('<script src="/i18n/d-' + d.trim() + ".js?v=" + "20261227-2" + '"><\/script>'); });
    document.addEventListener("DOMContentLoaded", function () { var l = document.querySelector('link[rel="manifest"][href$="/quality/manifest.webmanifest"]'); if (l) l.href = "/quality/manifest.en.webmanifest"; });
    ["alert", "confirm", "prompt"].forEach(function (f) { var o = root[f]; if (o) root[f] = function (m) { var a = [].slice.call(arguments); a[0] = t(m); return o.apply(root, a); }; });
    document.write("<script>JBI18n._start()<\/script>");
    root.JBI18n._start = function () { translator(); boot(); };
  } else boot();
  // Pierwsza wizyta: serwer podpowiada walutę według kraju połączenia. Nie przekierowujemy i nie blokujemy innych cen.
  if (!chosen) {
    var hinted = false; try { hinted = !!sessionStorage.getItem("jb_market_hint"); } catch (e) {}
    if (!hinted) fetch("https://qasupport.jembezpiecznie.com/api/jb-links?country=pl").then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.suggested) return;
      try { sessionStorage.setItem("jb_market_hint", d.suggested); } catch (e) { return; }
      if (d.suggested !== "pl" && document.querySelector("[data-market-picker]")) redraw(d.suggested);
    }).catch(function () {});
  }
})(typeof window !== "undefined" ? window : globalThis);
