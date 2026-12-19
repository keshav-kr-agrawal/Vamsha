// Two readers and a word-level agreement check.
//   Reader A (printed):     Sarvam Vision, needs SARVAM_API_KEY. Local stand-in: the browser's Tesseract reading.
//   Reader B (handwriting): Bhashini HTR, needs BHASHINI_* keys. No local stand-in: without it, reader B is ABSENT.
// A word counts as read only where both readers agree after normalisation (old letters, Kannada digits, spacing).
// Every disagreement, and every word when a reader is absent, goes to a person. Agreement is not truth: two
// readers can agree on a wrong word, so format checks and the official-copy diff still apply (core/fields.mjs, R5).
// The calls follow the providers' published docs as read on 19 Dec 2026 (sources below), but have NOT yet run with
// real keys: `verified: false` until they have. Sarvam ran with a real key on 19 Dec 2026 (bench/readers.mjs, 23 pages).
//   Sarvam Document AI "Parse" (docs.sarvam.ai/api-reference/doc-ai/job/parse): an async job. POST multipart to
//     /doc-ai/v1/job/parse (file, language=kn-IN, output_format=json, content_type), poll /job/{id}/status until a
//     terminal state, then GET /job/{id}/results: documents[].pages[].blocks[] with text and reading_order.
//   Bhashini OCR (dibd-bhashini.gitbook.io, OCR call + pipeline config/compute): a config call with userID and
//     ulcaApiKey returns the compute URL and an inference key; the compute call sends taskType "ocr" with serviceId
//     bhashini/iiith-ocr-hw-all (handwriting, Kannada listed); the text is pipelineResponse[0].output[0].source.
//     The config call's body (pipelineId) is not on the pages read: BHASHINI_PIPELINE_ID overrides the default.
import { normaliseScript } from "./script.mjs";
import { toAsciiDigits } from "./text.mjs";

export function readerConfig(env = (typeof process !== "undefined" ? process.env : {})) {
  return {
    sarvam: env.SARVAM_API_KEY ? { key: env.SARVAM_API_KEY, base: env.SARVAM_BASE || "https://api.sarvam.ai", contentType: env.SARVAM_CONTENT_TYPE || "mixed", verified: true } : null,
    bhashini: env.BHASHINI_API_KEY && env.BHASHINI_USER_ID ? { key: env.BHASHINI_API_KEY, user: env.BHASHINI_USER_ID,
      configUrl: env.BHASHINI_CONFIG_URL || "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline",
      pipelineId: env.BHASHINI_PIPELINE_ID || "64392f96daac500b55c543cd", model: env.BHASHINI_HTR_MODEL || "bhashini/iiith-ocr-hw-all", verified: false } : null,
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
const b64bytes = (s) => { const raw = String(s).replace(/^data:[^,]*,/, ""); return typeof Buffer !== "undefined" ? new Uint8Array(Buffer.from(raw, "base64")) : Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)); };
const imageType = (b) => (b[0] === 0x89 && b[1] === 0x50 ? ["image/png", "page.png"] : b[0] === 0xff && b[1] === 0xd8 ? ["image/jpeg", "page.jpg"] : null);
const toLines = (text) => String(text).replace(/<\/(tr|p|div|li|h\d)>|<br\s*\/?>/gi, "\n").replace(/<\/t[dh]>/gi, " ").replace(/<[^>]+>/g, "").split(/\n/).map((l) => l.trim()).filter(Boolean);

// Sarvam Document AI Parse: submit, poll, read results. Lines are the blocks' text in reading order.
export async function readWithSarvam(cfg, imageBase64, { fetchImpl = globalThis.fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), pollMs = 3000, timeoutMs = 120000 } = {}) {
  const bytes = b64bytes(imageBase64); const t = imageType(bytes); if (!t) throw new Error("Sarvam: the page must be a PNG or JPEG");
  const H = { "api-subscription-key": cfg.key };
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: t[0] }), t[1]); form.append("language", "kn-IN"); form.append("output_format", "json"); form.append("content_type", cfg.contentType || "mixed");
  const sub = await fetchImpl(`${cfg.base}/doc-ai/v1/job/parse`, { method: "POST", headers: H, body: form });
  if (!sub.ok) throw new Error(`Sarvam submit HTTP ${sub.status}`);
  const { job_id: id } = await sub.json(); if (!id) throw new Error("Sarvam answer shape not recognised (no job_id)");
  let st = null; const t0 = Date.now();
  for (;;) {
    const r = await fetchImpl(`${cfg.base}/doc-ai/v1/job/${id}/status`, { headers: H }); if (!r.ok) throw new Error(`Sarvam status HTTP ${r.status}`);
    st = (await r.json()).status;
    if (["completed", "partially_completed", "failed", "rejected"].includes(st)) break;
    if (Date.now() - t0 > timeoutMs) throw new Error(`Sarvam job still ${st} after ${timeoutMs / 1000} s`);
    await sleep(pollMs);
  }
  if (st === "failed" || st === "rejected") throw new Error(`Sarvam job ${st}`);
  const res = await fetchImpl(`${cfg.base}/doc-ai/v1/job/${id}/results`, { headers: H }); if (!res.ok) throw new Error(`Sarvam results HTTP ${res.status}`);
  const j = await res.json(); const pages = j?.documents?.[0]?.pages;
  if (!Array.isArray(pages)) throw new Error("Sarvam answer shape not recognised");
  const blocks = pages.flatMap((p) => (p.blocks || []).slice().sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0)));
  return { lines: blocks.flatMap((b) => toLines(b.text || "")), component: `Sarvam Vision, Document AI Parse (reader A)${st === "partially_completed" ? ", partly completed" : ""}` };
}

// Bhashini: the config call gives the compute URL and its key; then one OCR compute call.
export async function readWithBhashini(cfg, imageBase64, { fetchImpl = globalThis.fetch } = {}) {
  const task = { taskType: "ocr", config: { language: { sourceLanguage: "kn" } } };
  const c = await fetchImpl(cfg.configUrl, { method: "POST", headers: { userID: cfg.user, ulcaApiKey: cfg.key, "content-type": "application/json" },
    body: JSON.stringify({ pipelineTasks: [task], pipelineRequestConfig: { pipelineId: cfg.pipelineId } }) });
  if (!c.ok) throw new Error(`Bhashini config HTTP ${c.status}`);
  const cj = await c.json(); const ep = cj?.pipelineInferenceAPIEndPoint; const url = ep?.callbackUrl ?? ep?.callbackURL; const k = ep?.inferenceApiKey;
  if (!url || !k?.name) throw new Error("Bhashini config answer shape not recognised");
  const res = await fetchImpl(url, { method: "POST", headers: { [k.name]: k.value, "content-type": "application/json" },
    body: JSON.stringify({ pipelineTasks: [{ ...task, config: { ...task.config, serviceId: cfg.model } }], inputData: { image: [{ imageContent: String(imageBase64).replace(/^data:[^,]*,/, "") }] } }) });
  if (!res.ok) throw new Error(`Bhashini HTTP ${res.status}`);
  const j = await res.json(); const text = j?.pipelineResponse?.[0]?.output?.[0]?.source;
  if (typeof text !== "string") throw new Error("Bhashini answer shape not recognised");
  return { lines: toLines(text), component: "Bhashini HTR, iiith-ocr-hw-all (reader B)" };
}
