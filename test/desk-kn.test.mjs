// The reviewer's desk in Kannada: every text the rules can show on the demo cases has a Kannada version, with no
// English word left in it except values printed on a paper (in “ ”), names, and a few names of systems.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { kn } from "../core/desk-kn.mjs";
import { CASES, KINDS } from "../core/papers.mjs"; import { runScenario, EXPECT } from "../core/selftest.mjs";
import { reduce, status, WILL_ITEMS } from "../core/case.mjs"; import { QUESTIONS } from "../core/facts.mjs"; import { LAW, citeText } from "../core/law.mjs";
import { STAGES, trackState, recoveryPlan } from "../core/tracker.mjs"; import { consentState } from "../core/esign.mjs"; import { filingPack } from "../core/filing.mjs"; import { localAgent } from "../core/agents.mjs";
const OCR = JSON.parse(fs.readFileSync(new URL("fixtures/ocr.json", import.meta.url)));
const T = new Date("2026-12-17T17:30:00Z");

const seen = new Map(); const add = (s, w) => { if (typeof s === "string" && s.trim() && !seen.has(s)) seen.set(s, w); };
function take(log, now, w) {
  const st = reduce(log), s = status(st, now); add(s.label, w);
  for (const p of Object.values(st.papers)) { add(p.title, w); p.gate.reasons.forEach((r) => add(r, w)); for (const f of Object.values(p.fields)) { add(f.label, w); if (f.reason) add(f.reason, w); } }
  for (const f of s.flags) { add(f.title, w + f.id); add(f.detail, w + f.id); add(f.fix, w + f.id); }
  const t = s.triage; add(t.label, w); add(t.note, w); for (const f of t.findings) { add(f.title, w + f.rule); add(f.why, w + f.rule); add(f.next, w + f.rule); f.law.forEach((l) => add(citeText(l.id), w)); }
  for (const x of t.steps) { add(x.q, w); add(x.a, w); add(x.src, w + "step"); }
  const h = t.heirs; h.problems.forEach((p) => { add(p.title, w); add(p.why, w); add(p.next, w); }); h.questions.forEach((q) => add(q.why, w)); h.rows.forEach((r) => { add(r.why, w); add(r.rel, w); }); if (h.basis) add(h.basis.note, w);
  if (h.defaultShares) { add(h.defaultShares.label, w); h.defaultShares.caveats.forEach((c) => add(c, w)); h.defaultShares.rows.forEach((r) => { add(r.share, w); add(r.rel, w); }); }
  for (const r of consentState(st, now).rows) add(r.state, w); const tr = trackState(st, now); add(tr.next, w); add(tr.stage, w); const fp = filingPack(st, now); add(fp.banner, w); add(fp.office, w); add(fp.timing, w);
}
for (const c of CASES) for (const late of [false, true]) {
  const r = runScenario(c, OCR, { late }); add(c.label, "case"); r.refusals.forEach((x) => add(x, "refusal"));
  for (let i = 1; i <= r.log.length; i += 3) take(r.log.slice(0, i), T, `${c.key}@${i} `); take(r.log, T, c.key); take(r.log, new Date("2026-12-20T00:00:00Z"), c.key + " stale");
  for (const [n] of EXPECT[c.key](r)) add(n, "expect");
  // and what happens when the family answers the other way
  const last = r.log.at(-1).at; for (const Q of QUESTIONS) for (const v of Q.number ? ["0", "3"] : Q.options.map((o) => o[0])) take([...r.log, { type: "fact", key: Q.key, value: v, source: Q.source, by: "Meena (operator)", at: last }], T, `${c.key} ${Q.key}=${v} `);
  const heir = "Kavya bin Ramaiah"; for (const e of [{ action: "requested", mode: "sandbox" }, { action: "signed", mode: "in_person" }, { action: "declined" }]) take([...r.log, { type: "consent", heir, by: "Meena (operator)", at: last, ...e }], T, c.key + " consent ");
}
for (const Q of QUESTIONS) { add(Q.source, "q"); (Q.options || []).forEach((o) => add(o[1], "q")); }
for (const v of [...Object.values(WILL_ITEMS), ...Object.values(KINDS), ...STAGES.map((s) => s[1])]) add(v, "const");
for (const id of Object.keys(LAW)) add(citeText(id), "law");
for (const reason of ["family tree", "death", "sign", "survey", "court", "objection", "document", "zzz"]) { const p = recoveryPlan(reason); add(p.what, "fix"); p.steps.forEach((x) => add(x, "fix")); }
localAgent("planner", { colour: "GREEN", findings: [] }).steps.forEach((x) => add(x, "plan"));
add("73 hours later the same case reads STALE: CHECK AGAIN", "expect");

test("every text from the rules has Kannada", () => { const miss = [...seen].filter(([s]) => kn(s) == null); assert.deepEqual(miss.slice(0, 40), [], `${miss.length} of ${seen.size} without Kannada`); });
test("no English is left inside the Kannada, bar printed values and names", () => {
  const ok = /^(OTP|AI|DLSA|C2PA|PNG|JPEG|HEIC|IST|PTCL|bin)$/; const names = new Set(CASES.flatMap((c) => JSON.stringify(c).match(/[A-Z][a-z]+/g)));
  const bad = [...seen.keys()].map((s) => [s, kn(s)]).filter(([, k]) => k && (k.replace(/“[^”]*”/g, "").match(/[A-Za-z]{2,}/g) || []).some((w) => !ok.test(w) && !names.has(w)));
  assert.deepEqual(bad.slice(0, 25), [], `${bad.length} left`);
});
test("an unknown text returns null, so the desk can show the English", () => assert.equal(kn("Something nobody wrote a line for"), null));
