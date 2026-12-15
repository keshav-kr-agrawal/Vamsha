import { test } from "node:test";
import assert from "node:assert/strict";
import { normaliseScript, parseLegacyCurrency } from "../core/script.mjs";
import { lookupTerm, scanGlossary, buildAttestationSheet } from "../core/glossary.mjs";
import { readRecords } from "../core/reader.mjs";
import { showcase } from "../core/fixtures.mjs";

test("normaliseScript maps obsolete letters ಱ->ರ and ೞ->ಳ and preserves original span", () => {
  const res = normaliseScript("ದೊಡ್ಡಬಳ್ಳಾಪುಱ ಹೞೆ ೩-೧೬");
  assert.equal(res.normalised, "ದೊಡ್ಡಬಳ್ಳಾಪುರ ಹಳೆ 3-16");
  assert.equal(res.raw, "ದೊಡ್ಡಬಳ್ಳಾಪುಱ ಹೞೆ ೩-೧೬");
  assert.equal(res.spans.length, 2);
  assert.equal(res.digitConverted, true);
});

test("parseLegacyCurrency parses pre-decimal rupees, annas, cash without silent conversion", () => {
  const amt = parseLegacyCurrency("ರೂ 12 8 ಆಣೆ 4 ಕಾಸು");
  assert.deepEqual(
    { rupees: amt.rupees, annas: amt.annas, cash: amt.cash, system: amt.system },
    { rupees: 12, annas: 8, cash: 4, system: "pre-decimal" }
  );
});

test("ambiguous glossary terms have needs_human: true and return alternatives instead of resolving", () => {
  const term = lookupTerm("ಪೋಟ್ ಖರಾಬ್");
  assert.equal(term.needs_human, true);
  assert.ok(term.meanings.length >= 2);
  const hits = scanGlossary("ಪೋಟ್ ಖರಾಬ್ 0-04");
  assert.equal(hits[0].needs_human, true);
  assert.ok(hits[0].alternatives.length >= 2);
});

test("ambiguous reader field is never converted to a number and blocks via attestation sheet", () => {
  const c = showcase("ambiguous");
  const x = readRecords(c.docs);
  assert.equal(x.kharab.state, "AMBIGUOUS");
  assert.equal(x.kharab.value, null);
  assert.deepEqual(x.kharab.alternatives, ["0-02", "0-20"]);

  const sheet = buildAttestationSheet(c, x);
  assert.equal(sheet.fields.length, 1);
  assert.equal(sheet.fields[0].field, "kharab");
  assert.equal(sheet.signed, false);
});
