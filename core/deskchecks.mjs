// Wires the kept modules into the desk: tenure flags, glossary hits, the parcel ledger and title chain, and the
// SHA-256 of the case. None of these can clear anything. Tenure hits become flags (core/case.mjs); the rest are
// shown as reading aids and record checks, each with its limit stated.
import { scanGlossary } from "./glossary.mjs";
import { detectTenureFlags } from "./tenure.mjs";
import { appendEntry, verifyLedger, parcelKey } from "./ledger.mjs";
import { checkChain } from "./chain.mjs";
import { sha256, canonicalJson, HASH_DISCLAIMER } from "./attest.mjs";

const pageText = (p) => (p.ocr?.lines || []).map((l) => l.text);
const fieldVal = (p, k) => { const f = p.fields[k]; return f && (f.status === "approved" || f.status === "corrected") ? f.value : null; };

// Tenure words anywhere on a page (OCR text, before approval). A hint for a person, so it is a clearable flag.
export function tenureHits(st) {
  const out = [];
  for (const id of st.order) { const p = st.papers[id];
    for (const t of detectTenureFlags({ rtc: pageText(p) }).flags) out.push({ paper: id, title: p.title, ...t }); }
  return out;
}

export function deskChecks(st, log = []) {
  const glossary = st.order.map((id) => ({ paper: id, title: st.papers[id].title, hits: scanGlossary(pageText(st.papers[id]).join("\n")) })).filter((g) => g.hits.length);

  // One ledger entry per official RTC fetch, hash-chained. It records what each fetch said; it proves no title.
  let entries = [];
  for (const id of st.order) { const p = st.papers[id]; if (p.kind !== "official_rtc") continue;
    const mode = fieldVal(p, "mode") || "";
    entries = appendEntry(entries, { parcel: parcelKey({ taluk: fieldVal(p, "taluk") || "?", village: fieldVal(p, "village") || "?" }, fieldVal(p, "survey") || "?"),
      kind: /sale|sold/i.test(mode) ? "sale" : /inherit|pauti|ಪೌತಿ/i.test(mode) ? "inheritance" : "notice", assertedBy: fieldVal(p, "owner") || "not approved yet",
      assertedShare: "not stated", docHash: sha256(canonicalJson(p.ocr)), docRef: p.ref || "official copy", registeredAt: p.at, source: "public-record" }); }
  const ledger = { entries, check: verifyLedger(entries), note: "Each official fetch is chained by hash, so an edited copy shows. The official copies in the demo are simulated." };

  // The 30-year title chain needs the EC's transfer rows. With none on file it is UNKNOWN, never clean.
  const ecRows = st.facts?.ecRows?.value || [];
  const chain = ecRows.length ? { state: "checked", ...checkChain(ecRows, { searchedYears: st.facts?.ecYears?.value ?? null }) }
    : { state: "unknown", gaps: [{ kind: "NO_EC", evidence: "No EC rows on file: the 30-year chain of title is unknown." }] };

  const caseHash = sha256(canonicalJson(log));
  const paperHashes = st.order.map((id) => ({ paper: id, title: st.papers[id].title, sha256: sha256(canonicalJson(st.papers[id].ocr)) }));
  return { glossary, tenure: tenureHits(st), ledger, chain, attest: { caseHash, events: log.length, paperHashes, disclaimer: HASH_DISCLAIMER } };
}
