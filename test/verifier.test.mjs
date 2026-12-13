import { test } from "node:test";
import assert from "node:assert/strict";
import { Frac, sum } from "../core/fraction.mjs";
import { computeShares } from "../core/succession.mjs";
import { sameName, parseExtent, toAsciiDigits, maskIds } from "../core/text.mjs";
import { makeCase, benchmarkSet, showcase } from "../core/fixtures.mjs";
import { readRecords, readInterview } from "../core/reader.mjs";
import { verify } from "../core/verifier.mjs";
import { runCase, MemoryStore } from "../core/pipeline.mjs";

const run = (c, consent = c.consent) => verify(c, readRecords(c.docs), readInterview(c.interview), { consent });

test("fractions are exact: 1/3 + 1/3 + 1/3 is exactly 1, 4/3 is not", () => {
  assert.ok(sum(["1/3", "1/3", "1/3"].map(Frac.of)).isOne());
  assert.equal(sum(["1/3", "1/3", "1/3", "1/3"].map(Frac.of)).toString(), "4/3");
  assert.ok(sum(["1/6", "1/12", "1/12", "2/3"].map(Frac.of)).isOne());
});

test("widow and three children each take one quarter (s.10 Rules 1-2)", () => {
  const r = computeShares({ owner: { died: "2010-01-01" }, members: [
    { id: "w", name: "W", relation: "widow", alive: true }, { id: "a", name: "A", relation: "son", alive: true },
    { id: "b", name: "B", relation: "daughter", alive: true }, { id: "c", name: "C", relation: "daughter", alive: true }] });
  assert.ok(r.ok); assert.deepEqual(r.shares.map((s) => s.share.toString()), ["1/4", "1/4", "1/4", "1/4"]);
});

test("a predeceased son's branch takes one share, split between his widow and child (Rules 3-4)", () => {
  const r = computeShares({ owner: { died: "2015-06-01" }, members: [
    { id: "w", name: "W", relation: "widow", alive: true }, { id: "d", name: "D", relation: "daughter", alive: true },
    { id: "s", name: "S", relation: "son", alive: false, died: "2010-01-01" },
    { id: "sw", name: "SW", relation: "son_widow", alive: true, parent: "s" }, { id: "g", name: "G", relation: "grandson", alive: true, parent: "s" }] });
  assert.ok(r.ok);
  assert.deepEqual(Object.fromEntries(r.shares.map((s) => [s.name, s.share.toString()])), { W: "1/3", D: "1/3", SW: "1/6", G: "1/6" });
});

test("two widows share one portion; the mother takes a full share", () => {
  const r = computeShares({ owner: { died: "2015-06-01" }, members: [
    { id: "w1", name: "W1", relation: "widow", alive: true }, { id: "w2", name: "W2", relation: "widow", alive: true },
    { id: "m", name: "M", relation: "mother", alive: true }, { id: "s", name: "S", relation: "son", alive: true }] });
  assert.ok(r.ok); assert.deepEqual(r.shares.map((s) => s.share.toString()), ["1/6", "1/6", "1/3", "1/3"]);
});

test("an heir who died after the owner is routed to a person, not guessed", () => {
  const r = computeShares({ owner: { died: "2015-06-01" }, members: [{ id: "s", name: "S", relation: "son", alive: false, died: "2020-01-01" }, { id: "d", name: "D", relation: "daughter", alive: true }] });
  assert.equal(r.routed.length, 1);
});

test("name keys accept spelling variants and refuse different people", () => {
  for (const [a, b] of [["Ramaiah", "Ramayya"], ["Ramaiah", "RAMAIAH"], ["Ramaiah", "K. Ramaiah"], ["Thimmaiah", "Thimmayya"], ["Hanumanthappa", "Hanumantappa"], ["Girish", "Gireesh K"], ["Ramaiah bin Kempaiah", "Ramaiah"]]) assert.ok(sameName(a, b), `${a} ~ ${b}`);
  for (const [a, b] of [["Ramaiah", "Ramappa"], ["Siddappa", "Siddaiah"], ["Suresh", "Ramesh"], ["Mallesh", "Mahesh"]]) assert.ok(!sameName(a, b), `${a} != ${b}`);
});

test("extents: 1 acre = 40 guntas, Kannada digits read, 40+ guntas invalid", () => {
  assert.equal(parseExtent("3-16").total, 136);
  assert.equal(parseExtent(toAsciiDigits("೩-೧೬")).total, 136);
  assert.equal(parseExtent("2-45").valid, false);
});

test("ID numbers are masked", () => { assert.equal(maskIds("ID 1234 5678 9012"), "ID XXXX XXXX 9012"); });

test("each showcase case gets the verdict it should", () => {
  const want = { clean: "ready", shares: "refused", heir: "refused", name: "refused", survey: "refused", consent: "stopped" };
  for (const [k, v] of Object.entries(want)) assert.equal(run(showcase(k)).verdict, v, k);
});

test("4/3 shares are refused with the sum in the evidence", () => {
  const r = run(showcase("shares"));
  const c = r.checks.find((x) => x.code === "SHARES_SUM"); assert.equal(c.status, "fail"); assert.match(c.evidence, /adds up to \d+\/\d+, not 1/);
});

test("a value not on its cited line is refused (citation check)", () => {
  const c = showcase("clean"); const x = readRecords(c.docs); x.survey = { ...x.survey, value: "99/9" };
  const r = verify(c, x, readInterview(c.interview), { consent: c.consent });
  assert.ok(r.codes.includes("CITATION"));
});

test("the verifier matches ground truth on all 240 benchmark cases", () => {
  for (const c of benchmarkSet(240)) { const r = run(c); assert.equal(r.codes.join(","), c.truth.codes.join(","), c.id); assert.equal(r.verdict, c.truth.verdict, c.id); }
});

test("pipeline: only a ready case produces a lender file, and never twice", async () => {
  const store = new MemoryStore();
  const ok = await runCase(showcase("clean"), { store, lyzr: null });
  assert.equal(ok.outcome, "ready"); assert.ok(await store.delivered(ok.caseId));
  const again = await runCase(showcase("clean"), { store, lyzr: null });
  assert.ok(again.hops.every((h) => h.replayed)); assert.equal(store.inbox.size, 1);
  for (const k of ["shares", "heir", "consent"]) { const st = await runCase(showcase(k), { store, lyzr: null }); assert.ok(!(await store.delivered(st.caseId)), k); }
});

test("pipeline survives a killed agent: retry, then labelled fallback", async () => {
  const st = await runCase(showcase("clean"), { lyzr: null, chaos: { flaky: { reader: 1 }, down: ["interviewer"] } });
  assert.equal(st.outcome, "ready");
  assert.match(st.hops.find((h) => h.stage === "read").component, /retried/);
  assert.match(st.hops.find((h) => h.stage === "interview").component, /fallback/);
});
