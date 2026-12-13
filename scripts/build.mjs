import { fileURLToPath } from "node:url";
// Builds a static copy of the site and app into dist/ (no server needed: the app then runs the stage code in the
// browser). Deploy dist/ to any static host. Run: node scripts/build.mjs
import fs from "node:fs"; import path from "node:path";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."); const out = path.join(root, "dist");
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, "web"), out, { recursive: true });
fs.mkdirSync(path.join(out, "core"), { recursive: true });
for (const f of fs.readdirSync(path.join(root, "core"))) if (f.endsWith(".mjs") && f !== "node-store.mjs") fs.copyFileSync(path.join(root, "core", f), path.join(out, "core", f));
fs.mkdirSync(path.join(out, "data"), { recursive: true });
for (const f of ["results.json", "chaos.json"]) if (fs.existsSync(path.join(root, "bench", f))) fs.copyFileSync(path.join(root, "bench", f), path.join(out, "data", f));
for (const f of ["index.html", "app.html"]) { const p = path.join(out, f); fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace("<head>", '<head>\n<meta name="vamsha-static" content="1">')); }
fs.writeFileSync(path.join(out, "404.html"), fs.readFileSync(path.join(out, "index.html")));
console.log("dist/ ready:", fs.readdirSync(out).join(" "));
