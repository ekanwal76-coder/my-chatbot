// Connects the existing chat screen to this server.
(() => {
  const call = async (url, method, body, signal) => {
    const r = await fetch(url, { method, signal, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
    if (r.status === 401) location.href = "/login";
    if (!r.ok) throw { code: r.status === 429 ? "rate_limited" : r.status === 401 ? "session_expired" : "upstream_error" };
    return r;
  };
  let loaded;
  const load = () => (loaded ??= call("/api/store", "GET").then((r) => r.json()));
  const last = (p) => p.split("/").pop();
  const db = {
    collection: () => ({ get: async () => ({ docs: (await load()).docs.map((d) => ({ id: d.id, data: () => d.data })) }) }),
    doc: (p) => ({ set: (data) => call("/api/store", "PUT", { id: last(p), data }), delete: () => call("/api/store", "DELETE", { id: last(p) }) }),
  };
  const user = { id: async () => (await load()).id, me: async () => ({ name: (await load()).name }) };
  const b64 = (f) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok({ media_type: f.type, data: r.result.split(",")[1] }); r.readAsDataURL(f); });
  const sample = async (turns, o = {}) => {
    const images = await Promise.all((o.images || []).map(b64));
    const r = await call("/api/chat", "POST", { turns, images }, o.signal);
    const reader = r.body.getReader(), dec = new TextDecoder();
    let text = "";
    try {
      for (;;) { const { done, value } = await reader.read(); if (done) break; text += dec.decode(value, { stream: true }); o.onText?.({ text }); }
    } catch { throw { code: "upstream_error", text }; }
    return { text };
  };
  sample.limits = async () => ({ images: { mediaTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"], maxInputBytes: 3e6 } });
  window.claude = { use: async (n) => ({ db, user, sample })[n] ?? null };
  try { localStorage.setItem("nx.in", "1"); } catch {}
  addEventListener("DOMContentLoaded", () => {
    document.getElementById("out").onclick = () => call("/api/logout", "POST").then(() => (location.href = "/login"));
  });
})();
