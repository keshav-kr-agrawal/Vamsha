// OCR results, normalised. Tesseract (Kannada + English) runs in the browser (web/js/ocr.js) or in Node
// (core/node-ocr.mjs); both hand their raw result to normalise(), so the gate and the fields see one shape.
// Tesseract's per-word confidence is the ground truth for "can we read this at all". No model may raise it.

export function normalise(data, size) {
  const lines = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) {
    const words = (l.words || []).map((w) => ({ text: w.text, conf: Math.round(w.confidence), bbox: w.bbox }));
    const text = l.text.replace(/\s+/g, " ").trim(); if (!text) continue;
    lines.push({ i: lines.length + 1, text, conf: Math.round(l.confidence), bbox: l.bbox, words });
  }
  const words = lines.flatMap((l) => l.words);
  const mean = words.length ? Math.round(words.reduce((a, w) => a + w.conf, 0) / words.length) : 0;
  const low = words.filter((w) => w.conf < WORD_MIN).length;
  return { lines, size, meanConf: mean, words: words.length, lowWords: low };
}

// Thresholds. Chosen on the synthetic set and written down in docs/benchmark.md; a field below them is never
// suggested, it is boxed for a person to read.
export const WORD_MIN = 70;        // every word of a suggested value must be at least this confident
export const PAGE_MEAN_MIN = 72;   // below this mean confidence the whole page goes to a person
export const PAGE_LOW_SHARE = 0.3; // or when more than this share of words are below WORD_MIN
// Letters of older Kannada (Hale Kannada) that modern print does not use: ೞ (LLLA) and ಱ (RRA).
// Tesseract can misread an old page with HIGH confidence (it read ೞ as ಲ at 93% in our test), so a page is also
// gated when any single line is weak or garbled: one bad line means the page was not reliably seen.
export const LINE_MIN = 50;
export const SIGNATURE_LINE = /^(Signature|ಸಹಿ)/i;
export const GARBLED = /([\u0CCD\u0CBE-\u0CCC]\u200C?){3,}/;
export const OLD_SCRIPT = /[ೞಱ]/;

// The page gate (rule R1/R3): decides whether a machine may suggest anything from this page at all.
export function pageGate(ocr) {
  const reasons = [];
  if (!ocr.lines.length) reasons.push("No text found on the page");
  if (ocr.meanConf < PAGE_MEAN_MIN) reasons.push(`Mean reading confidence ${ocr.meanConf}% is below ${PAGE_MEAN_MIN}%`);
  if (ocr.words && ocr.lowWords / ocr.words > PAGE_LOW_SHARE) reasons.push(`${ocr.lowWords} of ${ocr.words} words are below ${WORD_MIN}% confidence`);
  if (ocr.lines.some((l) => OLD_SCRIPT.test(l.text))) reasons.push("Older Kannada letters found (Hale Kannada)");
  // A signature is a drawing: OCR's attempt to read it as words is ignored, and never becomes a field.
  const weak = ocr.lines.filter((l) => l.conf < LINE_MIN && !SIGNATURE_LINE.test(l.text));
  if (weak.length) reasons.push(`${weak.length} line(s) could barely be read (below ${LINE_MIN}%)`);
  if (ocr.lines.some((l) => GARBLED.test(l.text))) reasons.push("Garbled characters: stacked vowel signs or viramas that no real word has");
  return { readable: reasons.length === 0, reasons };
}
