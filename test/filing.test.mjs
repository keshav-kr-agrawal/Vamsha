// Nadakacheri step, filing pack and tracker: drafts only, never a share, never filed while triage is not GREEN.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { runScenario } from "../core/selftest.mjs";
import { CASES } from "../core/papers.mjs";
import { reduce, refuse, flags, status } from "../core/case.mjs";
import { nkAffidavit, certificateCheck, filingPack, filingPdf, parseHeirs } from "../core/filing.mjs";
import { recoveryPlan, trackState } from "../core/tracker.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OCR = JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/ocr.json")));
const NOW = new Date("2026-12-15T06:30:00Z");
const base = (k) => runScenario(CASES.find((c) => c.key === k), OCR);
const ev = (e, i = 0) => ({ by: "Meena (operator)", at: new Date(Date.parse("2026-12-15T06:10:00Z") + i * 1000).toISOString(), ...e });

test("nadakacheri: the affidavit draft lists every declared heir and warns when daughters don't match what the family said", () => {
  const log = base("sold").log; log.push(ev({ type: "fact", key: "heirsDeclared", value: parseHeirs("Wife: Gowramma\nSon: Ravi") }));
  const a = nkAffidavit(reduce(log), { applicant: "Ravi" });
  assert.ok(a.lines.some((l) => /Gowramma/.test(l))); assert.ok(a.problems.some((p) => /1 daughter\(s\); this draft lists 0/.test(p)));
  assert.ok(a.lines.some((l) => /every daughter/.test(l)));
});
test("nadakacheri: an issued certificate that leaves out a declared heir raises a flag no one can clear away", () => {
  const log = base("sold").log; log.push(ev({ type: "fact", key: "heirsDeclared", value: parseHeirs("Wife: Gowramma\nSon: Ravi\nDaughter: Kavya\nDaughter: Shobha") }));
  const st = reduce(log); const cc = certificateCheck(st);
  assert.deepEqual(cc.missing.map((h) => h.name), ["Shobha"]);
  const f = flags(st, NOW).find((x) => x.id === "nk:certificate"); assert.ok(f && !f.clearable && f.severity === "high");
  assert.equal(status(st, NOW).cleared, false);
});
test("nadakacheri: an application needs its number; agents can't record one", () => {
  const log = base("sold").log;
  assert.match(refuse(log, ev({ type: "nk", action: "applied", ack: "" }), NOW), /application number/);
  assert.match(refuse(log, { type: "nk", action: "applied", ack: "NK123", by: "agent:planner" }, NOW), /named person/);
});
test("filing pack: states no shares, and says NOT FOR FILING unless triage is GREEN", () => {
  const green = filingPack(base("sold").st, NOW); assert.equal(green.ready, true); assert.equal(green.shares, null);
  assert.ok(!green.application.join(" ").match(/\b1 of \d|share[s]? of|\d+\/\d+ share/i), "no share figures in the application");
  assert.ok(green.application.some((l) => /Daughter: Kavya/.test(l)));
  const log = base("sold").log; log.push(ev({ type: "fact", key: "daughtersSaid", value: "2" }));
  const red = filingPack(reduce(log), NOW); assert.equal(red.ready, false); assert.match(red.banner, /NOT FOR FILING: triage is RED/);
  const pdf = filingPdf(reduce(log), NOW); assert.equal(String.fromCharCode(...pdf.slice(0, 5)), "%PDF-");
});
test("tracker: filing is refused while the case is not cleared, and needs the acknowledgement number", () => {
  const log = base("sold").log; const bad = [...log, ev({ type: "fact", key: "court", value: "pending" })];
  assert.match(refuse(bad, ev({ type: "track", stage: "filed", ack: "MR-1" }, 5), NOW), /Not for filing yet/);
  assert.match(refuse(log, ev({ type: "track", stage: "filed", ack: "AJSK/2026/1234" }, 5), NOW), /consent counted for 0 of 3/);
  for (const [i, h] of ["Gowramma", "Ravi", "Kavya"].entries()) log.push(ev({ type: "consent", heir: h, action: "signed", mode: "in_person", note: "statement recorded" }, 10 + i), { ...ev({ type: "consent", heir: h, action: "reviewed", note: "watched the statement, ID seen" }, 20 + i), by: "Ravi (second reviewer)" });
  assert.match(refuse(log, ev({ type: "track", stage: "filed", ack: "" }, 30), NOW), /acknowledgement/);
  assert.equal(refuse(log, ev({ type: "track", stage: "filed", ack: "AJSK/2026/1234" }, 30), NOW), null);
});
test("tracker: a rejection reason becomes a fix plan; an unknown reason goes to a person, not a guess", () => {
  assert.equal(recoveryPlan("Vamshavruksha not produced").code, "C3");
  assert.equal(recoveryPlan("Signature of one LR missing").code, "C6");
  assert.equal(recoveryPlan("Hissa not formed, phodi pending").code, "C12");
  const u = recoveryPlan("xyz"); assert.equal(u.matched, false); assert.match(u.steps[1], /will not guess/);
  const log = base("sold").log; log.push(ev({ type: "track", stage: "filed", ack: "AJSK/1" }, 1), ev({ type: "track", stage: "rejected", reason: "Death certificate name differs" }, 2));
  const t = trackState(reduce(log), NOW); assert.equal(t.stage, "rejected"); assert.equal(t.plan.code, "C2"); assert.equal(t.ack, "AJSK/1");
});
test("nadakacheri: the certificate is not compared until a person has approved its member lines", () => {
  const c = CASES.find((x) => x.key === "sold");
  const log = [{ type: "open", caseId: "sold", at: "2026-12-15T05:30:00Z", by: "Meena" }, ...base("sold").log.filter((e) => e.type === "paper"), ev({ type: "fact", key: "heirsDeclared", value: parseHeirs("Wife: Gowramma") })];
  assert.equal(certificateCheck(reduce(log)), null); assert.ok(c);
});
