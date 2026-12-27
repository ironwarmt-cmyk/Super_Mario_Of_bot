// Strona jembezpiecznie.com: http → https oraz odpowiedzi 206 dla filmów i muzyki (Safari na iPhonie). Autor: MT
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === "http:") { url.protocol = "https:"; return Response.redirect(url.toString(), 301); }
    if (!/^\/(video|media|audio)\//.test(url.pathname)) return env.ASSETS.fetch(request);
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
  },
};
