import { fileURLToPath } from "node:url";
// Builds a static copy of the desk into dist/ (no server: OCR and the rules run in the browser, agents use the
// labelled local fallback). Deploy dist/ to any static host. Run: node scripts/build.mjs
import fs from "node:fs"; import path from "node:path";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."); const out = path.join(root, "dist");
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, "web"), out, { recursive: true });
fs.mkdirSync(path.join(out, "core"), { recursive: true });
for (const f of fs.readdirSync(path.join(root, "core"))) if (f.endsWith(".mjs") && !["node-ocr.mjs", "store.mjs", "box.mjs"].includes(f)) fs.copyFileSync(path.join(root, "core", f), path.join(out, "core", f));
fs.cpSync(path.join(root, "core", "vendor"), path.join(out, "core", "vendor"), { recursive: true });
fs.mkdirSync(path.join(out, "data"), { recursive: true });
fs.copyFileSync(path.join(root, "test/fixtures/ocr.json"), path.join(out, "data/ocr.json"));
if (fs.existsSync(path.join(root, "bench/results.json"))) fs.copyFileSync(path.join(root, "bench/results.json"), path.join(out, "data/results.json"));
fs.copyFileSync(path.join(out, "app.html"), path.join(out, "app/index.html").replace("/app/index.html", "/app.html"));
fs.writeFileSync(path.join(out, "404.html"), fs.readFileSync(path.join(out, "index.html")));
console.log("dist/ ready:", fs.readdirSync(out).join(" "));
