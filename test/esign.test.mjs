// Consent: a sandbox signature never counts; an in-person signature counts only after a second person reviews it.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { runScenario } from "../core/selftest.mjs";
import { CASES } from "../core/papers.mjs";
import { reduce, refuse } from "../core/case.mjs";
import { consentState, consentRequest, esignConfig, SANDBOX_LABEL } from "../core/esign.mjs";
import { triage } from "../core/triage.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OCR = JSON.parse(fs.readFileSync(path.join(root, "test/fixtures/ocr.json")));
const NOW = new Date("2026-12-15T06:30:00Z");
const log0 = () => runScenario(CASES.find((c) => c.key === "sold"), OCR).log;
const ev = (e, by = "Meena (operator)") => ({ by, at: "2026-12-15T06:20:00Z", ...e });

test("esign: with no ESP keys the adapter is the labelled sandbox", () => {
  assert.equal(esignConfig({}).mode, "sandbox");
  const r = consentRequest("Kavya", "abc", esignConfig({}), NOW); assert.match(r.txn, /^SANDBOX-/); assert.equal(r.label, SANDBOX_LABEL);
});
test("esign: a sandbox signature is shown but never counts", () => {
  const log = log0(); log.push(ev({ type: "consent", heir: "Kavya", action: "signed", mode: "sandbox", txn: "SANDBOX-1" }));
  const k = consentState(reduce(log), NOW).rows.find((r) => r.name === "Kavya"); assert.equal(k.counts, false); assert.match(k.state, /SANDBOX/);
  assert.match(refuse(log, ev({ type: "consent", heir: "Kavya", action: "signed", mode: "esp", txn: "SANDBOX-1" }), NOW), /ESP transaction/);
});
test("esign: an in-person signature needs a second person's review to count", () => {
  const log = log0(); log.push(ev({ type: "consent", heir: "Kavya", action: "signed", mode: "in_person" }));
  assert.equal(consentState(reduce(log), NOW).rows.find((r) => r.name === "Kavya").counts, false);
  assert.match(refuse(log, ev({ type: "consent", heir: "Kavya", action: "reviewed", note: "ok" }), NOW), /Maker-checker/);
  log.push(ev({ type: "consent", heir: "Kavya", action: "reviewed", note: "watched the statement" }, "Ravi (second reviewer)"));
  assert.equal(consentState(reduce(log), NOW).rows.find((r) => r.name === "Kavya").counts, true);
});
test("esign: an heir who declines makes triage RED (a disputed mutation)", () => {
  const log = log0(); log.push(ev({ type: "consent", heir: "Kavya", action: "declined" }));
  const t = triage(reduce(log), NOW); assert.equal(t.colour, "RED"); assert.ok(t.findings.some((f) => f.rule === "T-B8-declined"));
});
