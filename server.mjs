import { fileURLToPath } from "node:url";
// Vamsha server: zero runtime dependencies. Serves the desk (web/), the shared rule code (core/) to the browser,
// and two APIs: /api/agent/:job (runs a Lyzr agent, so the key never reaches the browser) and /api/selftest.
// Papers and the case log stay in the operator's browser; only OCR text is sent to Lyzr, and only when a key is set.
// Run: node server.mjs   (PORT defaults to 8080)
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { lyzrConfig, runAgent, AGENTS, forgetCase } from "./core/agents.mjs";
import { selfTest } from "./core/selftest.mjs";
import { fetchRecord, SOURCES } from "./core/records.mjs";
import { refuse } from "./core/case.mjs";
import { voiceConfig, hear, speak } from "./core/voice.mjs";
import { readerConfig, readWithSarvam, readWithBhashini } from "./core/readers.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
// Keys live in a local .env (git-ignored). Variables already set in the shell win over the file.
try { process.loadEnvFile(path.join(root, ".env")); } catch {}
const PORT = +(process.env.PORT || 8080);
const TYPES = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".pdf": "application/pdf", ".webmanifest": "application/manifest+json", ".gz": "application/gzip", ".wasm": "application/wasm", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8", ".mp4": "video/mp4" };
const MOUNTS = [["/core/", path.join(root, "core")], ["/data/", path.join(root, "test/fixtures")], ["/data/", path.join(root, "bench")], ["/", path.join(root, "web")]];
const lyzr = lyzrConfig();
const json = (res, code, body) => { res.writeHead(code, { "content-type": TYPES[".json"], "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
async function body(req, max = 2e6) { let s = ""; for await (const c of req) { s += c; if (s.length > max) throw new Error("too large"); } return s ? JSON.parse(s) : {}; }
// The durable store is optional: if node:sqlite can't open the file (read-only host), the desk keeps its browser copy.
let store = null;
try { const { openStore } = await import("./core/store.mjs"); store = openStore(process.env.VAMSHA_DB || path.join(root, "vamsha.db")); } catch (e) { console.warn("case store off:", e.message); }
const runtime = lyzr ? "server · Lyzr agents" : "server · local agents (no Lyzr key)";

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x"); const p = decodeURIComponent(url.pathname);
  try {
    if (p === "/api/health") return json(res, 200, { ok: true, store: !!store, voice: !!voiceConfig(), agents: lyzr ? "lyzr" : "local", runtime, lyzrAgents: Object.values(AGENTS).map((a) => a.lyzrName) });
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
      const b = await body(req, 12e6); const rc = readerConfig(); const why = [];
      const a = rc.sarvam ? await readWithSarvam(rc.sarvam, b.image).catch((e) => { why.push(`reader A: ${e.message}`); return null; }) : (why.push("reader A: no SARVAM_API_KEY"), null);
      const bb = rc.bhashini ? await readWithBhashini(rc.bhashini, b.image).catch((e) => { why.push(`reader B: ${e.message}`); return null; }) : (why.push("reader B: no BHASHINI keys"), null);
      return json(res, 200, { a, b: bb, reason: why.join("; ") });
    }
    // Kannada voice (Sarvam). Neither the recording nor the text is kept here.
    if ((p === "/api/hear" || p === "/api/speak") && req.method === "POST") {
      const b = await body(req); const vc = voiceConfig(); if (!vc) return json(res, 503, { error: "no SARVAM_API_KEY" });
      try { return json(res, 200, p === "/api/hear" ? await hear(vc, b) : await speak(vc, b.text)); } catch (e) { return json(res, 502, { error: e.message }); }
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
  } catch (e) { json(res, 500, { error: e.message }); }
});
server.listen(PORT, () => console.log(`Vamsha desk on http://localhost:${PORT}/app  (agents: ${lyzr ? "Lyzr" : "local fallback; set LYZR_API_KEY + LYZR_AGENT_IDS for Lyzr"})`));
