// Live fetch of public land records, one request per case per source, no bulk crawling.
//
// Sources (no official API exists; these are the public pages and the endpoints e-Chawadi's own page calls):
//   rtc            Bhoomi RTC                https://landrecords.karnataka.gov.in/Service2/   (walked: core/bhoomi.mjs)
//   mutation       Bhoomi mutation extract   https://landrecords.karnataka.gov.in/Service11/  (via the RTC page's MR link, MR_MutationExtract.aspx)
//   rccms          e-Chawadi court cases     .../echawadi/Home/GetActiveRCCMS                  (pending cases, per village)
//   mutationStatus e-Chawadi mutation status .../echawadi/Home/GetActiveCasesofMutationStatus  (per village)
//   epouti         e-Chawadi e-Pauti data    .../echawadi/Home/GetEpoutiData                   (pending, per village)
//
// Every copy is stamped with the time it was fetched and the SHA-256 of the exact bytes received. Anything that
// goes wrong (network refused, timeout, non-200, empty or unparseable body, a name that matches no option, a second
// request too soon) reads UNKNOWN, never clear. A fetched record is evidence for a person to look at: it never
// records a triage fact on its own; the operator does, after reading it (rule R2).
//
// 19 Dec 2026, from Ishaan's machine: the Bhoomi dropdown walk (district → village) and e-Chawadi's location codes
// were checked live. A source is VERIFIED only after one real survey number has gone through it and a person has
// compared the parse with the portal in their own browser.
import { sha256 } from "./attest.mjs";
import { walk, echawadi, parseEchawadi, parseRtc, rtcToOcr, mutationExtract } from "./bhoomi.mjs";

export const SOURCES = {
  rtc: { name: "Bhoomi RTC (Service2)", url: "https://landrecords.karnataka.gov.in/Service2/", answers: null },
  mutation: { name: "Bhoomi mutation extract (Service11)", url: "https://landrecords.karnataka.gov.in/Service11/", answers: null },
  rccms: { name: "e-Chawadi court cases (RCCMS, pending)", url: "https://rdservices.karnataka.gov.in/echawadi/Home/GetActiveRCCMS", answers: "court" },
  mutationStatus: { name: "e-Chawadi mutation status", url: "https://rdservices.karnataka.gov.in/echawadi/Home/GetActiveCasesofMutationStatus", answers: null },
  epouti: { name: "e-Chawadi e-Pauti data (pending)", url: "https://rdservices.karnataka.gov.in/echawadi/Home/GetEpoutiData", answers: null },
};
// Per source: true only after a person has compared one real fetch with the portal in their own browser.
//   rtc: 19 Dec 2026, Ishaan compared Basavapura Sy. No. 6 (Holalkere) on Bhoomi: Land ID, ongoing mutation, PYKI,
//        all 5 owner rows (name, extent, category, restriction, stay, alienated) and the period matched; the RTC's
//        own total extent 197.02.00.00 matched the sum the desk computes.
//   e-Chawadi: answers checked against the portal's own page responses by Claude, not yet by a person.
export const VERIFIED = { rtc: true, mutation: false, rccms: false, mutationStatus: false, epouti: false };
export const MIN_GAP_MS = 10 * 60e3; // one request per case per source per 10 minutes

const last = new Map(); // `${caseId}|${kind}` -> ms of the last request (in-process politeness guard)
const QUERY_KEYS = ["district", "taluk", "hobli", "village", "survey", "surnoc", "hissa", "period"];
const PLACE = ["district", "taluk", "hobli", "village"];

export function cleanQuery(q = {}) {
  const out = {};
  for (const k of QUERY_KEYS) if (q[k] != null && String(q[k]).trim()) out[k] = String(q[k]).trim().slice(0, 40);
  return out;
}

// Parse what came back into a short summary for a person. Conservative: when in doubt, say what was seen.
export function parse(kind, text, contentType = "", survey = "", opts = {}) {
  const body = String(text || "");
  if (!body.trim()) return { ok: false, reason: "empty response" };
  if (/json/i.test(contentType) || /^[\[{]/.test(body.trim())) {
    let j; try { j = JSON.parse(body); } catch { return { ok: false, reason: "response is not valid JSON" }; }
    const rows = Array.isArray(j) ? j : Array.isArray(j?.data) ? j.data : Array.isArray(j?.Data) ? j.Data : null;
    if (!rows) return { ok: false, reason: "JSON without a list of rows; shape not recognised" };
    return { ok: true, rows: rows.length, summary: rows.length ? `${rows.length} row(s) returned` : "0 rows returned (check the query identifies the right survey number before reading this as none)", sample: rows.slice(0, 3) };
  }
  const title = (body.match(/<title[^>]*>([^<]{0,120})/i) || [])[1]?.trim() || "";
  if (/captcha/i.test(body)) return { ok: false, reason: "the portal asked for a captcha; a person must fetch this one in the browser", title };
  if (/error|exception|not available|service unavailable/i.test(title)) return { ok: false, reason: `portal error page: ${title}`, title };
  // e-Chawadi answers with cards for the whole village: keep only the cards whose "Survey No." is this survey.
  if (kind !== "rtc" && survey) {
    const e = parseEchawadi(body, survey, opts);
    if (!e.cards && !e.noRecords) return { ok: false, reason: "neither result cards nor “No Records Found” in the answer; the page may have changed" };
    return { ok: true, rows: e.mine.length, villageRows: e.cards, sample: e.mine.slice(0, 5),
      summary: e.noRecords ? "the portal says “No Records Found” for this village" : `${e.mine.length} of ${e.cards} in the village name survey ${survey}${e.mine.length ? "" : "; none for this survey number"}` };
  }
  return { ok: true, summary: `HTML page${title ? ` “${title}”` : ""}, ${body.length} bytes`, title };
}

// fetchImpl is injectable for tests; `resolve` turns place names into portal codes (default: a Bhoomi walk up to
// the village, which is also how a person finds them). Server-side only.
export async function fetchRecord(caseId, kind, query = {}, { fetchImpl = globalThis.fetch, now = () => Date.now(), timeoutMs = 20000, resolve = null } = {}) {
  const src = SOURCES[kind]; const q = cleanQuery(query);
  const stamp = (o) => ({ kind, source: src?.name || kind, url: src?.url || null, query: q, fetchedAt: new Date(now()).toISOString(), verifiedEndpoint: VERIFIED[kind] === true, ...o });
  if (!src) return stamp({ status: "unknown", reason: `no such source: ${kind}` });
  const missing = [...PLACE, "survey"].filter((k) => !q[k]);
  if (missing.length) return stamp({ status: "unknown", reason: `${missing.join(", ")} missing; nothing was requested` });
  const key = `${caseId}|${kind}`, t = now();
  if (last.has(key) && t - last.get(key) < MIN_GAP_MS) return stamp({ status: "unknown", reason: `already fetched for this case ${Math.round((t - last.get(key)) / 1000)} s ago; one request per case per source (no bulk crawling)` });
  last.set(key, t);
  const reach = (e) => stamp({ status: "unknown", reason: e?.name === "AbortError" ? `no answer in ${timeoutMs / 1000} s` : `could not reach the portal (${String(e?.cause?.code || e?.message || e).slice(0, 80)})` });
  try {
    if (kind === "rtc") {
      let html = ""; const r = await walk("rtc", q, { fetchImpl, timeoutMs, onResponse: (x) => { html = x; } });
      if (!r.ok) return stamp({ status: "unknown", reason: r.reason, choices: r.choices?.slice(0, 40) || null, chosen: r.chosen });
      const buf = new TextEncoder().encode(r.html ?? html); const p = parse(kind, r.html ?? html);
      if (!p.ok) return stamp({ status: "unknown", reason: p.reason, sha256: sha256(buf), bytes: buf.length, chosen: r.chosen });
      const rtc = parseRtc(r.html ?? html);
      if (!rtc) return stamp({ status: "unknown", reason: "the portal's answer has no owner table (survey not found, or the page changed); look at it in the browser", sha256: sha256(buf), bytes: buf.length, chosen: r.chosen, html: r.html });
      const o = rtc.owners; const flags = [rtc.ongoingMutation && "a mutation is in progress", o.some((x) => x.courtStay) && "a court stay", o.some((x) => x.govRestriction) && "a government restriction", o.some((x) => x.alienated) && "alienated land"].filter(Boolean);
      const summary = `${o.length} owner row(s) (${o.filter((x) => /govt/i.test(x.category)).length} government); ${flags.length ? `shows ${flags.join(", ")}` : "no ongoing mutation, court stay or restriction shown"}; period ${rtc.period || "not shown"}`;
      return stamp({ status: "fetched", summary, chosen: r.chosen, codes: r.codes, rtc, ocr: rtcToOcr(rtc, { taluk: r.chosen.taluk, fetchedAt: new Date(now()) }), sha256: sha256(buf), bytes: buf.length, html: r.html, answers: src.answers });
    }
    if (kind === "mutation") {
      const r = await mutationExtract(q, { fetchImpl, timeoutMs });
      if (!r.ok) return stamp({ status: "unknown", reason: r.reason, choices: r.choices?.slice(0, 40) || null, chosen: r.chosen });
      const buf = new TextEncoder().encode(r.html); const base = { sha256: sha256(buf), bytes: buf.length, chosen: r.chosen, codes: r.codes, html: r.html };
      if (!r.panel) return stamp({ status: "unknown", reason: "the answer has no “Mutation Details” panel; the page may have changed", ...base });
      if (!r.rows.length) return stamp({ status: "unknown", reason: `the portal showed no mutation rows for survey ${q.survey}${r.error ? ` (“${r.error}”)` : ""}. That is not proof of no mutations: the RTC's View lists MR numbers this page did not show (checked 19 Dec 2026). Read the MR numbers on the RTC View, or ask at the Nadakacheri`, ...base });
      return stamp({ status: "fetched", summary: `${r.rows.length} mutation row(s) as the portal shows them`, header: r.header, rows: r.rows.length, sample: r.rows.slice(0, 20), ...base, answers: src.answers });
    }
    const codes = resolve ? await resolve(q) : await (async () => { const r = await walk("rtc", q, { fetchImpl, timeoutMs, upto: "village" }); if (!r.ok) throw Object.assign(new Error(r.reason), { choices: r.choices }); return r.codes; })();
    const res = await echawadi(kind, codes, { fetchImpl, timeoutMs });
    const hash = sha256(res.buf); const text = new TextDecoder().decode(res.buf);
    if (!res.ok) return stamp({ status: "unknown", reason: `portal answered HTTP ${res.status}`, sha256: hash, bytes: res.buf.length });
    const p = parse(kind, text, res.contentType, q.survey, { surnoc: q.surnoc, hissa: q.hissa });
    if (!p.ok) return stamp({ status: "unknown", reason: p.reason, sha256: hash, bytes: res.buf.length });
    return stamp({ status: "fetched", summary: p.summary, rows: p.rows ?? null, villageRows: p.villageRows ?? null, sample: p.sample ?? null, codes: { ...codes, echawadiVillage: res.village }, sha256: hash, bytes: res.buf.length, answers: src.answers });
  } catch (e) {
    if (e?.choices) return stamp({ status: "unknown", reason: e.message, choices: e.choices.slice(0, 40) });
    return reach(e);
  }
}

export const _resetForTests = () => last.clear();
