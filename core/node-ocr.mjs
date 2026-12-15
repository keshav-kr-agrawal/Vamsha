// Tesseract in Node, for the benchmark and the paper cache. The browser uses web/js/ocr.js with the same
// vendored language data (web/vendor/tesseract/lang), so both read with the same model.
import path from "node:path"; import fs from "node:fs"; import { fileURLToPath } from "node:url";
import { normalise } from "./ocr.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let worker = null;
export async function ocrFile(file) {
  if (!worker) {
    const T = (await import("tesseract.js")).default;
    const cache = path.join(root, ".ocr-cache"); fs.mkdirSync(cache, { recursive: true });
    worker = await T.createWorker(["kan", "eng"], 1, { langPath: path.join(root, "web/vendor/tesseract/lang"), gzip: true, cachePath: cache });
  }
  const buf = fs.readFileSync(file);
  const size = { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }; // PNG IHDR
  const r = await worker.recognize(buf, {}, { blocks: true });
  return normalise(r.data, size);
}
export async function closeOcr() { if (worker) await worker.terminate(); worker = null; }
