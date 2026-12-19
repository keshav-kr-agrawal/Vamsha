// Real-page benchmark: reads real scanned Kannada pages with the desk's own Tesseract model and scores
// character and word error against typed ground truth (Unicode NFC, whitespace collapsed).
// Pages are NOT in the repo (the MILE-IISc set has no licence file). Usage:
//   node bench/real-pages.mjs <dir>   where <dir> holds page.png + page.gt.txt pairs
// Prepare from https://github.com/MILE-IISc/Kannada-OCR-test-images-with-ground-truth (tif -> png, xml words -> lines).
import T from "tesseract.js"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = process.argv[2]; if (!dir) { console.error("usage: node bench/real-pages.mjs <dir>"); process.exit(1); }
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".png")).sort();
const w = await T.createWorker(["kan"], 1, { langPath: path.join(root, "web/vendor/tesseract/lang"), gzip: true, cachePath: path.join(root, ".ocr-cache") });
const norm = (s) => s.normalize("NFC").replace(/\s+/g, " ").trim();
function lev(a, b) { let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
let E = 0, N = 0, WE = 0, WN = 0;
for (const f of files) {
  const r = await w.recognize(path.join(dir, f)); const hyp = norm(r.data.text); const gt = norm(fs.readFileSync(path.join(dir, f.replace(".png", ".gt.txt")), "utf8"));
  const e = lev([...hyp], [...gt]), we = lev(hyp.split(" "), gt.split(" "));
  E += e; N += [...gt].length; WE += we; WN += gt.split(" ").length;
  console.log(`${f}\tCER ${(100 * e / [...gt].length).toFixed(1)}%\tWER ${(100 * we / gt.split(" ").length).toFixed(1)}%\tmean confidence ${r.data.confidence}`);
}
console.log(`ALL ${files.length} pages\tCER ${(100 * E / N).toFixed(2)}%\tWER ${(100 * WE / WN).toFixed(2)}%\t${N} chars, ${WN} words`);
await w.terminate();
