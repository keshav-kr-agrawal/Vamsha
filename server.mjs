import { fileURLToPath } from "node:url";
// Vamsha server: zero runtime dependencies. Serves the desk (web/), the shared rule code (core/) to the browser,
// and two APIs: /api/agent/:job (runs a Lyzr agent, so the key never reaches the browser) and /api/selftest.
// Papers and the case log stay in the operator's browser; only OCR text is sent to Lyzr, and only when a key is set.
// Run: node server.mjs   (PORT defaults to 8080)
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { lyzrConfig, runAgent, AGENTS } from "./core/agents.mjs";
import { selfTest } from "./core/selftest.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = +(process.env.PORT || 8080);
const TYPES = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".pdf": "application/pdf", ".webmanifest": "application/manifest+json", ".gz": "application/gzip", ".wasm": "application/wasm", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8", ".mp4": "video/mp4" };
const MOUNTS = [["/core/", path.join(root, "core")], ["/data/", path.join(root, "test/fixtures")], ["/data/", path.join(root, "bench")], ["/", path.join(root, "web")]];
const lyzr = lyzrConfig();
const json = (res, code, body) => { res.writeHead(code, { "content-type": TYPES[".json"], "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
async function body(req) { let s = ""; for await (const c of req) { s += c; if (s.length > 2e6) throw new Error("too large"); } return s ? JSON.parse(s) : {}; }
const runtime = lyzr ? "server · Lyzr agents" : "server · local agents (no Lyzr key)";

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x"); const p = decodeURIComponent(url.pathname);
  try {
    if (p === "/api/health") return json(res, 200, { ok: true, agents: lyzr ? "lyzr" : "local", runtime, lyzrAgents: Object.values(AGENTS).map((a) => a.lyzrName) });
    if (p.startsWith("/api/agent/") && req.method === "POST") {
      const job = p.split("/").pop(); if (!AGENTS[job]) return json(res, 404, { error: "no such agent" });
      const b = await body(req); return json(res, 200, await runAgent(job, b.input, { lyzr, caseId: String(b.caseId || "case").slice(0, 60) }));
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
