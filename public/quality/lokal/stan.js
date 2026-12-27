// Zapis „Mojego lokalu”: na urządzeniu od razu, na koncie po chwili. Wygrywa nowsza wersja. Autor: MT
(function () {
  var K = "qa-lokal-v1", timer = null, stan = null;
  function lok() { try { return JSON.parse(localStorage.getItem(K) || "null"); } catch (e) { return null; } }
  function zapLok() { try { localStorage.setItem(K, JSON.stringify(stan)); } catch (e) {} }
  async function api(body) {
    var h = await window.QualityAuth.headers({ "content-type": "application/json" });
    return fetch("/api/quality-account?mode=lokal", { method: "POST", headers: h, body: JSON.stringify(body) });
  }
  async function kto() { try { var s = await window.QualityAuth.session(); return s ? JSON.parse(atob(s.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub || "" : ""; } catch (e) { return ""; } }
  async function wczytaj() {
    var l = lok(), id = await kto(), z = null;
    if (l && l.kto && id && l.kto !== id) l = null; // inne konto na tym samym telefonie
    try { var r = await api({ action: "get" }), d = await r.json(); if (r.ok && d.ok) z = d.stan; } catch (e) {}
    var w = z && (!l || (z.upd || 0) >= (l.upd || 0)) ? z : l;
    stan = JBLokal.czysc(w || {}); stan.kto = id; zapLok(); return stan;
  }
  async function wyslij() { clearTimeout(timer); timer = null; try { var r = await api({ action: "save", stan: stan }), d = await r.json(); return !!(r.ok && d.saved); } catch (e) { return false; } }
  function zapisz(cb) { stan.upd = Date.now(); zapLok(); clearTimeout(timer); timer = setTimeout(async function () { var ok = await wyslij(); if (cb) cb(ok); }, 900); }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && timer) wyslij(); });
  window.JBStan = { wczytaj: wczytaj, zapisz: zapisz, api: api, stan: function () { return stan; }, ustaw: function (s) { var k = stan && stan.kto; stan = s; stan.kto = k; } };
})();
