// Reader benchmark: Sarvam Vision (Document AI Parse) against the desk's Tesseract, on the SYNTHETIC demo pages,
// scored by character error rate (CER) against the exact text each page was drawn with (core/papers.mjs).
// Synthetic pages are clean renders plus one deliberately degraded old page in older Kannada letters; this
// says how the readers compare on these pages, not on real family papers (that is bench/real-pages.mjs and step 5).
// Run: node bench/readers.mjs   (needs SARVAM_API_KEY in .env; Sarvam replies are cached in bench/sarvam-cache/,
// so a re-run sends nothing). Writes bench/readers.json.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { CASES, paperLines } from "../core/papers.mjs";
import { readerConfig, readWithSarvam } from "../core/readers.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
try { process.loadEnvFile(path.join(root, ".env")); } catch {}
const tess = JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/ocr.json"), "utf8")); // Tesseract kan+eng, as the desk reads
const cacheDir = path.join(root, "bench/sarvam-cache"); fs.mkdirSync(cacheDir, { recursive: true });
const cfg = readerConfig().sarvam;

const lev = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };
const norm = (ls) => [...ls.join("\n").normalize("NFC").replace(/[·•]/g, "-").replace(/\s+/g, " ").trim()];

const pages = []; for (const c of CASES) for (const p of [...(c.papers || []), c.later].filter(Boolean)) pages.push({ file: `${c.key}-${p.id}.png`, kind: p.kind, truth: paperLines(p) });
const rows = []; let sent = 0;
for (const p of pages) {
  const img = path.join(root, "web/papers", p.file); if (!fs.existsSync(img) || !tess[p.file]) continue;
  const cf = path.join(cacheDir, p.file + ".txt"); let s;
  if (fs.existsSync(cf)) s = fs.readFileSync(cf, "utf8").split("\n");
  else { if (!cfg) { console.error("no SARVAM_API_KEY and no cached reply for", p.file); process.exit(1); }
    s = (await readWithSarvam(cfg, fs.readFileSync(img).toString("base64"), { pollMs: 3000 })).lines; fs.writeFileSync(cf, s.join("\n")); sent++; }
  const T = norm(p.truth), S = norm(s), R = norm(tess[p.file].lines.map((l) => l.text));
  rows.push({ file: p.file, kind: p.kind, chars: T.length, sarvamErr: lev(S, T), tesseractErr: lev(R, T) });
}
const pct = (e, n) => Math.round((e / n) * 1000) / 10;
const sum = (k, f = () => true) => rows.filter(f).reduce((a, r) => a + r[k], 0);
const all = { pages: rows.length, chars: sum("chars"), sarvamCER: pct(sum("sarvamErr"), sum("chars")), tesseractCER: pct(sum("tesseractErr"), sum("chars")) };
const isOld = (r) => r.file === "old-old.png";
const old = { sarvamCER: pct(sum("sarvamErr", isOld), sum("chars", isOld)), tesseractCER: pct(sum("tesseractErr", isOld), sum("chars", isOld)) };
const out = { ran: new Date().toISOString(), note: "SYNTHETIC demo pages; CER = edit distance / true characters, NFC, whitespace collapsed", all, oldDegradedPage: old,
  rows: rows.map((r) => ({ ...r, sarvamCER: pct(r.sarvamErr, r.chars), tesseractCER: pct(r.tesseractErr, r.chars) })) };
fs.writeFileSync(path.join(root, "bench/readers.json"), JSON.stringify(out, null, 1));
console.log(`${rows.length} pages, ${all.chars} characters (${sent} sent to Sarvam, the rest cached)`);
console.log(`CER all pages: Sarvam ${all.sarvamCER}% · Tesseract ${all.tesseractCER}%`);
console.log(`CER old degraded page: Sarvam ${old.sarvamCER}% · Tesseract ${old.tesseractCER}%`);
console.log("Details: bench/readers.json");
