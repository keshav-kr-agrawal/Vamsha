// Triage (GREEN / AMBER / RED / NO PATH) and the heir checklist. Every colour must name its rule and law section,
// an unknown must never read as clear, and default shares are the statute's words, never filed.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { runScenario } from "../core/selftest.mjs";
import { CASES } from "../core/papers.mjs";
import { reduce, refuse, status } from "../core/case.mjs";
import { triage } from "../core/triage.mjs";
import { heirChecklist } from "../core/heirs.mjs";
import { LAW } from "../core/law.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OCR = JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/ocr.json")));
const NOW = new Date("2026-12-15T06:30:00Z");
const base = (k, opts) => runScenario(CASES.find((c) => c.key === k), OCR, opts);
let n = 0;
const with_ = (k, events, opts) => { const r = base(k, opts); const log = [...r.log];
  for (const e of events) log.push({ by: "Meena (operator)", at: new Date(Date.parse("2026-12-15T06:00:00Z") + (n++) * 1000).toISOString(), ...e });
  return triage(reduce(log), NOW); };
const fact = (key, value) => ({ type: "fact", key, value, source: "test" });

test("triage: a case with no answers recorded is AMBER with unknowns, never GREEN", () => {
  const c = CASES.find((x) => x.key === "clean");
  const log = [{ type: "open", caseId: "clean", at: "2026-12-15T05:30:00Z", by: "Meena" }];
  const t = triage(reduce(log), NOW);
  assert.equal(t.colour, "AMBER"); assert.ok(t.unknowns > 0);
  assert.ok(t.findings.some((f) => f.rule === "T-A1" && f.unknown && /Unknown/.test(f.title)));
  assert.ok(c);
});
test("triage: every finding names a rule; every law it cites has a source id in docs/sources.md", () => {
  const src = fs.readFileSync(path.join(root, "docs/sources.md"), "utf8");
  for (const id of Object.keys(LAW)) assert.ok(src.includes(`| ${LAW[id].source} `) || src.includes(`| ${LAW[id].source},`), `${id} → ${LAW[id].source} missing from sources.md`);
  for (const k of ["clean", "fake", "sold", "will", "old"]) for (const f of base(k, { late: true }).status.triage.findings) {
    assert.match(f.rule, /^T-/); assert.ok(f.title && f.next !== undefined);
  }
});
test("triage: a daughter the family named but left off the certificate is RED, citing HSA s.8 and a registered release", () => {
  const t = with_("clean", [fact("daughtersSaid", "2")]);
  assert.equal(t.colour, "RED");
  const f = t.findings.find((x) => x.rule === "T-B5:heirs:daughter-missing");
  assert.ok(f); assert.equal(f.code, "C7"); assert.deepEqual(f.law.map((l) => l.id), ["HSA-8", "HSA-6", "REG-17"]);
});
test("triage: the EC showing a registered sale is NO PATH (TPA s.54); an alleged forgery is RED", () => {
  assert.equal(with_("clean", [fact("ec", "sale")]).colour, "NO PATH");
  const r = with_("clean", [fact("ec", "fraud")]); assert.equal(r.colour, "RED"); assert.ok(r.findings.some((f) => f.rule === "T-A3-fraud"));
});
test("triage: an EC not checked is UNKNOWN and keeps the case AMBER and NOT CLEARED", () => {
  const r = base("clean"); const log = r.log.filter((e) => !(e.type === "fact" && e.key === "ec"));
  const s = status(reduce(log), new Date("2026-12-15T06:30:00Z"));
  assert.equal(s.triage.colour, "AMBER"); assert.equal(s.cleared, false); assert.match(s.label, /triage AMBER/);
  assert.ok(s.triage.findings.some((f) => f.rule === "T-A3" && f.unknown));
});
test("triage: a pending court case is RED (TPA s.52); an objection is RED (KLR s.136)", () => {
  const c = with_("clean", [fact("court", "pending")]); assert.equal(c.colour, "RED"); assert.ok(c.findings.some((f) => f.law.some((l) => l.id === "TPA-52")));
  const o = with_("clean", [fact("objection", "yes")]); assert.equal(o.colour, "RED"); assert.ok(o.findings.some((f) => f.code === "C8" && f.law.some((l) => l.id === "KLR-136")));
});
test("triage: a contested will is RED; a will with a defect is RED whatever the family says", () => {
  assert.equal(with_("clean", [fact("willAccepted", "contested")]).colour, "RED");
  assert.equal(with_("will", [fact("willAccepted", "yes")]).colour, "RED");
});
test("triage: an heir missing 7 years is RED; a minor heir is AMBER", () => {
  assert.equal(with_("clean", [fact("heirMissing", "yes")]).colour, "RED");
  const m = with_("clean", [fact("minors", "yes")]); assert.equal(m.colour, "AMBER"); assert.ok(m.findings.some((f) => f.code === "C15"));
});
test("triage: a living mother left off the certificate is AMBER (Class I heir)", () => {
  const t = with_("clean", [fact("motherAlive", "yes")]); assert.equal(t.colour, "AMBER");
  assert.ok(t.findings.some((f) => f.rule === "T-B5:heirs:mother-missing"));
});
test("triage: land still in the deceased's father's name is a chain case (AMBER, one mutation per death)", () => {
  const t = with_("clean", [{ type: "field", paperId: "official", key: "owner", action: "correct", value: "Siddappa bin Kempanna", reason: "test" }]);
  assert.ok(t.findings.some((f) => f.rule === "T-A1-chain" && f.code === "C5"));
  assert.notEqual(t.colour, "GREEN");
});
test("triage: gomala (government) land on the RTC is NO PATH; a PTCL grant is GREEN with a flag", () => {
  assert.equal(with_("clean", [{ type: "field", paperId: "official", key: "mode", action: "correct", value: "Gomala land", reason: "test" }]).colour, "NO PATH");
  const p = with_("clean", [{ type: "field", paperId: "official", key: "mode", action: "correct", value: "PTCL granted land", reason: "test" }]);
  assert.ok(p.findings.some((f) => f.rule === "T-TEN-PTCL_GRANTED_LAND" && f.colour === "GREEN" && f.flag));
});
test("triage: a non-Hindu family is AMBER: the checklist is not built for that law, so a person lists the heirs", () => {
  const t = with_("sold", [fact("law", "muslim")]); assert.equal(t.colour, "AMBER");
  assert.ok(t.findings.some((f) => f.code === "C18")); assert.equal(t.heirs.defaultShares, null);
});
test("triage: an intestate Hindu case with every answer recorded is GREEN routine pauti khata (C1)", () => {
  const s = base("sold").status; // without the re-check, the sold case is a clean intestate case
  assert.equal(s.triage.colour, "GREEN"); assert.ok(s.triage.findings.some((f) => f.rule === "T-G1" && f.code === "C1"));
});
test("heirs: default shares are the statute's rule in words, labelled not a ruling, never filed", () => {
  const h = heirChecklist(base("sold").st);
  assert.ok(h.defaultShares); assert.equal(h.defaultShares.filed, false);
  assert.match(h.defaultShares.label, /not a ruling/i); assert.equal(h.defaultShares.rule.id, "HSA-10");
  assert.deepEqual(h.defaultShares.rows.map((r) => r.share), ["1 of 3 equal shares", "1 of 3 equal shares", "1 of 3 equal shares"]);
  assert.ok(h.rows.every((r) => r.mustSign), "widow, son and daughter all sign");
  assert.ok(h.rows.some((r) => /Daughter/.test(r.rel) && r.mustSign), "the daughter must sign");
});
test("heirs: no default shares when there is a will (the will decides) or a question is open", () => {
  assert.equal(heirChecklist(base("clean").st).defaultShares, null);
  const r = base("sold"); const log = r.log.filter((e) => !(e.type === "fact" && e.key === "daughtersSaid"));
  const h = heirChecklist(reduce(log)); assert.equal(h.defaultShares, null); assert.ok(h.questions.some((q) => q.key === "daughtersSaid"));
});
test("facts: an agent cannot record a fact; a person must", () => {
  const log = base("clean").log;
  assert.match(refuse(log, { type: "fact", key: "ec", value: "no_transfer", by: "agent:records" }, NOW), /named person/);
  assert.equal(refuse(log, { type: "fact", key: "ec", value: "no_transfer", by: "Meena" }, NOW), null);
});
test("triage: a will whose checks are simply not done yet is not RED (it waits for a person)", () => {
  const c = CASES.find((x) => x.key === "clean");
  const r = runScenario(c, OCR); const log = r.log.filter((e) => e.type !== "will_mark");
  const t = triage(reduce(log), NOW); assert.notEqual(t.colour, "RED");
  assert.ok(!t.findings.some((f) => f.rule === "T-A4-defect"));
});
