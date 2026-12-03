// Kreator etykiety – „Mój format etykiety”: wgrany wzór firmy (PDF lub obraz), na który kreator nanosi pełną treść
// z karty produktu w każdym języku. Pola rozmieszcza użytkownik (lub propozycja AI), tekst dopasowuje się do pola,
// a kreator pilnuje minimalnej wysokości litery „x” (art. 13 ust. 2 rozp. 1169/2011) i cyfr ilości netto.
// Formaty zapisywane w przeglądarce (localStorage) i w pliku JSON – jeden format firmy dla wszystkich produktów. Autor: MT, 03.12.2026
(function () {
  "use strict";
  const K = () => window.JBKreator, UI = () => window.JBKreatorUI, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const STORE = "jb_kreator_formats_v1";
  const FIELDS = [
    ["all", "Cała treść (jeden blok)"], ["name", "Nazwa produktu"], ["ingredients", "Składniki z alergenami"], ["mayContain", "Może zawierać"],
    ["statements", "Napisy obowiązkowe (np. MAP, słodziki)"], ["net", "Ilość netto ℮"], ["date", "Data trwałości"], ["storage", "Przechowywanie, po otwarciu"],
    ["usage", "Sposób użycia"], ["lot", "Partia"], ["origin", "Pochodzenie"], ["operator", "Producent / podmiot"], ["importer", "Importer"],
    ["nutrition", "Tabela wartości odżywczej"], ["brand", "Marka"],
  ];
  const FNAME = Object.fromEntries(FIELDS);
  const FONTS = [["Arial, Helvetica, sans-serif", "Arial", 0.519], ["Verdana, sans-serif", "Verdana", 0.545], ["'Times New Roman', Times, serif", "Times New Roman", 0.448], ["Georgia, serif", "Georgia", 0.481]];
  const REQUIRED = ["name", "ingredients", "net", "date", "lot", "operator"];
  const COLORS = ["#e4007c", "#0a84ff", "#ff9f0a", "#30d158", "#bf5af2", "#ff453a", "#64d2ff", "#ffd60a"];

  let fmt = null, img = null, sel = -1, field = "all", drag = null, lang = "pl", edit = true;

  // ---------- Treść pól ----------
  const deEnt = (s) => { const t = document.createElement("textarea"); t.innerHTML = s; return t.value; };
  function runs(html, bold = false) { // „Składniki: mąka <b>pszenna</b>” → [{t,b}]
    const out = []; let b = bold;
    for (const part of String(html || "").split(/(<\/?b>)/)) { if (part === "<b>") b = true; else if (part === "</b>") b = bold; else if (part) out.push({ t: deEnt(part.replace(/<[^>]+>/g, "")), b }); }
    return out;
  }
  function noHeader(rs) { // pole z nadrukowanym nagłówkiem na wzorze: „Składniki: …” → „…”
    const r = rs.map((x) => ({ ...x })); const i = r.findIndex((x) => x.t.trim());
    if (i >= 0) { const m = r[i].t.match(/^[^:]{2,60}:\s*/); if (m) r[i].t = r[i].t.slice(m[0].length); }
    return r;
  }
  function fieldRuns(f, l, box) {
    const card = UI().card(), b = K().build(card, l, { html: true }).blocks;
    const plain = (s) => (s ? [{ t: String(s), b: false }] : []);
    const strip = (r) => (box.header ? noHeader(r) : r);
    switch (f) {
      case "name": return b.name ? [{ t: b.name, b: true }] : [];
      case "brand": return plain(card.brand);
      case "ingredients": return strip(runs(b.ingredients));
      case "statements": return plain((b.statements || []).join(" "));
      case "all": { // pomija elementy, które mają na wzorze własne pole
        const own = new Set(fmt.boxes.map((x) => x.field)), r = own.has("name") ? [] : [{ t: b.name || "", b: true }, { t: "\n" }];
        for (const k of ["ingredients", "mayContain", "statements", "net", "date", "storage", "usage", "lot", "origin", "operator", "importer"].filter((k) => !own.has(k))) {
          const v = k === "statements" ? (b.statements || []).join(" ") : b[k];
          if (v) r.push(...(k === "ingredients" ? runs(v) : plain(v)), { t: "\n" });
        }
        return r;
      }
      default: return strip(plain(b[f]));
    }
  }
  function multiRuns(f, box) { // jedna etykieta na wszystkie języki: kolejne języki w tym samym polu
    const L = fmt.multi ? UI().langs() : [lang];
    const out = [];
    L.forEach((l, i) => { const r = fieldRuns(f, l, box); if (!r.length) return; if (out.length) out.push({ t: f === "name" ? " / " : "\n" }); if (L.length > 1 && f !== "name" && f !== "brand") out.push({ t: l.toUpperCase() + ": ", b: true }); out.push(...r); });
    return out;
  }

  // ---------- Dopasowanie tekstu do pola ----------
  function wrap(ctx, rs, width, fs, font) {
    const lines = [[]]; let x = 0;
    const setF = (b) => (ctx.font = `${b ? "700" : "400"} ${fs}px ${font}`);
    for (const r of rs) {
      for (const tok of String(r.t).split(/(\n| )/)) {
        if (tok === "\n") { lines.push([]); x = 0; continue; }
        if (!tok) continue;
        setF(r.b); const w = ctx.measureText(tok).width;
        if (tok === " ") { if (x > 0) { lines.at(-1).push({ t: " ", b: r.b, w }); x += w; } continue; }
        if (x + w > width && x > 0) { const ln = lines.at(-1); while (ln.length && ln.at(-1).t === " ") x -= ln.pop().w; lines.push([]); x = 0; }
        lines.at(-1).push({ t: tok, b: r.b, w }); x += w;
      }
    }
    return lines;
  }
  function fitText(ctx, rs, box, font) {
    let lo = 3, hi = Math.max(4, Math.min(box.h * 0.95, 400)), best = null;
    for (let k = 0; k < 18; k++) {
      const fs = (lo + hi) / 2, lines = wrap(ctx, rs, box.w, fs, font), h = lines.length * fs * 1.22;
      if (h <= box.h) { best = { fs, lines }; lo = fs; } else hi = fs;
    }
    return best || { fs: lo, lines: wrap(ctx, rs, box.w, lo, font), over: true };
  }
  function nutRows(box) {
    const L = fmt.multi ? UI().langs() : [lang], card = UI().card();
    const bs = L.map((l) => K().build(card, l).blocks.nutrition).filter(Boolean);
    if (!bs.length) return null;
    return { head: bs.map((n) => n.head).join(" / "), rows: bs[0].rows.map((r, i) => [bs.map((n) => n.rows[i][0]).join(" / "), r[1], /^(w tym|davon|of which|z toho|dont|в том|z toh|v tom)/i.test(bs[0].rows[i][0])]) };
  }
  function drawNutrition(ctx, box, font, color, dry) {
    const n = nutRows(box); if (!n) return null;
    const labWof = (fs) => { ctx.font = `400 ${fs}px ${font}`; return box.w - Math.max(...n.rows.map((r) => ctx.measureText(r[1]).width)) - fs * 0.8; };
    const measure = (fs) => { const labW = labWof(fs); let h = fs * 1.35 * wrap(ctx, [{ t: n.head, b: true }], box.w, fs, font).length + fs * 0.3; const rl = n.rows.map((r) => wrap(ctx, [{ t: r[0] }], labW - (r[2] ? fs : 0), fs, font)); rl.forEach((l) => (h += l.length * fs * 1.2 + fs * 0.3)); return { h, rl }; };
    let lo = 3, hi = Math.min(box.h / 4, 120), fs = lo;
    for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (measure(m).h <= box.h) { fs = m; lo = m; } else hi = m; }
    const { rl } = measure(fs);
    if (!dry) {
      let y = box.y; ctx.fillStyle = color; ctx.strokeStyle = color; ctx.textBaseline = "top";
      for (const ln of wrap(ctx, [{ t: n.head, b: true }], box.w, fs, font)) { drawLine(ctx, ln, box.x, y, fs, font); y += fs * 1.35; }
      ctx.lineWidth = Math.max(1, fs * 0.12); ctx.beginPath(); ctx.moveTo(box.x, y); ctx.lineTo(box.x + box.w, y); ctx.stroke(); y += fs * 0.3;
      n.rows.forEach((r, i) => {
        const y0 = y; for (const ln of rl[i]) { drawLine(ctx, ln, box.x + (r[2] ? fs : 0), y, fs, font); y += fs * 1.2; }
        ctx.font = `400 ${fs}px ${font}`; ctx.textAlign = "right"; ctx.fillText(r[1], box.x + box.w, y0); ctx.textAlign = "left";
        y += fs * 0.15; ctx.lineWidth = Math.max(0.5, fs * 0.05); ctx.beginPath(); ctx.moveTo(box.x, y); ctx.lineTo(box.x + box.w, y); ctx.stroke(); y += fs * 0.15;
      });
    }
    return { fs, over: measure(fs).h > box.h };
  }
  function drawLine(ctx, ln, x, y, fs, font) { for (const w of ln) { ctx.font = `${w.b ? "700" : "400"} ${fs}px ${font}`; ctx.fillText(w.t, x, y); x += w.w; } }

  // ---------- Rysowanie wzoru ----------
  function px(b) { return { x: b.x * img.width, y: b.y * img.height, w: b.w * img.width, h: b.h * img.height }; }
  function draw(canvas, withGuides, l = lang) {
    const prev = lang; lang = l;
    const ctx = canvas.getContext("2d"); canvas.width = img.width; canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    const font = (FONTS.find((f) => f[0] === fmt.font) || FONTS[0]), pxmm = img.width / fmt.widthMm, report = [];
    const sz = K().minSizes(UI().card());
    fmt.boxes.forEach((b, i) => {
      const r = px(b); let res;
      if (b.bg) { ctx.fillStyle = b.bg; ctx.fillRect(r.x, r.y, r.w, r.h); }
      if (b.field === "nutrition") res = drawNutrition(ctx, r, font[0], fmt.color, false);
      else {
        const rs = multiRuns(b.field, b);
        if (rs.length) {
          res = fitText(ctx, rs, r, font[0]);
          ctx.fillStyle = fmt.color; ctx.textBaseline = "top";
          const lh = res.fs * 1.22; let y = r.y + (b.valign === "middle" ? Math.max(0, (r.h - res.lines.length * lh) / 2) : 0);
          for (const ln of res.lines) { const w = ln.reduce((a, x) => a + x.w, 0); drawLine(ctx, ln, r.x + (b.align === "center" ? (r.w - w) / 2 : b.align === "right" ? r.w - w : 0), y, res.fs, font[0]); y += lh; }
        }
      }
      if (res) {
        const xh = (res.fs * font[2]) / pxmm, cap = (res.fs * 0.716) / pxmm;
        const bad = []; if (xh + 1e-6 < sz.xHeight) bad.push(`litera „x” ${xh.toFixed(2).replace(".", ",")} mm < ${String(sz.xHeight).replace(".", ",")} mm`);
        const netHere = b.field === "net" || (b.field === "all" && !fmt.boxes.some((x) => x.field === "net"));
        if (netHere && sz.digits && cap < sz.digits) bad.push(`cyfry ilości netto ${cap.toFixed(1).replace(".", ",")} mm < ${sz.digits} mm`);
        if (netHere && sz.eSign && cap < sz.eSign) bad.push(`znak ℮ ${cap.toFixed(1).replace(".", ",")} mm < 3 mm`);
        if (res.over) bad.push("tekst nie mieści się w polu");
        report[i] = { xh, bad };
      } else report[i] = { xh: null, bad: [] };
      if (withGuides) {
        const c = COLORS[i % COLORS.length], s = Math.max(2, img.width / 400);
        ctx.save(); ctx.strokeStyle = report[i].bad.length ? "#ff3b30" : c; ctx.lineWidth = s * (i === sel ? 2 : 1); ctx.setLineDash(i === sel ? [] : [s * 4, s * 3]); ctx.strokeRect(r.x, r.y, r.w, r.h);
        ctx.setLineDash([]); ctx.fillStyle = report[i].bad.length ? "#ff3b30" : c; const tag = `${i + 1}. ${FNAME[b.field]}`; ctx.font = `700 ${Math.max(12, img.width / 55)}px Arial`; const tw = ctx.measureText(tag).width + s * 4;
        ctx.globalAlpha = 0.9; ctx.fillRect(r.x, Math.max(0, r.y - img.width / 45), tw, img.width / 45); ctx.globalAlpha = 1; ctx.fillStyle = "#fff"; ctx.textBaseline = "middle"; ctx.fillText(tag, r.x + s * 2, Math.max(0, r.y - img.width / 45) + img.width / 90);
        if (i === sel) { const hs = Math.max(14, img.width / 45); ctx.fillStyle = c; ctx.fillRect(r.x + r.w - hs / 2, r.y + r.h - hs / 2, hs, hs); }
        ctx.restore();
      }
    });
    lang = prev;
    return report;
  }

  // ---------- Interfejs ----------
  function mount() {
    if ($("kFmt") || !$("kOut")) return;
    const el = document.createElement("div"); el.className = "card"; el.id = "kFmt";
    el.innerHTML = `<h2>Mój format etykiety (wzór firmy)</h2>
      <p class="muted" style="margin-top:0">Wgraj swój projekt etykiety – PDF z drukarni lub zdjęcie/grafikę (PNG, JPG). Zaznacz na nim pola, a kreator naniesie pełną treść z karty produktu: w każdym języku osobno albo wszystkie języki na jednym wzorze. Format zapisujesz raz i używasz dla każdego produktu.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn small" style="margin:0;cursor:pointer">📎 Wgraj wzór (PDF / obraz)<input type="file" id="kfFile" accept="image/*,application/pdf,.pdf" hidden></label>
        <select id="kfList" style="flex:1;min-width:170px"></select><button type="button" class="btn small ghost" id="kfDel">Usuń format</button>
        <label class="btn small ghost" style="margin:0;cursor:pointer">Wczytaj format z pliku<input type="file" id="kfImport" accept="application/json,.json" hidden></label></div>
      <div class="muted" id="kfSt" style="margin-top:6px"></div>
      <div id="kfWork" hidden>
        <div class="row"><div><label>Nazwa formatu</label><input id="kfName" placeholder="np. Tacka 250 g – wzór firmy"></div>
          <div><label>Szerokość etykiety po wydruku, mm</label><input id="kfW" inputmode="decimal"></div><div><label>Wysokość, mm</label><input id="kfH" inputmode="decimal" disabled></div></div>
        <div class="row"><div><label>Krój pisma</label><select id="kfFont">${FONTS.map((f) => `<option value="${esc(f[0])}">${f[1]}</option>`).join("")}</select></div>
          <div><label>Kolor tekstu</label><input id="kfColor" type="color" value="#111111" style="height:42px"></div>
          <div><label>Języki</label><select id="kfMulti"><option value="">osobna etykieta dla każdego języka</option><option value="1">wszystkie języki na jednym wzorze</option></select></div></div>
        <label>Pole do zaznaczenia na wzorze – wybierz i przeciągnij palcem lub myszą po wzorze</label>
        <div id="kfFields" style="display:flex;gap:6px;flex-wrap:wrap"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn small ghost" id="kfAi">✨ Zaproponuj rozmieszczenie (AI)</button>
          <button type="button" class="btn small ghost" id="kfMode">👁️ Podgląd bez ramek</button><span id="kfLangs" style="display:flex;gap:6px;flex-wrap:wrap"></span></div>
        <div style="margin-top:10px;overflow:auto;border-radius:10px;background:#2a2f36;padding:6px"><canvas id="kfCanvas" style="width:100%;height:auto;touch-action:none;display:block;background:#fff;border-radius:6px"></canvas></div>
        <div id="kfBox"></div><div id="kfRep"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="btn small" id="kfSave">Zapisz format</button><button type="button" class="btn small ghost" id="kfExport">Zapisz format do pliku</button>
          <button type="button" class="btn small ghost" id="kfPng">🖼️ Pobierz PNG</button><button type="button" class="btn small ghost" id="kfPdf">📄 PDF wszystkich wersji</button>
          <button type="button" class="btn small" id="kfCheck">✅ Sprawdź prawnie ten projekt</button></div>
        <p class="muted">Kreator kontroluje wysokość litery „x” (min. 1,2 mm; 0,9 mm na opakowaniu poniżej 80 cm²), wysokość cyfr ilości netto i znaku ℮ – na podstawie podanej szerokości etykiety. Nazwa i ilość netto muszą być w jednym polu widzenia (art. 13 ust. 5). Projekt do druku zatwierdzasz w swojej procedurze (BRCGS 5.2.1).</p>
      </div>`;
    $("kOut").after(el);
    bind(); list();
  }

  function formats() { try { return JSON.parse(localStorage.getItem(STORE) || "[]"); } catch { return []; } }
  function list() { const L = formats(); $("kfList").innerHTML = `<option value="">Zapisane formaty (${L.length})</option>` + L.map((f) => `<option value="${esc(f.id)}" ${fmt && fmt.id === f.id ? "selected" : ""}>${esc(f.name || "bez nazwy")}</option>`).join(""); }
  const st = (t) => ($("kfSt").textContent = t);

  async function loadFile(file) {
    st("Wczytuję wzór…");
    let url, mm = null;
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
      const P = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/";
      if (!window.pdfjsLib) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = P + "pdf.min.js"; s.onload = ok; s.onerror = () => no(new Error("Nie udało się wczytać modułu PDF")); document.head.appendChild(s); });
      pdfjsLib.GlobalWorkerOptions.workerSrc = P + "pdf.worker.min.js";
      const doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise, pg = await doc.getPage(1), v1 = pg.getViewport({ scale: 1 });
      mm = [(v1.width * 25.4) / 72, (v1.height * 25.4) / 72]; // wymiar strony PDF = wymiar etykiety (projekt z drukarni)
      const vp = pg.getViewport({ scale: Math.min(6, 2000 / Math.max(v1.width, v1.height)) }), c = document.createElement("canvas");
      c.width = Math.round(vp.width); c.height = Math.round(vp.height); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvasContext: x, viewport: vp }).promise; url = c.toDataURL("image/jpeg", 0.9);
    } else {
      url = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => no(new Error("Nie udało się odczytać pliku")); fr.readAsDataURL(file); });
      const im = await loadImg(url), k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      url = c.toDataURL("image/jpeg", 0.9);
    }
    img = await loadImg(url);
    fmt = { id: "f" + Date.now().toString(36), name: file.name.replace(/\.[^.]+$/, ""), img: url, widthMm: mm ? +mm[0].toFixed(1) : 100, font: FONTS[0][0], color: "#111111", multi: false, boxes: [] };
    sel = -1; open();
    st(mm ? `Wzór wczytany. Wymiar z PDF: ${mm[0].toFixed(0)} × ${mm[1].toFixed(0)} mm. Zaznacz pola albo użyj „Zaproponuj rozmieszczenie”.` : "Wzór wczytany. Podaj szerokość etykiety po wydruku w mm – od niej zależy kontrola wielkości liter.");
  }
  const loadImg = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error("To nie jest obraz")); im.src = src; });

  function open() {
    $("kfWork").hidden = false;
    $("kfName").value = fmt.name || ""; $("kfW").value = String(fmt.widthMm).replace(".", ","); $("kfFont").value = fmt.font; $("kfColor").value = fmt.color; $("kfMulti").value = fmt.multi ? "1" : "";
    $("kfFields").innerHTML = FIELDS.map(([k, t]) => `<button type="button" class="btn small ${k === field ? "" : "ghost"}" data-ff="${k}">${esc(t)}</button>`).join("");
    redraw();
  }
  function redraw() {
    if (!fmt || !img) return;
    $("kfH").value = (fmt.widthMm * img.height / img.width).toFixed(1).replace(".", ",");
    const L = UI().langs(); if (!L.includes(lang)) lang = "pl";
    $("kfLangs").innerHTML = fmt.multi ? "" : L.map((l) => `<button type="button" class="btn small ${l === lang ? "" : "ghost"}" data-fl="${l}">${esc(K().LANG_NAME[l] || l)}</button>`).join("");
    const rep = draw($("kfCanvas"), edit);
    const b = fmt.boxes[sel];
    $("kfBox").innerHTML = b ? `<div class="row" style="margin-top:8px"><div><label>Pole ${sel + 1}</label><select id="kfbF">${FIELDS.map(([k, t]) => `<option value="${k}" ${k === b.field ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div>
      <div><label>Wyrównanie</label><select id="kfbA"><option value="left">do lewej</option><option value="center" ${b.align === "center" ? "selected" : ""}>do środka</option><option value="right" ${b.align === "right" ? "selected" : ""}>do prawej</option></select></div></div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:6px"><label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--text)"><input type="checkbox" id="kfbH" style="width:auto" ${b.header ? "checked" : ""}> nagłówek jest nadrukowany na wzorze (bez „Składniki:” itp.)</label>
      <label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--text)"><input type="checkbox" id="kfbBg" style="width:auto" ${b.bg ? "checked" : ""}> zakryj tło pola na biało</label>
      <button type="button" class="btn small ghost" id="kfbDel">Usuń pole</button></div>` : `<p class="muted" style="margin:8px 0 0">${fmt.boxes.length ? "Dotknij pola na wzorze, aby je przesunąć, zmienić rozmiar (kwadrat w rogu) lub ustawienia." : "Wybierz pole powyżej i przeciągnij po wzorze, żeby wskazać jego miejsce. Najprościej: jedno pole „Cała treść” + „Tabela wartości odżywczej”."}</p>`;
    const used = new Set(fmt.boxes.map((x) => x.field)), card = UI().card();
    const miss = used.has("all") ? [] : REQUIRED.filter((k) => !used.has(k)).concat(!used.has("nutrition") && !card.nutritionExempt ? ["nutrition"] : []);
    const bad = rep.map((r, i) => r.bad.length ? `<li><b>${i + 1}. ${esc(FNAME[fmt.boxes[i].field])}</b>: ${esc(r.bad.join("; "))} – powiększ pole, skróć tekst lub zmniejsz liczbę języków na wzorze.</li>` : "").join("");
    const ok = rep.filter((r) => r.xh != null && !r.bad.length).length;
    $("kfRep").innerHTML = !fmt.boxes.length ? "" : `<h3 style="font-size:15px;margin:12px 0 6px">Kontrola projektu (${fmt.multi ? "wszystkie języki" : K().LANG_NAME[lang]})</h3><ul style="margin:0;padding-left:18px">${miss.length ? `<li style="color:#ff9f43"><b>Brak pól na wzorze:</b> ${esc(miss.map((k) => FNAME[k]).join(", "))}.</li>` : ""}${bad}${ok ? `<li style="color:#3bd6a2">Pola z czytelnym tekstem: ${ok}.</li>` : ""}</ul>`;
  }
  function pos(e) { const c = $("kfCanvas"), r = c.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; }
  function hit(p) {
    const h = 0.03;
    if (sel >= 0) { const b = fmt.boxes[sel]; if (Math.abs(p.x - (b.x + b.w)) < h && Math.abs(p.y - (b.y + b.h)) < h * img.width / img.height) return { i: sel, resize: true }; }
    for (let i = fmt.boxes.length - 1; i >= 0; i--) { const b = fmt.boxes[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return { i, resize: false }; }
    return null;
  }

  function bind() {
    $("kfFile").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { await loadFile(f); } catch (err) { st("Nie udało się wczytać wzoru: " + (err.message || err)); } };
    $("kfList").onchange = async () => { const f = formats().find((x) => x.id === $("kfList").value); if (!f) return; fmt = JSON.parse(JSON.stringify(f)); img = await loadImg(fmt.img); sel = -1; open(); st(`Wczytano format „${fmt.name}”.`); };
    $("kfDel").onclick = () => { const id = $("kfList").value; if (!id || !confirm("Usunąć zapisany format?")) return; localStorage.setItem(STORE, JSON.stringify(formats().filter((x) => x.id !== id))); list(); };
    $("kfImport").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const d = JSON.parse(await f.text()); if (!d.img || !Array.isArray(d.boxes)) throw new Error("to nie jest plik formatu etykiety"); fmt = d; img = await loadImg(d.img); sel = -1; open(); st(`Wczytano format „${d.name}” z pliku.`); } catch (err) { st("Nie udało się wczytać: " + (err.message || err)); } };
    $("kfName").oninput = (e) => (fmt.name = e.target.value);
    $("kfW").oninput = (e) => { const v = Number(String(e.target.value).replace(",", ".")); if (v > 5 && v < 2000) { fmt.widthMm = v; redraw(); } };
    $("kfFont").onchange = (e) => { fmt.font = e.target.value; redraw(); };
    $("kfColor").oninput = (e) => { fmt.color = e.target.value; redraw(); };
    $("kfMulti").onchange = (e) => { fmt.multi = !!e.target.value; redraw(); };
    $("kfFields").onclick = (e) => { const k = e.target.dataset?.ff; if (!k) return; field = k; document.querySelectorAll("#kfFields [data-ff]").forEach((x) => x.classList.toggle("ghost", x.dataset.ff !== k)); sel = -1; redraw(); };
    $("kfLangs").onclick = (e) => { const l = e.target.dataset?.fl; if (l) { lang = l; redraw(); } };
    $("kfMode").onclick = () => { edit = !edit; $("kfMode").textContent = edit ? "👁️ Podgląd bez ramek" : "✏️ Edytuj pola"; redraw(); };
    $("kfBox").addEventListener("change", (e) => { const b = fmt.boxes[sel]; if (!b) return; const id = e.target.id; if (id === "kfbF") b.field = e.target.value; if (id === "kfbA") b.align = e.target.value; if (id === "kfbH") b.header = e.target.checked; if (id === "kfbBg") b.bg = e.target.checked ? "#ffffff" : ""; redraw(); });
    $("kfBox").addEventListener("click", (e) => { if (e.target.id === "kfbDel") { fmt.boxes.splice(sel, 1); sel = -1; redraw(); } });
    const c = $("kfCanvas");
    c.addEventListener("pointerdown", (e) => {
      if (!fmt || !edit) return; const p = pos(e), h = hit(p); c.setPointerCapture(e.pointerId);
      if (h) { sel = h.i; const b = fmt.boxes[sel]; drag = { mode: h.resize ? "resize" : "move", p, b0: { ...b } }; }
      else { sel = -1; drag = { mode: "new", p }; }
      redraw();
    });
    c.addEventListener("pointermove", (e) => {
      if (!drag) return; const p = pos(e), dx = p.x - drag.p.x, dy = p.y - drag.p.y;
      if (drag.mode === "new") { if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return; if (sel < 0) { fmt.boxes.push({ field, x: p.x, y: p.y, w: 0, h: 0, align: field === "name" ? "center" : "left" }); sel = fmt.boxes.length - 1; } const b = fmt.boxes[sel]; b.x = Math.min(drag.p.x, p.x); b.y = Math.min(drag.p.y, p.y); b.w = Math.abs(dx); b.h = Math.abs(dy); }
      else if (drag.mode === "move") { const b = fmt.boxes[sel]; b.x = Math.min(1 - b.w, Math.max(0, drag.b0.x + dx)); b.y = Math.min(1 - b.h, Math.max(0, drag.b0.y + dy)); }
      else { const b = fmt.boxes[sel]; b.w = Math.max(0.03, Math.min(1 - b.x, drag.b0.w + dx)); b.h = Math.max(0.02, Math.min(1 - b.y, drag.b0.h + dy)); }
      redraw();
    });
    const up = () => { if (drag?.mode === "new" && sel >= 0 && (fmt.boxes[sel].w < 0.03 || fmt.boxes[sel].h < 0.015)) { fmt.boxes.splice(sel, 1); sel = -1; } drag = null; redraw(); };
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    $("kfAi").onclick = ai;
    $("kfSave").onclick = () => { const L = formats().filter((x) => x.id !== fmt.id); L.unshift({ ...fmt, savedAt: new Date().toISOString() }); try { localStorage.setItem(STORE, JSON.stringify(L.slice(0, 20))); st(`Format „${fmt.name}” zapisany w tej przeglądarce. Kopię zrób przyciskiem „Zapisz format do pliku”.`); } catch { st("Brak miejsca w przeglądarce – zapisz format do pliku."); } list(); };
    $("kfExport").onclick = () => dl(`Format_etykiety_${slug(fmt.name)}.json`, new Blob([JSON.stringify(fmt)], { type: "application/json" }));
    $("kfPng").onclick = async () => { for (const l of fmt.multi ? ["pl"] : UI().langs()) { const cv = document.createElement("canvas"); draw(cv, false, l); dl(`Etykieta_${slug(UI().card().name)}_${fmt.multi ? "wszystkie_jezyki" : l}.png`, await blob(cv)); } };
    $("kfPdf").onclick = pdf;
    $("kfCheck").onclick = async () => { const cv = document.createElement("canvas"); draw(cv, false); UI().toAnalysis(new File([await blob(cv)], `projekt_${fmt.multi ? "wszystkie" : lang}.png`, { type: "image/png" })); };
    document.addEventListener("jb-kreator-render", () => { if (fmt && img && !$("kfWork").hidden) redraw(); });
  }
  const slug = (s) => String(s || "etykieta").replace(/[^\p{L}\d]+/gu, "_").slice(0, 40);
  const blob = (cv) => new Promise((ok) => cv.toBlob(ok, "image/png"));
  const dl = (name, b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };

  async function pdf() {
    if (!window.pdfMake) for (const s of ["pdfmake.min.js", "vfs_fonts.js"]) await new Promise((ok, no) => { const e = document.createElement("script"); e.src = "https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/" + s; e.onload = ok; e.onerror = () => no(new Error("moduł PDF")); document.head.appendChild(e); });
    const W = (fmt.widthMm * 72) / 25.4, H = (W * img.height) / img.width, content = [];
    for (const l of fmt.multi ? ["pl"] : UI().langs()) { const cv = document.createElement("canvas"); draw(cv, false, l); if (content.length) content.push({ text: "", pageBreak: "before" }); content.push({ image: cv.toDataURL("image/png"), width: W, height: H, absolutePosition: { x: 0, y: 0 } }); }
    window.pdfMake.createPdf({ pageSize: { width: W, height: H }, pageMargins: [0, 0, 0, 0], content, info: { title: `Etykieta – ${UI().card().name || ""}`, creator: "QA Support · Jem Bezpiecznie" } }).download(`Etykieta_${slug(UI().card().name)}_${slug(fmt.name)}.pdf`);
  }

  async function ai() {
    const btn = $("kfAi"); btn.disabled = true; st("Analizuję wzór i proponuję rozmieszczenie pól…");
    try {
      const k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const { d } = await window.api({ action: "label_format_detect", image: c.toDataURL("image/jpeg", 0.85), multi: !!fmt.multi, langs: UI().langs(), nutrition: !UI().card().nutritionExempt, widthMm: fmt.widthMm, heightMm: fmt.widthMm * img.height / img.width, digitsMm: K().minSizes(UI().card()).digits });
      if (!d?.ok || !d.boxes?.length) throw new Error(d?.error || "brak propozycji");
      fmt.boxes = d.boxes; sel = -1; redraw(); st(`Zaproponowano ${d.boxes.length} pól. Sprawdź je – przesuń lub popraw rozmiar, jeśli trzeba.`);
    } catch (e) { st("Nie udało się zaproponować rozmieszczenia: " + (e.message || e) + ". Zaznacz pola ręcznie."); }
    btn.disabled = false;
  }

  window.JBKreatorFormat = { mount, _draw: draw };
})();
