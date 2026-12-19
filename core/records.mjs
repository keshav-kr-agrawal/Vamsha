// Live fetch of public land records, one request per case per source, no bulk crawling.
//
// Sources (no official API exists; these are public pages and the endpoints e-Chawadi's own pages call):
//   rtc            Bhoomi RTC                https://landrecords.karnataka.gov.in/Service2/
//   mutation       Bhoomi mutation extract   https://landrecords.karnataka.gov.in/Service11/
//   rccms          e-Chawadi court cases     https://rdservices.karnataka.gov.in/echawadi/Home/GetActiveRCCMS
//   mutationStatus e-Chawadi mutation status https://rdservices.karnataka.gov.in/echawadi/Home/GetActiveCasesofMutationStatus
//   epouti         e-Chawadi e-Pauti data    https://rdservices.karnataka.gov.in/echawadi/Home/GetEpoutiData
//
// Every copy is stamped with the time it was fetched and the SHA-256 of the exact bytes received. Anything that
// goes wrong (network refused, timeout, non-200, empty or unparseable body, a second request too soon) reads
// UNKNOWN, never clear. A fetched record is evidence for a person to look at: it never records a triage fact
// on its own; the operator does, after reading it (rule R2).
//
// The request parameters for the e-Chawadi endpoints were not verified against the live site in this repo
// (the build environment's network blocks the hosts). `VERIFIED` below says so, and the desk shows it.
import { sha256 } from "./attest.mjs";

export const SOURCES = {
  rtc: { name: "Bhoomi RTC (Service2)", url: "https://landrecords.karnataka.gov.in/Service2/", method: "GET", answers: null },
  mutation: { name: "Bhoomi mutation extract (Service11)", url: "https://landrecords.karnataka.gov.in/Service11/", method: "GET", answers: null },
  rccms: { name: "e-Chawadi court cases (RCCMS)", url: "https://rdservices.karnataka.gov.in/echawadi/Home/GetActiveRCCMS", method: "POST", answers: "court" },
  mutationStatus: { name: "e-Chawadi mutation status", url: "https://rdservices.karnataka.gov.in/echawadi/Home/GetActiveCasesofMutationStatus", method: "POST", answers: null },
  epouti: { name: "e-Chawadi e-Pauti data", url: "https://rdservices.karnataka.gov.in/echawadi/Home/GetEpoutiData", method: "POST", answers: null },
};
export const VERIFIED = false; // set true only after a person has run one real request per source and checked the parse
export const MIN_GAP_MS = 10 * 60e3; // one request per case per source per 10 minutes

const last = new Map(); // `${caseId}|${kind}` -> ms of the last request (in-process politeness guard)
const QUERY_KEYS = ["district", "taluk", "hobli", "village", "survey", "surnoc", "hissa"];

export function cleanQuery(q = {}) {
  const out = {};
  for (const k of QUERY_KEYS) if (q[k] != null && String(q[k]).trim()) out[k] = String(q[k]).trim().slice(0, 40);
  return out;
}

// Parse what came back into a short summary for a person. Conservative: when in doubt, say what was seen.
export function parse(kind, text, contentType = "") {
  const body = String(text || "");
  if (!body.trim()) return { ok: false, reason: "empty response" };
  if (/json/i.test(contentType) || /^[\[{]/.test(body.trim())) {
    let j; try { j = JSON.parse(body); } catch { return { ok: false, reason: "response is not valid JSON" }; }
    const rows = Array.isArray(j) ? j : Array.isArray(j?.data) ? j.data : Array.isArray(j?.Data) ? j.Data : null;
    if (!rows) return { ok: false, reason: "JSON without a list of rows; shape not recognised" };
    return { ok: true, rows: rows.length, summary: rows.length ? `${rows.length} row(s) returned` : "0 rows returned (check the query identifies the right survey number before reading this as none)", sample: rows.slice(0, 3) };
  }
  // HTML page: a public portal page. Report the title and whether it looks like an error or a captcha page.
  const title = (body.match(/<title[^>]*>([^<]{0,120})/i) || [])[1]?.trim() || "";
  if (/captcha/i.test(body)) return { ok: false, reason: "the portal asked for a captcha; a person must fetch this one in the browser", title };
  if (/error|exception|not available|service unavailable/i.test(title)) return { ok: false, reason: `portal error page: ${title}`, title };
  return { ok: true, summary: `HTML page${title ? ` “${title}”` : ""}, ${body.length} bytes`, title };
}

// fetchImpl is injectable for tests and for the Vercel function; defaults to global fetch (server-side only).
export async function fetchRecord(caseId, kind, query = {}, { fetchImpl = globalThis.fetch, now = () => Date.now(), timeoutMs = 20000 } = {}) {
  const src = SOURCES[kind];
  const stamp = (o) => ({ kind, source: src?.name || kind, url: src?.url || null, query: cleanQuery(query), fetchedAt: new Date(now()).toISOString(), verifiedEndpoint: VERIFIED, ...o });
  if (!src) return stamp({ status: "unknown", reason: `no such source: ${kind}` });
  const key = `${caseId}|${kind}`, t = now();
  if (last.has(key) && t - last.get(key) < MIN_GAP_MS) return stamp({ status: "unknown", reason: `already fetched for this case ${Math.round((t - last.get(key)) / 1000)} s ago; one request per case per source (no bulk crawling)` });
  last.set(key, t);
  const q = cleanQuery(query);
  if (src.method === "POST" && !q.survey) return stamp({ status: "unknown", reason: "survey number missing; nothing was requested" });
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(src.url, src.method === "POST"
      ? { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded; charset=UTF-8", "user-agent": "Vamsha case desk (one request per case)" }, body: new URLSearchParams(q).toString(), signal: ctl?.signal }
      : { method: "GET", headers: { "user-agent": "Vamsha case desk (one request per case)" }, signal: ctl?.signal });
    const buf = new Uint8Array(await res.arrayBuffer());
    const text = new TextDecoder().decode(buf);
    const hash = sha256(buf);
    if (!res.ok) return stamp({ status: "unknown", reason: `portal answered HTTP ${res.status}`, sha256: hash, bytes: buf.length });
    const p = parse(kind, text, res.headers?.get?.("content-type") || "");
    if (!p.ok) return stamp({ status: "unknown", reason: p.reason, sha256: hash, bytes: buf.length });
    return stamp({ status: "fetched", summary: p.summary, rows: p.rows ?? null, sample: p.sample ?? null, title: p.title ?? null, sha256: hash, bytes: buf.length, answers: src.answers });
  } catch (e) {
    return stamp({ status: "unknown", reason: e?.name === "AbortError" ? `no answer in ${timeoutMs / 1000} s` : `could not reach the portal (${String(e?.cause?.code || e?.message || e).slice(0, 80)})` });
  } finally { if (timer) clearTimeout(timer); }
}

export const _resetForTests = () => last.clear();
