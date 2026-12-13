// Runs Vamsha's stages on the server when there is one (so Lyzr agents can be used), otherwise in the browser
// with the very same code from /core. Either way the UI says which.
const core = (f) => import(new URL(`../core/${f}`, import.meta.url).href);
let mode = null;
async function detect() {
  if (mode) return mode;
  if (document.querySelector('meta[name="vamsha-static"]')) { mode = { api: false, label: "in your browser · local agents (same code as the server)" }; return mode; }
  try { const r = await fetch(new URL("../api/health", import.meta.url), { cache: "no-store" }); if (r.ok) { const j = await r.json(); mode = { api: true, label: j.agents === "lyzr" ? "server · Lyzr agents" : "server · local agents (no Lyzr key)" }; return mode; } } catch {}
  mode = { api: false, label: "in your browser · local agents (same code as the server)" }; return mode;
}
export async function runtimeLabel() { return (await detect()).label; }
export async function getCase(key) { const f = await core("fixtures.mjs"); return f.showcase(key); }
export async function cases() { const f = await core("fixtures.mjs"); return f.SHOWCASE; }

export async function runCase(key, consent) {
  const m = await detect();
  if (m.api) { const r = await fetch(new URL("../api/run", import.meta.url), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key, consent }) }); if (r.ok) return r.json(); }
  const [f, p, j] = await Promise.all([core("fixtures.mjs"), core("pipeline.mjs"), core("journey.mjs")]);
  const c = f.showcase(key); if (consent) Object.assign(c.consent, consent);
  const st = await p.runCase(c, { lyzr: null }); const journey = st.outcome === "ready" ? await j.followCase(st, { lyzr: null }) : null;
  return { ...st, journey, runtime: m.label };
}
export async function lenderPdfUrl(key, consent) {
  const [f, p] = await Promise.all([core("fixtures.mjs"), core("pipeline.mjs")]);
  const c = f.showcase(key); if (consent) Object.assign(c.consent, consent);
  const st = await p.runCase(c, { lyzr: null }); if (st.outcome !== "ready") return null;
  return URL.createObjectURL(new Blob([p.lenderFilePdf(st)], { type: "application/pdf" }));
}
export async function selfTest() {
  const m = await detect();
  if (m.api) { const r = await fetch(new URL("../api/selftest", import.meta.url), { cache: "no-store" }); if (r.ok) return r.json(); }
  const s = await core("selftest.mjs"); return { ...(await s.selfTest({ lyzr: null })), runtime: m.label };
}
export async function benchmark() { try { const r = await fetch(new URL("../data/results.json", import.meta.url)); return r.ok ? r.json() : null; } catch { return null; } }
