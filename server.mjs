import { fileURLToPath } from "node:url";
// Vamsha server: zero runtime dependencies. Serves the desk (web/), the shared rule code (core/) to the browser,
// and two APIs: /api/agent/:job (runs a Lyzr agent, so the key never reaches the browser) and /api/selftest.
// Papers and the case log stay in the operator's browser; only OCR text is sent to Lyzr, and only when a key is set.
// Run: node server.mjs   (PORT defaults to 8080)
import http from "node:http"; import https from "node:https"; import { randomBytes } from "node:crypto"; import fs from "node:fs"; import path from "node:path";
import { lyzrConfig, runAgent, AGENTS, forgetCase } from "./core/agents.mjs";
import { selfTest } from "./core/selftest.mjs";
import { fetchRecord, SOURCES } from "./core/records.mjs";
import { refuse } from "./core/case.mjs";
import { readerConfig, readWithSarvam, readWithBhashini } from "./core/readers.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
// Keys live in a local .env (git-ignored). Variables already set in the shell win over the file.
// The Vamsha Box (VAMSHA_BOX=1, on a Raspberry Pi; see core/box.mjs and scripts/pi-setup.sh). The box carries no API keys,
// and nothing that names a family may reach its card unencrypted, so the routes that write or fetch records are off.
const BOX = process.env.VAMSHA_BOX === "1";
if (!BOX) try { process.loadEnvFile(path.join(root, ".env")); } catch {}
const PORT = +(process.env.PORT || 8080);
const TYPES = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".pdf": "application/pdf", ".webmanifest": "application/manifest+json", ".gz": "application/gzip", ".wasm": "application/wasm", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8", ".mp4": "video/mp4" };
const MOUNTS = [["/core/", path.join(root, "core")], ["/data/", path.join(root, "test/fixtures")], ["/data/", path.join(root, "bench")], ["/", path.join(root, "web")]];
const lyzr = BOX ? null : lyzrConfig();
const json = (res, code, body) => { res.writeHead(code, { "content-type": TYPES[".json"], "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
async function body(req, max = 2e6) { let s = ""; for await (const c of req) { s += c; if (s.length > max) throw new Error("too large"); } return s ? JSON.parse(s) : {}; }
// The durable store is optional: if node:sqlite can't open the file (read-only host), the desk keeps its browser copy.
let store = null;
if (!BOX) try { const { openStore } = await import("./core/store.mjs"); store = openStore(process.env.VAMSHA_DB || path.join(root, "vamsha.db")); } catch (e) { console.warn("case store off:", e.message); }
const box = BOX ? (await import("./core/box.mjs")) : null;
const theBox = box?.openBox({ file: process.env.VAMSHA_BOX_FILE || path.join(root, "box.json"), seed: [box.PRACTICE], N: +(process.env.VAMSHA_BOX_N || 2 ** 15) });
const phone = (req) => /(?:^|;\s*)vbox=([a-f0-9]{64})/.exec(req.headers.cookie || "")?.[1];
async function boxRoute(req, res, what) {
  let t = phone(req); const get = req.method === "GET";
  if (what === "state" && get) return json(res, 200, theBox.state(t));
  if (what === "cases" && get) { const c = theBox.cases(t); return c ? json(res, 200, { cases: c }) : json(res, 403, { error: "the box is shut for this phone" }); }
  // Changes must come from the box's own page (SameSite cookie, JSON body, same origin), not from another site.
  if (get || !/^application\/json/.test(req.headers["content-type"] || "") || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) return json(res, 400, { error: "bad request" });
  const b = await body(req, what === "put" ? 8e6 : 1e4);
  if (what === "enter") { t = randomBytes(32).toString("hex"); const r = await theBox.enter(b.who, b.code, t); if (r.ok) res.setHeader("set-cookie", `vbox=${t}; Path=/api/box; HttpOnly; Secure; SameSite=Strict`); return json(res, 200, r); }
  if (what === "lock") return json(res, 200, theBox.lock());
  if (what === "put") { const r = theBox.put(t, b.case); return r ? json(res, 200, r) : json(res, 403, { error: "the box is shut for this phone" }); }
  return json(res, 404, { error: "not found" });
}
const runtime = lyzr ? "server · Lyzr agents" : "server · local agents (no Lyzr key)";

const onRequest = async (req, res) => {
  try {
    const url = new URL(req.url, "http://x"); const p = decodeURIComponent(url.pathname);
    if (p.startsWith("/api/box/")) return BOX ? await boxRoute(req, res, p.slice(9)) : json(res, 404, { error: "this is not a Vamsha Box" });
    if (BOX && /^\/(local-papers|api\/(records|cases|read|local-papers))(\/|$)/.test(p)) return json(res, 503, { error: "off on the Vamsha Box: it works without internet" });
    if (p === "/api/health") return json(res, 200, { ok: true, store: !!store, agents: lyzr ? "lyzr" : "local", runtime, lyzrAgents: Object.values(AGENTS).map((a) => a.lyzrName) });
    if (p.startsWith("/api/agent/") && req.method === "POST") {
      const job = p.split("/").pop(); if (!AGENTS[job]) return json(res, 404, { error: "no such agent" });
      const b = await body(req); return json(res, 200, await runAgent(job, b.input, { lyzr, caseId: String(b.caseId || "case").slice(0, 60) }));
    }
    // One public-record fetch for one case. The server does it so the portal sees one request, not one per browser.
    if (p.startsWith("/api/records/") && req.method === "POST") {
      const kind = p.split("/").pop(); if (!SOURCES[kind]) return json(res, 404, { error: "no such source" });
      const b = await body(req); const caseId = String(b.caseId || "").slice(0, 60); if (!caseId) return json(res, 400, { error: "caseId needed" });
      const q = b.query || {}; let r = await fetchRecord(caseId, kind, q);
      // A portal that is slow or down must not stop the desk. Each real answer is kept on this machine (git-ignored:
      // it names real owners); when the portal fails, the last real answer for the same query comes back, marked
      // `source: "saved"` with the time it was fetched. It is a real portal answer, never made up, and never called live.
      const key = `${kind}|${["district", "taluk", "hobli", "village", "survey"].map((k) => String(q[k] || "").trim().toLowerCase()).join("|")}`;
      const savedFile = path.join(root, "local-records", "last-good.json");
      let saved = {}; try { saved = JSON.parse(fs.readFileSync(savedFile, "utf8")); } catch {}
      if (r.status === "fetched") { const { html, ...keep } = r; saved[key] = keep; fs.mkdirSync(path.dirname(savedFile), { recursive: true }); fs.writeFileSync(savedFile, JSON.stringify(saved)); r.source = "live"; }
      else if (saved[key]) { r = { ...saved[key], source: "saved", liveReason: r.reason, savedAt: saved[key].fetchedAt }; }
      // The full page names real owners: keep it on this machine (git-ignored), never in the case log or the browser.
      if (r.html) { const dir = path.join(root, "local-records"); fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, `${kind}-${r.sha256.slice(0, 16)}.html`); fs.writeFileSync(f, r.html); r.copyPath = path.relative(root, f); delete r.html; }
      return json(res, 200, r);
    }
    // The durable case log. The server checks each event against the same rules as the desk before appending.
    if (p.startsWith("/api/cases/")) {
      if (!store) return json(res, 503, { error: "case store is off on this server" });
      const caseId = decodeURIComponent(p.split("/")[3] || "").slice(0, 60);
      // Erasure after the family withdraws consent (DPDP Act s.6(6), s.8(7)): the case key is deleted, the Lyzr
      // reply cache for the case is dropped, and the Lyzr sessions to delete are named.
      if (p.endsWith("/erase") && req.method === "POST") {
        const b = await body(req); const have = store.log(caseId); const last = have.filter((e) => e.type === "dpdp" && e.action !== "erased").at(-1);
        if (!store.erased(caseId) && last?.action !== "withdrawn") return json(res, 409, { error: "erase only after the family's withdrawal is recorded" });
        const r = store.erase(caseId, { by: String(b.by || "").slice(0, 80) || null, reason: "consent withdrawn (DPDP Act s.6(6), s.8(7))" });
        return json(res, r.ok ? 200 : 500, { ...r, ...(await forgetCase(lyzr, caseId)) });
      }
      if (req.method === "GET") return json(res, 200, { caseId, events: store.log(caseId), verify: store.verify(caseId), erased: store.erased(caseId) });
      if (req.method === "POST") {
        const b = await body(req); const have = store.log(caseId); const add = Array.isArray(b.events) ? b.events : [];
        const sim = [...have];
        for (const e of add) { const why = ["field", "clear", "will_mark", "identity_review", "fact", "dpdp", "record", "paper", "consent", "nk"].includes(e.type) ? refuse(sim, e, new Date(e.at || Date.now())) : null;
          if (why) return json(res, 409, { error: why, at: sim.length }); sim.push(e); }
        return json(res, 200, store.append(caseId, add, b.from ?? null));
      }
    }
    // Two readers for one page image. A reader without a key, or one that fails, is reported absent with the reason.
    if (p === "/api/read" && req.method === "POST") {
      const b = await body(req); const rc = readerConfig(); const why = [];
      const a = rc.sarvam ? await readWithSarvam(rc.sarvam, b.image).catch((e) => { why.push(`reader A: ${e.message}`); return null; }) : (why.push("reader A: no SARVAM_API_KEY"), null);
      const bb = rc.bhashini ? await readWithBhashini(rc.bhashini, b.image).catch((e) => { why.push(`reader B: ${e.message}`); return null; }) : (why.push("reader B: no BHASHINI keys"), null);
      return json(res, 200, { a, b: bb, reason: why.join("; ") });
    }
    // Real family papers kept on this machine only (local-records/papers, git-ignored), for showing the reader live.
    // A clone of the repo has none, so the desk shows no such buttons there. papers.json, if present, names them.
    if (p === "/api/local-papers" || p.startsWith("/local-papers/")) {
      const dir = path.join(root, "local-records", "papers"); if (!fs.existsSync(dir)) return json(res, 200, { papers: [] });
      if (p === "/api/local-papers") {
        let names = {}; try { names = JSON.parse(fs.readFileSync(path.join(dir, "papers.json"), "utf8")); } catch {}
        const papers = fs.readdirSync(dir).filter((f) => /\.(webp|png|jpe?g)$/i.test(f)).sort().map((f) => ({ file: f, kind: names[f]?.kind || "rtc", name: names[f]?.name || f.replace(/\.[^.]+$/, "") }));
        return json(res, 200, { papers });
      }
      const f = path.join(dir, path.basename(p)); if (!fs.existsSync(f)) return json(res, 404, { error: "not found" });
      res.writeHead(200, { "content-type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
      return fs.createReadStream(f).pipe(res);
    }
    if (p === "/api/selftest") return json(res, 200, { ...selfTest(JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/ocr.json")))), runtime });
    for (const [prefix, dir] of MOUNTS) {
      if (!p.startsWith(prefix)) continue;
      let f = path.join(dir, p.slice(prefix.length)); if (!f.startsWith(dir)) break;
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
      if (!fs.existsSync(f) && !path.extname(f)) f += ".html";
      if (!fs.existsSync(f)) continue;
      res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": /\.(woff2|webp|png|jpg|gz|wasm)$|vendor/.test(f) ? "public, max-age=86400" : "no-cache" });
      return fs.createReadStream(f).pipe(res);
    }
    json(res, 404, { error: "not found" });
  } catch (e) { if (!res.headersSent) json(res, 500, { error: e.message }); else res.end(); }
};
if (BOX) {
  // HTTPS or nothing: the codes travel over Wi-Fi. A plain http:// address is sent on to https://.
  const tls = process.env.VAMSHA_TLS || root;
  https.createServer({ key: fs.readFileSync(path.join(tls, "key.pem")), cert: fs.readFileSync(path.join(tls, "cert.pem")) }, onRequest).listen(PORT, () => console.log(`Vamsha Box on https://localhost:${PORT}/box`));
  if (process.env.VAMSHA_HTTP_PORT) http.createServer((req, res) => { const h = (req.headers.host || "").replace(/:\d+$/, ""); res.writeHead(302, { location: `https://${h}${PORT === 443 ? "" : `:${PORT}`}${req.url === "/" ? "/box" : req.url}` }); res.end(); }).listen(+process.env.VAMSHA_HTTP_PORT);
} else http.createServer(onRequest).listen(PORT, () => console.log(`Vamsha desk on http://localhost:${PORT}/app  (agents: ${lyzr ? "Lyzr" : "local fallback; set LYZR_API_KEY + LYZR_AGENT_IDS for Lyzr"})`));
