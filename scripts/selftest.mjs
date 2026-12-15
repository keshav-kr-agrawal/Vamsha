// npm run selftest: every demo case through the desk's rules, with the OCR as Tesseract read the synthetic papers.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { selfTest } from "../core/selftest.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const r = selfTest(JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/ocr.json"))));
for (const x of r.results) console.log(`${x.pass ? "PASS" : "FAIL"}  [${x.case}] ${x.name}`);
console.log(r.pass ? `SELF-TEST PASS (${r.results.length} checks, ${r.ms} ms)` : "SELF-TEST FAIL"); process.exit(r.pass ? 0 : 1);
