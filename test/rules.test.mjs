// The rules of docs/v2-design.md, as tests. OCR comes from test/fixtures/ocr.json: exactly what Tesseract read
// from the synthetic papers in web/papers/ (regenerate with node scripts/ocr-papers.mjs).
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { selfTest, runScenario } from "../core/selftest.mjs";
import { CASES, KINDS } from "../core/papers.mjs";
import { addPaperEvent, reduce, refuse, flags, status } from "../core/case.mjs";
import { pageGate, normalise } from "../core/ocr.mjs";
import { suggestFields } from "../core/fields.mjs";
import { reportPdf } from "../core/report.mjs";
import { imageSignals } from "../core/imagesig.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OCR = JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/ocr.json")));
const NOW = new Date("2026-12-15T06:30:00Z");
const open = (k) => { const c = CASES.find((x) => x.key === k); const log = [{ type: "open", caseId: k, at: "2026-12-15T05:30:00Z", by: "Meena" }];
  for (const p of c.papers) log.push(addPaperEvent({ paperId: p.id, kind: p.kind, title: KINDS[p.kind], role: p.kind === "official_rtc" ? "official" : "family", file: "", ocr: OCR[`${k}-${p.id}.png`], by: "Meena", at: "2026-12-15T05:31:00Z" }));
  return log; };

test("self-test: every demo case behaves as promised", () => { const r = selfTest(OCR); for (const x of r.results) assert.ok(x.pass, `[${x.case}] ${x.name}`); });

test("R1: a value that fails the format check is not kept, even at high OCR confidence", () => {
  const f = reduce(open("clean")).papers.rtc.fields.owner;
  assert.equal(f.status, "needs_human"); assert.equal(f.value, null); assert.ok(f.conf >= 70, "Tesseract was confident and still wrong");
});
test("R1: nothing on a gated page gets a value", () => {
  const p = reduce(open("old")).papers.old; assert.equal(p.gate.readable, false);
  assert.ok(Object.values(p.fields).every((f) => f.value == null));
});
test("R1: a page with one barely-readable line is gated, however good the rest is", () => {
  const o = { lines: [{ i: 1, text: "Survey No: 112/3", conf: 95, bbox: {}, words: [{ text: "112/3", conf: 95, bbox: { x0: 0, y0: 0, x1: 1, y1: 1 } }] }, { i: 2, text: "ಪಾಲು ಭೂಮಿ", conf: 30, bbox: {}, words: [] }], meanConf: 90, words: 3, lowWords: 0 };
  assert.equal(pageGate(o).readable, false);
});
test("R2: nothing is cleared while any suggestion waits for a person", () => { const s = status(reduce(open("clean")), NOW); assert.equal(s.cleared, false); assert.ok(s.pending > 0); });
test("R2: agents and code cannot approve", () => {
  const log = open("clean"); assert.match(refuse(log, { type: "field", paperId: "rtc", key: "survey", action: "approve", by: "agent:reader" }, NOW), /named person/);
});
test("R2: maker-checker on high flags, will checks and identity", () => {
  const log = open("clean"); log.push({ type: "field", paperId: "rtc", key: "survey", action: "approve", by: "Meena", at: "2026-12-15T05:40:00Z" });
  assert.match(refuse(log, { type: "will_mark", item: "signature", mark: "ok", note: "x", by: "Meena" }, NOW), /Maker-checker/);
  assert.equal(refuse(log, { type: "will_mark", item: "signature", mark: "ok", note: "matches", by: "Ravi" }, NOW), null);
});
test("R3: a mismatch with the official record cannot be cleared by anyone", () => {
  const r = runScenario(CASES.find((c) => c.key === "fake"), OCR); const f = r.status.flags.find((x) => x.id === "mismatch:rtc:owner");
  assert.ok(f && f.hard && !f.cleared);
  const log = [...r.log]; assert.match(refuse(log, { type: "clear", flagId: f.id, evidence: f.evidence, reason: "looks fine to me", by: "Ravi" }, NOW), /cannot be cleared/);
});
test("R4: there is no share calculation anywhere in the code", () => {
  for (const d of ["core", "web/js"]) for (const f of fs.readdirSync(path.join(root, d))) {
    if (fs.statSync(path.join(root, d, f)).isDirectory()) continue; // core/vendor holds third-party code (QR encoder)
    const src = fs.readFileSync(path.join(root, d, f), "utf8");
    // fraction.mjs is exact arithmetic; ledger.mjs and chain.mjs use it only to compare shares as written on deeds.
    if (f === "fraction.mjs") continue;
    if (/fraction\.mjs/.test(src)) assert.ok(["ledger.mjs", "chain.mjs"].includes(f), `${d}/${f} imports fraction.mjs`);
    assert.doesNotMatch(src, /computeShares|succession\.mjs|Frac\(|\/ heirs\.length|divide(Land|Shares)/, `${d}/${f}`);
  }
});
test("R4: a will leaving 4 acres 3:1 to a son and a non-relative is taken as written", () => {
  const r = runScenario(CASES.find((c) => c.key === "clean"), OCR); assert.ok(r.status.cleared);
  assert.ok(!r.status.flags.some((f) => f.id === "x:bequest-total"));
});
test("R4: bequests that add up to more than the land are flagged and cannot be cleared", () => {
  const r = runScenario(CASES.find((c) => c.key === "clean"), OCR); const log = [...r.log];
  log.push({ type: "field", paperId: "will", key: "bequest1", action: "correct", value: "4-00 to Ravi bin Ramaiah (son)", by: "Meena", at: "2026-12-15T06:20:00Z" });
  const f = flags(reduce(log), NOW).find((x) => x.id === "x:bequest-total"); assert.ok(f && f.hard);
});
test("R5: without an official copy nothing can be cleared", () => {
  const log = open("clean").filter((e) => e.paperId !== "official"); const s = status(reduce(log), NOW);
  assert.ok(s.flags.some((f) => f.id === "official:none")); assert.equal(s.freshness.asOf, null);
});
test("R6: a cleared case turns STALE after the expiry, and the report says so", () => {
  const c = CASES.find((x) => x.key === "clean"); const r = runScenario(c, OCR, { now: new Date("2026-12-15T06:30:00Z") }); assert.ok(r.status.cleared);
  const later = status(r.st, new Date("2026-12-18T06:31:00Z")); assert.equal(later.cleared, false); assert.match(later.label, /^STALE/);
  const pdf = new TextDecoder("latin1").decode(reportPdf(r.st, new Date("2026-12-18T06:31:00Z"))); assert.match(pdf, /STALE/); assert.match(pdf, /True as of/);
});
test("R6: re-check against a changed official record is a hard flag naming the field", () => {
  const r = runScenario(CASES.find((c) => c.key === "sold"), OCR, { late: true }); const f = r.status.flags.find((x) => x.id.startsWith("recheck:"));
  assert.ok(f.hard); assert.match(f.detail, /owner/);
});
// The 19 Dec plan allows Kannada voice for intake and explanation only (docs/winning-plan.md S0). Voice is never
// identity, and what is heard only fills a text box a person reads and records; it never becomes an event itself.
test("R7: identity needs a recorded video reviewed by a second person; voice only fills the intake box", () => {
  const s = status(reduce(open("clean")), NOW); assert.ok(s.flags.some((f) => f.id === "id:none"));
  // One file listens. It only hands words back; the desks put them in a box a person reads, and record no event.
  const read = (f) => fs.readFileSync(path.join(root, "web/js", f), "utf8");
  for (const f of fs.readdirSync(path.join(root, "web/js"))) if (/SpeechRecognition|webkitSpeech|MediaRecorder\(stream\)|api\/hear/.test(read(f)) && f !== "desk.js") assert.equal(f, "listen.js", `${f} listens`);
  assert.doesNotMatch(read("desk.js"), /SpeechRecognition|webkitSpeech|api\/hear/); assert.doesNotMatch(read("listen.js"), /act\(|log\.push|identity|localStorage/);
  const desk = read("desk.js"), wiz = read("wizard.js"), part = (s, a, b) => { const x = s.slice(s.indexOf(a), s.indexOf(b)); assert.ok(x.length > 50, a); return x; };
  assert.doesNotMatch(part(desk, "function listen()", "function sayKn("), /act\(|log\.push|identity/, "speech only fills #ixText; it never records an event");
  assert.doesNotMatch(part(wiz, "function listenToFamily()", "async function runIntake()"), /logAct|members|consent|identity/, "speech only fills #said; the worker presses Make the list");
  assert.doesNotMatch(desk.slice(desk.indexOf("async function recordIdentity()")).slice(0, 3000), /listen\(|startHearing/, "identity never uses voice");
});
test("R8: a will with one witness, or a signature marked different, stops the case", () => {
  const r = runScenario(CASES.find((c) => c.key === "will"), OCR); assert.ok(r.status.flags.some((f) => f.id === "will:witnesses" && f.hard));
  assert.ok(r.status.flags.some((f) => f.id === "will:signature:problem")); assert.equal(r.status.cleared, false);
});
test("a clearance stops holding if the evidence behind the flag changes", () => {
  const r = runScenario(CASES.find((c) => c.key === "clean"), OCR); const log = [...r.log];
  log.push({ type: "field", paperId: "will", key: "bequest2", action: "correct", value: "1-00 to Lokesh bin Hanumanthappa (friend)", by: "Meena", at: "2026-12-15T06:20:00Z" });
  const f = flags(reduce(log), NOW).find((x) => x.id.startsWith("x:beneficiary:lokes")); assert.ok(f && !f.cleared);
});
test("image hints never decide; a JPEG without camera data is a hint only", () => {
  const s = imageSignals(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])); assert.equal(s[0].code, "no-camera");
});
test("the case log replays to the same state (append-only)", () => {
  const r = runScenario(CASES.find((c) => c.key === "clean"), OCR);
  const again = reduce(JSON.parse(JSON.stringify(r.log))); assert.deepEqual(status(again, NOW).label, status(r.st, NOW).label);
});

test("R1: the second reader agrees only on an exact match, either side of a two-language value", () => {
  const c = CASES.find((x) => x.key === "clean"); const paper = c.papers[0];
  const base = [addPaperEvent({ paperId: "p1", kind: paper.kind, title: "RTC", role: "family", file: "", ocr: OCR[`clean-${paper.id}.png`], by: "Meena", at: "2026-12-15T05:00:00Z" })];
  const st0 = reduce(base); const keys = Object.entries(st0.papers.p1.fields).filter(([, f]) => f.status === "suggested");
  assert.ok(keys.length >= 2);
  const [[k1, f1], [k2, f2]] = keys;
  const agent = { type: "agent", job: "reader", paperId: "p1", component: "Lyzr agent vamsha-reader", at: "2026-12-15T05:01:00Z",
    out: { fields: [{ key: k1, value: `ಕನ್ನಡ / ${f1.value}` }, { key: k2, value: `${f2.value}x` }] } };
  const st = reduce([...base, agent]);
  assert.equal(st.papers.p1.fields[k1].status, "suggested");
  assert.equal(st.papers.p1.fields[k2].status, "needs_human");
});
