// Reads every demo paper in web/papers/ with Tesseract (Node) and stores the raw normalised OCR in
// test/fixtures/ocr.json, so the tests replay exactly what the OCR saw. The app itself reads live in the browser.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { ocrFile, closeOcr } from "../core/node-ocr.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "web/papers"); const out = {};
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".png")).sort()) out[f] = await ocrFile(path.join(dir, f));
await closeOcr();
fs.mkdirSync(path.join(root, "test/fixtures"), { recursive: true });
fs.writeFileSync(path.join(root, "test/fixtures/ocr.json"), JSON.stringify(out));
console.log(Object.keys(out).length, "papers read -> test/fixtures/ocr.json");
