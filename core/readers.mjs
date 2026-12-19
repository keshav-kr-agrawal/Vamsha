// Two readers and a word-level agreement check.
//   Reader A (printed):     Sarvam Vision, needs SARVAM_API_KEY. Local stand-in: the browser's Tesseract reading.
//   Reader B (handwriting): Bhashini HTR, needs BHASHINI_* keys. No local stand-in: without it, reader B is ABSENT.
// A word counts as read only where both readers agree after normalisation (old letters, Kannada digits, spacing).
// Every disagreement, and every word when a reader is absent, goes to a person. Agreement is not truth: two
// readers can agree on a wrong word, so format checks and the official-copy diff still apply (core/fields.mjs, R5).
// Endpoint URLs and payloads are configurable and NOT verified here (no keys, network blocked): see HANDOFF.
import { normaliseScript } from "./script.mjs";
import { toAsciiDigits } from "./text.mjs";

export function readerConfig(env = (typeof process !== "undefined" ? process.env : {})) {
  return {
    sarvam: env.SARVAM_API_KEY ? { key: env.SARVAM_API_KEY, url: env.SARVAM_VISION_URL || "https://api.sarvam.ai/v1/vision/ocr", verified: false } : null,
    bhashini: env.BHASHINI_API_KEY && env.BHASHINI_USER_ID ? { key: env.BHASHINI_API_KEY, user: env.BHASHINI_USER_ID, url: env.BHASHINI_URL || "https://dhruva-api.bhashini.gov.in/services/inference/pipeline", model: env.BHASHINI_HTR_MODEL || "iiith-ocr-hw-all", verified: false } : null,
  };
}

export const normWord = (w) => toAsciiDigits(normaliseScript(String(w)).normalised).replace(/[.,;:()“”"'‘’|]/g, "").trim().toLowerCase();
const words = (line) => String(line || "").split(/\s+/).map((w) => w.trim()).filter(Boolean);

// Edit distance between two words (for the alignment cost only; a near match is still a disagreement).
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }

// Aligns two readings of one line word by word (Needleman-Wunsch style). Returns [{a, b, agree}] where a or b is
// null for a word one reader saw and the other did not.
export function alignLine(lineA, lineB) {
  const A = words(lineA), B = words(lineB); const n = A.length, m = B.length;
  const cost = (i, j) => { const x = normWord(A[i]), y = normWord(B[j]); return x === y ? 0 : Math.min(1.5, lev(x, y) / Math.max(x.length, y.length, 1) * 2); };
  const D = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0)); const P = Array.from({ length: n + 1 }, () => Array(m + 1).fill(null));
  for (let i = 1; i <= n; i++) { D[i][0] = i; P[i][0] = "u"; } for (let j = 1; j <= m; j++) { D[0][j] = j; P[0][j] = "l"; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const opts = [[D[i - 1][j - 1] + cost(i - 1, j - 1), "d"], [D[i - 1][j] + 1, "u"], [D[i][j - 1] + 1, "l"]].sort((x, y) => x[0] - y[0]);
    D[i][j] = opts[0][0]; P[i][j] = opts[0][1]; }
  const out = []; let i = n, j = m;
  while (i > 0 || j > 0) { const p = P[i][j];
    if (p === "d") { out.push({ a: A[i - 1], b: B[j - 1], agree: normWord(A[i - 1]) === normWord(B[j - 1]) }); i--; j--; }
    else if (p === "u") { out.push({ a: A[i - 1], b: null, agree: false }); i--; }
    else { out.push({ a: null, b: B[j - 1], agree: false }); j--; } }
  return out.reverse();
}

// Lines from both readers (by index). Reader B may be absent (null): then nothing is agreed.
export function agreement(linesA, linesB) {
  if (!linesB) return { status: "reader_b_absent", agreed: 0, total: words(linesA.join(" ")).length, rate: null, toPerson: linesA.map((l, i) => ({ line: i + 1, text: l, why: "only one reader: a person reads it" })), lines: [] };
  const lines = []; let agreed = 0, total = 0; const toPerson = [];
  const L = Math.max(linesA.length, linesB.length);
  for (let k = 0; k < L; k++) {
    const al = alignLine(linesA[k] || "", linesB[k] || ""); lines.push(al);
    for (const w of al) { total++; if (w.agree) agreed++; else toPerson.push({ line: k + 1, a: w.a, b: w.b, why: w.a == null ? "only reader B saw this word" : w.b == null ? "only reader A saw this word" : "the readers disagree" }); }
  }
  return { status: "compared", agreed, total, rate: total ? agreed / total : null, toPerson, lines };
}

// Server-side calls. Return { lines, component } or throw; the caller marks the reader absent on failure.
export async function readWithSarvam(cfg, imageBase64, { fetchImpl = globalThis.fetch } = {}) {
  const res = await fetchImpl(cfg.url, { method: "POST", headers: { "api-subscription-key": cfg.key, "content-type": "application/json" }, body: JSON.stringify({ image: imageBase64, language: "kn-IN" }) });
  if (!res.ok) throw new Error(`Sarvam HTTP ${res.status}`);
  const j = await res.json(); const text = j.text ?? j.output ?? (Array.isArray(j.lines) ? j.lines.join("\n") : null);
  if (typeof text !== "string") throw new Error("Sarvam answer shape not recognised");
  return { lines: text.split(/\n/).map((l) => l.trim()).filter(Boolean), component: "Sarvam Vision (reader A)" };
}
export async function readWithBhashini(cfg, imageBase64, { fetchImpl = globalThis.fetch } = {}) {
  const res = await fetchImpl(cfg.url, { method: "POST", headers: { Authorization: cfg.key, userID: cfg.user, "content-type": "application/json" },
    body: JSON.stringify({ pipelineTasks: [{ taskType: "ocr", config: { language: { sourceLanguage: "kn" }, serviceId: cfg.model } }], inputData: { image: [{ imageContent: imageBase64 }] } }) });
  if (!res.ok) throw new Error(`Bhashini HTTP ${res.status}`);
  const j = await res.json(); const text = j?.pipelineResponse?.[0]?.output?.[0]?.source;
  if (typeof text !== "string") throw new Error("Bhashini answer shape not recognised");
  return { lines: text.split(/\n/).map((l) => l.trim()).filter(Boolean), component: "Bhashini HTR (reader B)" };
}
