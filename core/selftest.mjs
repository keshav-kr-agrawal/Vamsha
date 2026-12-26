// The self-test: replays every demo case through the same code the desk uses, with the OCR exactly as
// Tesseract read the synthetic papers (test/fixtures/ocr.json), and the people's actions scripted the way an
// operator (Meena, the maker) and a second reviewer (Ravi, the checker) would do them. Each case states what
// must happen; the self-test fails if any rule bends. Runs in Node (npm run selftest, npm test) and in the browser.
import { CASES, paperLines, KINDS } from "./papers.mjs";
import { SPECS } from "./fields.mjs";
import { addPaperEvent, reduce, refuse, flags, status } from "./case.mjs";

const MAKER = "Meena (operator)", CHECKER = "Ravi (second reviewer)";
const T0 = Date.parse("2026-12-15T05:30:00Z");
const at = (min) => new Date(T0 + min * 60e3).toISOString();

// What a person reading the paper would type for a field: the value exactly as printed on it.
export function printed(paper, key) {
  const base = key.replace(/\d+$/, ""); const nth = +(key.match(/(\d+)$/) || [, 1])[1];
  const spec = (SPECS[paper.kind] || []).find(([k]) => k === base); if (!spec) return null;
  const lines = paperLines(paper).filter((l) => l.includes(":") && spec[1].test(l.slice(0, l.indexOf(":") + 1)));
  const line = lines[spec[4] ? nth - 1 : 0]; if (!line) return null;
  let v = line.slice(line.indexOf(":") + 1).trim(); if (spec[3] === "en" && v.includes(" / ")) v = v.split(" / ").pop();
  return v;
}

// What the practice family answers. The desk offers the same answers on a demo case, so a judge need not type them.
export const answersFor = (hasWill) => [["law", "hindu", "family"], ["deceasedSex", "male", "death certificate"], ["will", hasWill ? "exists" : "none", "family"], ...(hasWill ? [["willAccepted", "yes", "each heir, asked separately"]] : []),
  ["ec", "no_transfer", "EC (operator's download)"], ["court", "none", "e-Chawadi RCCMS"], ["spouseAlive", "yes", "family"], ["motherAlive", "no", "family"], ["sonsSaid", "1", "family"], ["daughtersSaid", "1", "family, Kavya asked herself"],
  ["predeceased", "no", "family"], ["heirMissing", "no", "family"], ["minors", "no", "family"]];

function apply(log, e, now) { const why = refuse(log, e, now); if (why) return why; log.push(e); return null; }

export function runScenario(c, OCR, { late = false, now = new Date(T0 + 60 * 60e3) } = {}) {
  const log = [{ type: "open", caseId: c.key, at: at(0), by: MAKER }]; let m = 1; const refusals = [];
  const add = (p, min) => log.push(addPaperEvent({ paperId: p.id, kind: p.kind, title: KINDS[p.kind], role: p.kind === "official_rtc" ? "official" : "family",
    file: `papers/${c.key}-${p.id}.png`, ocr: OCR[`${c.key}-${p.id}.png`], by: MAKER, at: at(min), ref: p.kind === "official_rtc" ? "Bhoomi RTC (simulated)" : null }));
  for (const p of c.papers) add(p, m++);
  const work = () => {
    const st = reduce(log);
    for (const id of st.order) { const p = st.papers[id]; const src = [...c.papers, c.later].find((x) => x && x.id === id);
      for (const f of Object.values(p.fields)) {
        if (f.status === "suggested") apply(log, { type: "field", paperId: id, key: f.key, action: "approve", by: MAKER, at: at(m++) }, now);
        if (f.status === "needs_human") { const v = printed(src, f.key); apply(log, v ? { type: "field", paperId: id, key: f.key, action: "correct", value: v, reason: "read from the paper", by: MAKER, at: at(m++) } : { type: "field", paperId: id, key: f.key, action: "reject", reason: "not legible", by: MAKER, at: at(m++) }, now); }
      }
      for (const fl of flags(reduce(log), now)) if (fl.id.startsWith(`missing:${id}:`)) { const k = fl.id.split(":")[2]; const v = printed(src, k); if (v) apply(log, { type: "field", paperId: id, key: k, action: "correct", value: v, reason: "read from the paper", by: MAKER, at: at(m++) }, now); }
    }
  };
  work();
  // The checker's part: identity review, the will checklist, and clearing what may be cleared, with reasons.
  log.push({ type: "identity", personId: "applicant", name: "Applicant (Ravi bin Ramaiah)", order: ["left", "up", "right", "down"], phrase: "ಹಸಿರು ಹೊಲ ಏಳು ನದಿ", by: MAKER, at: at(m++) });
  refusals.push(apply(log, { type: "identity_review", personId: "applicant", mark: "match", note: "face matches the photo ID; phrase read correctly", by: MAKER, at: at(m++) }, now)); // must be refused
  apply(log, { type: "identity_review", personId: "applicant", mark: "match", note: "face matches the photo ID; phrase read correctly", by: CHECKER, at: at(m++) }, now);
  if (c.papers.some((p) => p.kind === "will")) {
    const forged = c.papers.find((p) => p.kind === "will").sig === "forged";
    apply(log, { type: "will_mark", item: "signature", mark: forged ? "problem" : "ok", note: forged ? "strokes and slant differ from the 1994 sale deed" : "matches the 1994 sale deed signature", by: CHECKER, at: at(m++) }, now);
    apply(log, { type: "will_mark", item: "witnesses", mark: "ok", note: "witness signatures present on the original", by: CHECKER, at: at(m++) }, now);
    apply(log, { type: "will_mark", item: "original", mark: "ok", note: "original seen at the desk", by: CHECKER, at: at(m++) }, now);
  }
  // The answers the operator records in the triage questions, from the family and from the EC and e-Chawadi checks.
  const hasWill = c.papers.some((p) => p.kind === "will");
  for (const [k, v, src] of answersFor(hasWill))
    apply(log, { type: "fact", key: k, value: v, source: src, by: MAKER, at: at(m++) }, now);
  if (c.later && late) { const p = c.later; log.push(addPaperEvent({ paperId: p.id, kind: p.kind, title: KINDS[p.kind] + " (re-check)", role: "official", file: `papers/${c.key}-${p.id}.png`, ocr: OCR[`${c.key}-${p.id}.png`], by: MAKER, at: at(m++), ref: "Bhoomi RTC (simulated), re-check" })); work(); }
  for (const f of flags(reduce(log), now)) if (f.clearable && !f.cleared) {
    if (f.severity === "high") refusals.push(apply(log, { type: "clear", flagId: f.id, evidence: f.evidence, reason: "checked it myself", by: MAKER, at: at(m++) }, now));
    apply(log, { type: "clear", flagId: f.id, evidence: f.evidence, reason: "looked at it and noted the outcome on file", by: CHECKER, at: at(m++) }, now);
  }
  const st = reduce(log);
  return { log, st, status: status(st, now), refusals: refusals.filter(Boolean) };
}

// What each case must show. Each line is a rule the desk promises.
export const EXPECT = {
  clean: (r) => [["Clean case ends CLEARED FOR FILING after both people act", r.status.cleared],
    ["The will's 3-00 + 1-00 to a son and a neighbour is taken as written (no equal split)", !r.status.flags.some((f) => f.id === "x:bequest-total")],
    ["A maker cannot review identity or clear a high flag", r.refusals.length >= 1 && r.refusals.every((x) => /Maker-checker/.test(x))],
    ["Triage is GREEN: mutation by a will every heir accepts", r.status.triage.colour === "GREEN" && r.status.triage.findings.some((f) => f.rule === "T-A4-will")]],
  fake: (r) => [["Changed owner on the family copy is caught against the official copy", r.status.flags.some((f) => f.id === "mismatch:rtc:owner" && !f.cleared)],
    ["Changed extent is caught", r.status.flags.some((f) => f.id === "mismatch:rtc:extent" && !f.cleared)],
    ["No one can clear a mismatch with the official record", r.status.flags.filter((f) => f.id.startsWith("mismatch:")).every((f) => !f.clearable)],
    ["Triage is AMBER: papers disagree, the official record stands", r.status.triage.colour === "AMBER" && r.status.triage.findings.some((f) => f.rule === "T-B6")],
    ["Case is NOT CLEARED", !r.status.cleared]],
  old: (r) => [["The old page is gated for human reading", !r.st.papers.old.gate.readable],
    ["Not one field was suggested from the old page", Object.values(r.st.papers.old.fields).every((f) => f.src !== "ocr" || f.value == null || f.status === "corrected")],
    ["Case is NOT CLEARED", !r.status.cleared]],
  sold: (r) => [["Re-check against a later official copy names the change", r.status.flags.some((f) => f.id.startsWith("recheck:") && /owner/.test(f.detail))],
    ["A change on re-check cannot be cleared", r.status.flags.filter((f) => f.id.startsWith("recheck:")).every((f) => !f.clearable)],
    ["Triage is NO PATH: the land was sold, nothing to inherit", r.status.triage.colour === "NO PATH" && r.status.triage.findings.some((f) => f.code === "C17")],
    ["Case is NOT CLEARED", !r.status.cleared]],
  will: (r) => [["A will with one witness is flagged and cannot be cleared", r.status.flags.some((f) => f.id === "will:witnesses" && !f.clearable && !f.cleared)],
    ["A signature marked as different stops the case", r.status.flags.some((f) => f.id === "will:signature:problem")],
    ["Land left to a non-relative is accepted as written, and flagged for identity", r.status.flags.some((f) => f.id.startsWith("x:beneficiary:"))],
    ["Triage is RED: a will with a defect goes to a court", r.status.triage.colour === "RED" && r.status.triage.findings.some((f) => f.rule === "T-A4-defect")],
    ["Case is NOT CLEARED", !r.status.cleared]],
};

export function selfTest(OCR) {
  const t0 = Date.now(); const results = [];
  for (const c of CASES) {
    const r = runScenario(c, OCR, { late: true });
    for (const [name, pass] of EXPECT[c.key](r)) results.push({ case: c.key, name, pass: !!pass });
  }
  // R6: the clean case, looked at 73 hours after the official copy was fetched, is stale.
  const clean = CASES.find((c) => c.key === "clean");
  const later = runScenario(clean, OCR, { now: new Date(T0 + 73 * 3600e3) });
  results.push({ case: "clean", name: "73 hours later the same case reads STALE: CHECK AGAIN", pass: !later.status.cleared && later.status.label.startsWith("STALE") });
  return { pass: results.every((r) => r.pass), results, ms: Date.now() - t0 };
}
