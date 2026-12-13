import { fileURLToPath } from "node:url";
// Vamsha server: zero dependencies. Serves the site and app (web/), the shared stage code (core/) to the browser,
// the benchmark results, and the API. Lyzr agents are used when LYZR_API_KEY and LYZR_AGENT_IDS are set.
// Run: node server.mjs   (PORT defaults to 8080)
import http from "node:http"; import zlib from "node:zlib";
import fs from "node:fs"; import path from "node:path";
import { showcase, SHOWCASE } from "./core/fixtures.mjs";
import { runCase, lenderFilePdf } from "./core/pipeline.mjs";
import { followCase } from "./core/journey.mjs";
import { selfTest } from "./core/selftest.mjs";
import { lyzrConfig, AGENTS } from "./core/agents.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = +(process.env.PORT || 8080);
const TYPES = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".pdf": "application/pdf", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".mp4": "video/mp4" };
const MOUNTS = [["/core/", path.join(root, "core")], ["/data/", path.join(root, "bench")], ["/", path.join(root, "web")]];
const lyzr = lyzrConfig();
const json = (res, code, body) => { res.writeHead(code, { "content-type": TYPES[".json"], "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
const strip = (st) => { const { lenderFile, ...rest } = st; return { ...rest, lenderFile }; };

async function body(req) { let s = ""; for await (const c of req) { s += c; if (s.length > 1e6) throw new Error("too large"); } return s ? JSON.parse(s) : {}; }

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x"); const p = decodeURIComponent(url.pathname);
  try {
    if (p === "/api/health") return json(res, 200, { ok: true, agents: lyzr ? "lyzr" : "local", lyzrAgents: Object.values(AGENTS).map((a) => a.lyzrName) });
    if (p === "/api/cases") return json(res, 200, SHOWCASE.map((s) => ({ key: s.key, label: s.label })));
    if (p.startsWith("/api/case/")) return json(res, 200, showcase(p.split("/").pop()));
    if (p === "/api/run" && req.method === "POST") {
      const b = await body(req); const c = showcase(b.key); if (b.consent) Object.assign(c.consent, b.consent);
      const st = await runCase(c, { lyzr }); const journey = st.outcome === "ready" ? await followCase(st, { lyzr }) : null;
      return json(res, 200, { ...strip(st), journey, runtime: lyzr ? "server · Lyzr agents" : "server · local agents (no Lyzr key)" });
    }
    if (p.startsWith("/api/lender/")) { const st = await runCase(showcase(p.split("/").pop().replace(/\.pdf$/, "")), { lyzr });
      if (st.outcome !== "ready") return json(res, 409, { error: "No lender file: the verifier did not pass this case", verdict: st.verdict.codes });
      res.writeHead(200, { "content-type": TYPES[".pdf"], "content-disposition": `inline; filename="vamsha-${st.caseId}.pdf"` }); return res.end(Buffer.from(lenderFilePdf(st))); }
    if (p === "/api/selftest") return json(res, 200, { ...(await selfTest({ lyzr })), runtime: lyzr ? "server · Lyzr agents" : "server · local agents (no Lyzr key)" });
    for (const [prefix, dir] of MOUNTS) {
      if (!p.startsWith(prefix)) continue;
      let f = path.join(dir, p.slice(prefix.length)); if (!f.startsWith(dir)) break;
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
      if (!fs.existsSync(f) && !path.extname(f)) f += ".html";
      if (!fs.existsSync(f)) continue;
      const gz = /\.(js|css|html|svg|json|webmanifest)$/.test(f) && /\bgzip\b/.test(req.headers["accept-encoding"] || "");
      res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": /\.(woff2|webp|png|jpg)$/.test(f) ? "public, max-age=86400" : "no-cache", ...(gz ? { "content-encoding": "gzip", vary: "accept-encoding" } : {}) });
      if (gz) return fs.createReadStream(f).pipe(zlib.createGzip()).pipe(res);
      return fs.createReadStream(f).pipe(res);
    }
    json(res, 404, { error: "not found" });
  } catch (e) { json(res, 500, { error: e.message }); }
});
server.listen(PORT, () => console.log(`Vamsha on http://localhost:${PORT}  (agents: ${lyzr ? "Lyzr" : "local fallback; set LYZR_API_KEY + LYZR_AGENT_IDS for Lyzr"})`));
